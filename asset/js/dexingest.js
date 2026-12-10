const init = () => {
    const root = document.getElementById('dexingest-app');
    if (!root) return;

    const input = document.getElementById('dexingest-file');
    const uploadStageOnly = document.getElementById('dexingest-upload-stage-only');
    const drop = document.getElementById('dexingest-drop');
    const fileName = document.getElementById('dexingest-file-name');
    const submit = document.getElementById('dexingest-submit');
    const message = document.getElementById('dexingest-message');
    const progressSection = document.getElementById('dexingest-progress');
    const progressSummary = document.getElementById('dexingest-progress-summary');
    const progressDetail = document.getElementById('dexingest-progress-detail');
    const progressBar = document.getElementById('dexingest-progress-bar');
    const history = document.getElementById('dexingest-history-body');
    const historyCount = document.getElementById('dexingest-history-count');
    const historyToggle = document.getElementById('dexingest-history-toggle');
    const historyContent = document.getElementById('dexingest-history-content');
    const historyPageSize = document.getElementById('dexingest-history-page-size');
    const historyPageSummary = document.getElementById('dexingest-history-page-summary');
    const historyPagination = document.getElementById('dexingest-history-pagination');
    const tombstonesCount = document.getElementById('dexingest-tombstones-count');
    const tombstonesToggle = document.getElementById('dexingest-tombstones-toggle');
    const tombstonesContent = document.getElementById('dexingest-tombstones-content');
    const tombstonesControls = document.getElementById('dexingest-tombstones-controls');
    const tombstonesMessage = document.getElementById('dexingest-tombstones-message');
    const tombstonesGroups = document.getElementById('dexingest-tombstones-groups');
    const tombstonesBody = document.getElementById('dexingest-tombstones-body');
    const tombstonesFilter = document.getElementById('dexingest-tombstones-filter');
    const tombstonesQuery = document.getElementById('dexingest-tombstones-q');
    const tombstonesProvider = document.getElementById('dexingest-tombstones-provider');
    const tombstonesPageSummary = document.getElementById('dexingest-tombstones-page-summary');
    const tombstonesPagination = document.getElementById('dexingest-tombstones-pagination');
    const providerSelect = document.getElementById('dexingest-provider');
    const scrapeButton = document.getElementById('dexingest-scrape-submit');
    const pilotLimit = document.getElementById('dexingest-pilot-limit');
    const stageOnly = document.getElementById('dexingest-stage-only');
    const runReadyButton = document.getElementById('dexingest-run-ready');
    const readyBox = document.getElementById('dexingest-ready-box');
    const readyMessage = document.getElementById('dexingest-ready-message');
    const readyList = document.getElementById('dexingest-ready-list');
    const readyPreview = document.getElementById('dexingest-ready-preview');
    const quarantineList = document.getElementById('dexingest-quarantine-list');
    const serverMessage = document.getElementById('dexingest-server-message');
    const manualOnly = document.getElementById('dexingest-manual-only');
    const manualProviders = document.getElementById('dexingest-manual-providers');
    const exampleCommand = document.getElementById('dexingest-example-cmd');
    const providerTable = document.getElementById('dexingest-provider-table-body');
    const providerCount = document.getElementById('dexingest-provider-count');
    const providerToggle = document.getElementById('dexingest-provider-toggle');
    const providerContent = document.getElementById('dexingest-provider-content');
    const providerPageSize = document.getElementById('dexingest-provider-page-size');
    const providerPageSummary = document.getElementById('dexingest-provider-page-summary');
    const providerPagination = document.getElementById('dexingest-provider-pagination');
    const providerMessage = document.getElementById('dexingest-provider-message');
    const providerAddButton = document.getElementById('dexingest-provider-add');
    const providerPanel = document.getElementById('dexingest-provider-panel');
    const providerPanelHeading = document.getElementById('dexingest-provider-panel-heading');
    const providerPanelMessage = document.getElementById('dexingest-provider-panel-message');
    const probeMessage = document.getElementById('dexingest-provider-probe-message');
    const probeReport = document.getElementById('dexingest-provider-probe-report');
    const useSuggestionButton = document.getElementById('dexingest-provider-use-suggestion');
    const providerIdInput = document.getElementById('dexingest-provider-id');
    const providerNameInput = document.getElementById('dexingest-provider-name');
    const providerBaseUrlInput = document.getElementById('dexingest-provider-base-url');
    const providerHostsInput = document.getElementById('dexingest-provider-allowed-hosts');
    const providerLanguageInput = document.getElementById('dexingest-provider-language');
    const providerAccessTypeInput = document.getElementById('dexingest-provider-access-type');
    const providerAccessModeInput = document.getElementById('dexingest-provider-access-mode');
    const providerLimitInput = document.getElementById('dexingest-provider-limit');
    const providerEnabledInput = document.getElementById('dexingest-provider-enabled');
    const providerWafInput = document.getElementById('dexingest-provider-waf');
    const providerBrowserInput = document.getElementById('dexingest-provider-browser');
    const providerDriverInput = document.getElementById('dexingest-provider-driver');
    const providerTransportInput = document.getElementById('dexingest-provider-transport');
    const providerIncludeInput = document.getElementById('dexingest-provider-url-include');
    const providerExcludeInput = document.getElementById('dexingest-provider-url-exclude');
    const providerStrategiesInput = document.getElementById('dexingest-provider-strategies');
    const maxUpload = Number(root.dataset.maxUpload);
    const maxUncompressed = Number(root.dataset.maxUncompressed);
    const baseProviders = JSON.parse(root.dataset.baseProviders);
    const numberFormat = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });
    const dateFormat = new Intl.DateTimeFormat('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    });
    let csrf = root.dataset.csrfToken;
    let activeJobId = null;
    let pollingPromise = null;
    let requestedJobId = '';
    let isUploading = false;
    let acquisitionActive = false;
    let readyBatchCount = 0;
    let providerCatalogSignature = '';
    let recentHistoryRows = [];
    let registeredProviders = [];
    let historyPage = 1;
    let providerPage = 1;
    let tombstonesPage = 1;
    let tombstonesRequest = 0;
    let tombstonesFilters = { q: '', provider: '' };
    let lastTombstoneJob = '';
    let tombstonesMutation = false;

    const readResponse = async (response) => {
        const text = await response.text();
        try {
            return { response, data: JSON.parse(text) };
        } catch {
            const htmlText = new DOMParser().parseFromString(text, 'text/html').body.textContent || '';
            const detail = htmlText.trim().replace(/\s+/g, ' ').slice(0, 240);
            throw new Error(`HTTP ${response.status}: ${detail || 'Respuesta no JSON del servidor.'}`);
        }
    };

    const warnBeforeUnload = (event) => {
        if (!isUploading) return;
        event.preventDefault();
        event.returnValue = '';
    };

    const setUploading = (active) => {
        if (isUploading === active) return;
        isUploading = active;
        if (isUploading) {
            window.addEventListener('beforeunload', warnBeforeUnload);
        } else {
            window.removeEventListener('beforeunload', warnBeforeUnload);
        }
    };

    const setMessage = (text, kind = '') => {
        message.textContent = text;
        message.dataset.kind = kind;
    };

    const setServerMessage = (text, kind = '') => {
        serverMessage.textContent = text;
        serverMessage.dataset.kind = kind;
    };

    const formatNumber = (value) => numberFormat.format(Number(value || 0));

    const pageSizes = [5, 10, 25, 100];
    const readPreference = (key) => {
        try {
            return window.localStorage.getItem(key);
        } catch {
            return null;
        }
    };
    const writePreference = (key, value) => {
        try {
            window.localStorage.setItem(key, value);
        } catch {
            return;
        }
    };
    const preferredPageSize = (key) => {
        const value = Number(readPreference(key));
        return pageSizes.includes(value) ? value : 10;
    };
    historyPageSize.value = String(preferredPageSize('dexingest-history-page-size'));
    providerPageSize.value = String(preferredPageSize('dexingest-provider-page-size'));

    const setSectionExpanded = (button, content, key, expanded, persist = true) => {
        button.setAttribute('aria-expanded', String(expanded));
        content.hidden = !expanded;
        if (persist) writePreference(key, String(expanded));
    };
    const initializeSectionToggle = (button, content, key) => {
        const stored = readPreference(key);
        setSectionExpanded(button, content, key, stored !== 'false', false);
        button.addEventListener('click', () => {
            setSectionExpanded(
                button,
                content,
                key,
                button.getAttribute('aria-expanded') !== 'true'
            );
        });
    };

    const renderPagination = (navigation, summary, total, page, pageSize, onPage) => {
        const pageCount = Math.max(1, Math.ceil(total / pageSize));
        const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
        const end = Math.min(page * pageSize, total);
        summary.textContent = `Mostrando ${start}–${end} de ${total}`;
        navigation.replaceChildren();

        const addButton = (label, destination, disabled = false, pageNumber = null) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'button dexingest-page-button';
            button.textContent = label;
            button.disabled = disabled;
            if (pageNumber !== null) {
                button.dataset.page = String(pageNumber);
                button.setAttribute('aria-label', `Página ${pageNumber}`);
                if (pageNumber === page) button.setAttribute('aria-current', 'page');
            }
            button.addEventListener('click', () => onPage(destination));
            navigation.append(button);
        };

        addButton('Primera', 1, page <= 1);
        addButton('Anterior', Math.max(1, page - 1), page <= 1);

        const visiblePages = new Set([1, pageCount]);
        for (let number = Math.max(1, page - 2); number <= Math.min(pageCount, page + 2); number += 1) {
            visiblePages.add(number);
        }
        let previous = 0;
        [...visiblePages].sort((left, right) => left - right).forEach((number) => {
            if (previous && number - previous > 1) {
                const ellipsis = document.createElement('span');
                ellipsis.className = 'dexingest-page-ellipsis';
                ellipsis.setAttribute('aria-hidden', 'true');
                ellipsis.textContent = '…';
                navigation.append(ellipsis);
            }
            addButton(String(number), number, number === page, number);
            previous = number;
        });

        addButton('Siguiente', Math.min(pageCount, page + 1), page >= pageCount);
        addButton('Última', pageCount, page >= pageCount);
    };

    const storeCsrfToken = (token) => {
        csrf = token;
        root.dataset.csrfToken = token;
    };

    let csrfRefreshPromise = null;
    const refreshCsrfToken = async () => {
        if (!csrfRefreshPromise) {
            csrfRefreshPromise = (async () => {
                const { response, data } = await readResponse(await fetch(root.dataset.csrfUrl, {
                    credentials: 'same-origin',
                    headers: {
                        'Accept': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    signal: AbortSignal.timeout(15000),
                }));
                if (!response.ok || typeof data.csrf !== 'string' || data.csrf === '') {
                    throw new Error(data.error || `HTTP ${response.status}`);
                }
                storeCsrfToken(data.csrf);
            })().finally(() => {
                csrfRefreshPromise = null;
            });
        }
        await csrfRefreshPromise;
    };

    const postWithCsrf = async (url, makeOptions) => {
        for (let attempt = 0; attempt < 2; attempt += 1) {
            const { response, data } = await readResponse(await fetch(url, makeOptions()));
            if (
                attempt === 0
                && response.status === 403
                && data.error === 'csrf_token_invalid'
            ) {
                await refreshCsrfToken();
                continue;
            }
            return { response, data };
        }
        throw new Error('No se pudo completar la solicitud con el token CSRF renovado.');
    };

    const postAction = async (url, payload, timeout = 15000) => postWithCsrf(url, () => ({
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'X-Csrf-Token': csrf,
            'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeout),
    }));

    const requestStatus = async (jobId = '') => {
        const url = new URL(root.dataset.statusUrl, window.location.origin);
        if (jobId) url.searchParams.set('id', jobId);
        const { response, data } = await readResponse(await fetch(url, {
            credentials: 'same-origin',
            headers: {
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            signal: AbortSignal.timeout(15000),
        }));
        if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
        return data;
    };

    const countSummary = (counts) => {
        if (!counts) return 'Sin conteos disponibles.';
        const skipped = Number(counts.tombstoned_skipped);
        const tombstoneLabel = Number.isFinite(skipped) && skipped > 0
            ? ` · Omitidos (lápida): ${formatNumber(skipped)}`
            : '';
        return `Creados: ${formatNumber(counts.created)} · Actualizados: ${formatNumber(counts.updated)} · Sin cambios: ${formatNumber(counts.unchanged)} · Errores: ${formatNumber(counts.errors)}${tombstoneLabel}`;
    };

    const getTombstones = async (filters, page) => {
        const url = new URL(root.dataset.tombstonesUrl, window.location.origin);
        url.searchParams.set('limit', '10');
        url.searchParams.set('offset', String((page - 1) * 10));
        if (filters.q) url.searchParams.set('q', filters.q);
        if (filters.provider) url.searchParams.set('provider', filters.provider);
        const { response, data } = await readResponse(await fetch(url, {
            credentials: 'same-origin',
            headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            signal: AbortSignal.timeout(15000),
        }));
        if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
        if (!Number.isInteger(data.total) || data.total < 0
            || !Array.isArray(data.by_provider) || !Array.isArray(data.items)) {
            throw new Error('Respuesta de lápidas incompleta.');
        }
        return data;
    };

    const clearTombstones = async (payload, confirmation) => {
        if (tombstonesMutation) return;
        if (!window.confirm(`${confirmation}\n\nUna futura ingesta podría volver a crear los cursos.`)) return;
        tombstonesMutation = true;
        tombstonesMessage.textContent = 'Borrando lápidas…';
        try {
            const parsed = await postAction(root.dataset.tombstonesClearUrl, payload);
            if (!parsed.response.ok || parsed.data.ok !== true) {
                throw new Error(parsed.data.error || `HTTP ${parsed.response.status}`);
            }
            if (await refreshTombstones()) {
                tombstonesMessage.textContent = `Lápidas borradas: ${formatNumber(parsed.data.deleted)}.`;
            }
        } catch (error) {
            tombstonesMessage.textContent = `No se pudieron borrar las lápidas: ${error.message}`;
            tombstonesMessage.dataset.kind = 'error';
        } finally {
            tombstonesMutation = false;
        }
    };

    const refreshTombstones = async () => {
        const request = ++tombstonesRequest;
        const filters = { ...tombstonesFilters };
        try {
            const filtered = await getTombstones(filters, tombstonesPage);
            const all = filters.q || filters.provider ? await getTombstones({}, 1) : filtered;
            if (request !== tombstonesRequest) return false;
            const lastPage = Math.max(1, Math.ceil(filtered.total / 10));
            if (tombstonesPage > lastPage) {
                tombstonesPage = lastPage;
                return await refreshTombstones();
            }
            tombstonesCount.textContent = formatNumber(all.total);
            tombstonesControls.hidden = all.total === 0;
            tombstonesMessage.dataset.kind = '';
            tombstonesMessage.textContent = all.total === 0 ? 'No hay lápidas.' : '';
            tombstonesGroups.replaceChildren();
            all.by_provider.forEach((group) => {
                const item = document.createElement('li');
                const label = document.createElement('span');
                label.textContent = `${group.provider || 'Sin proveedor'} · ${group.domain || 'Sin dominio'}: ${formatNumber(group.count)} `;
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'button';
                button.textContent = 'Borrar lápidas de este proveedor';
                button.disabled = !group.provider;
                button.addEventListener('click', () => clearTombstones(
                    { provider: group.provider },
                    `¿Borrar todas las lápidas asociadas a «${group.provider}», incluso en otros dominios o coincidentes por hostname?`
                ));
                item.append(label, button);
                tombstonesGroups.append(item);
            });
            tombstonesBody.replaceChildren();
            const reasons = {
                dexgrid_manual_delete: 'Borrado manual en DexGrid',
                resource_deleted: 'Baja en Omeka',
                resource_removed_from_course_class: 'Fuera de la clase Course',
            };
            if (!filtered.items.length) {
                const row = document.createElement('tr');
                const cell = document.createElement('td');
                cell.colSpan = 5;
                cell.textContent = 'No hay lápidas con estos filtros.';
                row.append(cell);
                tombstonesBody.append(row);
            }
            filtered.items.forEach((entry) => {
                const row = document.createElement('tr');
                const timestamp = Number(entry.created_at);
                const date = Number.isFinite(timestamp) && timestamp > 0
                    ? dateFormat.format(new Date(timestamp * 1000)) : '—';
                [entry.canonical_url, `${entry.provider || '—'} / ${entry.domain || '—'}`,
                    reasons[entry.reason] || entry.reason || '—', date].forEach((value) => {
                    const cell = document.createElement('td');
                    cell.textContent = value;
                    row.append(cell);
                });
                const actions = document.createElement('td');
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'button';
                button.textContent = 'Quitar lápida';
                button.addEventListener('click', () => clearTombstones(
                    { canonical_urls: [entry.canonical_url] },
                    `¿Quitar la lápida de «${entry.canonical_url}»?`
                ));
                actions.append(button);
                row.append(actions);
                tombstonesBody.append(row);
            });
            renderPagination(tombstonesPagination, tombstonesPageSummary, filtered.total, tombstonesPage, 10, (page) => {
                tombstonesPage = page;
                refreshTombstones();
            });
            return true;
        } catch (error) {
            if (request !== tombstonesRequest) return false;
            tombstonesCount.textContent = '—';
            tombstonesControls.hidden = true;
            tombstonesMessage.dataset.kind = 'error';
            tombstonesMessage.textContent = `No se pudieron consultar las lápidas: ${error.message}`;
            return false;
        }
    };

    const isActive = (job) => job && (job.status === 'queued' || job.status === 'running');

    const summarizeIngestCounts = (job) => {
        const counts = job.counts && typeof job.counts === 'object' ? job.counts : {};
        const countValue = (key) => {
            const value = Number(counts[key] || 0);
            return Number.isFinite(value) && value > 0 ? value : 0;
        };
        const ingestSuccesses = ['created', 'updated', 'unchanged']
            .reduce((sum, key) => sum + countValue(key), 0);
        const ingestErrors = countValue('errors');
        const ingestFailed = job.status === 'done'
            && ['ingest', 'ingest_uploaded_batch'].includes(job.type)
            && ingestErrors > 0
            && ingestSuccesses === 0;
        return { counts, ingestErrors, ingestFailed };
    };

    const appendStatus = (cell, job) => {
        const statuses = {
            done: ['Completado', 'is-completed'],
            running: ['En curso', 'is-running'],
            queued: ['En cola', 'is-queued'],
            failed: ['Error', 'is-failed'],
        };
        const providerMetrics = Array.isArray(job.metrics?.providers)
            ? job.metrics.providers
            : [];
        const failedProviders = providerMetrics.filter((provider) => provider?.error);
        const extracted = Number(job.total_records ?? job.metrics?.extracted ?? 0);
        const scrapeFailed = job.status === 'done'
            && job.type === 'scrape'
            && failedProviders.length > 0
            && (
                !Number.isFinite(extracted)
                || extracted === 0
                || failedProviders.length === providerMetrics.length
            );
        const { ingestFailed } = summarizeIngestCounts(job);
        const statusKey = scrapeFailed || ingestFailed ? 'failed' : job.status;
        const [label, statusClass] = statuses[statusKey] || ['Desconocido', 'is-unknown'];
        const status = document.createElement('span');
        status.className = `dexingest-status-pill ${statusClass}`;
        status.textContent = label;
        cell.className = 'dexingest-status-cell';
        cell.append(status);
    };

    const renderHistory = (rows) => {
        recentHistoryRows = Array.isArray(rows) ? rows : [];
        historyCount.textContent = formatNumber(recentHistoryRows.length);
        const pageSize = Number(historyPageSize.value);
        const pageCount = Math.max(1, Math.ceil(recentHistoryRows.length / pageSize));
        historyPage = Math.min(historyPage, pageCount);
        renderPagination(
            historyPagination,
            historyPageSummary,
            recentHistoryRows.length,
            historyPage,
            pageSize,
            (page) => {
                historyPage = page;
                renderHistory(recentHistoryRows);
            }
        );
        history.replaceChildren();
        if (recentHistoryRows.length === 0) {
            const empty = document.createElement('tr');
            const cell = document.createElement('td');
            cell.colSpan = 7;
            cell.textContent = 'No hay ingestas registradas todavía.';
            empty.append(cell);
            history.append(empty);
            return;
        }
        const start = (historyPage - 1) * pageSize;
        recentHistoryRows.slice(start, start + pageSize).forEach((job) => {
            const row = document.createElement('tr');
            const { counts, ingestErrors, ingestFailed } = summarizeIngestCounts(job);
            const providers = Array.isArray(job.providers) ? job.providers : [];
            const providerLabel = providers.length
                ? providers.map((provider) => {
                    return `${provider.name} (${formatNumber(provider.record_count)} registros)`;
                }).join(' · ')
                : '—';
            const formats = Array.isArray(job.formats) ? job.formats : [];
            const totalRecords = Number(job.total_records || 0);
            const hasIngestCounts = job.counts && (
                'created' in job.counts
                || 'updated' in job.counts
                || 'unchanged' in job.counts
                || 'errors' in job.counts
                || 'tombstoned_skipped' in job.counts
            );
            let countLabel = 'Sin conteos disponibles.';
            if (job.type === 'scrape') {
                countLabel = `${formatNumber(totalRecords)} registros extraídos`;
            } else if (hasIngestCounts) {
                countLabel = `${formatNumber(totalRecords)} registros · ${countSummary(job.counts)}`;
            }

            const dateCell = document.createElement('td');
            dateCell.className = 'dexingest-date';
            dateCell.textContent = job.created_at
                ? dateFormat.format(new Date(Number(job.created_at) * 1000))
                : '—';

            const typeCell = document.createElement('td');
            typeCell.textContent = job.type === 'scrape' ? 'Extracción' : 'Ingesta';

            const providerCell = document.createElement('td');
            providerCell.textContent = providerLabel;

            const formatCell = document.createElement('td');
            if (formats.length) {
                formats.forEach((format) => {
                    const chip = document.createElement('span');
                    chip.className = 'dexingest-format-chip';
                    chip.textContent = format;
                    formatCell.append(chip);
                });
            } else {
                formatCell.textContent = '—';
            }

            const statusCell = document.createElement('td');
            appendStatus(statusCell, job);

            const countsCell = document.createElement('td');
            countsCell.textContent = countLabel;
            const detailsCell = document.createElement('td');
            detailsCell.className = 'dexingest-history-detail';
            const metrics = job.metrics && typeof job.metrics === 'object' ? job.metrics : {};
            const duration = Number(job.duration_seconds);
            const limitLabel = job.type === 'ingest_uploaded_batch'
                ? 'No aplica'
                : Number(job.limit) > 0
                    ? formatNumber(job.limit)
                    : 'Sin límite';
            const detailLines = [
                `Duración: ${Number.isFinite(duration) ? `${formatNumber(duration)} s` : '—'}`,
                `Límite: ${limitLabel}`,
            ];
            if (ingestFailed) {
                detailLines.push(
                    `Sin importaciones: ${formatNumber(ingestErrors)} registros rechazados`
                );
            }
            if (Number.isFinite(Number(metrics.extracted))) {
                detailLines.push(`Extraídos: ${formatNumber(metrics.extracted)}`);
            }
            if (Array.isArray(metrics.providers) && metrics.providers.length) {
                detailLines.push(`Métricas por proveedor: ${metrics.providers.map((provider) => {
                    const seconds = Number(provider.duration_seconds);
                    return `${provider.name}: ${formatNumber(provider.extracted)}${Number.isFinite(seconds) ? ` en ${formatNumber(seconds)} s` : ''}`;
                }).join(' · ')}`);
            }
            if (metrics.ingest && typeof metrics.ingest === 'object') {
                detailLines.push(
                    `Importación: ${Object.entries(metrics.ingest)
                        .filter(([key, value]) => value != null && (key !== 'tombstoned_skipped' || Number(value) > 0))
                        .map(([key, value]) => `${key} ${formatNumber(value)}`)
                        .join(' · ')}`
                );
            }
            const metricErrors = Array.isArray(metrics.providers)
                ? metrics.providers.filter((provider) => provider.error)
                    .map((provider) => `${provider.name}: ${provider.error}`)
                : [];
            const ingestErrorsReported = Array.isArray(counts.error_samples)
                ? counts.error_samples.slice(0, 3).map((sample) => {
                    const provider = typeof sample?.provider === 'string'
                        ? sample.provider
                        : 'Ingesta';
                    const reason = typeof sample?.reason === 'string'
                        ? sample.reason
                        : 'Motivo no disponible';
                    return `${provider}: ${reason}`;
                })
                : [];
            if (job.error || metricErrors.length || ingestErrorsReported.length || ingestFailed) {
                const error = document.createElement('span');
                error.className = 'dexingest-error';
                const noReason = ingestFailed && ingestErrorsReported.length === 0
                    ? `Ingesta sin importaciones: ${formatNumber(ingestErrors)} errores; motivo individual no disponible.`
                    : '';
                error.textContent = [
                    job.error,
                    ...metricErrors,
                    ...ingestErrorsReported,
                    noReason,
                ].filter(Boolean).join(' · ');
                detailsCell.append(document.createTextNode(' · '), error);
            }
            const detailSummary = document.createElement('span');
            detailSummary.textContent = detailLines.join(' · ');
            detailsCell.prepend(detailSummary);
            row.append(dateCell, typeCell, providerCell, formatCell, statusCell, countsCell, detailsCell);
            history.append(row);
        });
    };

    const renderHistoryError = (reason) => {
        renderHistory([]);
        history.replaceChildren();
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 7;
        cell.className = 'dexingest-error';
        cell.setAttribute('role', 'alert');
        cell.textContent = `No se pudieron cargar las ingestas: ${reason}`;
        row.append(cell);
        history.append(row);
    };

    const renderQuarantine = (state) => {
        quarantineList.replaceChildren();
        const batches = Array.isArray(state.quarantine_batches?.items)
            ? state.quarantine_batches.items
            : [];
        if (!batches.length) {
            const empty = document.createElement('li');
            empty.textContent = 'No hay lotes en cuarentena.';
            quarantineList.append(empty);
            return;
        }
        batches.forEach((batch) => {
            const item = document.createElement('li');
            const digest = typeof batch.sha256 === 'string' && batch.sha256
                ? ` · SHA-256 ${batch.sha256}`
                : '';
            item.textContent = `${batch.file || 'Lote'} · ${batch.provider || 'Proveedor desconocido'} · ${batch.stage || 'etapa desconocida'} / ${batch.reason || 'sin motivo'}${digest}`;
            quarantineList.append(item);
        });
    };

    const renderProviderCatalog = (state) => {
        const scrapeProviders = Array.isArray(state.scrape_providers) ? state.scrape_providers : [];
        const manualOnlyProviders = Array.isArray(state.manual_only_providers)
            ? state.manual_only_providers
            : [];
        const signature = JSON.stringify([scrapeProviders, manualOnlyProviders]);
        if (signature !== providerCatalogSignature) {
            const selected = providerSelect.value;
            providerSelect.replaceChildren();
            if (scrapeProviders.length) {
                const all = document.createElement('option');
                all.value = 'all';
                all.textContent = 'Todos los proveedores disponibles';
                providerSelect.append(all);
                scrapeProviders.forEach((provider) => {
                    const option = document.createElement('option');
                    option.value = provider.id;
                    option.textContent = provider.name;
                    providerSelect.append(option);
                });
                providerSelect.value = scrapeProviders.some((provider) => provider.id === selected)
                    || selected === 'all'
                    ? selected
                    : 'all';
            } else {
                const unavailable = document.createElement('option');
                unavailable.value = '';
                unavailable.textContent = 'No hay proveedores disponibles';
                providerSelect.append(unavailable);
            }
            manualProviders.textContent = manualOnlyProviders
                .map((provider) => provider.name)
                .filter(Boolean)
                .join(' · ');
            manualOnly.hidden = manualOnlyProviders.length === 0;
            const exampleProvider = manualOnlyProviders[0]?.id
                || root.dataset.defaultExampleProvider;
            const providersFile = baseProviders.includes(exampleProvider)
                ? ''
                : '--providers-file providers.yml ';
            exampleCommand.textContent = `uv run cdexer run ${providersFile}--provider ${exampleProvider} --format jsonl --output ${exampleProvider}.jsonl`;
            providerCatalogSignature = signature;
        }
        return scrapeProviders;
    };

    const setProviderMessage = (text, kind = '') => {
        providerMessage.textContent = text;
        providerMessage.dataset.kind = kind;
    };

    const setProviderPanelMessage = (text, kind = '') => {
        providerPanelMessage.textContent = text;
        providerPanelMessage.dataset.kind = kind;
    };

    const setProbeMessage = (text, kind = '') => {
        probeMessage.textContent = text;
        probeMessage.dataset.kind = kind;
    };

    const appendChip = (cell, text) => {
        const chip = document.createElement('span');
        chip.className = 'dexingest-provider-chip';
        chip.textContent = text;
        cell.append(chip);
    };

    const providerPayloadFromRegistry = (provider) => ({
        id: provider.id,
        name: provider.name,
        base_url: provider.base_url,
        allowed_hosts: provider.allowed_hosts,
        default_language: provider.default_language,
        default_access_type: provider.default_access_type,
        access_type_mode: provider.access_type_mode,
        recommended_limit: provider.recommended_limit,
        requires_browser: provider.requires_browser,
        datacenter_waf_sensitive: provider.datacenter_waf_sensitive,
        enabled: provider.enabled,
        strategies: provider.strategies,
    });

    const renderProviderRegistry = (state) => {
        registeredProviders = Array.isArray(state.providers_registry) ? state.providers_registry : [];
        providerCount.textContent = formatNumber(registeredProviders.length);
        const pageSize = Number(providerPageSize.value);
        const pageCount = Math.max(1, Math.ceil(registeredProviders.length / pageSize));
        providerPage = Math.min(providerPage, pageCount);
        renderPagination(
            providerPagination,
            providerPageSummary,
            registeredProviders.length,
            providerPage,
            pageSize,
            (page) => {
                providerPage = page;
                renderProviderRegistry({ providers_registry: registeredProviders });
            }
        );
        providerTable.replaceChildren();
        if (!registeredProviders.length) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');
            cell.colSpan = 6;
            cell.className = 'dexingest-muted';
            cell.textContent = 'No hay proveedores registrados.';
            row.append(cell);
            providerTable.append(row);
        }
        const start = (providerPage - 1) * pageSize;
        registeredProviders.slice(start, start + pageSize).forEach((provider) => {
            const row = document.createElement('tr');
            const nameCell = document.createElement('td');
            nameCell.textContent = provider.name || '—';
            appendChip(nameCell, provider.id || '—');

            const domainsCell = document.createElement('td');
            domainsCell.className = 'dexingest-provider-domains';
            (Array.isArray(provider.allowed_hosts) ? provider.allowed_hosts : [])
                .forEach((host) => appendChip(domainsCell, host));
            if (!domainsCell.childElementCount) domainsCell.textContent = '—';

            const strategyCell = document.createElement('td');
            (Array.isArray(provider.strategies) ? provider.strategies : []).forEach((strategy) => {
                if (strategy && typeof strategy === 'object') {
                    appendChip(
                        strategyCell,
                        `${strategy.driver || 'driver'} / ${strategy.transport || 'httpx'}`
                    );
                }
            });
            if (!strategyCell.childElementCount) strategyCell.textContent = '—';

            const statusCell = document.createElement('td');
            const status = document.createElement('span');
            status.className = 'dexingest-status-pill dexingest-provider-status';
            if (provider.mode === 'server') {
                status.classList.add('is-completed');
                status.textContent = 'Servidor';
            } else if (provider.mode === 'manual_waf') {
                status.classList.add('is-queued');
                status.textContent = 'Solo local · WAF';
            } else {
                status.classList.add('is-unknown');
                status.textContent = 'Deshabilitado';
            }
            statusCell.append(status);

            const coursesCell = document.createElement('td');
            coursesCell.textContent = formatNumber(provider.course_count);
            const actionsCell = document.createElement('td');
            actionsCell.className = 'dexingest-provider-actions';
            const editButton = document.createElement('button');
            editButton.className = 'button';
            editButton.type = 'button';
            editButton.textContent = 'Editar';
            editButton.disabled = acquisitionActive || !csrf;
            editButton.addEventListener('click', () => openProviderPanel('edit', provider));

            const toggleButton = document.createElement('button');
            toggleButton.className = 'button';
            toggleButton.type = 'button';
            toggleButton.textContent = provider.enabled ? 'Desactivar' : 'Activar';
            toggleButton.disabled = acquisitionActive || !csrf;
            toggleButton.addEventListener('click', () => saveProvider(
                'edit',
                { ...providerPayloadFromRegistry(provider), enabled: !provider.enabled }
            ));

            const deleteButton = document.createElement('button');
            deleteButton.className = 'button';
            deleteButton.type = 'button';
            deleteButton.textContent = 'Eliminar';
            deleteButton.disabled = acquisitionActive || !csrf;
            const clearLabel = document.createElement('label');
            clearLabel.className = 'dexingest-provider-checkbox';
            clearLabel.hidden = true;
            const clearCheckbox = document.createElement('input');
            clearCheckbox.type = 'checkbox';
            clearLabel.append(clearCheckbox, document.createTextNode(' Borrar también las lápidas asociadas a este proveedor'));
            deleteButton.addEventListener('click', () => {
                if (deleteButton.dataset.confirm !== 'yes') {
                    deleteButton.dataset.confirm = 'yes';
                    deleteButton.textContent = 'Confirmar eliminación';
                    clearLabel.hidden = false;
                    setProviderMessage(
                        Number(provider.course_count) > 0
                            ? `Confirma eliminar «${provider.name}». Los ${formatNumber(provider.course_count)} cursos ya publicados en Omeka S se conservarán.`
                            : `Confirma eliminar «${provider.name}».`,
                        'error'
                    );
                    return;
                }
                deleteProvider(provider.id, clearCheckbox.checked);
            });

            actionsCell.append(editButton, toggleButton, deleteButton, clearLabel);
            row.append(nameCell, domainsCell, strategyCell, statusCell, coursesCell, actionsCell);
            providerTable.append(row);
        });
        providerAddButton.disabled = acquisitionActive || !csrf;
    };

    const linesToList = (value) => value.split(/[\n,]+/)
        .map((entry) => entry.trim())
        .filter(Boolean);

    const normalizeHosts = (value) => linesToList(value).map((entry) => entry
        .replace(/^https?:\/\//i, '')
        .split(/[/?#]/, 1)[0]
        .trim()
        .replace(/\.$/, '')
        .toLowerCase());

    const ensureSelectOption = (select, value) => {
        if (!value || Array.from(select.options).some((option) => option.value === value)) return;
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        select.append(option);
    };

    const readStrategies = () => {
        let strategies;
        try {
            strategies = JSON.parse(providerStrategiesInput.value);
        } catch {
            throw new Error('El JSON avanzado de strategies no es válido.');
        }
        if (!Array.isArray(strategies) || !strategies.length) {
            throw new Error('Define al menos una estrategia.');
        }
        return strategies;
    };

    const syncGuidedFields = () => {
        let strategies;
        try {
            strategies = readStrategies();
        } catch (error) {
            setProviderPanelMessage(error.message, 'error');
            return;
        }
        const first = strategies[0] && typeof strategies[0] === 'object'
            ? strategies[0]
            : {};
        const params = first.params && typeof first.params === 'object' && !Array.isArray(first.params)
            ? first.params
            : {};
        const include = linesToList(providerIncludeInput.value);
        const exclude = linesToList(providerExcludeInput.value);
        if (include.length) params.url_include = include;
        else delete params.url_include;
        if (exclude.length) params.url_exclude = exclude;
        else delete params.url_exclude;
        strategies[0] = {
            ...first,
            driver: providerDriverInput.value,
            transport: providerTransportInput.value,
            params,
        };
        providerStrategiesInput.value = JSON.stringify(strategies, null, 2);
        setProviderPanelMessage('');
    };

    const syncGuidedFromJson = () => {
        try {
            const strategies = readStrategies();
            const first = strategies[0];
            if (!first || typeof first !== 'object') return;
            ensureSelectOption(providerDriverInput, first.driver);
            providerDriverInput.value = first.driver || 'sitemap_html';
            providerTransportInput.value = first.transport === 'browser' ? 'browser' : 'httpx';
            const params = first.params && typeof first.params === 'object' ? first.params : {};
            providerIncludeInput.value = Array.isArray(params.url_include)
                ? params.url_include.join('\n')
                : '';
            providerExcludeInput.value = Array.isArray(params.url_exclude)
                ? params.url_exclude.join('\n')
                : '';
            setProviderPanelMessage('');
        } catch (error) {
            setProviderPanelMessage(error.message, 'error');
        }
    };

    const openProviderPanel = (mode, provider = null) => {
        providerPanel.dataset.mode = mode;
        providerPanel.hidden = false;
        providerPanelHeading.textContent = mode === 'edit' ? 'Editar proveedor' : 'Añadir proveedor';
        setProviderPanelMessage('');
        setProbeMessage('');
        probeReport.replaceChildren();
        probeReport.hidden = true;
        useSuggestionButton.hidden = true;
        providerPanel.dataset.probeSuggestion = '';
        const value = provider || {
            id: '',
            name: '',
            base_url: '',
            allowed_hosts: [],
            default_language: 'es',
            default_access_type: 'Gratis con certificado',
            access_type_mode: 'fixed',
            recommended_limit: 0,
            enabled: true,
            datacenter_waf_sensitive: false,
            requires_browser: false,
            strategies: [{ driver: 'sitemap_html', transport: 'httpx', params: {} }],
        };
        providerPanel.dataset.originalStrategies = JSON.stringify(value.strategies || []);
        providerIdInput.value = value.id || '';
        providerIdInput.readOnly = mode === 'edit';
        providerNameInput.value = value.name || '';
        providerBaseUrlInput.value = value.base_url || '';
        providerHostsInput.value = Array.isArray(value.allowed_hosts)
            ? value.allowed_hosts.join('\n')
            : '';
        providerLanguageInput.value = String(value.default_language || 'es').toLowerCase();
        ensureSelectOption(providerAccessTypeInput, value.default_access_type);
        providerAccessTypeInput.value = value.default_access_type || 'Gratis con certificado';
        providerAccessModeInput.value = value.access_type_mode || 'fixed';
        providerLimitInput.value = String(value.recommended_limit ?? 0);
        providerEnabledInput.checked = value.enabled !== false;
        providerWafInput.checked = value.datacenter_waf_sensitive === true;
        providerBrowserInput.checked = value.requires_browser === true;
        providerStrategiesInput.value = JSON.stringify(value.strategies || [], null, 2);
        providerIncludeInput.value = '';
        providerExcludeInput.value = '';
        syncGuidedFromJson();
        providerPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    const collectProvider = () => ({
        id: providerIdInput.value.trim(),
        name: providerNameInput.value.trim(),
        base_url: providerBaseUrlInput.value.trim(),
        allowed_hosts: normalizeHosts(providerHostsInput.value),
        default_language: providerLanguageInput.value.trim().toLowerCase(),
        default_access_type: providerAccessTypeInput.value,
        access_type_mode: providerAccessModeInput.value,
        recommended_limit: Number(providerLimitInput.value),
        requires_browser: providerBrowserInput.checked,
        datacenter_waf_sensitive: providerWafInput.checked,
        enabled: providerEnabledInput.checked,
        strategies: readStrategies(),
    });

    const saveProvider = async (mode, provider = null) => {
        setProviderMessage('Guardando proveedor…');
        try {
            const payloadProvider = { ...(provider || collectProvider()) };
            const defaultLanguage = typeof payloadProvider.default_language === 'string'
                ? payloadProvider.default_language.trim().toLowerCase()
                : '';
            if (!/^[a-z]{2,3}$/.test(defaultLanguage)) {
                providerLanguageInput.setCustomValidity('Introduce un código de idioma de 2 o 3 letras.');
                providerLanguageInput.reportValidity();
                setProviderMessage('El idioma predeterminado debe tener 2 o 3 letras.', 'error');
                return;
            }
            providerLanguageInput.setCustomValidity('');
            providerLanguageInput.value = defaultLanguage;
            payloadProvider.default_language = defaultLanguage;
            const parsed = await postAction(root.dataset.providersSaveUrl, {
                mode,
                provider: payloadProvider,
            });
            if (!parsed.response.ok) throw new Error(actionError(parsed));
            setProviderMessage('Proveedor guardado.', 'success');
            providerPanel.hidden = true;
            await refresh();
        } catch (error) {
            setProviderMessage(`No se pudo guardar el proveedor: ${error.message}`, 'error');
            setProviderPanelMessage(error.message, 'error');
        }
    };

    const deleteProvider = async (id, clearTombstonesForProvider) => {
        setProviderMessage('Eliminando proveedor…');
        try {
            const parsed = await postAction(root.dataset.providersDeleteUrl, { id, clear_tombstones: clearTombstonesForProvider });
            if (!parsed.response.ok) throw new Error(actionError(parsed));
            setProviderMessage('Proveedor eliminado; los cursos y lotes históricos se conservan.', 'success');
            await refresh();
            await refreshTombstones();
        } catch (error) {
            setProviderMessage(`No se pudo eliminar el proveedor: ${error.message}`, 'error');
        }
    };

    const renderProbeReport = (data) => {
        probeReport.replaceChildren();
        probeReport.hidden = false;
        const strategies = Array.isArray(data.strategies_evaluated) ? data.strategies_evaluated : [];
        const score = strategies.reduce((best, item) => Math.max(best, Number(item.score || 0)), 0);
        const verdict = document.createElement('p');
        verdict.textContent = `${data.compatible ? 'Compatible' : 'Compatibilidad no confirmada'} · puntuación ${score}/100`;
        probeReport.append(verdict);
        const existingProvider = data.existing_provider_match;
        if (
            existingProvider
            && typeof existingProvider.id === 'string'
            && typeof existingProvider.name === 'string'
        ) {
            const notice = document.createElement('p');
            notice.className = 'dexingest-probe-notice dexingest-probe-notice-existing';
            notice.textContent = `Este dominio ya cuenta con el proveedor configurado ${existingProvider.name} (${existingProvider.id}).`;
            if (Array.isArray(existingProvider.drivers) && existingProvider.drivers.length) {
                notice.textContent += ` Drivers: ${existingProvider.drivers.join(', ')}.`;
            }
            probeReport.append(notice);
        }
        if (data.waf?.waf_detected === true) {
            const waf = document.createElement('p');
            waf.className = 'dexingest-probe-notice dexingest-probe-notice-waf';
            waf.textContent = `Señales WAF detectadas: ${(data.waf.waf_signals || []).join(', ') || 'sí'}`;
            probeReport.append(waf);
        } else if (Array.isArray(data.cdn_detected) && data.cdn_detected.length > 0) {
            const cdn = document.createElement('p');
            cdn.className = 'dexingest-probe-notice dexingest-probe-notice-cdn';
            cdn.textContent = `CDN detectado (sin bloqueo): ${data.cdn_detected.join(', ')}`;
            probeReport.append(cdn);
        }
        const diagnosticReasons = {
            ok: 'Diagnóstico correcto: se detectó una configuración compatible.',
            already_covered_by_provider: 'El dominio ya está cubierto por un proveedor configurado.',
            waf_or_bot_challenge: 'Se detectó un bloqueo WAF o un desafío anti-bot.',
            auth_wall_detected: 'La página requiere autenticación.',
            external_catalog_links: 'El catálogo de cursos está enlazado desde un dominio externo.',
            spa_api_only: 'La página depende de una aplicación SPA o de una API.',
            no_course_links_found: 'No se encontraron enlaces a cursos.',
            insufficient_course_metadata: 'Los cursos detectados no tienen metadatos suficientes.',
            http_not_found: 'La URL respondió como no encontrada (HTTP 404).',
            network_or_tls_error: 'Se produjo un error de red o de conexión TLS.',
        };
        if (typeof data.diagnostic_reason === 'string') {
            const diagnostic = document.createElement('p');
            diagnostic.textContent = diagnosticReasons[data.diagnostic_reason]
                || `Diagnóstico: ${data.diagnostic_reason}`;
            probeReport.append(diagnostic);
        }
        const finiteCount = (value, fallback = 0) => {
            const parsed = Number(value);
            return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
        };
        const validSamples = finiteCount(data.valid_samples, finiteCount(data.sample_count));
        const attemptedSamples = finiteCount(
            data.attempted_samples,
            strategies.reduce((total, item) => total + finiteCount(item.attempted_samples, finiteCount(item.sample_count)), 0)
        );
        const summary = document.createElement('p');
        summary.textContent = `Muestras válidas: ${formatNumber(validSamples)} / ${formatNumber(attemptedSamples)} · Solicitudes empleadas: ${formatNumber(finiteCount(data.requests_used))}`;
        probeReport.append(summary);
        const strategyList = document.createElement('ul');
        strategies.forEach((strategy) => {
            const item = document.createElement('li');
            item.textContent = `${strategy.transport || 'httpx'} / ${strategy.parser || '—'}: ${Number(strategy.score || 0)}/100 (${formatNumber(strategy.sample_count)} muestras)`;
            strategyList.append(item);
        });
        if (strategies.length) probeReport.append(strategyList);
        const samples = Array.isArray(data.sample_courses)
            ? data.sample_courses.filter((sample) => sample && typeof sample === 'object').slice(0, 5)
            : [];
        if (samples.length) {
            const heading = document.createElement('p');
            heading.textContent = 'Cursos de muestra detectados:';
            const list = document.createElement('ul');
            samples.forEach((sample) => {
                const item = document.createElement('li');
                const title = document.createElement('strong');
                title.textContent = sample.name || 'Curso';
                item.append(title);
                const fields = [
                    ['Categoría', sample.category || 'Pendiente_Categoria'],
                    ['Idioma', sample.in_language || '—'],
                    ['Nivel', sample.educational_level || '—'],
                    ['Duración', sample.time_required || '—'],
                ];
                fields.forEach(([label, value]) => {
                    const field = document.createElement('span');
                    field.textContent = ` · ${label}: ${value}`;
                    if (label === 'Categoría' && value === 'Pendiente_Categoria') {
                        field.className = 'dexingest-probe-pending-category';
                    }
                    item.append(field);
                });
                if (sample.description) {
                    const description = document.createElement('p');
                    description.textContent = String(sample.description).slice(0, 240);
                    item.append(description);
                }
                if (sample.canonical_url || sample.url) {
                    const link = document.createElement('p');
                    link.textContent = sample.canonical_url || sample.url;
                    item.append(link);
                }
                list.append(item);
            });
            probeReport.append(heading, list);
        }
        const suggestedStrategies = data.suggested_provider?.strategies;
        const recipe = Array.isArray(suggestedStrategies) && suggestedStrategies.length
            ? suggestedStrategies
            : strategies;
        if (recipe.length) {
            const details = document.createElement('details');
            const summaryText = document.createElement('summary');
            summaryText.textContent = 'Ver receta técnica completa';
            const code = document.createElement('pre');
            code.textContent = JSON.stringify(recipe, null, 2);
            details.append(summaryText, code);
            probeReport.append(details);
        }
        if (
            data.waf?.waf_detected === true
            || data.datacenter_waf_sensitive === true
            || data.suggested_provider?.datacenter_waf_sensitive === true
        ) {
            const command = document.createElement('pre');
            const quote = (value) => `'${String(value).replace(/'/g, "'\\''")}'`;
            command.textContent = `uv run cdexer probe ${quote(
                document.getElementById('dexingest-provider-seed-url').value.trim()
            )} --format json --try-browser`;
            const localHint = document.createElement('p');
            localHint.textContent = 'Prueba este comando desde tu PC local; no uses cookies ni credenciales en el comando.';
            probeReport.append(localHint, command);
        }
        if (data.suggested_provider && typeof data.suggested_provider === 'object') {
            providerPanel.dataset.probeSuggestion = JSON.stringify(data.suggested_provider);
            useSuggestionButton.hidden = false;
        }
    };

    const renderReadyPreview = (data) => {
        readyPreview.replaceChildren();
        const heading = document.createElement('h3');
        heading.textContent = `Vista previa · ${data.filename || data.batch_id || 'Lote'}`;
        const summary = document.createElement('p');
        summary.textContent = `${data.provider || 'Subida manual'} · ${formatNumber(data.record_count)} registros · Nuevos: ${formatNumber(data.new_count)} · Existentes: ${formatNumber(data.existing_count)} · Pendientes de categoría: ${formatNumber(data.pending_category_count)}`;
        readyPreview.append(heading, summary);
        const languages = Array.isArray(data.languages) ? data.languages : [];
        const languageSummary = document.createElement('p');
        languageSummary.textContent = languages.length
            ? `Idiomas: ${languages.map((entry) => `${entry.language} (${formatNumber(entry.count)})`).join(' · ')}`
            : 'Idiomas: sin datos.';
        readyPreview.append(languageSummary);
        const samples = Array.isArray(data.sample_courses)
            ? data.sample_courses.filter((sample) => sample && typeof sample === 'object')
            : [];
        if (samples.length) {
            const list = document.createElement('ul');
            samples.forEach((sample) => {
                const item = document.createElement('li');
                const title = document.createElement('strong');
                title.textContent = sample.name || 'Curso';
                item.append(title);
                const category = document.createElement('span');
                category.textContent = ` · Categoría: ${sample.category || 'Pendiente_Categoria'}`;
                if (!sample.category || sample.category === 'Pendiente_Categoria') {
                    category.className = 'dexingest-probe-pending-category';
                }
                item.append(category);
                const metadata = document.createElement('span');
                metadata.textContent = ` · Idioma: ${sample.in_language || '—'} · Nivel: ${sample.educational_level || '—'} · Duración: ${sample.time_required || '—'}`;
                item.append(metadata);
                if (sample.description) {
                    const description = document.createElement('p');
                    description.textContent = String(sample.description).slice(0, 240);
                    item.append(description);
                }
                list.append(item);
            });
            readyPreview.append(list);
        }
        readyPreview.hidden = false;
    };

    const previewReadyBatch = async (batch) => {
        readyPreview.hidden = false;
        readyPreview.textContent = 'Cargando vista previa…';
        try {
            const url = new URL(root.dataset.readyPreviewUrl, window.location.origin);
            url.searchParams.set('batch', batch.batch_id);
            const { response, data } = await readResponse(await fetch(url, {
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                signal: AbortSignal.timeout(45000),
            }));
            if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
            renderReadyPreview(data);
        } catch (error) {
            readyPreview.textContent = `No se pudo previsualizar el lote: ${error.message}`;
        }
    };

    const quarantineReadyBatch = async (batch) => {
        if (!window.confirm(`¿Enviar "${batch.file || 'lote'}" a cuarentena? El archivo se conservará y no se importará.`)) {
            return;
        }
        try {
            const parsed = await postAction(root.dataset.readyQuarantineUrl, {
                batch: batch.batch_id,
            });
            if (!parsed.response.ok) throw new Error(actionError(parsed));
            readyPreview.hidden = true;
            readyPreview.replaceChildren();
            setServerMessage('El lote se movió a cuarentena; se conserva para revisión.', 'success');
            await refresh();
        } catch (error) {
            setServerMessage(`No se pudo poner el lote en cuarentena: ${error.message}`, 'error');
        }
    };

    const renderReadyBatches = (state) => {
        readyList.replaceChildren();
        const batches = Array.isArray(state.ready_batches?.items)
            ? state.ready_batches.items
            : [];
        batches.forEach((batch) => {
            const item = document.createElement('li');
            const label = document.createElement('span');
            label.textContent = `${batch.file || 'Lote'} · ${batch.provider || 'Subida manual'} · ${formatNumber(batch.record_count)} registros`;
            const preview = document.createElement('button');
            preview.className = 'button';
            preview.type = 'button';
            preview.textContent = 'Previsualizar';
            preview.disabled = acquisitionActive;
            preview.addEventListener('click', () => previewReadyBatch(batch));
            const discard = document.createElement('button');
            discard.className = 'button';
            discard.type = 'button';
            discard.textContent = 'Enviar a cuarentena';
            discard.disabled = acquisitionActive || !csrf;
            discard.addEventListener('click', () => quarantineReadyBatch(batch));
            item.append(label, preview, discard);
            readyList.append(item);
        });
    };

    const updateControls = (state) => {
        const providers = renderProviderCatalog(state);
        const activeJobs = Array.isArray(state.active_jobs)
            ? state.active_jobs
            : (isActive(state.active_job) ? [state.active_job] : []);
        acquisitionActive = activeJobs.length > 0;
        renderProviderRegistry(state);
        renderReadyBatches(state);
        renderQuarantine(state);
        providerSelect.disabled = acquisitionActive || providers.length === 0;
        scrapeButton.disabled = acquisitionActive || providers.length === 0 || !csrf;
        readyBatchCount = Number(state.ready_batches?.count || 0);
        runReadyButton.hidden = readyBatchCount < 1;
        runReadyButton.textContent = `Ingerir lotes listos (${readyBatchCount})`;
        runReadyButton.disabled = acquisitionActive || !csrf;
        readyBox.hidden = false;
        readyMessage.textContent = readyBatchCount > 0
            ? 'Hay lotes listos pendientes de ingesta.'
            : 'No hay lotes pendientes en la bandeja de revisión.';
        submit.disabled = !input.files[0] || acquisitionActive;
    };

    const refresh = async (jobId = '') => {
        const state = await requestStatus(jobId);
        if (!Array.isArray(state.recent)) {
            throw new Error('Respuesta de estado incompleta.');
        }
        renderHistory(state.recent);
        updateControls(state);
        let job = state.job;
        const activeJob = state.active_job;
        if (
            !isActive(job)
            && isActive(activeJob)
            && (!job || activeJob.job_id !== job.job_id)
        ) {
            job = activeJob;
            requestedJobId = '';
        }
        if (!job) {
            progressSection.hidden = true;
            activeJobId = null;
            return false;
        }
        progressSection.hidden = !isActive(job) && job.status !== 'done';
        activeJobId = isActive(job) ? job.job_id : null;
        const progress = job.progress || {};
        const current = Number(progress.processed || 0);
        const total = Number(progress.total || 0);
        const typeLabel = job.type === 'scrape'
            ? 'Extracción en servidor'
            : job.type === 'ingest_uploaded_batch'
                ? 'Validación e ingesta'
                : 'Ingesta';
        const providerLabel = progress.current_provider
            ? ` · ${progress.current_provider}`
            : '';
        progressSummary.textContent = `${typeLabel} · ${job.status}${progress.phase ? ` · ${progress.phase}` : ''} · ${formatNumber(current)}${total ? ` / ${formatNumber(total)}` : ''}${providerLabel}`;
        const hasIngestCounts = job.counts && (
            'created' in job.counts
            || 'updated' in job.counts
            || 'unchanged' in job.counts
            || 'errors' in job.counts
            || 'tombstoned_skipped' in job.counts
        );
        progressDetail.textContent = [
            hasIngestCounts ? countSummary(job.counts) : '',
            job.error || '',
        ].filter(Boolean).join(' · ');
        if (job.status === 'done' && ['ingest', 'ingest_uploaded_batch'].includes(job.type)
            && job.job_id !== lastTombstoneJob) {
            lastTombstoneJob = job.job_id;
            await refreshTombstones();
        }
        progressBar.hidden = !(total > 0);
        if (total > 0) {
            progressBar.max = total;
            progressBar.value = Math.min(current, total);
        }
        return isActive(job);
    };

    const startPolling = (jobId = '') => {
        if (jobId) requestedJobId = jobId;
        if (pollingPromise) return pollingPromise;
        pollingPromise = (async () => {
            try {
                let running = true;
                while (running) {
                    const queryJobId = requestedJobId || activeJobId || '';
                    running = await refresh(queryJobId);
                    if (!running && requestedJobId && requestedJobId !== queryJobId) {
                        running = true;
                    }
                    if (running) {
                        await new Promise((resolve) => window.setTimeout(resolve, 2500));
                    }
                }
            } catch (error) {
                progressSection.hidden = false;
                progressSummary.textContent = 'No se pudo consultar la ingesta.';
                progressDetail.textContent = error.message;
                renderHistoryError(error.message);
                setMessage(`Error al consultar las ingestas: ${error.message}`, 'error');
            }
        })();
        return pollingPromise.finally(() => {
            pollingPromise = null;
        });
    };

    const actionError = (parsed) => {
        const error = parsed.data.error || `HTTP ${parsed.response.status}`;
        if (error === 'acquisition_job_active') {
            return `Ya hay un trabajo activo${parsed.data.job_id ? ` (${parsed.data.job_id})` : ''}.`;
        }
        if (error === 'provider_manual_only') {
            return 'Este proveedor requiere extracción local y subida manual.';
        }
        if (error === 'no_ready_batches') {
            return 'No hay lotes listos para ingerir.';
        }
        if (error === 'browser_busy_active_scrape') {
            return 'Hay una extracción activa; el autodiagnóstico con navegador debe esperar.';
        }
        if (error === 'ingest_job_active') {
            return 'Hay una ingesta activa; espera a que termine antes de mover el lote.';
        }
        return error;
    };

    const enqueueAction = async (button, url, payload, successMessage) => {
        button.disabled = true;
        setServerMessage('Enviando solicitud…');
        try {
            const parsed = await postAction(url, payload);
            if (parsed.response.status !== 202 || !parsed.response.ok) {
                throw new Error(actionError(parsed));
            }
            if (!/^[a-f0-9]{32}$/.test(parsed.data.job_id || '')) {
                throw new Error('El servidor no confirmó el trabajo.');
            }
            setServerMessage(successMessage, 'success');
            await startPolling(parsed.data.job_id);
        } catch (error) {
            setServerMessage(`No se pudo iniciar el trabajo: ${error.message}`, 'error');
        } finally {
            button.disabled = acquisitionActive || !csrf || (
                button === scrapeButton && providerSelect.options.length < 2
            ) || (
                button === runReadyButton && readyBatchCount < 1
            );
        }
    };

    scrapeButton.addEventListener('click', () => {
        const provider = providerSelect.value;
        if (!provider) {
            setServerMessage('No hay proveedores disponibles para extracción.', 'error');
            return;
        }
        const limit = Number(pilotLimit.value);
        const stage = stageOnly.checked || limit > 0;
        if (limit > 0) stageOnly.checked = true;
        scrapeButton.textContent = stage
            ? 'Extraer y revisar'
            : 'Extraer e ingerir';
        const payload = {
            provider,
            stage_only: stage,
        };
        if (limit > 0) payload.limit = limit;
        enqueueAction(
            scrapeButton,
            root.dataset.scrapeUrl,
            payload,
            stage
                ? 'Extracción aceptada; el lote quedará en la bandeja de revisión.'
                : 'Extracción aceptada; se iniciará la ingesta automáticamente.'
        );
    });

    pilotLimit.addEventListener('change', () => {
        if (Number(pilotLimit.value) > 0) stageOnly.checked = true;
        scrapeButton.textContent = stageOnly.checked
            ? 'Extraer y revisar'
            : 'Extraer e ingerir';
    });
    stageOnly.addEventListener('change', () => {
        scrapeButton.textContent = stageOnly.checked
            ? 'Extraer y revisar'
            : 'Extraer e ingerir';
    });

    runReadyButton.addEventListener('click', () => enqueueAction(
        runReadyButton,
        root.dataset.runReadyUrl,
        {},
        'La ingesta de los lotes listos ha sido aceptada.'
    ));

    initializeSectionToggle(
        historyToggle,
        historyContent,
        'dexingest-history-collapsed'
    );
    initializeSectionToggle(
        providerToggle,
        providerContent,
        'dexingest-provider-collapsed'
    );
    initializeSectionToggle(tombstonesToggle, tombstonesContent, 'dexingest-tombstones-collapsed');
    tombstonesFilter.addEventListener('submit', (event) => {
        event.preventDefault();
        tombstonesFilters = { q: tombstonesQuery.value.trim(), provider: tombstonesProvider.value.trim() };
        tombstonesPage = 1;
        refreshTombstones();
    });
    document.getElementById('dexingest-tombstones-reset').addEventListener('click', () => {
        tombstonesQuery.value = '';
        tombstonesProvider.value = '';
        tombstonesFilters = { q: '', provider: '' };
        tombstonesPage = 1;
        refreshTombstones();
    });
    document.getElementById('dexingest-tombstones-clear-all').addEventListener('click', () => clearTombstones(
        { all: true }, '¿Borrar TODAS las lápidas, independientemente de los filtros?'
    ));
    historyPageSize.addEventListener('change', () => {
        historyPage = 1;
        writePreference('dexingest-history-page-size', historyPageSize.value);
        renderHistory(recentHistoryRows);
    });
    providerPageSize.addEventListener('change', () => {
        providerPage = 1;
        writePreference('dexingest-provider-page-size', providerPageSize.value);
        renderProviderRegistry({ providers_registry: registeredProviders });
    });

    providerAddButton.addEventListener('click', () => {
        setSectionExpanded(
            providerToggle,
            providerContent,
            'dexingest-provider-collapsed',
            true
        );
        openProviderPanel('create');
    });

    document.getElementById('dexingest-provider-cancel').addEventListener('click', () => {
        providerPanel.hidden = true;
        setProviderPanelMessage('');
    });

    document.getElementById('dexingest-provider-save').addEventListener('click', async () => {
        if (!providerIdInput.value.trim() || !providerNameInput.value.trim()
            || !providerBaseUrlInput.value.trim() || !providerHostsInput.value.trim()) {
            setProviderPanelMessage('Completa ID, nombre, URL base y dominios permitidos.', 'error');
            return;
        }
        try {
            const provider = collectProvider();
            await saveProvider(providerPanel.dataset.mode || 'create', provider);
        } catch (error) {
            setProviderPanelMessage(error.message, 'error');
        }
    });

    document.getElementById('dexingest-provider-probe').addEventListener('click', async (event) => {
        const button = event.currentTarget;
        const seedUrl = document.getElementById('dexingest-provider-seed-url').value.trim();
        if (!/^https:\/\//i.test(seedUrl)) {
            setProbeMessage('Introduce una URL semilla HTTPS.', 'error');
            return;
        }
        button.disabled = true;
        probeReport.replaceChildren();
        probeReport.hidden = true;
        useSuggestionButton.hidden = true;
        setProbeMessage('Probando compatibilidad…');
        try {
            const parsed = await postAction(root.dataset.providersProbeUrl, {
                seed_url: seedUrl,
                id: providerIdInput.value.trim() || undefined,
                name: providerNameInput.value.trim() || undefined,
                try_browser: document.getElementById('dexingest-provider-try-browser').checked,
            }, 45000);
            if (!parsed.response.ok) throw new Error(actionError(parsed));
            renderProbeReport(parsed.data);
            setProbeMessage('Autodiagnóstico completado.', 'success');
        } catch (error) {
            setProbeMessage(`No se pudo completar el autodiagnóstico: ${error.message}`, 'error');
        } finally {
            button.disabled = acquisitionActive || !csrf;
        }
    });

    useSuggestionButton.addEventListener('click', () => {
        let suggestion;
        try {
            suggestion = JSON.parse(providerPanel.dataset.probeSuggestion || '');
        } catch {
            setProbeMessage('La sugerencia recibida no es válida.', 'error');
            return;
        }
        let originalStrategies = [];
        try {
            originalStrategies = JSON.parse(providerPanel.dataset.originalStrategies || '[]');
        } catch {
            originalStrategies = [];
        }
        if (
            providerPanel.dataset.mode === 'edit'
            && originalStrategies.length > 0
            && Array.isArray(suggestion.strategies)
            && suggestion.strategies.length > 0
            && !window.confirm(
                'La configuración sugerida reemplazará las estrategias actuales del proveedor. ¿Deseas continuar?'
            )
        ) {
            return;
        }
        if (!providerIdInput.readOnly && suggestion.id) providerIdInput.value = suggestion.id;
        if (suggestion.name) providerNameInput.value = suggestion.name;
        if (suggestion.base_url) {
            providerBaseUrlInput.value = suggestion.base_url;
            document.getElementById('dexingest-provider-seed-url').value = suggestion.base_url;
        }
        if (Array.isArray(suggestion.allowed_hosts)) {
            providerHostsInput.value = suggestion.allowed_hosts.join('\n');
        }
        if (suggestion.default_language) {
            providerLanguageInput.value = String(suggestion.default_language).toLowerCase();
        }
        if (suggestion.default_access_type) {
            ensureSelectOption(providerAccessTypeInput, suggestion.default_access_type);
            providerAccessTypeInput.value = suggestion.default_access_type;
        }
        if (suggestion.access_type_mode) providerAccessModeInput.value = suggestion.access_type_mode;
        if (Number.isInteger(suggestion.recommended_limit)) {
            providerLimitInput.value = String(suggestion.recommended_limit);
        }
        if (typeof suggestion.datacenter_waf_sensitive === 'boolean') {
            providerWafInput.checked = suggestion.datacenter_waf_sensitive;
        }
        if (typeof suggestion.requires_browser === 'boolean') {
            providerBrowserInput.checked = suggestion.requires_browser;
        }
        if (Array.isArray(suggestion.strategies) && suggestion.strategies.length) {
            providerStrategiesInput.value = JSON.stringify(suggestion.strategies, null, 2);
            syncGuidedFromJson();
        }
        setProviderPanelMessage('Configuración sugerida cargada; revísala antes de guardar.', 'success');
    });

    [
        providerDriverInput,
        providerTransportInput,
        providerIncludeInput,
        providerExcludeInput,
    ].forEach((control) => control.addEventListener('change', syncGuidedFields));
    providerStrategiesInput.addEventListener('input', syncGuidedFromJson);

    const updateSelection = () => {
        const file = input.files[0];
        fileName.textContent = file
            ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MiB)`
            : 'Ningún archivo seleccionado.';
        submit.disabled = !file || acquisitionActive;
    };

    const selectedFile = (file) => {
        if (!file) return;
        const transfer = new DataTransfer();
        transfer.items.add(file);
        input.files = transfer.files;
        updateSelection();
    };

    input.addEventListener('change', updateSelection);

    ['dragenter', 'dragover'].forEach((eventName) => drop.addEventListener(eventName, (event) => {
        event.preventDefault();
        drop.classList.add('is-dragging');
    }));
    ['dragleave', 'drop'].forEach((eventName) => drop.addEventListener(eventName, (event) => {
        event.preventDefault();
        drop.classList.remove('is-dragging');
    }));
    drop.addEventListener('drop', (event) => selectedFile(event.dataTransfer.files[0]));

    submit.addEventListener('click', async () => {
        const source = input.files[0];
        if (!source) {
            setMessage('Selecciona un archivo.', 'error');
            return;
        }
        if (source.size < 1 || source.size > maxUncompressed) {
            setMessage('El lote debe ocupar entre 1 byte y 256 MiB sin comprimir.', 'error');
            return;
        }
        submit.disabled = true;
        setMessage('Preparando el lote…');
        let file = source;
        try {
            if (
                /\.(jsonl|jsonld)$/i.test(source.name)
                && typeof CompressionStream === 'function'
            ) {
                const compressed = await new Response(
                    source.stream().pipeThrough(new CompressionStream('gzip'))
                ).blob();
                file = new File([compressed], `${source.name}.gz`, { type: 'application/gzip' });
            }
            if (file.size < 1 || file.size > maxUpload) {
                throw new Error('El archivo supera el límite de 64 MiB comprimido.');
            }
            const body = new FormData();
            body.append('file', file, file.name);
            body.append('stage_only', uploadStageOnly.checked ? '1' : '0');
            let parsed;
            setUploading(true);
            try {
                parsed = await postWithCsrf(root.dataset.uploadUrl, () => {
                    body.set('csrf', csrf);
                    return {
                        method: 'POST',
                        body,
                        credentials: 'same-origin',
                        headers: {
                            'Accept': 'application/json',
                            'X-Csrf-Token': csrf,
                            'X-Requested-With': 'XMLHttpRequest',
                        },
                    };
                });
            } finally {
                setUploading(false);
            }
            if (!parsed.response.ok || parsed.response.status !== 202) {
                throw new Error(parsed.data.error || `HTTP ${parsed.response.status}`);
            }
            const accepted = parsed.data;
            if (!/^[a-f0-9]{32}$/.test(accepted.job_id || '')) {
                throw new Error('El servidor no confirmó el trabajo.');
            }
            activeJobId = accepted.job_id;
            setMessage(
                uploadStageOnly.checked
                    ? 'Lote aceptado; se validará y quedará en la bandeja de revisión.'
                    : 'Lote aceptado; comienza la validación e ingesta asíncrona.',
                'success'
            );
            await startPolling(activeJobId);
        } catch (error) {
            setMessage(error.message, 'error');
        } finally {
            setUploading(false);
            submit.disabled = !input.files[0] || acquisitionActive;
        }
    });

    refreshCsrfToken().then(() => {
        scrapeButton.disabled = acquisitionActive || providerSelect.options.length < 2;
        runReadyButton.disabled = acquisitionActive || readyBatchCount < 1;
        providerAddButton.disabled = acquisitionActive;
    }).catch((error) => setServerMessage(error.message, 'error'));

    refreshTombstones();
    startPolling();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
    init();
}
