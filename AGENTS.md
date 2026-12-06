# DexIngest contributor rules

- Keep the module independent of DexGrid and Runner implementation code; communicate through the configured Unix-domain socket only.
- Keep production paths out of PHP, templates, JavaScript, and fixtures. Resolve `incoming_dir`, `socket_path`, and `seed_manifest_path` from Omeka config, then environment variables, then neutral defaults.
- The packaged provider seed is a four-provider bootstrap fallback, not an alternative live registry.
- Preserve `global_admin`/`site_admin` authorization, POST CSRF with its fixed 7,200-second lifetime, the fixed 64 MiB compressed and 256 MiB expanded limits, the extension allowlist, canonical-path checks, and anti-symlink protection.
- Keep upload processing asynchronous. Remove a staged upload unless Runner confirms HTTP 202; do not add direct catalog database writes.
- Keep provider downloads authenticated and based on Runner's current status response. Reject sensitive provider fields and URL credentials; escape external values when rendering.
- Never add credentials, production configuration, private host details, catalog exports, or runtime artifacts to source, fixtures, logs, or commits.
- Validate PHP/PHTML syntax and exercise factory precedence and security boundaries with offline tests before submitting changes.
