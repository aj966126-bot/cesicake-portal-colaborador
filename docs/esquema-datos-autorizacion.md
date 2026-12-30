# Propuesta de esquema de datos y autorización — Portal del Colaborador

> Documento de diseño. No es una migración ejecutable y no autoriza cambios en Supabase.

## 1. Objetivos y límites

- Mantener el Portal del Colaborador separado funcionalmente de Cesi Cake Gestión.
- Reutilizar Supabase Auth y vincular identidades mediante `auth.users.id` / `public.profiles.id`.
- Mantener los datos del portal en tablas propias con prefijo `portal_`.
- Separar expediente laboral, rol de acceso, jerarquía organizacional, permisos sensibles y facultades de aprobación.
- Aplicar autorización en servidor y RLS; la interfaz no es una barrera de seguridad.
- No alterar tablas, restricciones, funciones ni políticas existentes de Cesi Cake Gestión.
- No cargar datos reales ni definir todavía el organigrama.

## 2. Convenciones

- PK: UUID generado por la base de datos.
- Fechas: `timestamptz` en UTC; la interfaz presenta la hora local.
- Estados: valores controlados mediante CHECK o catálogos.
- Las tablas que registran acciones administrativas incluyen `created_at`, `created_by`, y cuando aplique `updated_at`, `updated_by`.
- Las referencias a perfiles existentes apuntan a `public.profiles(id)`; no se crean credenciales ni una tabla paralela de Auth.
- Las bajas y revocaciones se representan mediante estado y fechas, sin borrar el historial.

## 3. Tablas propuestas

### 3.1 Identidad y expediente

**`portal_employees`**
- `id` PK.
- `employee_code` UNIQUE NOT NULL.
- `first_name`, `last_name`, `display_name`.
- `department_id`, `position_id` (nullable hasta definir la estructura).
- `supervisor_employee_id` (nullable; no se asigna hasta aprobar el organigrama).
- `profile_id` UNIQUE nullable FK a `public.profiles(id)`.
- `hire_date`, `employment_type`, `employment_status`.
- `portal_access_status` (pending, enabled, suspended, revoked).
- `created_at`, `created_by`, `updated_at`, `updated_by`.

Un expediente puede existir sin cuenta de portal. Solo un perfil puede vincularse a un expediente y un expediente puede tener como máximo un perfil.

**`portal_employee_history`**
- `id`, `employee_id`, `event_type`, `title`, `description`, `effective_at`, `created_at`, `created_by`.
- Historial append-only para cambios laborales relevantes; correcciones mediante un nuevo evento, no sobrescritura silenciosa.

**`portal_employee_documents`**
- `id`, `employee_id`, `document_type`, `storage_path`, `file_name`, `visibility_class`, `uploaded_at`, `uploaded_by`.
- Los objetos se guardarán en un bucket privado. La descarga se autoriza en servidor y se limita por categoría documental.
- Contratos requieren `portal.contract_documents.read`, evaluaciones `portal.evaluations.read`, remuneraciones `portal.salaries.read`; la categoría y ámbito se validan también para metadatos. No basta acceso al expediente.

### 3.2 Estructura organizacional

**`portal_departments`**: `id`, `name`, `description`, `active`, auditoría.

**`portal_positions`**: `id`, `department_id`, `name`, `description`, `reports_to_position_id` nullable, `active`, auditoría.

**`portal_employee_position_history`**: `id`, `employee_id`, `position_id`, `valid_from`, `valid_until`, `assigned_by`.

Estas tablas permiten construir el organigrama más adelante. La autoridad de aprobación no se deduce de `reports_to_position_id`; se gestiona por separado. No se crearán departamentos, puestos ni relaciones reales hasta revisar el organigrama con el usuario.

### 3.3 Roles y permisos

**`portal_user_roles`**
- `id`, `profile_id` FK, `role_code` (direction, management, administration, supervisor, collaborator), `valid_from`, `valid_until`, `granted_by`, `revoked_at`, `revoked_by`.
- Una asignación vigente por perfil y rol. Los roles de `public.profiles` permanecen intactos.
- Las personas que forman Dirección se incorporan mediante asignaciones explícitas a sus perfiles verificados; nunca por coincidencia de nombre o por asumir que `admin` equivale a Dirección.

