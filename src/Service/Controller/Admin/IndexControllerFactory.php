<?php
namespace DexIngest\Service\Controller\Admin;

use DexIngest\Controller\Admin\IndexController;
use Interop\Container\ContainerInterface;
use Laminas\ServiceManager\Factory\FactoryInterface;

class IndexControllerFactory implements FactoryInterface
{
    public function __invoke(ContainerInterface $services, $requestedName, ?array $options = null)
    {
        $config = $services->get('Config');
        if (!is_array($config)) {
            throw new \RuntimeException('Application configuration is unavailable.');
        }

        $settings = $config['dexingest'] ?? [];
        if (!is_array($settings)) {
            throw new \RuntimeException('DexIngest configuration is invalid.');
        }

        $moduleRoot = dirname(__DIR__, 4);
        return new IndexController(
            $this->path(
                $settings,
                'incoming_dir',
                'DEXINGEST_INCOMING_DIR',
                '/var/lib/dexingest/incoming'
            ),
            $this->path(
                $settings,
                'socket_path',
                'DEXINGEST_SOCKET_PATH',
                '/run/dexingest/runner-ipc'
            ),
            $this->path(
                $settings,
                'seed_manifest_path',
                'DEXINGEST_SEED_MANIFEST',
                $moduleRoot . '/config/providers.seed.yml'
            )
        );
    }

    private function path(array $settings, string $key, string $environment, string $default): string
    {
        if (array_key_exists($key, $settings)) {
            $value = $settings[$key];
            if (!is_string($value) || $value === '') {
                throw new \RuntimeException('DexIngest path configuration is invalid.');
            }
        } else {
            $value = getenv($environment);
        }
        if ($value === false || $value === null || $value === '') {
            $value = $default;
        }
        if (
            !is_string($value)
            || !str_starts_with($value, DIRECTORY_SEPARATOR)
            || str_contains($value, "\0")
        ) {
            throw new \RuntimeException('DexIngest path configuration is invalid.');
        }

        $normalized = rtrim($value, DIRECTORY_SEPARATOR);
        return $normalized !== '' ? $normalized : DIRECTORY_SEPARATOR;
    }
}
