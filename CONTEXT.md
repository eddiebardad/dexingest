# DexIngest context

## Inputs

- An authenticated Omeka S administrator (`global_admin` or `site_admin`).
- A session CSRF token for POST actions, valid for 7,200 seconds.
- A supported local batch file and configured incoming directory.
- Runner status and ingestion actions over the configured Unix-domain socket.
- `Config['dexingest']`, optional `DEXINGEST_*` environment settings, and the packaged four-provider seed as final fallback.

## Process

1. Apply server-side role and method checks; validate CSRF on POST.
2. Validate upload errors, extension, size, canonical incoming path, and symlink status.
3. Stage the file and ask Runner to accept it asynchronously; remove it unless HTTP 202 confirms acceptance.
4. Build provider views and downloads from the current Runner status. Use the seed only for the local extraction example's base-provider IDs.
5. Load Symfony YAML only when needed, first checking whether the class is already available.

## Outputs

- The admin page, status JSON, and provider-management responses.
- An accepted ingestion job and a staged batch owned by the configured service account.
- An authenticated YAML attachment representing Runner's current provider registry.

## Checks

- Lint all PHP/PHTML files.
- Test factory resolution from explicit config, environment fallback, and neutral defaults.
- Assert the packaged seed contains exactly the four base providers.
- Exercise ACL, CSRF, upload allowlist/size/path checks, 202 cleanup behavior, and provider-download headers without contacting external providers or enqueueing a production job.
- Scan repository content and Git history for production paths, host details, credentials, and runtime artifacts before publication.

## Tombstone panel

- Reads paginated/filterable tombstones and provider/domain summaries from Runner; successful ingest completion refreshes the view.
- Clears selected URLs, bounded URL lists, providers/domains, or all tombstones only after confirmation, ACL, POST and CSRF checks.
- Provider deletion can request tombstone cleanup only via an explicit unchecked-by-default option.
- Removing tombstones mutates Runner SQLite and may permit re-ingestion; do not describe it as a course delete or use it for diagnostics.