**`portal_permission_catalog`**
- `permission_code` PK, `description`, `sensitivity`.

**`portal_user_permissions`**
- `id`, `profile_id`, `permission_code`, `scope_kind`, `scope_department_id`, `scope_employee_id`, `granted_by`, `granted_at`, `expires_at`, `revoked_at`, `revoked_by`, `reason`.
- Concesiones individuales, explícitas, temporales cuando corresponda y auditables.

Permisos sensibles iniciales:
- `portal.salaries.read`
- `portal.contract_documents.read`
- `portal.evaluations.read`
- `portal.audit.read`

No se otorgan automáticamente a ningún rol, incluida Dirección.

### 3.4 Aprobaciones

**`portal_approval_types`**
- `id`, `code` UNIQUE, `name`, `description`, `active`, auditoría.
- Catálogo vacío o con ejemplos no operativos hasta que el negocio defina qué trámites requieren aprobación.

**`portal_approval_rules`**
- `id`, `approval_type_id`, `version`, `scope_kind` (all, department, employee; team diferido), `scope_department_id` nullable, `scope_employee_id` nullable.
- `management_can_approve` boolean.
- `direction_final_required` boolean.
- `stage_config` versionado (modalidad, umbral, candidatos, rechazo, abstención, plazo, devolución), `active_from`, `active_until`, `active`, `created_by`; no hay umbral operativo por defecto.
- La regla aplicable se copia como snapshot a la solicitud para que un cambio futuro no reescriba una aprobación pasada.

**`portal_approval_delegations`**
- `id`, `delegator_profile_id`, `delegate_profile_id`, `approval_type_id`, `scope_kind` (all, department, employee; team diferido), `scope_department_id` nullable, `scope_employee_id` nullable.
- `valid_from`, `valid_until`, `granted_at`, `revoked_at`, `revoked_by`, `reason`.
- Dirección puede conceder y revocar facultades específicas a Gerencia. No se infiere una delegación por el rol de gerente.
- El sistema impide que una delegación amplíe la autoridad del delegante, y registra quién la concedió.

**`portal_approval_requests`**
- `id`, `request_number` UNIQUE, `approval_type_id`, `requested_by`, `employee_id` nullable, `department_id` nullable.
- `payload` JSONB con datos de la solicitud no sensibles o con acceso restringido por tipo.
- `status` (draft, pending_management, pending_direction, approved, rejected, returned, cancelled).
- `rule_id` FK, `rule_snapshot` JSONB, `previous_request_id`, `revision`, `submitted_at`, `resolved_at`, `created_at`, `updated_at`; regla nula solo antes del envío.
- El solicitante no puede alterar una solicitud enviada; las correcciones se registran como nueva versión o nueva solicitud vinculada.

**`portal_approval_steps`**
- `id`, `request_id`, `step_number`, `authority_level` (management, direction), `assigned_to` nullable cuando el paso corresponda a un grupo autorizado.
- `required_approvals`, `decision` (waiting, pending, approved, rejected, returned, cancelled), `resolved_at`; no existe `decided_by` único en una etapa colectiva.
- Restricción única por solicitud y número de paso. Las decisiones emitidas son inmutables; una corrección requiere evento posterior.

**`portal_approval_step_assignees` (entidad técnica adicional propuesta):** `step_id`, `voter_profile_id`, `delegation_id` nullable. Congela candidatos distintos, FKs y denominador; no concede autoridad por sí misma.

**`portal_approval_step_votes`:** `id`, `step_id`, `voter_profile_id`, `decision`, `comment`, `voted_at`, `delegation_id` nullable. FK al elector de etapa; UNIQUE (step_id, voter_profile_id); append-only. El voto de abstención solo se acepta si el trámite aprobado lo permite.

