# Plan de integración gradual con Supabase

Documento de diseño, sin conexión real. Aplicación independiente, mismo proyecto contratado según decisión existente; reutilizar Auth/perfiles, sin duplicar Gestión. **No introducir datos reales en localStorage ni conectar el proyecto real hasta autorización.** La integración se desarrolla y prueba primero con fixtures sintéticos, instancia local/desarrollo aislada autorizada, sin nueva suscripción Pro por defecto.

## Estado inspeccionado (SHA 8f5575f5719d9b4b70e6c179434fa2ecb83bbcb6)

| Archivo | Estado real y cambio futuro |
|---|---|
| src/lib/supabase/client.ts | createBrowserClient usa variables NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; error si faltan. Solo clave publicable; evitar consulta directa cuando datos sensibles o mutaciones. |
| src/lib/supabase/server.ts | createServerClient con cookies async y setAll; Server Components no pueden escribir cookies, middleware mantiene sesión. Usar cliente por petición, no singleton compartido, verificar sesión y autorización viva. |
| src/lib/supabase/middleware.ts | Si faltan variables deja pasar; con ellas llama auth.getClaims() y devuelve respuesta con cookies, pero no redirige ni valida vínculo/permisos. |
| src/middleware.ts | matcher excluye estáticos; invoca updateSession. No protege rutas por sí solo. |
| src/app/login/page.tsx | formulario visual de código y contraseña, botón disabled; sin autenticación ni resolución de identidad. |
| src/app/page.tsx | Dashboard estático, datos sin contador real y accesos visibles. |
| src/app/gestion-personal y [id] | expedientes, historial, referencias, capacitación/carnet guardados en navegador; edición con strings libre para puesto/departamento/supervisor; no borrar historial real. |
| organización y organigrama | catálogos/jerarquía demostrativos locales. |
| capacitación, comunicados, documentos, reconocimientos, actividades | referencias/CRUD demostrativos; audiencia informativa, sin persistencia compartida ni carga de archivos. |

## Fase A — separación de ambientes y dependencias

1. Aprobar diseño y resolver D01–D22 relevantes; definir instancia local/desarrollo y variables de entorno de prueba (nunca valores del proyecto real en CI ni archivos de repo). Modo demo explícito y sin datos reales; falta de configuración en modo conectado -> fail closed. Revisar [estado técnico](estado-tecnico-proyecto.md) y vulnerabilidades, pin de versiones/lockfile y pruebas.
2. Aprobar migraciones por separado a partir de [SQL documental](propuesta-migracion-portal.sql.md). No crear hasta permiso. Aplicar base de prueba, verificar grants efectivos, RLS, bootstrap sintético, auditoría y regresión de contrato profiles. Generar tipos TS de esa base autorizada y versionarlos solo si no incluyen datos/objetos ajenos; preferir tipos acotados. Nunca introspectar producción para generar tipos sin permiso.
3. Mantener demo sin credenciales, separar adapter demo de adapter persistente y un flag de entorno del servidor. No fallback silencioso a localStorage cuando falla API; no sincronización automática, no mostrar éxito ficticio.

## Fase B — autenticación y sesión

- Login por código requiere resolución servidor de código normalizado a identidad Auth existente, sin exponer correo ni listado de códigos. Como aún no existe sesión no hacer SELECT anónimo de portal_employees/profiles. Diseñar resolvedor mínimo de backend autorizado (acceso restringido, sin salida pública de correo, rate limiting por cuenta y origen, errores indistinguibles para cuenta inexistente/inactiva/clave incorrecta). Confirmar mecanismo y campos Auth con D17/D01 antes de implementarlo; no inventar credenciales. Usar signInWithPassword de Auth con cliente SSR y cookies; validar vinculación y estado desde BD después de iniciar; cerrar sesión del portal si no está autorizado, sin inhabilitar el perfil compartido. Revisar ámbito de signOut/local y recuperación compartida; no usar admin auth para cambios sin permiso.
- SSR: middleware refresca cookies y comprueba resultado de getClaims, redirige login cuando falta sesión en rutas protegidas; permitir rutas públicas mínimas y evitar bucles. Propagar cookies de respuesta en redirecciones. No usar getSession como verificación de identidad del servidor. Revalidar usuario/sesión según riesgo y consultar estado/roles/permisos actuales en servidor y BD en cada operación; JWT previo no debe eludir revocación portal.
- Layout privado, páginas, rutas API, Server Actions y cada consulta/mutación verifican identidad + autorización (middleware solo optimiza navegación). No cache compartido para datos laborales; no prerender estático de contenido privado ni respuesta que mezcle sesiones. Redirigir o denegar directo/REST/URL; RLS es última barrera.
- Pruebas de inicio correcto, usuario sin vínculo, error genérico, onboarding/clave pendiente, cuenta suspendida, sesión caducada, logout y aislamiento entre navegadores. Usar solo synthetic accounts.

