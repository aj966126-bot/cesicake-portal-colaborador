# Matriz de acceso y controles RLS — Portal del Colaborador

> Diseño documental revisado 31/12/2026, previo a migraciones. No ejecutar SQL ni aplicar cambios en Supabase. [Contrato integral](contrato-autorizacion-portal.md) y [matriz de capacidades](matriz-permisos.md) son referencias complementarias. El gate exige perfil/vínculo/estado laboral elegibles **y al menos un rol portal vigente**; no autoriza recurso por sí mismo.

## 1. Autoridad y delegación

- **Dirección:** Cesilia, Juanisel y Celianny. Nivel institucional superior; conserva la autoridad institucional final sobre asuntos configurados; solo elector habilitado según regla aprobada puede votar. Concede, limita o revoca delegaciones mediante procedimiento institucional aprobado, no por voto individual supuesto.
- **Gerencia:** el usuario. Nivel operativo inmediatamente inferior a Dirección y superior a los equipos de caja y producción. Puede aprobar decisiones concretas cuando exista una delegación vigente y aplicable.
- **Caja y producción:** personal bajo la autoridad operativa de Gerencia. No reciben permisos de aprobación por el mero hecho de pertenecer a esos equipos.
- **Administración:** rol funcional separado. Administrar expedientes o accesos no concede automáticamente autoridad de aprobación ni acceso a datos sensibles.

La autoridad superior de Dirección no significa que las tres personas deban aprobar conjuntamente cada solicitud. El portal debe admitir reglas futuras de aprobación por una persona autorizada o por varias, pero el modo exacto queda pendiente de decisión. No se codifica unanimidad ni aprobación individual como supuesto.

Una delegación puede permitir que Gerencia emita la decisión operativa final para el asunto y alcance delegados. Dirección mantiene la facultad superior de revisar o revocar esa delegación. Cuando una regla requiera validación expresa de Dirección, la aprobación de Gerencia será un paso previo, no el cierre del trámite.

## 2. Matriz de acceso por recurso

La matriz de rol/capacidad detallada está en [matriz de permisos](matriz-permisos.md). Aquí se delimita superficie de recurso, no roles que reciben un GRANT. Todo acceso exige gate actual; permiso funcional vigente con ámbito derivado del recurso y condiciones específicas indicadas. No se concede nada por defecto.

| Recurso | Proyección candidata y condición mínima | Escritura de aplicación |
|---|---|---|
| Expediente base propio | Relación propia + permiso/política de campos autorizada; no entregar profile_id, seguridad o PII no aprobada | Comando específico; edición propia pendiente D14 |
| Directorio/expediente ajeno | employees.read + scope, relación directa vigente adicional para supervisor; solo campos base | employees.manage para campos permitidos; access.manage y organización separados |
| Departamentos/puestos/organigrama | organization.read + scope; catálogos/relaciones aprobados D16 | organization.manage + ámbito; no deducir autoridad |
| Historial/puesto | Expediente permitido + proyección/eventos base | Comandos de historial y puesto, append-only salvo cierre de periodo controlado |
| Documento laboral y metadata | Expediente + documents.read + clase ready + permiso sensible correspondiente cuando proceda; metadata, ruta, descarga y búsquedas por igual | documents.manage y reserva/finalización/revocación, no downgrade de clase para exponer |
| Salarios/contratos/evaluaciones | Concesión sensible explícita correspondiente + scope y permiso del recurso, incluso Dirección; salarios/evaluaciones estructuradas sin diseño aún | D13/D15/D19, no habilitar CRUD |
| Comunicados/actividades/catálogo institucional | D19: audiencia aplicable y permiso funcional, sin modelo activo | D19; no habilitar desde demo |
| Solicitud propia | Actor solicitante + permiso/política propia autorizada; borrador no se comparte; proyección no sensible | Crear/enviar/resolver cancelación/devolución solo comandos |
| Solicitud ajena | requests.read + ámbito/relación aplicable congelado y autorización vigente; elector solo proyección necesaria de solicitud enviada y etapa elegible con autorización expresa de lectura D13 (no borrador, no por voto) | Voto vía comando, no actualizar estado desde cliente |
| Tipo/regla/delegación/elector/voto | Sin SELECT bruto; proyección aprobada según función, vínculo y ámbito, visibilidad de voto/historial D13 | Comandos de publicación/delegación/voto; snapshots/electores/votos inmutables |
| Roles, concesiones y catálogo | Sin SELECT bruto; proyección propia mínima o gestor autorizado, D12 | Roles.manage/permissions.manage + evidencia de autoridad de concesión, nunca autoasignación |
| Auditoría | audit.read explícito + ámbito aprobado (D13); propuesta global no concede acceso, proyección redactada | Solo auditor de comandos; no UPDATE/DELETE/TRUNCATE |