Reglas de negocio:
1. Dirección conserva la autoridad institucional superior: puede aprobar cualquier asunto y conceder, limitar o revocar delegaciones.
2. Una delegación puede permitir que Gerencia cierre una decisión operativa dentro del tipo y alcance concedidos. Cuando la regla exija validación expresa de Dirección, la aprobación de Gerencia será un paso previo y la solicitud continuará a Dirección.
3. Ninguna persona aprueba su propia solicitud.
4. Solo los electores elegibles asignados de Dirección pueden votar en un paso reservado; la resolución depende de la regla congelada, no de un voto individual implícito.
5. La delegación debe estar vigente al momento de la decisión y cubrir el tipo y alcance de la solicitud.
6. No se permite que una delegación concedida a Gerencia sea subdelegada.
7. Rechazo, devolución, cancelación y aprobación registran actor, fecha, comentario y etapa.

Los tipos de solicitud, topes monetarios, condiciones y procesos concretos quedan pendientes de levantamiento con el negocio. No se inventan ahora.

### 3.5 Auditoría

**`portal_audit_log`**
- `id`, `actor_profile_id`, `action`, `entity_type`, `entity_id`, `occurred_at`, `before_state`, `after_state`, `context`, `metadata` JSONB (proyecciones mínimas redactadas, no copias de datos sensibles).
- Sin contraseñas, tokens, claves ni contenido de documentos.
- Solo inserción desde funciones/operaciones controladas; lectura limitada a quienes tengan `portal.audit.read` explícito vigente, también Dirección.

## 4. Relaciones principales

- `portal_employees.profile_id` → `public.profiles.id` (opcional y único).
- `portal_employees.department_id` → `portal_departments.id`.
- `portal_employees.position_id` → `portal_positions.id`.
- `portal_employees.supervisor_employee_id` → `portal_employees.id`.
- `portal_user_roles.profile_id` y `portal_user_permissions.profile_id` → `public.profiles.id`.
- `portal_approval_rules.approval_type_id`, `portal_approval_delegations.approval_type_id`, `portal_approval_requests.approval_type_id` → `portal_approval_types.id`.
- `portal_approval_steps.request_id` → `portal_approval_requests.id`.
- `portal_approval_step_assignees.step_id` → `portal_approval_steps.id`; cada voto referencia un elector asignado por FK compuesta.
- `portal_approval_step_votes.step_id` → `portal_approval_steps.id`.

## 5. Funciones de autorización previstas

Preferir funciones `SECURITY INVOKER`. Usar `SECURITY DEFINER` únicamente cuando sea estrictamente necesario (por ejemplo, para evitar recursión RLS o consultar una tabla interna), con propietario controlado, `search_path = ''`, nombres de objetos totalmente cualificados, comprobación interna de `auth.uid()` y EXECUTE revocado a `PUBLIC`/`anon`. Las funciones privilegiadas deben residir en un esquema no expuesto cuando sea posible; nunca crear una función `SECURITY DEFINER` en `public` sin justificar y revisar su superficie de llamada:

- `portal_is_active_user()`: verifica sesión Auth, perfil activo, onboarding y expediente con acceso habilitado.
- `portal_has_role(role_code)`: comprueba una asignación de rol vigente en tablas del portal.
- `portal_has_permission(permission_code)`: comprueba concesión sensible vigente; aplica denegaciones/revocaciones.
- `portal_can_read_employee(employee_id)`: aplica acceso propio, Dirección, Gerencia/Administración autorizadas y alcance de supervisión.
- `portal_can_approve(request_id)`: valida paso pendiente, autoridad asignada, delegación vigente, tipo y alcance, y regla snapshot.
- `portal_can_read_document(document_id)`: valida empleado, categoría y permiso sensible antes de entregar URL firmada.

Las funciones no confiarán en `user_metadata`, `app_metadata` enviado por el cliente, localStorage, IDs de empleado enviados sin comprobar ni el rol `manager`/ `admin` de Cesi Cake Gestión como autoridad institucional automática.

## 6. Estrategia RLS

