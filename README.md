# DexIngest

DexIngest is an Omeka S admin module for authenticated, asynchronous course-batch ingestion and provider administration.

## Requirements

- Omeka S 4.x.
- PHP 8.2 or newer.
- The Omeka `Common` module with `symfony/yaml`, or the dependency installed through this package's Composer manifest.
- A Runner service exposing the documented ingestion protocol through a Unix-domain socket.

DexIngest does not write catalog records to MariaDB. It validates the administrative request, stages an accepted upload, and delegates ingestion to Runner. Socket requests use the HTTP `Host: localhost` header over the Unix-domain socket.

## Configuration

Set the `dexingest` key in Omeka's `config/local.config.php`:

```php
'dexingest' => [
    'incoming_dir' => '/var/lib/cursodex-ops/spool/dexingest/incoming',
    'socket_path' => '/var/lib/cursodex-ops/spool/dexgrid-ipc',
    'seed_manifest_path' => '/var/lib/cursodex-ops/extractor-ref/providers.yml',
],
```

Each setting can alternatively be supplied by `DEXINGEST_INCOMING_DIR`, `DEXINGEST_SOCKET_PATH`, or `DEXINGEST_SEED_MANIFEST`. The packaged `config/providers.seed.yml` is the fallback seed and contains only the four base providers; it is not the active provider registry. Configure paths to existing, service-owned resources and keep the incoming directory and socket inaccessible to untrusted users.

## Security contract

- Only `global_admin` and `site_admin` may use the admin controller. POST actions require session CSRF validation with a fixed 7,200-second lifetime.
- Accepted extensions are `.jsonl`, `.jsonl.gz`, `.jsonld`, and `.jsonld.gz`. The compressed request limit is fixed at 64 MiB; Runner enforces the 256 MiB expanded limit while streaming.
- The incoming directory must resolve to its configured canonical path and must not be a symlink. Uploads are removed if Runner does not accept them with HTTP 202.
- Keep authorization, CSRF, extension checks, symlink checks, and size limits in the server-side controller. UI validation is not a security boundary.
- Provider downloads are authenticated, generated from Runner's current status response, and reject sensitive fields/URL credentials.
- Do not put credentials, production configuration, logs, runtime data, or catalog exports in this repository.

## Development checks

Run `php -l` on all PHP/PHTML files and test the controller factory with both explicit configuration and environment-variable fallback. Verify the four-provider seed against the public base-provider manifest. For integration checks, use a test Omeka bootstrap and a mocked or isolated Runner socket; do not enqueue a production job.

## Tombstone review

The admin page includes a paginated, searchable tombstone view backed by Runner `GET /tombstones`. `POST /tombstones/clear` supports one canonical URL, a bounded URL list, provider, domain, or an explicitly confirmed clear-all operation. Provider deletion can optionally clear its tombstones; this is unchecked by default. Every mutation remains behind the existing admin ACL and CSRF controls and delegates through the authorized Unix socket. Removing a tombstone changes Runner SQLite state and can permit a future re-ingest; inspect the exact selection and obtain authorization and a verified backup before using it. The panel never deletes or republishes Omeka courses.

## Release Snapshot (2026-12-28)

- **Version & capabilities:** `v1.1.0` (MIT). Administrative batch upload (`.jsonld`, `.jsonl`, `.jsonl.gz`), Runner queue monitoring, and paginated/filterable tombstone review and cleanup (`tombstones` / `tombstones-clear`) with role and CSRF enforcement.
- **Changelog:** see [`CHANGELOG.md`](CHANGELOG.md) for verified commit history.