Todas las 17 tablas propuestas permanecen no accesibles hasta autorización, políticas y proyecciones verificadas. Cualquier recurso fuera de la matriz se deniega. El [SQL documental](propuesta-migracion-portal.sql.md) muestra ejemplos de GRANT/SELECT que requieren revisión de columnas y superficie; no copiarlos a una migración como grant completo.

## 3. Clasificación de datos

1. **Institucional publicado:** comunicados, actividades y documentos de consulta con audiencia definida.
2. **Laboral privado:** datos del expediente necesarios para la relación laboral.
3. **Laboral restringido:** salarios, contratos, evaluaciones y documentación sensible.
4. **Seguridad y auditoría:** delegaciones, permisos, decisiones y trazas de actividad.

No se deben devolver todos los campos de un expediente para luego ocultarlos en el navegador. Los campos restringidos deben separarse en tablas o vistas seguras con autorización propia.

## 4. Contrato de autorización por operación

- **SELECT:** gate completo, permiso específico, scope, relación/categoría y columnas autorizadas. Sin SELECT completo ni depender de UI; revisar conteos, joins, REST embebido, búsquedas, vistas y exportación.
- **INSERT:** no grant directo a app en esta fase; comando valida actor, gate, permiso, ámbito y columnas explícitas, constraints y auditoría.
- **UPDATE:** no grant directo en esta fase; en futura excepción aprobada, validar el estado anterior con USING y el nuevo con WITH CHECK, SELECT y GRANT por columnas; impedir que el cliente cambie created_by, propietario, alcance o actor de aprobación.
- **DELETE:** denegar por defecto para expedientes, historial, decisiones, auditoría y documentos. Usar estados de baja o anulación.
- **Aprobaciones:** no permitir INSERT/UPDATE directo de decisiones desde el cliente. Resolver con comando transaccional que verifique solicitud/único paso pendiente, elector congelado y vínculo vigente, autoridad/delegación exacta actual, alcance, actor real, no autoaprobación directa/indirecta y regla snapshot completa; auditoría atómica y orden común de locks con revocación.
- **Storage:** bucket privado; validar documento, clasificación, permiso vivo y ruta exacta en cada operación. URL firmada solo si D15 aprueba TTL y riesgo de revocación residual; para revocación estricta probar que no se pueden firmar URLs directamente por Storage API ni acceder por otra vía.

## 5. Funciones de autorización — contratos esperados

Las funciones se diseñarán con privilegio mínimo. Preferir SECURITY INVOKER; usar SECURITY DEFINER únicamente cuando sea estrictamente necesario para evitar recursión RLS o leer una tabla interna, con propietario controlado, search_path vacío, nombres totalmente cualificados, comprobación interna de auth.uid() y EXECUTE revocado a PUBLIC/anon. No crear funciones privilegiadas en el esquema expuesto public sin justificación revisada.

