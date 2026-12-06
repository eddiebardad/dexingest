<?php
namespace DexIngest\Controller\Admin;

use Laminas\Mvc\Controller\AbstractActionController;
use Laminas\Session\Container;
use Laminas\View\Model\JsonModel;
use Laminas\View\Model\ViewModel;
use Symfony\Component\Yaml\Yaml;

class IndexController extends AbstractActionController
{
    private const MAX_UPLOAD = 64 * 1024 * 1024;
    private const MAX_UNCOMPRESSED = 256 * 1024 * 1024;
    private const CSRF_TTL = 7200;

    public function __construct(
        private string $incomingDir,
        private string $socketPath,
        private string $seedManifestPath
    ) {
    }

    public function legacyRedirectAction()
    {
        $response = $this->getResponse();
        $response->setStatusCode(302);
        $response->getHeaders()->addHeaderLine('Location', '/admin/dex-ingest');
        $response->getHeaders()->addHeaderLine('Cache-Control', 'no-store');
        return $response;
    }

    public function indexAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        $csrfToken = $this->issueCsrfToken();
        $this->closeSession();
        $initialStatus = $this->runnerRequest(
            'GET',
            '/ingest/status'
        );
        if ($initialStatus['status'] !== 200 || !is_array($initialStatus['body'])) {
            throw new \RuntimeException('Ingestion status is unavailable.');
        }
        $this->loadYamlLibrary();
        $seed = Yaml::parseFile($this->seedManifestPath);
        if (!is_array($seed) || !is_array($seed['providers'] ?? null)) {
            throw new \RuntimeException('Provider seed is unavailable.');
        }
        $baseProviders = [];
        $defaultExampleProvider = '';
        foreach ($seed['providers'] as $provider) {
            if (!is_array($provider) || !is_string($provider['id'] ?? null)
                || !preg_match('/\A[a-z][a-z0-9_]*\z/', $provider['id'])) {
                throw new \RuntimeException('Provider seed contains an invalid entry.');
            }
            $baseProviders[] = $provider['id'];
            if ($defaultExampleProvider === '' && ($provider['datacenter_waf_sensitive'] ?? false) === true) {
                $defaultExampleProvider = $provider['id'];
            }
        }
        if (!$baseProviders) {
            throw new \RuntimeException('Provider seed contains no providers.');
        }
        $defaultExampleProvider = $defaultExampleProvider ?: $baseProviders[0];
        return new ViewModel([
            'csrfToken' => $csrfToken,
            'initialStatus' => $initialStatus['body'],
            'maxUploadBytes' => self::MAX_UPLOAD,
            'maxUncompressedBytes' => self::MAX_UNCOMPRESSED,
            'baseProviders' => $baseProviders,
            'defaultExampleProvider' => $defaultExampleProvider,
        ]);
    }

    public function uploadAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        if (!$this->getRequest()->isPost()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        if (!$this->validCsrf()) {
            return $this->jsonError(403, 'csrf_token_invalid');
        }
        $this->closeSession();
        $stageOnlyValue = $this->params()->fromPost('stage_only', '0');
        if (!in_array($stageOnlyValue, ['0', '1'], true)) {
            return $this->jsonError(400, 'invalid_stage_only');
        }

        $contentLength = filter_var($_SERVER['CONTENT_LENGTH'] ?? null, FILTER_VALIDATE_INT);
        $postLimit = $this->iniSizeBytes((string) ini_get('post_max_size'));
        if ($contentLength !== false && $postLimit > 0 && $contentLength > $postLimit) {
            return $this->jsonError(413, 'request_too_large');
        }
        $file = $this->getRequest()->getFiles()->toArray()['file'] ?? null;
        if (!is_array($file)) {
            return $this->jsonError(400, 'file_required');
        }
        $error = filter_var($file['error'] ?? UPLOAD_ERR_NO_FILE, FILTER_VALIDATE_INT);
        if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
            return $this->jsonError(413, 'file_too_large');
        }
        $temporaryPath = $file['tmp_name'] ?? '';
        if (
            $error !== UPLOAD_ERR_OK
            || !is_string($temporaryPath)
            || $temporaryPath === ''
            || !is_uploaded_file($temporaryPath)
        ) {
            return $this->jsonError(400, 'upload_failed');
        }
        $clientName = strtolower((string) ($file['name'] ?? ''));
        $suffix = null;
        foreach (['.jsonl.gz', '.jsonld.gz', '.jsonl', '.jsonld'] as $allowed) {
            if (str_ends_with($clientName, $allowed)) {
                $suffix = $allowed;
                break;
            }
        }
        if ($suffix === null) {
            return $this->jsonError(415, 'unsupported_file_type');
        }
        $size = filter_var($file['size'] ?? null, FILTER_VALIDATE_INT);
        if ($size === false || $size < 1 || $size > self::MAX_UPLOAD) {
            return $this->jsonError(413, 'file_size_limit');
        }

        $incomingRoot = realpath($this->incomingDir);
        if (
            $incomingRoot !== $this->incomingDir
            || is_link($this->incomingDir)
            || !is_dir($this->incomingDir)
        ) {
            throw new \RuntimeException('Ingestion directory is unavailable.');
        }
        $destination = $this->incomingDir . '/cdex_' . gmdate('Ymd_His')
            . '_' . bin2hex(random_bytes(16)) . $suffix;
        if (!move_uploaded_file($temporaryPath, $destination)) {
            return $this->jsonError(500, 'upload_move_failed');
        }
        if (!chmod($destination, 0600)) {
            unlink($destination);
            return $this->jsonError(500, 'upload_permissions_failed');
        }

        $accepted = false;
        try {
            $result = $this->runnerRequest('POST', '/ingest', [
                'action' => 'ingest_uploaded_batch',
                'path' => $destination,
                'stage_only' => $stageOnlyValue === '1',
            ]);
            $body = $result['body'];
            if (
                $result['status'] !== 202
                || !is_array($body)
                || !is_string($body['job_id'] ?? null)
                || !is_string($body['batch_id'] ?? null)
                || !preg_match('/\A[a-f0-9]{32}\z/', $body['job_id'])
                || !preg_match('/\A[a-f0-9]{32}\z/', $body['batch_id'])
            ) {
                if (
                    in_array($result['status'], [400, 409], true)
                    && is_array($body)
                    && is_string($body['error'] ?? null)
                ) {
                    return $this->jsonResponse($result['status'], $body);
                }
                return $this->jsonError(502, 'runner_did_not_accept_batch');
            }
            $accepted = true;
            return $this->jsonResponse(202, $body);
        } catch (\RuntimeException) {
            return $this->jsonError(502, 'runner_unavailable');
        } finally {
            if (!$accepted && is_file($destination)) {
                unlink($destination);
            }
        }
    }

    public function scrapeAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        if (!$this->getRequest()->isPost()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        if (!$this->validCsrf()) {
            return $this->jsonError(403, 'csrf_token_invalid');
        }
        try {
            $request = json_decode(
                $this->getRequest()->getContent(),
                true,
                16,
                JSON_THROW_ON_ERROR
            );
        } catch (\JsonException) {
            return $this->jsonError(400, 'invalid_json');
        }
        if (!is_array($request) || !is_string($request['provider'] ?? null)) {
            return $this->jsonError(400, 'invalid_provider');
        }
        $payload = ['provider' => $request['provider']];
        if (array_key_exists('limit', $request)) {
            $payload['limit'] = $request['limit'];
        }
        if (array_key_exists('stage_only', $request)) {
            $payload['stage_only'] = $request['stage_only'];
        }
        $this->closeSession();
        try {
            $result = $this->runnerRequest('POST', '/ingest/scrape', $payload);
        } catch (\RuntimeException) {
            return $this->jsonError(502, 'runner_unavailable');
        }
        if (!is_array($result['body']) || $result['status'] < 100 || $result['status'] > 599) {
            return $this->jsonError(502, 'runner_response_invalid');
        }
        return $this->jsonResponse($result['status'], $result['body']);
    }

    public function runReadyAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        if (!$this->getRequest()->isPost()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        if (!$this->validCsrf()) {
            return $this->jsonError(403, 'csrf_token_invalid');
        }
        $this->closeSession();
        try {
            $result = $this->runnerRequest('POST', '/ingest/run-ready');
        } catch (\RuntimeException) {
            return $this->jsonError(502, 'runner_unavailable');
        }
        if (!is_array($result['body']) || $result['status'] < 100 || $result['status'] > 599) {
            return $this->jsonError(502, 'runner_response_invalid');
        }
        return $this->jsonResponse($result['status'], $result['body']);
    }

    public function statusAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        if (!$this->getRequest()->isGet()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        $jobId = (string) $this->params()->fromQuery('id', '');
        $path = '/ingest/status';
        if ($jobId !== '') {
            if (!preg_match('/\A[a-f0-9]{32}\z/', $jobId)) {
                return $this->jsonError(400, 'invalid_job_id');
            }
            $path .= '?job_id=' . rawurlencode($jobId);
        }
        $this->closeSession();
        try {
            $result = $this->runnerRequest('GET', $path);
        } catch (\RuntimeException) {
            return $this->jsonError(502, 'runner_unavailable');
        }
        if ($result['status'] !== 200 || !is_array($result['body'])) {
            return $this->jsonError(502, 'ingest_status_unavailable');
        }
        return $this->jsonResponse(200, $result['body']);
    }

    public function readyPreviewAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        if (!$this->getRequest()->isGet()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        $batch = $this->params()->fromQuery('batch', '');
        if (!is_string($batch) || $batch === '') {
            return $this->jsonError(400, 'invalid_batch_reference');
        }
        $this->closeSession();
        try {
            $result = $this->runnerRequest(
                'GET',
                '/ingest/ready/preview?batch=' . rawurlencode($batch)
            );
        } catch (\RuntimeException) {
            return $this->jsonError(502, 'runner_unavailable');
        }
        if (!is_array($result['body']) || $result['status'] < 100 || $result['status'] > 599) {
            return $this->jsonError(502, 'runner_response_invalid');
        }
        return $this->jsonResponse($result['status'], $result['body']);
    }

    public function readyQuarantineAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        if (!$this->getRequest()->isPost()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        if (!$this->validCsrf()) {
            return $this->jsonError(403, 'csrf_token_invalid');
        }
        try {
            $payload = json_decode(
                $this->getRequest()->getContent(),
                true,
                16,
                JSON_THROW_ON_ERROR
            );
        } catch (\JsonException) {
            return $this->jsonError(400, 'invalid_json');
        }
        if (!is_array($payload) || !is_string($payload['batch'] ?? null)) {
            return $this->jsonError(400, 'invalid_batch_reference');
        }
        $this->closeSession();
        try {
            $result = $this->runnerRequest(
                'POST',
                '/ingest/ready/quarantine',
                ['batch' => $payload['batch']]
            );
        } catch (\RuntimeException) {
            return $this->jsonError(502, 'runner_unavailable');
        }
        if (!is_array($result['body']) || $result['status'] < 100 || $result['status'] > 599) {
            return $this->jsonError(502, 'runner_response_invalid');
        }
        return $this->jsonResponse($result['status'], $result['body']);
    }

    public function csrfAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        $response = $this->getResponse();
        $response->getHeaders()->addHeaderLine('Cache-Control', 'no-store');
        $response->getHeaders()->addHeaderLine('Pragma', 'no-cache');
        if (!$this->getRequest()->isGet()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        $requestedWith = $this->getRequest()->getHeaders()->get('X-Requested-With');
        $fetchSite = $this->getRequest()->getHeaders()->get('Sec-Fetch-Site');
        if (
            !$requestedWith
            || $requestedWith->getFieldValue() !== 'XMLHttpRequest'
            || ($fetchSite && strtolower(trim($fetchSite->getFieldValue())) === 'cross-site')
        ) {
            return $this->jsonError(403, 'csrf_refresh_forbidden');
        }
        $csrfToken = $this->issueCsrfToken();
        $this->closeSession();
        return new JsonModel(['csrf' => $csrfToken]);
    }

    public function providersProbeAction()
    {
        return $this->providerPostAction('/ingest/providers/probe', 45);
    }

    public function providersSaveAction()
    {
        return $this->providerPostAction('/ingest/providers/save', 30, true);
    }

    public function providersDeleteAction()
    {
        return $this->providerPostAction('/ingest/providers/delete');
    }

    public function tombstonesAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        if (!$this->getRequest()->isGet()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        $query = [];
        foreach (['limit', 'offset', 'provider', 'q'] as $name) {
            $value = $this->params()->fromQuery($name);
            if ($value !== null) {
                if (!is_string($value) || strlen($value) > 1024) {
                    return $this->jsonError(400, 'invalid_tombstone_filter');
                }
                $query[$name] = $value;
            }
        }
        $path = '/tombstones' . ($query ? '?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986) : '');
        $this->closeSession();
        try {
            $result = $this->runnerRequest('GET', $path);
        } catch (\RuntimeException) {
            return $this->jsonError(502, 'runner_unavailable');
        }
        if (!is_array($result['body']) || $result['status'] < 100 || $result['status'] > 599) {
            return $this->jsonError(502, 'runner_response_invalid');
        }
        return $this->jsonResponse($result['status'], $result['body']);
    }

    public function tombstonesClearAction()
    {
        return $this->providerPostAction('/tombstones/clear', 30, false, 1024 * 1024);
    }

    public function providersDownloadAction()
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        if (!$this->getRequest()->isGet()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        $this->closeSession();
        try {
            $result = $this->runnerRequest('GET', '/ingest/status', null, 30, false);
        } catch (\RuntimeException) {
            return $this->jsonError(502, 'runner_unavailable');
        }
        $body = $result['body'];
        if ($result['status'] !== 200 || !is_object($body)
            || !is_array($body->providers_registry ?? null)) {
            return $this->jsonError(502, 'ingest_status_unavailable');
        }
        $fields = [
            'id', 'name', 'base_url', 'allowed_hosts', 'default_language',
            'default_access_type', 'access_type_mode', 'recommended_limit',
            'requires_browser', 'datacenter_waf_sensitive', 'strategies', 'enabled',
        ];
        $providers = [];
        foreach ($body->providers_registry as $entry) {
            if (!is_object($entry) || !is_string($entry->id ?? null)
                || !preg_match('/\A[a-z][a-z0-9_]*\z/', $entry->id)
                || !is_string($entry->name ?? null)
                || !is_string($entry->base_url ?? null)
                || !is_array($entry->allowed_hosts ?? null)
                || !is_string($entry->default_language ?? null)
                || !is_int($entry->recommended_limit ?? null)
                || !is_bool($entry->requires_browser ?? null)
                || !is_bool($entry->datacenter_waf_sensitive ?? null)
                || !is_bool($entry->enabled ?? null)
                || !is_array($entry->strategies ?? null)) {
                return $this->jsonError(502, 'provider_registry_invalid');
            }
            $provider = new \stdClass();
            foreach ($fields as $field) {
                if (isset($entry->$field)) {
                    $provider->$field = $entry->$field;
                }
            }
            if ($this->containsSensitiveProviderData($provider)) {
                return $this->jsonError(502, 'provider_registry_sensitive');
            }
            $providers[] = $provider;
        }
        $this->loadYamlLibrary();
        try {
            $yaml = Yaml::dump(
                ['providers' => $providers],
                16,
                2,
                Yaml::DUMP_OBJECT_AS_MAP | Yaml::DUMP_EMPTY_ARRAY_AS_SEQUENCE
                    | Yaml::DUMP_EXCEPTION_ON_INVALID_TYPE
            );
        } catch (\Symfony\Component\Yaml\Exception\ExceptionInterface) {
            return $this->jsonError(502, 'provider_registry_invalid');
        }
        $response = $this->getResponse();
        $response->getHeaders()->addHeaderLine('Content-Type', 'application/yaml; charset=utf-8');
        $response->getHeaders()->addHeaderLine('Content-Disposition', 'attachment; filename="providers.yml"');
        $response->getHeaders()->addHeaderLine('X-Content-Type-Options', 'nosniff');
        $response->getHeaders()->addHeaderLine('Cache-Control', 'no-store');
        $response->setContent($yaml);
        return $response;
    }

    private function loadYamlLibrary(): void
    {
        if (class_exists(Yaml::class)) {
            return;
        }

        $moduleAutoload = dirname(__DIR__, 3) . '/vendor/autoload.php';
        if (is_file($moduleAutoload)) {
            require_once $moduleAutoload;
        }

        if (!class_exists(Yaml::class) && defined('OMEKA_PATH')) {
            $commonAutoload = rtrim(OMEKA_PATH, DIRECTORY_SEPARATOR)
                . '/modules/Common/vendor/autoload.php';
            if (is_file($commonAutoload)) {
                require_once $commonAutoload;
            }
        }

        if (!class_exists(Yaml::class)) {
            throw new \RuntimeException('YAML library is unavailable.');
        }
    }

    private function containsSensitiveProviderData(mixed $value): bool
    {
        if (is_array($value) || is_object($value)) {
            foreach ($value as $key => $child) {
                if (is_string($key)
                    && preg_match('/password|passwd|secret|token|credential|api[_-]?key|cookie|authorization/i', $key)) {
                    return true;
                }
                if ($this->containsSensitiveProviderData($child)) {
                    return true;
                }
            }
        } elseif (is_string($value) && preg_match('/\Ahttps?:\/\//i', $value)) {
            $parts = parse_url($value);
            if ($parts === false || isset($parts['user']) || isset($parts['pass'])) {
                return true;
            }
            if (isset($parts['query'])) {
                parse_str($parts['query'], $query);
                return $this->containsSensitiveProviderData($query);
            }
        }
        return false;
    }

    private function providerPostAction(
        string $path,
        int $timeout = 30,
        bool $normalizeDefaultLanguage = false,
        ?int $maxBody = null
    )
    {
        if (!$this->authorized()) {
            return $this->forbidden();
        }
        if (!$this->getRequest()->isPost()) {
            return $this->jsonError(405, 'method_not_allowed');
        }
        if (!$this->validCsrf()) {
            return $this->jsonError(403, 'csrf_token_invalid');
        }
        $content = $this->getRequest()->getContent();
        if ($maxBody !== null && strlen($content) > $maxBody) {
            return $this->jsonError(413, 'request_too_large');
        }
        try {
            $payload = json_decode(
                $content,
                true,
                32,
                JSON_THROW_ON_ERROR
            );
        } catch (\JsonException) {
            return $this->jsonError(400, 'invalid_json');
        }
        if (!is_array($payload)) {
            return $this->jsonError(400, 'invalid_request');
        }
        if (
            $normalizeDefaultLanguage
            && isset($payload['provider'])
            && is_array($payload['provider'])
        ) {
            $language = $payload['provider']['default_language'] ?? null;
            if (!is_string($language) || preg_match('/\A[a-z]{2,3}\z/i', $language) !== 1) {
                return $this->jsonError(400, 'invalid_default_language');
            }
            $payload['provider']['default_language'] = strtolower($language);
        }
        $this->closeSession();
        try {
            $result = $this->runnerRequest('POST', $path, $payload, $timeout);
        } catch (\RuntimeException) {
            return $this->jsonError(502, 'runner_unavailable');
        }
        if (!is_array($result['body']) || $result['status'] < 100 || $result['status'] > 599) {
            return $this->jsonError(502, 'runner_response_invalid');
        }
        return $this->jsonResponse($result['status'], $result['body']);
    }

    private function runnerRequest(
        string $method,
        string $path,
        ?array $payload = null,
        int $timeout = 30,
        bool $associative = true
    ): array
    {
        $socket = @stream_socket_client(
            'unix://' . $this->socketPath,
            $errorCode,
            $errorMessage,
            1,
            STREAM_CLIENT_CONNECT
        );
        if ($socket === false) {
            throw new \RuntimeException('Ingestion socket is unavailable.');
        }
        stream_set_timeout($socket, $timeout);
        $body = $payload === null
            ? ''
            : json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
        $request = $method . ' ' . $path . " HTTP/1.1\r\n"
            . "Host: localhost\r\n"
            . "Connection: close\r\n"
            . "Content-Type: application/json\r\n"
            . 'Content-Length: ' . strlen($body) . "\r\n\r\n"
            . $body;
        $offset = 0;
        while ($offset < strlen($request)) {
            $written = fwrite($socket, substr($request, $offset));
            if ($written === false || $written === 0) {
                fclose($socket);
                throw new \RuntimeException('Ingestion socket write failed.');
            }
            $offset += $written;
        }
        if (!stream_socket_shutdown($socket, STREAM_SHUT_WR)) {
            fclose($socket);
            throw new \RuntimeException('Ingestion socket shutdown failed.');
        }
        $response = stream_get_contents($socket);
        $meta = stream_get_meta_data($socket);
        fclose($socket);
        if ($response === false || ($meta['timed_out'] ?? false)) {
            throw new \RuntimeException('Ingestion socket timed out.');
        }
        $parts = explode("\r\n\r\n", $response, 2);
        if (count($parts) !== 2 || !preg_match('/\AHTTP\/1\.[01] ([0-9]{3})\b/', $parts[0], $match)) {
            throw new \RuntimeException('Ingestion socket returned an invalid response.');
        }
        try {
            $decoded = json_decode($parts[1], $associative, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException $exception) {
            throw new \RuntimeException('Ingestion socket returned invalid JSON.', 0, $exception);
        }
        return ['status' => (int) $match[1], 'body' => $decoded];
    }

    private function authorized(): bool
    {
        $identity = $this->identity();
        return $identity
            && method_exists($identity, 'getRole')
            && in_array($identity->getRole(), ['global_admin', 'site_admin'], true);
    }

    private function validCsrf(): bool
    {
        $header = $this->getRequest()->getHeaders()->get('X-Csrf-Token');
        $value = $header ? $header->getFieldValue() : '';
        if ($value === '') {
            $value = $this->params()->fromPost('csrf', '');
        }
        if (!is_string($value) || $value === '') {
            return false;
        }

        $session = new Container('DexIngestCsrf');
        $token = $session->token ?? null;
        $expiresAt = $session->expiresAt ?? null;
        return is_string($token)
            && is_int($expiresAt)
            && $expiresAt >= time()
            && hash_equals($token, $value);
    }

    private function issueCsrfToken(): string
    {
        $session = new Container('DexIngestCsrf');
        $token = $session->token ?? null;
        $expiresAt = $session->expiresAt ?? null;
        if (
            !is_string($token)
            || !preg_match('/\A[a-f0-9]{64}\z/', $token)
            || !is_int($expiresAt)
            || $expiresAt < time()
        ) {
            $token = bin2hex(random_bytes(32));
            $session->token = $token;
        }
        $session->expiresAt = time() + self::CSRF_TTL;
        return $token;
    }

    private function closeSession(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_write_close();
        }
    }

    private function forbidden(): JsonModel
    {
        return $this->jsonError(403, 'forbidden');
    }

    private function jsonError(int $status, string $error): JsonModel
    {
        return $this->jsonResponse($status, ['error' => $error]);
    }

    private function jsonResponse(int $status, array $data): JsonModel
    {
        $this->getResponse()->setStatusCode($status);
        $this->getResponse()->getHeaders()->addHeaderLine('Cache-Control', 'no-store');
        return new JsonModel($data);
    }

    private function iniSizeBytes(string $value): int
    {
        $value = trim($value);
        if ($value === '' || $value === '-1') {
            return 0;
        }
        if (!preg_match('/\A([0-9]+)\s*([KMG]?)\z/i', $value, $match)) {
            return 0;
        }
        $factor = match (strtoupper($match[2])) {
            'G' => 1024 ** 3,
            'M' => 1024 ** 2,
            'K' => 1024,
            default => 1,
        };
        return (int) $match[1] * $factor;
    }
}