## Fase C — expediente/estructura

Definir interfaces de repositorio por caso de uso, DTO de columnas permitidas (no devolver SELECT *), código empleado generado por backend y UUID como identidad. Leer fuentes persistentes en Server Components/capas server-only con JWT y RLS; cliente solo DTO mínimo y acciones autorizadas. Validación de formularios en cliente para experiencia, repetir en servidor (schema estricto con límites, sanitización, no IDs/actor/authority arbitrarios) y constraints DB. Reemplazar formulario de texto libre de departamento/puesto por IDs coherentes autorizados; supervisor según asignación aprobada. Escrituras por RPC transaccionales con actor de BD, status/auditoría. Historial append-only y baja/revocación; carnet PDF/impresión solo datos mínimos aprobados y visible al autorizado, no credencial por sí solo.

Migración de demo: inventariar claves localStorage y campos; no importar automáticamente ni tratarlos oficiales. Si negocio solicita importaciones, exportar solo datos que autorice, validar/depurar en entorno seguro, resolver duplicados y referencias, simulación dry-run, confirmación humana por lote, trazabilidad y rollback. Deshabilitar escrituras locales en modo real; eliminar únicamente claves propias tras confirmación, no borrar almacenamiento de otros sistemas. No usar datos de demo como fixtures reales.

## Fase D — documentos y aprobaciones

- Storage privado exclusivamente portal según propuesta y matriz; reserva metadata y estado pending, subida autorizada sin overwrite, validación/escaneo, finalización ready y auditoría; compensar fallos sin tocar otros buckets. Descargar por autorización viva del documento, no por conocer URL; TTL corto o proxy autenticado. Contratos, salarios y evaluaciones exigen permiso separado incluso para metadata. No guardar documentos reales en localStorage.
- Implementar catálogo/reglas/delegaciones/solicitudes/pasos/electores/votos después de decisiones de Dirección. Operación de submit y voto dentro de transacción: actor auth.uid, revalidación de autoridad/scope/periodo, bloqueo, restricciones y auditoría. No autoaprobación, ni upsert de votos. UI refleja estado confirmado por servidor; nunca decide quórum ni concede acceso. Error de conflicto trae estado actualizado, reintento idempotente sin duplicados.
- Pruebas negativas/positivas y concurrencia del [plan](plan-pruebas-autorizacion.md), incluida revocación mientras hay JWT activo y operación directa API.

## Fase E — módulos restantes y experiencia

No sustituir funcionalidades de ejemplo con persistencia sin diseño aprobado. Catálogos de formación, comunicados, documentos institucionales, reconocimientos y actividades requieren definir tablas, audiencia y permisos propios, con migraciones posteriores. Salarios/evaluaciones estructuradas y PII adicional requieren modelo segregado antes de habilitar. Hasta entonces conservar demo claramente etiquetada, sin acceso a datos reales. Para cada módulo: estados loading/empty/error/403, respuesta consistente, validación, tablas filtradas y paginadas, confirmación de acciones, focus/teclado y pruebas móviles; nunca exponer detalles técnicos al usuario. Mantener colores #75254A, #E66C9A y #FFFFFF y adaptar contraste.

## Puertas de salida y retirada

- Resuelto el conjunto de decisiones requerido para cada módulo; revisado esquema/fuentes de identidad/grants.
- Tests con fixtures y evidencia sin datos reales; cero fallos críticos de RLS, Storage, escalamiento, concurrencia y aislamiento; build y audit también pasan. No confundir CI con aceptación funcional.
- Configuración real, migración/apply, vinculación de cuentas, bucket y despliegue requieren autorización explícita, por separado. No apuntar app a datos reales ni activar login hasta aprobación. En rollback, desactivar modo conectado sin mostrar datos reales como demo, revocar acceso portal y preservar historial/datos; aplicar reversión autorizada específica.
- Referencia: [Supabase SSR para Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs); validar la versión concreta 0.7 antes de implantar las recomendaciones actuales.