- `portal_private.is_eligible_identity()` (nombre propuesto): actor Auth no anónimo, perfil activo, flags de onboarding/clave false, expediente único vinculado, enabled, estado laboral elegible aprobado, versión de vínculo vigente. No consulta roles.
- `portal_private.is_active_user()`: elegibilidad anterior y al menos una asignación portal vigente del vínculo; el chequeo base de asignación no llama recursivamente a este gate.
- `portal_private.has_role(role_code)`: gate y asignación explícita vigente para este vínculo.
- `portal_private.has_permission(permission_code, resource_scope)`: gate y concesión funcional/sensible/seguridad vigente, no revocada, vínculo actual, alcance exacto derivado de recurso en BD. No confiar en el scope del cliente.
- can_read_employee(uuid): gate, permiso/política de acceso propio aprobada o employees.read + scope; para supervisor, además relación directa vigente. No se hereda por rol ni permite columnas restringidas.
- portal_can_manage_employee(uuid): gate, permiso funcional y alcance para campos base del expediente; no concede vínculo, habilitación, roles, grants ni aprobación.
- can_approve(uuid): gate, paso pendiente, elector y vínculo congelados vigentes, autoridad de Dirección o delegación exacta Gerencia aplicable al tipo/etapa/efecto/alcance, no solicitante ni delegado de solicitante; revalidación transaccional, no concede lectura de expediente.
- can_read_document(uuid): expediente autorizado + lectura documental + clasificación/permiso sensible explícito y estado ready; mismo control metadata/objeto.
- can_read_request(uuid): gate + relación y permiso/política propia aprobada; o permiso requests.read y ámbito/relación; o elector elegible de etapa enviada con permiso aplicable/política expresa D13. Proyección mínima, borrador propio reservado, historial/voto D13. No concede por poder votar.

Ninguna función debe aceptar un profile_id arbitrario como identidad del actor. Revisar también `must_change_password` y el claim `is_anonymous`; la ausencia de configuración de acceso válida es denegación. La identidad se obtiene de auth.uid() y se comprueba contra el perfil existente.

## 6. Reglas RLS que no se deben omitir

- Habilitar RLS en cada tabla portal_* desde su creación, incluso si permanece fuera de la API.
- TO authenticated no es autorización suficiente; cada política requiere predicado de propiedad, función o alcance.
- Para UPDATE se necesitan USING y WITH CHECK.
- Evitar políticas que se consulten recursivamente entre sí.
- No usar user_metadata, localStorage ni datos de formulario como fuente de permisos.
- No confiar en profiles.role = manager o admin para conceder por sí solo autoridad del portal.
- Las vistas deben usar security_invoker = true cuando la versión PostgreSQL lo permita, o residir fuera del esquema expuesto y sin acceso directo no autorizado.
- No conceder acceso a tablas o Storage por defecto a anon.
- Revocar permisos sensibles y acceso de portal sin eliminar el expediente ni el historial.
- Las operaciones privilegiadas deben registrar actor, recurso, fecha, resultado y motivo, sin registrar secretos ni contenido documental.

## 7. Casos de prueba RLS y autorización

| Prueba | Resultado esperado |
|---|---|
| Usuario no autenticado | Denegado |
| Perfil activo sin expediente o acceso habilitado | Denegado |
| Acceso suspendido o revocado | Denegado a recursos privados |
| Colaborador consulta expediente propio | Permitido solo en campos propios autorizados |
| Colaborador consulta expediente ajeno | Denegado |
| Supervisor consulta personal no asignado | Denegado |
| Gerencia sin delegación vigente intenta aprobar | Denegado |
| Gerencia con delegación vigente, tipo y alcance correctos | Permitido según la regla |
| Gerencia con delegación vencida o revocada | Denegado |
| Gerencia intenta aprobar fuera del alcance delegado | Denegado |
| Solicitante intenta aprobar su propia solicitud | Denegado |
| Administración intenta consultar salarios sin permiso | Denegado |
| Usuario altera localStorage o user_metadata | No cambia sus permisos |
| Usuario intenta cambiar actor, propietario o alcance en UPDATE | Denegado |
| Usuario revocado intenta descargar documento privado | Denegado |
| Usuario sin permiso intenta consultar auditoría | Denegado |
| Cliente intenta modificar directamente una decisión | Denegado |

Las pruebas deben realizarse con cuentas de prueba y JWT de roles distintos en un entorno de desarrollo autorizado. No se utilizarán datos reales de empleados ni se probará alterando producción.

## 8. Pendientes antes de redactar una migración

1. Confirmar las cuentas Auth concretas de Dirección y Gerencia mediante identificación segura, sin compartir credenciales en el chat.
2. Definir si una aprobación de Dirección requiere una persona autorizada o varias; no asumir unanimidad.
3. Definir los tipos de solicitud y cuáles puede cerrar Gerencia por delegación.
4. Definir qué permisos sensibles corresponden a cada persona.
5. Definir el organigrama y las asignaciones de supervisión en una etapa posterior.
6. Revisar el DDL propuesto, constraints, índices, funciones y pruebas antes de cualquier aplicación.

