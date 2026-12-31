# Estado técnico — revisión del 31/12/2026

## Consolidación documental P0 — 31/12/2026

Base exclusiva: `feature/portal-base`, `1070cfa5c3b98e4c7d9638ca089ff826abe283c3`. Se restaura el registro original H01–H19, se preservan los 14 hallazgos consolidados bajo REV-01–REV-14 y se incorporan AUTH-01–AUTH-23, correspondencia a A01–A18/N01–N25 y comprobaciones G01–G43/X01–X07, y C01–C06. Ver [contrato](contrato-autorizacion-portal.md) y [plan](plan-pruebas-autorizacion.md#11-inventario-trazabilidad-y-límites-p0). D01–D22 se conservan; no se aprueba ninguna decisión ni se inicia P1.

43 escenarios identificados A/N, 43 comprobaciones generales G y 7 vectores X: con solapamientos, no se suman como pruebas únicas. Cero escenarios de autorización/RLS ejecutados, cero pruebas de aplicación en esta etapa, cero SQL ejecutado o acceso a Supabase. Verificación documental únicamente. Los registros de pruebas históricas SSR/CI siguientes son evidencia de su propia etapa, no aprobación de autorización. Los seis bloques SQL ilustrativos quedan intactos. No modificar main ni desplegar.

## Revisión técnica de autorización — 31/12/2026 (histórica, anterior a la consolidación P0)

**Base:** `feature/portal-base`, `aec2f6eecabe2265c08c3928034c6ecaa0f71ad0`, árbol `3d68578dd670a443176e1b567ce22c8e63eb16dc`. [CI de la base 52892186077](https://github.com/aj966126-bot/cesicake-portal-colaborador/actions/runs/52892186077): éxito. La instantánea de 49 archivos se comparó con el árbol remoto. Esta revisión modifica exclusivamente Markdown y no sustituye ni reabre la implementación de autenticación o la actualización de dependencias.

**Estado real:** SSR verifica usuario y comprueba perfil propio activo y flags; tanto el middleware/tránsito como el guard del layout mantienen denegadas las rutas privadas por ausencia de autorización laboral/portal. Diez páginas operativas conservan prototipos locales. No hay RLS, grants, RPC, almacenamiento privado ni tablas portal implementados o probados en esta revisión. La autenticación anterior se probó con un doble HTTP local, no contra producción.

**Entregable principal:** [contrato técnico propuesto](contrato-autorizacion-portal.md), con los entonces denominados H01–H14 (ahora REV-01–REV-14), gate identidad/perfil/expediente/vínculo/rol vigente, estados y revocación, cinco controles separados, concesiones auditadas, regla y electorado congelados, voto único y autoridad/delegación vigente, prohibición de autoaprobación, concurrencia, ACL, proyecciones y RLS/Storage, y plan P0–P8. Se armonizan matrices, modelo de aprobaciones, esquema/diccionario, pruebas y pendientes D01–D22, y plan de integración/README. El modelo físico de identidad/versionado del vínculo se propone para evitar resurrección de accesos tras revincular; requiere diseño y aprobación antes de DDL. Se mantienen los seis fragmentos SQL previos sin modificación, marcados como ilustrativos y no ejecutables como migración final.

**Validaciones de esta etapa:** comprobación estática de enlaces relativos, tablas Markdown, correspondencia de inventario de 17 tablas propuestas y catálogo de 17 permisos, casos A01–A18 y N01–N25 (43 escenarios identificados de aceptación escritos, no ejecutados), decisiones D01–D22, entonces H01–H14 (ahora REV-01–REV-14) y P0–P8; comparación byte a byte de los seis bloques SQL contra base, diff sin errores de whitespace, código/manifest/lockfile intactos. No se repiten npm audit, TypeScript, lint, build ni smoke de autenticación en este cambio exclusivamente documental; no se ejecuta SQL, se consulta Supabase ni se realizan pruebas funcionales de autorización. Se omite CI automática para este commit documental (sin modificar workflows); su estado no equivale a una certificación de RLS o seguridad.

**Bloqueos:** resolver D01/D12/D14/D17/D18/D21 antes de habilitar acceso; D02–D11/D20 antes de implementar aprobación aplicable; D13/D15/D19 para datos sensibles/Storage y módulos diferidos, D16 para supervisión/estructura, D22 para gobernanza del repositorio. Las decisiones de negocio no aprobadas permanecen pendientes; no se crea ningún permiso real ni se utiliza personal real. No habilitar demo como fallback. No abrir rutas privadas hasta que cada caso de uso tenga servidor, RLS y pruebas negativas aprobadas. No se modifica Gestión, Supabase, main ni se despliega. El portal no está listo para producción.

Los apartados posteriores de esta página son históricos (30/12/2026 y revisiones previas); sus descripciones de estados anteriores no sustituyen el diagnóstico actual.

## Implementación de autenticación SSR — 30/12/2026

**Rama y base real:** `feature/portal-base`, `7b3f19b6098371e68f84bcc1ec1109cf590552bf`. [CI base 52845414855](https://github.com/aj966126-bot/cesicake-portal-colaborador/actions/runs/52845414855) concluida correctamente. Se reconstruyó una copia exacta de los 38 blobs de la rama, comparados uno a uno con sus SHA; árbol `dc85db3904290f7b9d7922895119a78601eb9fd0` y estado limpio antes de modificar. No se modifica Gestión, el proyecto Supabase, configuración remota, usuarios, perfiles, Auth, RLS, Storage ni migraciones. No SQL, credenciales reales, empleados reales, merge o despliegue. No se repite auditoría ni modifica el manifiesto/lockfile.

### Diagnóstico y cambios

- La base solo mostraba login visual por código, sin submit, cookies SSR de renovación sin guard, dashboard y módulos accesibles sin autenticación. La documentación especifica perfiles existentes y el vínculo/autorización del portal aún propuestos, no aplicados.
- Según la instrucción de esta etapa se cambia el identificador de login a correo y contraseña; se mantiene el número de empleado como código laboral. Se documenta esa decisión en README, decisiones de arquitectura, D17 y plan de integración.
- `src/lib/auth/actions.ts`, `src/app/login/{page,login-form}.tsx`: inicio mediante `signInWithPassword` usando cliente SSR en una Server Action, validación HTML y servidor, estado de espera/botón deshabilitado, errores genéricos en español y destino fijo. Se elimina el enlace a dashboard no autorizado. `src/app/acceso/{page,logout-form}.tsx`: pantalla de estado con `signOut({ scope: "local" })`, error controlado y redirección. No revoca globalmente otras sesiones de Auth; en SDK 2.90.0, un error de revocación distinto de 401/403/404 puede conservar la sesión local, por ello no se muestra éxito y se permite reintentar.
- `src/lib/supabase/{config,cookie-options,client,server,middleware}.ts`, `src/middleware.ts`: configuración pública validada, servidor por petición, tokens en cookies SSR HttpOnly/SameSite=Lax/Secure en producción; middleware llama `getClaims` para renovar y propaga las cookies al servidor y navegador, sin aceptar cookies no verificadas como identidad. Todas las rutas operativas se reescriben internamente a `src/app/auth/continuar/route.ts`, que verifica identidad y responde con Location relativo (evita el cambio de 127.0.0.1 a localhost causado por la normalización de NextURL). Sin caché compartida. Se excluyen solo rutas de estáticos/imágenes de Next y favicon; no sufijos arbitrarios en rutas dinámicas.
- `src/lib/auth/session.ts` verifica identidad en servidor con `auth.getUser()` y añade guard independiente a `src/app/(privado)/layout.tsx`. Se trasladan las diez páginas operativas al grupo `(privado)` sin cambiar contenido ni URL. `src/lib/auth/profile.ts` consulta la fila de `public.profiles` por `id = user.id` con proyección mínima; deniega si es anónimo, falta perfil, hay error, rol desconocido, campos incompletos, perfil inactivo o flags pendientes. No escribe BD, no decide permisos por rol y no devuelve datos de perfil al cliente.
- **Decisión de seguridad:** todos los roles (admin, manager, collaborator, cashier, production) quedan sin entrada a módulos privados aunque la sesión y perfil sean válidos; no existe una fuente de autorización del portal aprobada y verificable. La ruta de estado no otorga permiso. Se conserva código demo y diseño; solo se ajustan mensaje y foco del login con identidad visual existente. No se habilita modo demo para eludir el bloqueo.
- `.env.example` contiene únicamente nombres públicos sin valores: `NEXT_PUBLIC_SUPABASE_URL` (HTTPS o HTTP de loopback) y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (clave publicable o anon heredada). Se elimina el placeholder de service role, innecesario para esta etapa; no usar claves privadas. La aplicación queda bloqueada si faltan o son inválidas. Definir variables antes del build en entorno autorizado.
- `scripts/test-auth-local.py`: smoke de integración que usa Next de producción local, SDK real y un doble HTTP de Auth/PostgREST en loopback, sin datos reales. No introduce dependencias npm; utiliza Python/Playwright/Chromium externos. Ejecutar únicamente en copia sin archivos de configuración real.

### Validación y limitaciones

Validación reproducida el 30/12/2026 con Node 22.24.0/npm 10.9.11 (instalados fuera del repositorio) y las versiones exactas del lockfile; instalación inicial `npm ci --no-audit --no-fund` con Node 24.24.0/npm 11.21.3, `npm ls --all` sin conflictos. Manifiesto y lockfile intactos (SHA blob 084845a10762c5035e5d0604d8ca71a69d083aeb y 4e63e065034097f8282a8200a21bca3971d4976f). El smoke final compila y ejecuta dos builds de producción local, sin configuración y con URL de loopback y fixtures sintéticos. No contacta al proyecto real.

| Comprobación | Resultado |
|---|---|
| TypeScript (`npm run typecheck`) | Correcto, exit 0 |
| ESLint (`npm run lint`) | Correcto, exit 0 |
| Build local Node 22 sin configuración y con doble HTTP | Ambos correctos, exit 0; rutas operativas y auth dinámicas |
| Configuración ausente y pública | Login público con botón bloqueado y mensaje; 8 casos de validación aislada de URL/clave (ausentes, HTTPS, HTTP loopback/no loopback, publicable, anon, privilegiadas) correctos |
| Rutas y redirecciones | 11 URL operativas (10 páginas, dos IDs dinámicos: normal y con sufijo de imagen) denegadas sin sesión, con sesión y tras logout; retorno al login sin sesión, cuenta autenticada al estado; mismo origen sin bucles, no-store |
| Formulario | Campos vacíos comprobados tanto en navegador como en servidor, correo desconocido y contraseña incorrecta con mismo error, botón en carga, un envío correcto al SDK |
| Gestión de sesión | Cookies HttpOnly, Secure y SameSite Lax; persistencia al recargar, renovación tras redirección, estado vencido/alterado con refresh revocado y retorno al login, aislamiento entre dos contextos; sin almacenamiento local de Auth |
| Perfil | Consulta por ID autenticado y columnas explícitas en el doble HTTP; cinco roles sin acceso, perfil inexistente/incompleto/desconocido/inactivo, onboarding/clave pendientes, HTTP 403 y cuenta anónima con estado controlado |
| Logout | Scope local verificado en doble HTTP, error controlado y reintento exitoso, eliminación de cookie y nueva denegación de rutas operativas |
| Responsive | Login renderizado en Chromium con 1440, 768 y 375 px, sin overflow horizontal; sin excepción pageerror en flujo de navegador |
| Secretos | Variables de ejemplo vacías; solo fixtures de pruebas no reales, sin archivos .env reales, sin uso de service role; no se devuelve el correo ni el perfil al cliente en pantalla de estado |
| Dependencias | Sin cambios ni auditoría nueva |
| CI | Workflow existente Portal CI sin cambios; consultar [ejecuciones de la rama](https://github.com/aj966126-bot/cesicake-portal-colaborador/actions?query=branch%3Afeature%2Fportal-base) una vez actualizado el ref. |

Advertencias no bloqueantes: Node imprime el aviso experimental de proxy del entorno; webpack advierte sobre tamaño de cadenas de cache; en prueba negativa de refresh revocado, SDK 2.90.0 registra AuthApiError genérico del doble de pruebas, sin incluir contraseñas ni tokens. No se añaden logs de datos de Auth. Se corrigieron dos problemas del harness (selector del anunciador Next/espera de acción) y la normalización de origen observada durante redirección real; se reprodujo el smoke completo después del ajuste. El doble HTTP prueba la integración de aplicación/SDK, **no** valida que los permisos, RLS, configuración ni usuarios del Supabase de producción sean adecuados.

**Pendientes y puerta de salida:** autorizar un entorno aislado con cuentas sintéticas y confirmar configuración pública, contrato y permiso SELECT del propio `public.profiles` para el JWT, y comportamiento del Auth real (renovación, errores, logout, restricciones, aislamiento). Aprobar D01, D14, los aspectos restantes de D17 (correo/contraseña ya confirmado) y D18; revisar e implementar por separado el contrato de `portal_employees.profile_id`, `portal_access_status = enabled`, estado laboral elegible, `portal_is_active_user()`, grants/RLS y asignaciones explícitas. Solo entonces integrar evaluación de autorización y permisos de cada módulo, con revalidación en cada lectura/mutación y pruebas negativas/positivas. No se requiere una suscripción nueva. No confirmar aptitud productiva hasta validación autorizada; CI solo verifica compilación, lint y tipos.

## Actualización de seguridad de dependencias — 30/12/2026

**Alcance de esta etapa:** rama `feature/portal-base`, base `4b7d11a870d9a62476d40855be70e1e06b6cd163` verificada en GitHub; CI base [52841070697](https://github.com/aj966126-bot/cesicake-portal-colaborador/actions/runs/52841070697), concluida correctamente. Solo se actualizan `package.json`, se incorpora `package-lock.json` (no existía en la rama) y se añade esta evidencia. Se conserva como histórico la revisión documental anterior. No se modifica código, funcionalidad, diseño, arquitectura, workflow, Gestión, Supabase, Auth, Storage, RLS, datos o migraciones. No se despliega ni se fusiona.

### Auditoría reproducida y resolución

Se reconstruyó una copia de la base con blobs verificados por SHA. El manifiesto original se resolvió en un lock temporal mediante `npm install --package-lock-only --ignore-scripts`, y `npm audit --json` devolvió exit 1: **5 paquetes afectados (1 crítica, 2 altas, 2 bajas)**. La ausencia de lock versionado en la base impide garantizar que el árbol reconstruido sea idéntico al de una instalación histórica; sí reproduce los paquetes/severidades informados. Estos recuentos son entradas afectadas del informe npm, no necesariamente cinco avisos independientes.

| Dependencia | Anterior resuelta / manifiesto | Nueva resuelta / manifiesto | Nivel inicial | Origen / decisión |
|---|---|---|---|---|
| next | 15.5.9 | 15.5.31 | Crítica | Directa; se conserva Next 15. Corrige avisos propios sobre middleware, RSC y optimización de imágenes, entre otros; p. ej. [GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw), [GHSA-492v-c6pp-mqqv](https://github.com/advisories/GHSA-492v-c6pp-mqqv). |
| eslint | 9.25.0 | 9.39.5 | Baja | Directa; el hallazgo se propaga desde plugin-kit. |
| eslint-config-next | ^15.5.9 (15.5.31 resuelta) | 15.5.31 (15.5.31 resuelta) | — | Solo se fija el rango al parche ya resuelto y alineado con Next. |
| postcss | 8.4.31 | 8.5.23 | Alta | Transitiva de Next; override acotado exclusivamente a `next.postcss`. |
| sharp | 0.34.5 | 0.35.6 | Alta | Transitiva opcional de Next, se resuelve por su rango actualizado; sin dependencia directa/override adicional. |
| @eslint/plugin-kit | 0.2.8 | 0.4.1 | Baja | Transitiva de ESLint, resuelta por su nuevo rango; sin override. |

Prueba intermedia Node.js 22.24.0/npm 10.9.11: Next 15.5.31 + ESLint 9.39.5 reduce el audit a dos entradas (1 alta PostCSS + 1 moderada Next por PostCSS). Next todavía declara PostCSS exactamente 8.4.31; npm proponía cambiar a Next 16.5.3, lo cual se descarta por ser salto mayor e innecesario. El aviso [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) fija el primer parche libre del rango afectado (<=8.5.22) en 8.5.23; [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849) está corregido desde 8.5.18. Por tanto se seleccionó **8.5.23**, mínima versión que cubre los avisos iniciales, en vez del 8.5.35 del experimento anterior. `"overrides": {"next": {"postcss": "8.5.23"}}`. El override sustituye el pin exacto del proveedor, por lo que la compatibilidad se verifica mediante pruebas del proyecto, no se presume garantía upstream; reevaluar cuando Next integre el parche.

Se verificó metadata de npm: Next 15.5.31 admite React/React DOM ^19.0.0 y Node >=20 (entre otras versiones); ESLint 9.39.5 admite Node >=21.1.0 y su plugin-kit ^0.4.1; eslint-config-next 15.5.31 admite ESLint ^9.0.0 y TS >=3.3.1. Next declara Sharp ^0.34.3 || ^0.35.5; resolución fresca 0.35.6 (Node >=20.9.0), fuera de los rangos de [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w), [GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj) y [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c). Plugin-kit 0.4.1 queda fuera del rango <0.3.4 de [GHSA-xffm-g5w8-qvg7](https://github.com/advisories/GHSA-xffm-g5w8-qvg7). PostCSS 8.5.23 acepta Node >=14. Después de resolver se comprobó el árbol efectivo, no solo los rangos declarados.

React y React DOM siguen en 19.1.0, @supabase/ssr en 0.7.0, @supabase/supabase-js en 2.90.0; las versiones resueltas de todos los paquetes @supabase/*, TypeScript 5.8.3, iconos, tipos y demás dependencias directas no cambiaron frente a la resolución de base. El diff de las versiones resueltas se limita a Next/@next, ESLint/@eslint y Sharp/@img, más PostCSS; se agregan únicamente dos variantes opcionales de Sharp. Sin `npm audit fix --force`, sin eliminación de paquetes directos, sin cambios generales.

### Validación limpia final (Node 22.24.0 / npm 10.9.11)

Se generó y conserva package-lock.json v3 con integridades y resolved de registry.npmjs.org. npm ci instaló 326 paquetes; las 46 variantes opcionales de otras plataformas omitidas son esperadas. Se verificaron las versiones de todos los paquetes instalados contra el lockfile y los requisitos Node; cero desajustes. npm ls --all devolvió exit 0 sin conflictos; los hashes de package.json y package-lock.json se mantuvieron idénticos antes/después de la validación.

| Comprobación | Resultado |
|---|---|
| npm ci | 0 (correcta) |
| npm audit / npm audit --json | 0; cero vulnerabilidades (0 críticas, 0 altas, 0 moderadas, 0 bajas, 0 info), incluidas dependencias de desarrollo |
| npx tsc --noEmit | 0 (correcta) |
| npm run lint | 0 (correcta) |
| npm run build | 0 (correcta; 13/13 páginas estáticas generadas) |
| npm ls --all / versiones y engines frente a lock | 0; sin conflictos ni desajustes |
| Smoke Sharp y PostCSS | correcto: resize PNG 2x2 a 1x1 en memoria, Sharp 0.35.6/libvips 8.18.8; parseo CSS simple correcto |
| Smoke HTTP local | 11/11 rutas responden 200 en loopback; sin credenciales ni datos reales, sin despliegue |

Resultado: los cinco hallazgos reproducidos se resuelven, sin nuevas entradas en npm audit al momento de la consulta. Se mantienen npm y el workflow Portal CI sin cambios; la rama ejecutará únicamente npm install, typecheck, lint y build del workflow existente. Verificar el resultado del nuevo run en [GitHub Actions de la rama](https://github.com/aj966126-bot/cesicake-portal-colaborador/actions?query=branch%3Afeature%2Fportal-base) después del commit; esta evidencia local no equivale a aprobación futura de CI.

**Advertencias no bloqueantes:** el registro de npm marca ESLint 9.39.5 como deprecado/no soportado; no se introduce ESLint 10 porque eslint-config-next 15.5.31 declara soporte hasta ESLint 9. Revisar mantenimiento mayor y compatibilidad por separado. El aviso experimental EnvHttpProxyAgent de Node/entorno de prueba y el de rendimiento de cache webpack no impidieron comprobaciones. Cero vulnerabilidades conocidas en el audit no significa cero riesgo; mantener auditoría periódica y revisar el override. No quedan hallazgos npm de esta etapa pendientes al momento de la prueba. No se validaron RLS, Auth, CRUD persistente ni regresión visual integral, fuera de alcance; no se declara apto para producción. Las decisiones y defectos visuales descritos en la revisión anterior siguen pendientes.

## Alcance de la revisión anterior (histórico)

Repositorio aj966126-bot/cesicake-portal-colaborador, rama feature/portal-base. Base inspeccionada 8f5575f5719d9b4b70e6c179434fa2ecb83bbcb6 (padre 91162dca180788f622d58e8a29044ee9d543a646). Cambios previstos exclusivamente README/docs. No se modifica código, workflow, dependencias, datos, Supabase, Storage, Vercel, Gestión ni main. El portal sigue en modo demostración; no se declara apto para operar.

GitHub devuelve visibilidad **public**; revisar si es intencional. No almacenar datos reales, credenciales, listados de empleados ni evidencias privadas en GitHub. CI contiene únicamente install, typecheck, lint, build (sin deploy). Consulta de proyectos Vercel por repo en las cuentas/equipo accesibles no devolvió vínculos; no se hizo ningún despliegue ni cambio de infraestructura.

## CI real de la base

| SHA | Ejecución | Conclusión | Instalación / TypeScript / ESLint / Build |
|---|---|---|---|
| 8f5575f5719d9b4b70e6c179434fa2ecb83bbcb6 | [52647745765](https://github.com/aj966126-bot/cesicake-portal-colaborador/actions/runs/52647745765) | completed / success | success / success / success / success |
| 91162dca180788f622d58e8a29044ee9d543a646 | [52647728814](https://github.com/aj966126-bot/cesicake-portal-colaborador/actions/runs/52647728814) | completed / success | success / success / success / success |

Se revisaron los 15 últimos runs de feature/portal-base (todos completed/success al consultar). Job verify 162925171547 de la base: npm install reporta 320 paquetes y cinco vulnerabilidades (2 low, 2 high, 1 critical), ESLint 9.25.0 no soportado, deprecación punycode/Node 20 de actions/checkout@v4 y actions/setup-node@v4, aviso sin cache build. No errores de compilación ni pasos de verificación fallidos u omitidos en los dos runs objetivo. El workflow usa Node 22 y npm install; no hay npm audit con fallo obligatorio, lockfile, suite de autorización ni PostgreSQL real. Recomendación: workflow de dependencia reproducible con npm ci y lockfile tras revisar ambiente Node/actions, audit gate y pruebas en tarea separada.

Copia temporal reconstruida a partir de blobs de la base; lockfile resuelto solo localmente, Node 24.24.0/npm 11.21.3. npm ci, npm run typecheck, npm run lint y NEXT_TELEMETRY_DISABLED=1 npm run build terminaron con éxito. Aviso webpack de serialización de strings grandes; no error. Arranque ligado a 127.0.0.1, sin variables Supabase; GET /, /login, /gestion-personal, /gestion-personal/not-found, /organizacion, /organigrama, /capacitaciones, /comunicados, /documentos, /reconocimientos, /actividades respondieron 200. Esto confirma rutas disponibles, no autorización/CRUD ni interacción completa.

## Dependencias: auditoría aislada (sin cambio Git)

npm install --package-lock-only --ignore-scripts y npm audit --json, con package.json exacto, reproducen 5 hallazgos. Sin lockfile en el repositorio no es posible afirmar árbol idéntico al de CI; número y severidades coinciden. Hallazgos de npm (no son prueba de explotación en este portal):

| Paquete resuelto | Severidad | Origen | Solución candidata |
|---|---|---|---|
| next 15.5.9 | crítica | directa; avisos múltiples sobre Server Components, middleware, optimizador/cache, más transitivas, p. ej. [GHSA-h25m-26qc-wcjf](https://github.com/advisories/GHSA-h25m-26qc-wcjf), [GHSA-492v-c6pp-mqqv](https://github.com/advisories/GHSA-492v-c6pp-mqqv), [GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw) | Next 15.5.31, mantener mayor 15 |
| sharp 0.34.5 | alta | transitive Next, bibliotecas nativas; [GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj) / [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w) | se resolvió 0.35.6 con Next 15.5.31 |
| postcss 8.4.31 | alta | transitiva Next, exposición/lectura no autorizada de archivos y CSS; [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q), [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp), [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849) | override específico next.postcss 8.5.35, pendiente revisión y regresión |
| eslint 9.25.0 | baja | directa, arrastra plugin-kit | 9.39.5 |
| @eslint/plugin-kit 0.2.8 | baja | transitiva eslint, ReDoS en analizador de comentarios [GHSA-xffm-g5w8-qvg7](https://github.com/advisories/GHSA-xffm-g5w8-qvg7) | resuelve 0.4.1 con ESLint 9.39.5 |

Experimento aislado: pin next y eslint-config-next 15.5.31, eslint 9.39.5 (sin modificar React ni Supabase) deja 2 hallazgos (1 moderado next vía PostCSS, 1 alto postcss). npm recomendaba salto mayor Next 16.5.3; no se aplicó. Alternativa estrictamente acotada, agregar override de npm `"overrides": {"next": {"postcss": "8.5.35"}}` en copia temporal: npm audit reportó **0** vulnerabilidades conocidas (incluidas dev), npm ci, TypeScript, ESLint y build Next 15.5.31 correctos. No garantiza ausencia de vulnerabilidades futuras o compatibilidad completa. Validar en Node 22/CI, pruebas SSR/RLS y regresiones visuales, revisar compatibilidad del override y avisos upstream; si se elige, commit separado de package.json y package-lock.json, npm ci y audit (sin npm audit fix --force). No se guardó cambio de dependencias ahora.

## Auditoría documental: hallazgos y resolución

- Matriz anterior concedía lectura sensible automática a Dirección y acceso propio ambiguo. Ahora las cuatro categorías exigen permiso explícito vigente y ámbito.
- Modelo autorizaba excepción futura de autoaprobación; removida sin excepciones. No inferir funciones de aprobación por Administración, Caja/Producción ni roles legacy.
- Esquema antiguo aún contenía decided_by único y mínimos default; se alinea con votos por etapa y regla configurada. Propuesta de electores congelados adicional justificada por FK, unicidad y quórum estable.
- Alcance team no tenía FK/estructura aprobada; deshabilitado, no equiparado a departamento. Reglas ambiguas/incompletas no se activan. 
- RLS no protege columnas ni login por sí sola. Estrategia conservadora: campos mínimos, escrituras por comandos controlados, grants mínimos, vistas invoker si aplican, documentos privados clasificados y auditoría redactada. Los módulos sensibles estructurados e institucionales requieren su propio diseño posterior.
- Todas las dudas de negocio están registradas en pendientes-decision-negocio.md; ninguna se toma como resuelta automáticamente.

## Revisión de UX y accesibilidad (código, HTTP y Chromium local)

- Identidad visual en globals.css: --cesi #75254a, --cake #e66c9a, superficie #fff. Grid adapta a 1050/900/850/700/600 px según módulo; navegación horizontal desplazable en móvil. No se certifica ausencia de overflow solo por media queries.
- Contraste calculado con fondo blanco: #75254a ≈ 9.91:1; #e66c9a ≈ 3.01:1, #aaa1a9 ≈ 2.51:1, #938a92 ≈ 3.34:1. Para texto pequeño (eyebrow, breadcrumbs, pie y detalles), ajustar tonos de texto a mínimo 4.5:1; conservar rosa como acento. 
- Dashboard muestra cifras — y estado de configuración; login disabled. No hay login real ni guard de rutas; middleware solo refresca claims si hay config. No se debe habilitar hasta autorización real.
- Formularios con labels y required; filtros tienen algunos aria-label; avisos usan role=status. En revisión posterior: validación de negocio servidor, mensajes por campo, aria-expanded/aria-pressed/aria-current, estados de loading/error/empty/403, foco visible, anuncios accesibles, navegación teclado y confirmaciones con foco gestionado; revisar enlaces y tablas en móvil, y patrones de modales.
- Fichas/expedientes y módulos operativos locales, documentos sin upload y audiencia informativa. En historial el demo permite eliminar eventos, pero el modelo real exige append-only; carnet de demo imprimible y no credencial. No migrar registros locales sin validación/consentimiento.
- Render local con Chromium/Playwright (binario local temporal): 11 rutas × anchos 1440, 768 y 375 px; 33 respuestas 200, sin excepciones pageerror durante navegación. Login deshabilitado en los tres tamaños; primer y segundo Tab enfocan código y contraseña. Capturas inspeccionadas de dashboard escritorio/móvil y gestión de personal móvil.
- **Defecto responsive confirmado:** dashboard / a 375 px genera scrollWidth 1186 px (más de 3 veces el viewport); CSS de grid/nav requiere limitar min-width del grid item/sidebar y confinar scroll a navegación. A 768 y 1440 no excede viewport. Las otras diez rutas de prueba no excedieron ancho de página a 375; tabla de personal tiene recorte interno horizontal y texto del estado vacío fuera de vista inicial. Proponer estado vacío fuera de tabla ancha y alternativa tarjetas/scroll explícito. No se corrigió CSS en este commit documental; probar después con datos y distintos viewports.
- Prueba funcional aislada: abrir formulario, agregar expediente sintético, buscar no coincidencia y coincidencia, abrir carnet demo y recargar conservando registro local: aprobado. No imprimió ni creó archivo real; se limpió localStorage del contexto temporal. No se probó cada flujo CRUD, diálogos de confirmación ni accesibilidad integral. No se rediseñó interfaz ni se añadió funcionalidad.

## Comprobaciones de documentación

Verificación estática de los 12 Markdown: enlaces relativos, delimitadores de bloques de código, 17 definiciones de tabla únicas (16 solicitadas + electores), ausencia de archivos .sql. Los seis fragmentos SQL fueron analizados sintácticamente con parser PostgreSQL (18, 9, 22, 4, 2, 9 sentencias; los comentarios de ejemplo no se ejecutan). No se ejecutó ni una consulta SQL; parseo no prueba semántica, FKs, permisos, funciones, concurrencia, RLS o rollback. Es una propuesta pendiente de implementar y validar.

## Próximos pasos

1. Revisar propuesta y confirmar decisiones de Dirección. La actualización de dependencias y el lockfile se documentan en la etapa de seguridad de esta página; revisar CI del nuevo commit y mantener auditoría periódica.
2. Autorizar un entorno de desarrollo aislado (local si procede, sin segunda suscripción automática); convertir diseño a migraciones y comandos solo entonces.
3. Ejecutar plan de pruebas con perfiles sintéticos, revisión de seguridad/Storage y rollback. No declarar aptitud por CI.
4. Validar SSR en ambiente autorizado; integrar autorización y persistencia gradualmente según plan; revisar UX renderizada/móvil. Producción, despliegue y main continúan fuera de alcance.
