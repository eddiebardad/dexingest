# Registro de cambios — DexIngest

Módulo administrativo de Omeka S (`v1.1.0`, MIT) para carga validada de lotes JSON-LD/JSONL, supervisión de cola de ingesta y gestión de lápidas (*tombstones*).

## Hitos consolidados (diciembre de 2026)

### 2026-12-06 a 2026-12-13 — Ingesta administrativa y panel de lápidas (`34c527e`..`70638a1`)
- Lanzamiento público `v1.1.0` del módulo administrativo conectado al Runner (`34c527e`, `f377887`).
- Panel filtrable y paginado para consulta y limpieza controlada de lápidas con protección CSRF y precedencia de ruta `tombstones-clear` (`b32e3ec`, `1e517aa`, `c07502d`).
- Sincronización y unificación de historiales Git entre el VPS de producción y GitHub (`72b2cb9`, `70638a1`).

## Historial verificable de commits (main)

| Fecha | Commit | Cambio registrado |
|---|---|---|
| 2026-12-13 | `70638a1` | Unify GitHub and VPS DexIngest histories |
| 2026-12-10 | `72b2cb9` | Sync dexingest updates from Cursodex VPS |
| 2026-12-10 | `c07502d` | Add tombstone review and cleanup panel |
| 2026-12-07 | `1e517aa` | Match tombstones-clear before tombstones |
| 2026-12-06 | `b32e3ec` | Add tombstone management to admin UI |
| 2026-12-06 | `f377887` | Add DexIngest admin module |
| 2026-12-06 | `34c527e` | feat: initial public release of DexIngest v1.1.0 |