## 9. Estado

Diseño documental únicamente. No hay migraciones ejecutadas, tablas nuevas, políticas nuevas, buckets, usuarios ni cambios en Supabase. No hay despliegue.

## Contrato de acceso físico de la primera fase

La [propuesta SQL](propuesta-migracion-portal.sql.md) contiene el catálogo por tabla y el modelo GRANT/políticas. No se conceden INSERT/UPDATE/DELETE directos a clientes; las escrituras se realizan mediante comandos transaccionales específicos, con validación de columnas permitidas, ámbito, actor y auditoría. Cuando se habilite un UPDATE directo futuro, exigirá GRANT por columnas, SELECT, USING y WITH CHECK. Las tablas internas de roles/permisos, reglas, candidatos y delegaciones no se publican como CRUD; su consulta se limita a proyecciones autorizadas. En Storage validar bucket exacto, ruta única y estado documental; verificar políticas existentes permisivas (se combinan con OR). No hay revocación inmediata de URL firmada ya emitida: TTL requiere aprobación D15; descarga autenticada/proxy sin cache para revocación estricta, además demostrar que las políticas de Storage no permiten emitir firmas directamente ni acceder por otra vía. No prometer revocación de bytes ya entregados. No hay catálogos de trámites operativos por defecto.

## Precisiones de grants, proyecciones y revocación

- Revisión técnica REV-07/REV-12/REV-13: RLS limita filas, no campos; revocar grants heredados de objetos nuevos del portal y otorgar solo los SELECT por columna o proyecciones probadas, nunca datos de seguridad por accidente. Revisar EXECUTE por defecto PUBLIC, ownership, USAGE, APIs REST/RPC, Realtime/Storage si expuestos y políticas permisivas superpuestas; no cambiar grants globales de Gestión. El cambio de defaults de Data API requiere comprobación del proyecto aislado; no asumirlo aplicado. Los 17 objetos actuales propuestos llevan RLS y deny by default; no se han creado.
- INVOKER preferido. Si escritura/lookup cerrado exige DEFINER, dueño controlado de mínimo privilegio, sin SUPERUSER/BYPASSRLS ni propiedad sobre Gestión, search_path vacío, nombres cualificados, sin SQL dinámico y comprobación interna de actor/recurso/autoridad. Revocar EXECUTE default PUBLIC/anon; authenticated solo firma necesaria y validada, private no expuesto. El wrapper no basta. Probar llamada directa y controles efectivos.
- Revalidar gate, vínculo, rol/concesión, condición temporal y ámbito por petición/operación y dentro de mutaciones. Autorización no depende del JWT de roles que puede quedar vigente, ni de cache. Para operaciones concurrentes, mismo dominio de locks y relectura con tiempo BD tras espera, fallo atómico sin efecto si revocación anterior. Cambios externos de profiles/Auth requieren confirmar coordinación antes de garantizar serialización; no modificar sistema compartido.
- Aprobaciones y gestión de seguridad solo por comando verificado con decisión institucional (D12), no por CRUD de tablas ni metadata. Revocar vínculo invalida la generación y facultades asociadas, sin borrar expediente/voto/historia; no reutilizar permisos de un vínculo anterior. Véanse las pruebas N01–N25 y [contrato integral](contrato-autorizacion-portal.md).

**Consolidación P0:** el [contrato principal, §2](contrato-autorizacion-portal.md#2-hallazgos-y-disposición) conserva los H01–H19 originales, REV-01–REV-14, AUTH-01–AUTH-23 y C01–C06. Los términos candidatos de este documento no autorizan ejecución, acceso ni DDL; ante ambigüedad rige la denegación hasta aprobación de la decisión D## aplicable.

C01: scope `all` para auditoría queda como alternativa física histórica sin aprobación D13, sin autorización por código/rol. C04: la RLS debe cubrir todas las tablas portal incluso internas, con ACL cerradas en la transacción de creación. C05: aprobación institucional y ejecución técnica con mandato y permiso separado (D12); sin mandato no ejecutar. C06/C03: regla publicada debe validar flags y modalidad explícitamente; no resolución automática por falta de respuesta hasta D05 y revisión.
