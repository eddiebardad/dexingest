# DexIngest implementation instructions

- Keep DexIngest independent of DexGrid and Runner internals; use the configured Unix-domain socket and `Host: localhost`.
- Resolve the three operational paths from `Config['dexingest']`, then their `DEXINGEST_*` environment fallbacks, then neutral defaults. Never hardcode production paths.
- The bundled seed is only a four-provider fallback; the current registry comes from Runner.
- Preserve the allowed admin roles, POST CSRF lifetime of 7,200 seconds, 64 MiB compressed and 256 MiB expanded limits, allowed extensions, canonical incoming-path validation, and anti-symlink checks. These controls are not configurable.
- Keep uploads asynchronous and remove staged files when Runner does not return an accepted 202 response. Do not write to the catalog database from this module.
- Provider downloads must use the authenticated Runner status response, reject sensitive provider data, and set safe download headers.
- Do not commit credentials, production configuration, private host details, catalog data, or runtime artifacts. Keep security rules inline here; `CONTEXT.md` is descriptive, not an authorization layer.