- Activar RLS en todas las tablas `portal_*` expuestas en el esquema `public`.
- Política base: `TO authenticated` más condición explícita de autorización; nunca permitir acceso por el mero hecho de iniciar sesión.
- Empleado: lectura de su expediente y datos propios autorizados.
- Supervisor: lectura de empleados con asignación de supervisión vigente y solo de campos no sensibles.
- Gerencia: acceso operativo de acuerdo con rol y permisos concedidos; las facultades de aprobación se verifican aparte.
- Administración: gestión de expedientes y estructura conforme a matriz, sin acceso implícito a categorías sensibles.
- Dirección: autoridad y acceso institucional según asignación explícita de sus perfiles.
- Solicitudes: el solicitante puede consultar las propias; cada aprobador ve las que puede resolver; Dirección consulta solo metadatos de solicitudes autorizadas según función y ámbito; el acceso a payload sensible exige permiso específico.
- Pasos: lectura según solicitud y autoridad; escritura solo mediante función/endpoint que valide transición y actor.
- Catálogos de reglas y delegaciones: escritura restringida a Dirección; lectura operativa solo de reglas necesarias.
- Auditoría: sin UPDATE/DELETE para usuarios de aplicación.
- Storage: bucket privado; políticas de objetos alineadas con `portal_can_read_document`. No exponer rutas públicas ni usar URLs permanentes.
- Evitar políticas recursivas. Las funciones helper deben tener propietario controlado, validar `auth.uid()` y no aceptar un perfil arbitrario como identidad del solicitante.

## 7. Pruebas de seguridad obligatorias antes de migrar

| Caso | Resultado esperado |
|---|---|
| No autenticado | Sin acceso |
| Auth activo, sin expediente vinculado | Sin acceso al portal |
| Expediente suspendido o acceso revocado | Sin acceso privado |
| Colaborador | Solo datos propios permitidos |
| Colaborador intenta leer expediente ajeno | Denegado |
| Supervisor | Solo subordinados vigentes y campos no sensibles |
| Gerencia sin delegación | No puede aprobar |
| Gerencia con delegación vigente y alcance correcto | Puede aprobar solo el paso permitido |
| Gerencia con delegación vencida/revocada | Denegado |
| Gerencia intenta aprobar fuera del equipo o tipo | Denegado |
| Cualquier solicitante intenta aprobar su propia solicitud | Denegado |
| Administración sin permiso sensible | Salarios, contratos y evaluaciones denegados |
| Dirección con asignación explícita | Puede ejercer autoridad final |
| Usuario manipula localStorage o user_metadata | No cambia permisos |
| Usuario revocado intenta descargar documento | Denegado |
| Usuario sin permiso intenta leer auditoría | Denegado |

Las pruebas deben ejecutarse con usuarios de prueba y JWT de cada rol en un proyecto de desarrollo autorizado. No usar perfiles reales ni alterar producción para probar.

## 8. Orden propuesto de implementación

1. Revisar y aprobar este modelo conceptual.
2. Confirmar los perfiles Auth concretos que corresponden a Dirección y Gerencia, sin compartir credenciales.
3. Definir tipos reales de aprobación y límites de delegación.
4. Definir organigrama y asignaciones de supervisión en una etapa aparte.
5. Revisar la propuesta SQL en Markdown; convertirla en migraciones ejecutables solo tras autorización y con rollback cuando sea viable.
6. Probar migraciones, funciones, RLS y Storage en entorno de desarrollo autorizado.
7. Solo tras autorización expresa, planificar aplicación en el proyecto Supabase existente.

## 9. Fuera de alcance de este documento

- No se ejecuta SQL ni DDL.
- No se crean tablas, buckets, usuarios ni políticas.
- No se modifica el proyecto Supabase real.
- No se despliega la aplicación.
- No se define el organigrama ni se asignan empleados reales.
- No se habilitan categorías concretas de aprobación hasta conocer los procesos reales.

## Aclaraciones de implementación

En primera fase solo se proponen alcances `all`, `department`, `employee`; `team` requiere entidad/relación validada con el organigrama y permanece deshabilitado (no equiparar equipo con departamento). El ámbito de empleado y departamento se deriva de registros de BD; no confiar en valores del cliente. El expediente base contiene solo columnas no restringidas; salarios, evaluaciones estructuradas y PII adicional no se incluyen en la primera fase. Clasificar también metadatos e historial/documentos; la RLS de filas no oculta columnas. La [propuesta SQL](propuesta-migracion-portal.sql.md) establece restricciones físicas propuestas; los catálogos y decisiones pendientes son bloqueos, no valores productivos.
