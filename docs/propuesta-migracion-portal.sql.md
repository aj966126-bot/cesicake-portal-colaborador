# Propuesta de migración portal — SQL para revisión, NO EJECUTAR

**Estado: borrador técnico; no aprobado ni probado en PostgreSQL.** Este Markdown no es un archivo de migración. No ejecutar fragmentos, no conectarse al proyecto real ni crear tablas/buckets/roles. Los contratos de funciones y comandos son deliberadamente especificaciones, no implementaciones ejecutables. La aplicación requiere revisión, decisiones, entorno aislado y autorización expresa.

Base histórica de los fragmentos: `8f5575f5719d9b4b70e6c179434fa2ecb83bbcb6`. Revisión documental de seguridad 31/12/2026 sobre `aec2f6eecabe2265c08c3928034c6ecaa0f71ad0`: se conservan los seis bloques SQL históricos sin modificación; **no deben copiarse a una migración**. Sus constraints, grants y ejemplos son parciales respecto del [contrato integral](contrato-autorizacion-portal.md). En especial, las notas REV-02–REV-13 siguientes son condiciones de rediseño y no instrucciones para ejecutar. No se escribe SQL nuevo. Usar exclusivamente tablas propias `public.portal_*`, identidad en `public.profiles(id)` (UUID según inspección histórica). No alterar objetos de Gestión, ni usar nombres reales, ni sembrar cuentas/roles/trámites operativos. Todas las decisiones abiertas se registran en [pendientes-decision-negocio.md](pendientes-decision-negocio.md). El DDL siguiente es propuesta física, no representa implementación.

## Fase 0 — prerrequisitos y criterios de diseño

En un entorno aislado, confirmar PostgreSQL (UUID, JSONB, rangos), contrato de perfil y restricciones existentes, acceso legítimo a los campos mínimos de perfil, owner/grants efectivos, Data API/exposed schemas, políticas existentes en Storage (incluidas las permisivas amplias), nombres libres en public, límites de datos y respaldo. No reutilizar is_admin/is_management como autorización del portal. Si no es posible consultar profile.active y banderas de onboarding/cambio de contraseña bajo una interfaz autorizada sin alterar autorización de Gestión, bloquear implementación hasta aprobar el mecanismo. No copiar cuentas ni PII de producción.

- Todas las referencias históricas a perfiles y entidades: ON DELETE RESTRICT explícito o comportamiento NO ACTION; dar baja/revocar, no borrar. Evaluar impacto en eliminación de cuentas Auth compartidas antes de aplicar.
- UUID: gen_random_uuid(); timestamps timestamptz, periodo [inicio, fin), fechas laborales date. Timestamps y actor son derivados del servidor/BD, nunca del cliente. created_by nullable solo cuando un evento inicial de bootstrap controlado no tiene actor humano; registrar contexto del bootstrap, no permitirlo a la app.
- Constraints estáticos validan integridad local; ciclos, solapamientos, estado actual, reglas JSON, pertenencia y transiciones requieren comando transaccional. Serializar cambios por entidad (bloqueo de fila raíz o advisory lock de transacción con clave definida) y asegurar orden consistente. No usar now() en índices parciales.
- Estados laborales y tipos de vínculo/documento aún pendientes: CHECK de no vacío, no se activan cuentas ni trámites hasta validar catálogo, reglas de elegibilidad y clasificaciones. Acceso inicial pending. Nombres y código de empleado no son identidad. Las referencias compuestas impiden asociar un puesto con departamento incorrecto.
- El catálogo y los permisos funcionales son propuesta técnica, no asignación. El ámbito `team` queda deshabilitado hasta definición del organigrama; no confundir con department. Para todos los alcances, resolver employee/department desde filas autorizadas y congelar alcance de la solicitud enviada. Regla ambigua o no configurada -> rechazar envío.
- Solo se representa el expediente de mínimos datos: salarios y evaluaciones estructuradas, PII adicional y módulos institucionales fuera de esta fase; requieren diseño/permiso propio. Documentos de contrato, evaluación o remuneración tienen clase explícita; lo desconocido queda en cuarentena. Historial base no acepta datos sensibles ni texto arbitrario de expedientes restringidos.

## Fase 1 — expediente/organización

Fragmentos en orden de dependencia. Propuesta de catálogos físicos, sin registros.

```sql
create table public.portal_departments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  description text, active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete restrict,
  updated_at timestamptz, updated_by uuid references public.profiles(id) on delete restrict
);
-- UNIQUE lower(btrim(name)) solo si se confirma normalización de nombres.

create table public.portal_positions (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.portal_departments(id) on delete restrict,
  name text not null check (btrim(name) <> ''), description text,
  reports_to_position_id uuid references public.portal_positions(id) on delete restrict,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete restrict,
  updated_at timestamptz, updated_by uuid references public.profiles(id) on delete restrict,
  unique (department_id, name), unique (id, department_id),
  check (reports_to_position_id is distinct from id)
);
create index portal_positions_reports_idx on public.portal_positions(reports_to_position_id);

create table public.portal_employees (
  id uuid primary key default gen_random_uuid(),
  employee_code text not null unique check (btrim(employee_code) <> ''),
  first_name text not null check (btrim(first_name) <> ''),
  last_name text not null check (btrim(last_name) <> ''), display_name text,
  department_id uuid references public.portal_departments(id) on delete restrict,
  position_id uuid,
  foreign key (position_id, department_id) references public.portal_positions(id,department_id) on delete restrict,
  supervisor_employee_id uuid references public.portal_employees(id) on delete restrict,
  profile_id uuid unique references public.profiles(id) on delete restrict,
  hire_date date not null,
  employment_type text not null check (btrim(employment_type) <> ''),
  employment_status text not null check (btrim(employment_status) <> ''),
  portal_access_status text not null default 'pending'
    check (portal_access_status in ('pending','enabled','suspended','revoked')),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete restrict,
  updated_at timestamptz, updated_by uuid references public.profiles(id) on delete restrict,
  check (position_id is null or department_id is not null),
  check (supervisor_employee_id is distinct from id),
  check (portal_access_status <> 'enabled' or profile_id is not null)
);
create index portal_employees_department_idx on public.portal_employees(department_id);
create index portal_employees_position_idx on public.portal_employees(position_id);
create index portal_employees_supervisor_idx on public.portal_employees(supervisor_employee_id);
create index portal_employees_status_idx on public.portal_employees(employment_status);

create table public.portal_employee_history (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.portal_employees(id) on delete restrict,
  event_type text not null check (btrim(event_type) <> ''),
  title text not null check (btrim(title) <> ''), description text,
  effective_at timestamptz not null,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id) on delete restrict
);
create index portal_employee_history_employee_idx on public.portal_employee_history(employee_id,effective_at desc);
create index portal_employee_history_event_idx on public.portal_employee_history(event_type,effective_at desc);

create table public.portal_employee_documents (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.portal_employees(id) on delete restrict,
  document_type text not null check (btrim(document_type) <> ''),
  visibility_class text not null check (visibility_class in ('private','contract','evaluation','salary','quarantine')),
  storage_path text not null unique check (btrim(storage_path) <> ''),
  file_name text not null check (btrim(file_name) <> ''), mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  status text not null default 'pending' check (status in ('pending','ready','revoked')),
  uploaded_at timestamptz not null default now(),
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  updated_at timestamptz, updated_by uuid references public.profiles(id) on delete restrict,
  check (status <> 'ready' or (mime_type is not null and size_bytes is not null and visibility_class <> 'quarantine'))
);
create index portal_employee_documents_employee_idx on public.portal_employee_documents(employee_id,uploaded_at desc);
create index portal_employee_documents_class_idx on public.portal_employee_documents(visibility_class,document_type);

create table public.portal_employee_position_history (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.portal_employees(id) on delete restrict,
  position_id uuid not null references public.portal_positions(id) on delete restrict,
  valid_from date not null, valid_until date,
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (valid_until is null or valid_until > valid_from)
);
create index portal_employee_position_history_employee_idx on public.portal_employee_position_history(employee_id,valid_from desc);
create index portal_employee_position_history_position_idx on public.portal_employee_position_history(position_id);
create unique index portal_position_history_open_idx on public.portal_employee_position_history(employee_id) where valid_until is null;
```
Validar ciclos posición/supervisor bajo bloqueo común de estructura; verificar departamento/puesto activos al asignar; bloquear periodos de puesto solapados (bloqueo de empleado + prueba de daterange; alternativa EXCLUDE solo si extensión aprobada). El comando de cambio cierra periodo anterior, inserta nuevo, actualiza expediente e historial y audita en una transacción. No hay borrado directo. Datos personales no necesarios y clasificaciones adicionales no se habilitan. En fase documental no hay bucket ni archivos.

## Fase 2 — roles y concesiones independientes

```sql
create table public.portal_user_roles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete restrict,
  role_code text not null check (role_code in ('direction','management','administration','supervisor','collaborator')),
  valid_from timestamptz not null, valid_until timestamptz,
  granted_by uuid not null references public.profiles(id) on delete restrict,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz, revoked_by uuid references public.profiles(id) on delete restrict,
  reason text,
  check (valid_until is null or valid_until > valid_from),
  check ((revoked_at is null) = (revoked_by is null))
);
create unique index portal_user_roles_unrevoked_idx on public.portal_user_roles(profile_id,role_code) where revoked_at is null;
create index portal_user_roles_grant_idx on public.portal_user_roles(granted_by);

create table public.portal_permission_catalog (
  permission_code text primary key check (permission_code like 'portal.%'),
  description text not null check (btrim(description) <> ''),
  sensitivity text not null check (sensitivity in ('functional','restricted','security'))
);
create table public.portal_user_permissions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete restrict,
  permission_code text not null references public.portal_permission_catalog(permission_code) on delete restrict,
  scope_kind text not null check (scope_kind in ('all','department','employee')),
  scope_department_id uuid references public.portal_departments(id) on delete restrict,
  scope_employee_id uuid references public.portal_employees(id) on delete restrict,
  granted_by uuid not null references public.profiles(id) on delete restrict,
  granted_at timestamptz not null default now(), expires_at timestamptz,
  revoked_at timestamptz, revoked_by uuid references public.profiles(id) on delete restrict,
  reason text not null check (btrim(reason) <> ''),
  check (expires_at is null or expires_at > granted_at),
  check ((revoked_at is null) = (revoked_by is null)),
  check ((scope_kind='all' and scope_department_id is null and scope_employee_id is null)
      or (scope_kind='department' and scope_department_id is not null and scope_employee_id is null)
      or (scope_kind='employee' and scope_employee_id is not null and scope_department_id is null)),
  check (permission_code <> 'portal.audit.read' or scope_kind='all')
);
create unique index portal_permissions_all_idx on public.portal_user_permissions(profile_id,permission_code) where scope_kind='all' and revoked_at is null;
create unique index portal_permissions_dept_idx on public.portal_user_permissions(profile_id,permission_code,scope_department_id) where scope_kind='department' and revoked_at is null;
create unique index portal_permissions_emp_idx on public.portal_user_permissions(profile_id,permission_code,scope_employee_id) where scope_kind='employee' and revoked_at is null;
create index portal_permissions_lookup_idx on public.portal_user_permissions(profile_id,permission_code,expires_at);
```
Un único registro sin revocar por combinación (incluidos vencidos, que se cierran antes de renovar); no insertar duplicados ni retrofechar. Revocación/renovación bajo bloqueo por perfil. No asignar roles automáticamente por perfiles legacy. Bootstrap de Dirección: procedimiento excepcional auditado para perfiles identificados fuera de GitHub; no habilitar autoasignación; ninguna clave secreta en navegador. Operaciones de asignación requieren autorización institucional explícita (pendiente quién y quórum), sin autoasignarse privilegios ni ampliar el concedente; fail closed.

Catálogo técnico propuesto (no seed de grants): `portal.employees.read`, `portal.employees.manage`, `portal.access.manage`, `portal.organization.read`, `portal.organization.manage`, `portal.documents.manage`, `portal.documents.read`, `portal.requests.create`, `portal.requests.read`, `portal.approval_rules.manage`, `portal.delegations.manage`, `portal.permissions.manage`, `portal.roles.manage`, más `portal.salaries.read`, `portal.contract_documents.read`, `portal.evaluations.read`, `portal.audit.read`. Los cuatro últimos siempre explícitos y vigentes, incluida Dirección; gestionar archivos no equivale a verlos. Las capacidades candidatas no son concesiones: D12 gobierna quién puede conceder, D13 ámbito de audit.read (all en ilustración NO aprobado), D19 módulos no modelados. La facultad de aprobar requiere rol de autoridad explícito + paso + elegibilidad + delegación cuando corresponda, no solo un permiso de lectura. No activar catálogos con permisos sin revisión.

## Fase 3 — solicitudes y votos

```sql
create table public.portal_approval_types (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (btrim(code) <> ''),
  name text not null check (btrim(name) <> ''), description text,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete restrict,
  updated_at timestamptz, updated_by uuid references public.profiles(id) on delete restrict
);
create table public.portal_approval_rules (
  id uuid primary key default gen_random_uuid(),
  approval_type_id uuid not null references public.portal_approval_types(id) on delete restrict,
  version integer not null check (version > 0),
  scope_kind text not null check (scope_kind in ('all','department','employee')),
  scope_department_id uuid references public.portal_departments(id) on delete restrict,
  scope_employee_id uuid references public.portal_employees(id) on delete restrict,
  management_can_approve boolean not null default false,
  direction_final_required boolean not null default true,
  stage_config jsonb not null check (jsonb_typeof(stage_config)='array'),
  active_from timestamptz not null, active_until timestamptz,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id) on delete restrict,
  unique (approval_type_id,version), unique (id,approval_type_id),
  check (active_until is null or active_until > active_from),
  check (management_can_approve or direction_final_required),
  check ((scope_kind='all' and scope_department_id is null and scope_employee_id is null)
      or (scope_kind='department' and scope_department_id is not null and scope_employee_id is null)
      or (scope_kind='employee' and scope_employee_id is not null and scope_department_id is null))
);
create index portal_rules_lookup_idx on public.portal_approval_rules(approval_type_id,active,active_from);
create index portal_rules_scope_idx on public.portal_approval_rules(scope_kind,scope_department_id,scope_employee_id);

create table public.portal_approval_delegations (
  id uuid primary key default gen_random_uuid(),
  delegator_profile_id uuid not null references public.profiles(id) on delete restrict,
  delegate_profile_id uuid not null references public.profiles(id) on delete restrict,
  approval_type_id uuid not null references public.portal_approval_types(id) on delete restrict,
  scope_kind text not null check (scope_kind in ('all','department','employee')),
  scope_department_id uuid references public.portal_departments(id) on delete restrict,
  scope_employee_id uuid references public.portal_employees(id) on delete restrict,
  valid_from timestamptz not null, valid_until timestamptz not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz, revoked_by uuid references public.profiles(id) on delete restrict,
  reason text not null check (btrim(reason) <> ''),
  limits jsonb not null default '{}' check (jsonb_typeof(limits)='object'),
  check (delegate_profile_id <> delegator_profile_id),
  check (valid_until > valid_from),
  check ((revoked_at is null) = (revoked_by is null)),
  check ((scope_kind='all' and scope_department_id is null and scope_employee_id is null)
      or (scope_kind='department' and scope_department_id is not null and scope_employee_id is null)
      or (scope_kind='employee' and scope_employee_id is not null and scope_department_id is null))
);
create index portal_delegation_lookup_idx on public.portal_approval_delegations(delegate_profile_id,approval_type_id,valid_from,valid_until);
create index portal_delegation_grantor_idx on public.portal_approval_delegations(delegator_profile_id);

create table public.portal_approval_requests (
  id uuid primary key default gen_random_uuid(),
  request_number text not null unique check (btrim(request_number) <> ''),
  approval_type_id uuid not null references public.portal_approval_types(id) on delete restrict,
  requested_by uuid not null references public.profiles(id) on delete restrict,
  employee_id uuid references public.portal_employees(id) on delete restrict,
  department_id uuid references public.portal_departments(id) on delete restrict,
  previous_request_id uuid references public.portal_approval_requests(id) on delete restrict,
  revision integer not null default 1 check (revision > 0),
  payload jsonb not null default '{}' check (jsonb_typeof(payload)='object'),
  status text not null default 'draft' check (status in ('draft','pending_management','pending_direction','approved','rejected','returned','cancelled')),
  rule_id uuid, rule_snapshot jsonb,
  foreign key (rule_id,approval_type_id) references public.portal_approval_rules(id,approval_type_id) on delete restrict,
  submitted_at timestamptz, resolved_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz,
  check (previous_request_id is distinct from id),
  check ((rule_id is null) = (rule_snapshot is null)),
  check (rule_snapshot is null or jsonb_typeof(rule_snapshot)='object'),
  check (status in ('draft','cancelled') or (submitted_at is not null and rule_id is not null)),
  check (submitted_at is null or rule_id is not null),
  check ((status in ('approved','rejected','returned','cancelled')) = (resolved_at is not null))
);
create index portal_requests_actor_idx on public.portal_approval_requests(requested_by,created_at desc);
create index portal_requests_status_idx on public.portal_approval_requests(status,created_at);
create index portal_requests_type_idx on public.portal_approval_requests(approval_type_id,status);
create index portal_requests_employee_idx on public.portal_approval_requests(employee_id);
create index portal_requests_department_idx on public.portal_approval_requests(department_id);
create index portal_requests_previous_idx on public.portal_approval_requests(previous_request_id);

create table public.portal_approval_steps (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.portal_approval_requests(id) on delete restrict,
  step_number smallint not null check (step_number > 0),
  authority_level text not null check (authority_level in ('management','direction')),
  assigned_to uuid references public.profiles(id) on delete restrict,
  required_approvals smallint not null check (required_approvals > 0),
  config_snapshot jsonb not null check (jsonb_typeof(config_snapshot)='object'),
  deadline_at timestamptz,
  decision text not null default 'waiting' check (decision in ('waiting','pending','approved','rejected','returned','cancelled')),
  created_at timestamptz not null default now(), resolved_at timestamptz,
  unique (request_id,step_number),
  check (assigned_to is null or required_approvals = 1),
  check ((decision in ('approved','rejected','returned','cancelled')) = (resolved_at is not null))
);
create unique index portal_one_pending_step_idx on public.portal_approval_steps(request_id) where decision='pending';
create index portal_steps_assigned_idx on public.portal_approval_steps(assigned_to,decision);

-- Única entidad adicional propuesta: electores explícitos e inmutables.
create table public.portal_approval_step_assignees (
  step_id uuid not null references public.portal_approval_steps(id) on delete restrict,
  voter_profile_id uuid not null references public.profiles(id) on delete restrict,
  delegation_id uuid references public.portal_approval_delegations(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (step_id,voter_profile_id)
);
create index portal_step_assignees_voter_idx on public.portal_approval_step_assignees(voter_profile_id,step_id);

create table public.portal_approval_step_votes (
  id uuid primary key default gen_random_uuid(),
  step_id uuid not null, voter_profile_id uuid not null,
  foreign key (step_id,voter_profile_id) references public.portal_approval_step_assignees(step_id,voter_profile_id) on delete restrict,
  unique (step_id,voter_profile_id),
  delegation_id uuid references public.portal_approval_delegations(id) on delete restrict,
  decision text not null check (decision in ('approved','rejected','returned','abstained')),
  comment text, voted_at timestamptz not null default now()
);
create index portal_votes_actor_idx on public.portal_approval_step_votes(voter_profile_id,voted_at desc);
create index portal_votes_decision_idx on public.portal_approval_step_votes(step_id,decision);
```

### Reglas de consistencia transaccional

La entidad adicional de electores se justifica porque dos votos distintos requieren identidades verificables, FKs, denominador estable y no alterar retroactivamente una etapa al cambiar los roles. Se conservan las 17 entidades históricas ilustradas, no se decide ahora si la generación/historia de vínculo, aprobación institucional e idempotencia requerirán entidades/columnas adicionales. Cada etapa incluye snapshot de versión; el JSON de configuración debe validarse al publicar (esquema estricto, campos requeridos, enum, valores y candidatos) y al enviar. No confiar en JSON del cliente para autoridad. Ejemplo de claves, sin valores de negocio: order, authority_level, eligible_profiles (FK validadas al materializar), mode (individual/majority/unanimity/threshold), threshold, reject_policy, abstain_policy, no_response_policy, deadline, return_policy, cancel_policy, delegation_allowed. El plazo comienza según evento decidido, no por default. El umbral de mayoría de N electores es floor(N/2)+1, unanimidad N, individual 1, umbral 1..N; solo si modalidad y denominador fueron aprobados. La abstención no se cuenta como aprobación; cualquier cambio del denominador, invalidez posterior, veto, empate o vencimiento requiere política aprobada. Si falta una condición, no resolver. La regla congelada debe concordar con flags de Gerencia/Dirección y pasos; no se crea un tipo activo sin aprobación.

Delegaciones: Dirección activa y habilitada, concesión expresa dentro de su autoridad; destino Gerencia explícita; no autoasignación, no subdelegación. Validar límites configurados de tipo, ámbito, monto/condición si existen; cualquier condición desconocida deniega. No seleccionar entre varias delegaciones coincidentes por casualidad: exigir identificador asignado al elector y coincidencia inequívoca según política aprobada. Revocación y expiración se comprueban al votar, incluido estado/autoridad actual del delegante y alcance de la concesión; bloquear registro de delegación y roles/permisos relevantes en orden estable junto a solicitud/etapa para evitar carreras. Una revocación confirmada antes del punto de decisión tras adquirir bloqueos impide el nuevo voto; si el voto se confirmó primero, tratamiento del voto ya registrado pendiente. No borrar el historial.

Enviar: comprobar sesión, permiso y filas del actor, catálogo/rule activa y exactamente una coincidencia, payload con campos permitidos no sensibles, ámbito derivado en BD. Generar número único en servidor con secuencia/UUID y formato aprobado (no count+1). Congelar regla/alcance/config/pasos ordenados/electores, excluir solicitante y verificar que aún es posible el umbral; si una solicitud se hace en nombre propio o de otro empleado, validar conflictos, sin autoaprobación. Validar asignación individual vs grupo, etapa de Gerencia vs Dirección, y que un cierre de Gerencia no sustituya etapa final requerida. Crear pasos waiting, activar solamente el primero y cambiar status a pending_management o pending_direction atómicamente. Si falta configuración -> no envío.

Votar: bloquear solicitud FOR UPDATE, paso activo FOR UPDATE, y autoridad/delegación viva; identidad auth.uid(), sesión activa, elector asignado, no solicitante ni empleado beneficiario en caso de conflicto (regla conservadora propuesta, pendiente precisión del negocio); también impedir que un delegante interesado delegue para eludir autoaprobación. Validar que decisión procede según config, plazo y estado. Insertar voto con actor/fecha reales, sin upsert; constraint UNIQUE protege concurrencia. Contar votos según regla congelada, incluyendo validación de rechazo/no respuesta/abstención aprobada. Si resuelve una etapa, marcarla resuelta y activar la siguiente o cerrar solicitud exactamente una vez. Auditar dentro de la misma transacción. Si no concluye, permanece pendiente. Si revoca autoridad de candidato no se reasigna silenciosamente; tratar quórum imposible conforme a decisión pendiente. Comentarios no sensibles. No permitir edición de votos o de solicitudes enviadas. Devolución/corrección según política, nueva solicitud vinculada con revisión incrementada y nueva evaluación; no reusar votos. Cancelación solamente comando autorizado y estado permitido, cancelar pasos pendientes/waiting y resolver fecha. No se define aprobación automática por timeout.

## Fase 4 — auditoría inmutable de aplicación

```sql
create table public.portal_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references public.profiles(id) on delete restrict,
  action text not null check (btrim(action) <> ''),
  entity_type text not null check (entity_type like 'portal_%'),
  entity_id uuid, occurred_at timestamptz not null default now(),
  before_state jsonb, after_state jsonb,
  context jsonb not null check (jsonb_typeof(context)='object'),
  metadata jsonb not null default '{}' check (jsonb_typeof(metadata)='object'),
  check (before_state is null or jsonb_typeof(before_state)='object'),
  check (after_state is null or jsonb_typeof(after_state)='object')
);
create index portal_audit_time_idx on public.portal_audit_log(occurred_at desc);
create index portal_audit_actor_idx on public.portal_audit_log(actor_profile_id,occurred_at desc);
create index portal_audit_entity_idx on public.portal_audit_log(entity_type,entity_id);
```
Trazas por comando/trigger protegido con proyección explícita: actor real, tipo de acción, UUID, hora, estados antes/después (p.ej. estado, IDs y versión no sensibles), contexto del servidor (correlation_id generado, canal, operación, resultado, id de solicitud/etapa si corresponde). No guardar contraseña, JWT, key, email, IP cruda, sueldo, texto de contrato/evaluación o contenido documental. Para datos restringidos, traza de cambio sin valor y retención pendiente. Si falla la auditoría de un cambio exitoso, revertir la transacción; intentos rechazados se registran en canal de seguridad separado/redactado porque una transacción revertida no conserva su INSERT. No permitir escritura de logs desde app; actor nulo solo en contexto técnico controlado. Un owner/superusuario puede alterar físicamente registros: la inmutabilidad es frente a usuarios de aplicación, no una garantía contra administradores de BD; definir backups y exportación protegida.

## Fase 5 — permisos, funciones y RLS

**Importante:** los fragmentos de fases 1–5 se aplicarían dentro de transacciones autorizadas por fase, sin publicar una tabla sin RLS y revocando grants por defecto antes de que la tabla sea accesible. El siguiente ejemplo se aplica a cada tabla en la misma transacción en que se crea, antes de COMMIT; no alterar grants de esquema compartido ni defaults globales. Confirmar permisos heredados efectivos. Todas las funciones finales se escribirán y probarán antes de conceder acceso; si faltan, no conceder SELECT/EXECUTE.


```sql
-- Ejemplo documental, repetir explícitamente por cada una de las 17 tablas.
alter table public.portal_employees enable row level security;
revoke all on table public.portal_employees from public, anon, authenticated;
-- No conceder hasta que exista helper probado y política activa.
-- Se propone mantener INSERT, UPDATE, DELETE y TRUNCATE revocados.
```

### Matriz por tabla (alcance mínimo)

En todo SELECT se requiere gate de identidad/vínculo/estado laboral y al menos un rol portal vigente, permiso/política aprobada y predicados de ámbito (excepto inexistencia de política/grant, que deniega). El nombre de los helpers y RPC es propuesta; no se presuponen existentes. Para las tablas de lectura autorizada, GRANT mínimo por columna/proyección segura a authenticated exclusivamente tras pruebas; las demás no tienen GRANT ni política directa. Los GRANT SELECT de tabla completa en el bloque histórico son ilustrativos y NO satisfacen el contrato de columnas sin rediseño REV-07. Ningún cliente tiene INSERT/UPDATE/DELETE/TRUNCATE directo en esta fase; no crear políticas permisivas para esas operaciones. Esto es más restrictivo que publicar CRUD y permite auditar cada cambio.

| Tabla | Lectura (proyección + GRANT + política) | INSERT (comando) | UPDATE (comando) | DELETE |
|---|---|---|---|---|
| portal_departments | Activo + organization.read; solo registros activos, gestión con scope correspondiente | organization.manage | organization.manage, desactivar | No |
| portal_positions | Activo + organization.read y departamento autorizado, solo activo salvo gestión | organization.manage | organization.manage sin ciclos | No |
| portal_employees | can_read_employee(id), campos base | employees.manage (ámbito y códigos servidor) | employees.manage campos operativos; access.manage separado para vínculo/estado | No |
| portal_employee_history | can_read_employee(employee_id) y eventos base no sensibles | employees.manage, evento controlado | No, corrección por evento | No |
| portal_employee_documents | can_read_document(id); también protege metadata | documents.manage + ámbito, validación clase/archivo | estado/revocación controlados, no reclasificar para exponer | No |
| portal_employee_position_history | can_read_employee(employee_id) | organization.manage y alcance de empleado/puesto | cerrar periodo con comando | No |
| portal_user_roles | Sin lectura directa; proyección propia/gestor autorizado | roles.manage + mandato de ejecución D12 tras decisión institucional aprobada | revocar, no reasignar | No |
| portal_permission_catalog | Sin lectura directa; proyección de catálogo para gestor autorizado | instalación controlada | versionar/revisar, no desde cliente | No |
| portal_user_permissions | Sin lectura directa; proyección propia/gestor autorizado | permissions.manage + mandato de ejecución D12, decisión institucional y ámbito | revocar/renovar, sin ampliar existente | No |
| portal_approval_types | Sin lectura directa; proyección de tipos solicitables | approval_rules.manage + mandato D12 tras decisión institucional de Dirección | activar/desactivar tras decisión | No |
| portal_approval_rules | Sin lectura directa; candidato/gestor ve proyección pertinente | nueva versión por actor con permiso y mandato D12 tras aprobación institucional | activar/cerrar bajo bloqueo; no alterar snapshot | No |
| portal_approval_delegations | Sin lectura directa; Dirección autorizada / delegado propio ve metadatos necesarios | delegations.manage + mandato D12 tras aprobación institucional de Dirección | revocar con auditoría | No |
| portal_approval_requests | can_read_request(id), payload estrictamente no sensible | requests.create y ámbito, actor real | draft/control de transición, sin mutación directa | No |
| portal_approval_steps | Sin lectura directa; proyección por solicitud autorizada y ámbito | envío transaccional | transiciones validadas | No |
| portal_approval_step_assignees | Sin lectura directa; proyección mínima de propia asignación, gestor autorizado | envío transaccional | No | No |
| portal_approval_step_votes | Sin lectura directa; proyección propia o decisores autorizados conforme futura política de confidencialidad de votos | vote, función transaccional | No | No |
| portal_audit_log | audit.read explícito + gate y ámbito aprobado; global pendiente D13, sin acceso bruto | exclusivamente auditor controlado | No | No |

La lectura de estructura se limita a ámbitos concedidos; publicación general requiere permiso funcional explícito. Lectura de expediente propio mediante relación validada; lectura ajena por employees.read + ámbito; supervisor requiere relación directa vigente además de autorización, no se expande por cadenas. El expediente base no contiene otras PII restringidas. Para documentos, exigir acceso a expediente, documents.read y ámbito autorizado, y, si clase contract/salary/evaluation, además su permiso sensible explícito vigente con ámbito; unknown/quarantine/pending/revoked se deniega. Para solicitud (C02): borrador reservado a propia con relación y permiso/política aprobada; ajena ordinaria requests.read + ámbito/relación; elector de enviada/etapa elegible solo proyección necesaria con autorización expresa de lectura D13, alcance congelado y vivo, sin payload restringido. No por voto. Lectura histórica y detalle de votos quedan pendientes D06/D13/D20. Aprobador no obtiene acceso a expediente ni documentos por su voto.

### Ayudantes (contratos y privilegios)

Preferir SECURITY INVOKER para consultas de servidor con JWT del usuario bajo RLS. Los helpers de RLS que consultan identidad/roles/permisos/recursos internos podrían ser SECURITY DEFINER exclusivamente para romper recursión o acceder a filas privadas. Ubicarlos en esquema nuevo no expuesto `portal_private`, con dueño NOLOGIN controlado y privilegios mínimos (sin SUPERUSER/BYPASSRLS, sin propiedad de objetos Gestión; revisar lectura permitida de profiles). Los helpers no leen por actor arbitrario, validan auth.uid() no nulo y no anónimo, usan nombres completamente cualificados, search_path vacío, sin SQL dinámico ni parámetros de nombre de tabla. El dueño de las tablas portal puede omitir RLS de sus propias tablas, de modo que el helper debe restringir explícitamente filas y columnas, sin devolver registros completos. Documentar qué owner puede acceder a qué tabla; no utilizar postgres/service_role como dueño de helpers con privilegios excesivos. Si se decide FORCE RLS, diseñar acceso interno explícito para el owner que no introduzca recursión; probar grants efectivos.

| Función | Entrada | Resultado / comprobaciones |
|---|---|---|
| portal_private.is_eligible_identity (propuesto) | ninguna | boolean: auth.uid no nulo, no anónimo, profiles activo, onboarding y cambio clave false, expediente vínculo vigente enabled, estado laboral elegible confirmado; no invoca roles |
| portal_private.is_active_user | ninguna | boolean: elegibilidad anterior + al menos una asignación portal vigente de ese vínculo; comprobación de asignación sin recursión |
| portal_private.has_role | role_code | boolean: gate completo y asignación explícita vigente del vínculo (valid_from <= instante; valid_until nulo o mayor; sin revocación) |
| portal_private.has_permission | permission_code, employee_id opcional, department_id opcional | boolean: gate, permiso explícito vigente del vínculo, ámbito exacto; si recurso es empleado, derivar dept de BD, no aceptar departamento contradictorio; para operación global exigir all |
| portal_private.can_read_employee | employee_id | boolean: gate y expediente propio con permiso/política de campos aprobada o permiso explícito y scope; supervisor solo subordinado asignado directo; no autoridad por rol legacy |
| portal_private.can_manage_employee | employee_id | boolean: permiso funcional + ámbito; gestión de acceso, roles y cambios sensibles se validan por separado |
| portal_private.can_read_document | document_id | boolean: acceso de expediente y autorización documental específica + clase no restringida o permiso sensible; solo ready |
| portal_private.can_read_request | request_id | boolean (contrato, no código): gate + solicitante con relación y permiso/política propia aprobada; o requests.read vigente y scope/relación; o elector de solicitud enviada/etapa elegible con autorización expresa de lectura D13. Proyección mínima no sensible, no por voto |
| portal_private.can_approve | request_id | boolean: etapa pendiente, actor/elector y vínculo congelados vigentes, autoridad y delegación exacta aplicable a tipo/etapa/efecto, nunca solicitante ni delegado de solicitante; no sustituye revalidación en comando transaccional |
| portal_private.can_read_organization | department_id | boolean: lectura/gestión de estructura con scope coherente, departamento activo salvo permiso de gestión |
| portal_private.can_read_audit | firma y alcance pendientes D13 | boolean (contrato, no código): gate + permiso audit.read vigente y ámbito D13 aprobado; `all` solo alternativa histórica, no habilitar hasta decisión y prueba |
| portal_private.can_read_object | bucket_id, object_name | boolean: bucket reservado y coincidencia exacta con storage_path de documento ready y can_read_document |

Ejemplo histórico de contrato SQL de helper privilegiado, **no ejecutar ni aplicar grants de tabla completa**: no se implementa el predicado base en este fragmento hasta validar flags/catálogos y los permisos existentes de profiles. Una implementación incompleta debe retornar false; no otorgar EXECUTE hasta completar pruebas.


```sql
-- Patrón, no función completa.
-- CREATE SCHEMA portal_private AUTHORIZATION <owner_portal_controlado>;
-- REVOKE ALL ON SCHEMA portal_private FROM PUBLIC, anon, authenticated;
-- GRANT USAGE ON SCHEMA portal_private TO authenticated; -- solo resolución de helpers necesarios
-- CREATE FUNCTION portal_private.can_read_employee(target_id uuid)
-- RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
-- AS $$ ... predicado completo revisado, auth.uid(), tablas fully qualified ... $$;
-- ALTER FUNCTION portal_private.can_read_employee(uuid) OWNER TO <owner_minimo>;
-- REVOKE ALL ON FUNCTION portal_private.can_read_employee(uuid) FROM PUBLIC, anon, authenticated;
-- GRANT EXECUTE ON FUNCTION portal_private.can_read_employee(uuid) TO authenticated;
-- No publicar schema portal_private en Data API; no conceder CREATE a roles app.

-- SQL ilustrativo tras definir helpers probados:
create policy portal_employees_read on public.portal_employees
  for select to authenticated
  using ((select portal_private.is_active_user()) and portal_private.can_read_employee(id));
create policy portal_history_read on public.portal_employee_history
  for select to authenticated
  using ((select portal_private.is_active_user()) and portal_private.can_read_employee(employee_id));
create policy portal_document_read on public.portal_employee_documents
  for select to authenticated
  using ((select portal_private.is_active_user()) and portal_private.can_read_document(id));
create policy portal_position_history_read on public.portal_employee_position_history
  for select to authenticated
  using ((select portal_private.is_active_user()) and portal_private.can_read_employee(employee_id));
create policy portal_departments_read on public.portal_departments
  for select to authenticated
  using ((select portal_private.is_active_user()) and portal_private.can_read_organization(id));
create policy portal_positions_read on public.portal_positions
  for select to authenticated
  using ((select portal_private.is_active_user()) and portal_private.can_read_organization(department_id)
    and (active or portal_private.has_permission('portal.organization.manage',null,department_id)));
create policy portal_requests_read on public.portal_approval_requests
  for select to authenticated
  using ((select portal_private.is_active_user()) and portal_private.can_read_request(id));
create policy portal_audit_read on public.portal_audit_log
  for select to authenticated
  using ((select portal_private.is_active_user()) and (select portal_private.can_read_audit()));
-- Habilitar grants únicamente después de verificar las políticas:
grant select on public.portal_departments, public.portal_positions,
 public.portal_employees, public.portal_employee_history, public.portal_employee_documents,
 public.portal_employee_position_history, public.portal_approval_requests,
 public.portal_audit_log to authenticated;
```

No SELECT directo sobre tablas internas. Si más adelante se necesita editar directamente una columna no privilegiada, exigir GRANT UPDATE por columnas + SELECT + RLS USING del estado anterior y WITH CHECK del nuevo, validación de actor, trigger controlado de timestamps/auditoría y constraints; no habilitarlo ahora. RLS protege filas, no columnas; vistas con security_invoker=true si versión soportada, con grants seguros y proyección mínima, sin vistas owner-bypass. Evitar que otro permiso heredado, una función antigua o RPC amplio vuelva accesible lo denegado. Los índices de scope/relaciones se validarán con EXPLAIN y volumen sintético.

### Comandos transaccionales (contratos pendientes de implementación)

Comandos propuestos: create_employee, edit_employee, set_access_status, assign_position, append_employee_history, reserve_document, finalize_document, revoke_document, grant/revoke_portal_role, grant/revoke_permission, publish_approval_rule, grant/revoke_delegation, create_request, submit_request, vote_on_step, cancel_request, return_request, resubmit_request. Los comandos aceptan solo argumentos de negocio permitidos, no created_by, actor, estados derivados, permisos, rule_snapshot o fechas de voto. Para la interfaz API, proponer wrappers públicos SECURITY INVOKER con firma reducida, autenticados por JWT y que llamen solamente a una función interna SECURITY DEFINER específica cuando una escritura no puede realizarse bajo RLS (no SQL arbitrario). Revocar EXECUTE default a PUBLIC/anon en ambas y limitar a authenticated únicamente funciones validadas. La función interna valida al usuario real y todos los límites incluso si es llamada directamente: el wrapper no es un perímetro de seguridad. No utilizar service_role para CRUD regular ni aceptar su rol como actor. Verificar permisos/ownership, bloqueo y RLS en la revisión posterior. Registrar éxito en auditoría atómica; errores sanitizados e idempotencia por operación cuando corresponda. Si falla cualquier validación, rollback completo, sin mutación parcial.

## Fase 6 — Storage privado (propuesta, pendiente autorización específica)

Bucket reservado exclusivo del portal (nombre técnico propuesto portal-employee-documents, sin creación). Cada ruta se genera en servidor con IDs opacos: empleado/documento/objeto aleatorio; sin nombres ni cédula. Una reserva DB pending autoriza solo ruta exacta, bucket, usuario y clase/ámbito; validar allowlist MIME y contenido (no confiar en extensión), límite tamaño, antivirus si se aprueba, integridad y propietario antes de marcar ready. Subidas sin upsert; no expedir URL pública. Conservar archivos revocados de acuerdo con retención futura; limpieza de huérfanos controlada y auditada. Storage y PostgreSQL no comparten una transacción HTTP; usar estados pending/ready/revoked, reintentos idempotentes y compensación limitada a objetos propios de portal, nunca borrar por prefijo ancho. Descarga autenticada consulta permiso en cada acceso, o URL firmada corta emitida solo tras can_read_document; ya emitida es un bearer token hasta expirar, no promete revocación inmediata. Si el negocio exige revocación inmediata, usar descarga autenticada/proxy sin cache y bloquear cualquier emisión directa de URL firmada por Storage API o ruta alternativa; probar distinción de operaciones soportada por la versión real. Un proxy solo no basta si SELECT permite firmar. No registrar URL firmada en logs/DB.

Propuesta de predicado Storage SELECT: `bucket_id = 'portal-employee-documents' AND portal_private.can_read_object(bucket_id,name)` para authenticated; INSERT solo reserva pendiente válida por función específica, objeto exacto y actor; no UPDATE, DELETE directos (sin sobrescritura). No tocar objetos existentes ni políticas genéricas. Las políticas permisivas PostgreSQL se combinan por OR; si hay una política ajena que abarque el bucket, no basta agregar una permisiva propia. Validar políticas efectivas en entorno aislado; si no hay aislamiento sin cambiar políticas de Gestión, bloquear hasta aprobación específica (considerar guardia restrictiva condicional solo para bucket portal después de revisión). No aplicar RLS global de storage ni conceder permisos sobre buckets de Gestión. Bucket y reglas no se ejecutan ahora.

## Fase 7 — rollback y aprobación

Tabla de dependencias física. Antes de revertir, detener comandos, preservar backups/exportación segura y verificar datos posteriores; nunca ejecutar DROP CASCADE ni usar rollback destructivo para datos reales. Preferir nueva migración correctiva y dejar datos intactos.

| Fase | Orden inverso propuesto |
|---|---|
| 6 | Bloquear uploads/descargas portal; revocar políticas exclusivas del bucket; inventariar/resguardar/transferir objetos; eliminar bucket SOLO vacío y con permiso explícito; verificar otros buckets intactos. |
| 5 | Deshabilitar RPC de aplicación, revocar EXECUTE/GRANT de portal, retirar políticas portal, wrappers, helpers y schema privado solo después de revisar dependencias. Mantener RLS activa mientras existan tablas; no dejar tabla accesible. |
| 4 | Preservar export seguro y retención de portal_audit_log; retirar triggers privados antes de cualquier eliminación autorizada. |
| 3 | votes → assignees → steps → requests → delegations → rules → types; considerar FKs y datos históricos. |
| 2 | user_permissions → permission_catalog; user_roles. |
| 1 | employee_position_history → employee_documents → employee_history → employees → positions → departments; FKs autorreferenciales requieren revisión antes de borrar datos. |
| 0 | Retirar únicamente privilegios/roles específicos creados por la futura migración, nunca los de Gestión. Validar inventario de objetos, datos y derechos antes/después. |

Cada fase requiere: script revisado, prueba con fixtures sintéticos, aplicación y rollback en base desechable, revisión de constraints, grants, RLS y Storage, prueba de no regresión de perfiles/objetos ajenos y autorización. Los planes del proyecto no autorizan ni sustituyen la ejecución de dichas pruebas. [Plan de pruebas](plan-pruebas-autorizacion.md), [matriz RLS](matriz-acceso-rls.md).

## Lista de bloqueos físicos de revisión 31/12/2026 (no SQL)

C01–C06: las CHECK, DEFAULT y los ejemplos DDL preservados abajo/arriba son históricos; no equivalen a las condiciones normativas del contrato P0. C01: CHECK audit.read/all es alternativa física pendiente D13. C02: helper de solicitudes debe separar tres vías autorizadas. C03: no aprobación automática por falta de respuesta mientras D05 pendiente. C04: RLS/grants cerrados en cada tabla portal incluidas internas desde creación. C05: aprobar institucionalmente y ejecutar técnicamente con mandato/permiso/evidencia, D12 sin resolver. C06: `direction_final_required` y `management_can_approve` se validarán explícitamente según D02/D08/D12 y etapas/efecto autorizado; DEFAULT y CHECK históricos no bastan. Ninguna de estas notas modifica los bloques SQL ni permite copiarlos a migraciones.

| Hallazgo | Insuficiencia concreta de los fragmentos | Requisito de rediseño y prueba antes de DDL |
|---|---|---|
| REV-02 | CHECK de enabled exige profile_id no nulo, pero no estado laboral elegible, flags ni rol vigente. | Comando de activación separado, gate completo y predicados de recurso; no confiar en CHECK local para estados de otras tablas. |
| REV-03/REV-04 | profile_id nullable UNIQUE y FK RESTRICT; grants/roles/delegaciones/electores referencian solamente perfil. | Generación/identidad de vínculo vigente (o mecanismo equivalente comprobable), historia y revocación atómica; probar no resurrección de permisos/voto y resolver baja de perfil compartida D17/D21. |
| REV-05/REV-06 | No evidencia de aprobación, asignación/renovación de rol ni scope institucional de concedente; audit.read all es una CHECK candidata. | Aprobar D01/D12/D13 e invariantes de concesión; verificar actor, mandato, destinatario, scope, vigencia, no autoasignación; supervisor directo adicional, equipo no departamento. No defaults de negocio. |
| REV-07/REV-08 | Los GRANT SELECT de tablas completas abarcan profile_id y flags/acceso, rutas, payload, historial y auditoría JSON; filtros de fila no eliminan columnas. | Sustituir por proyecciones o grants por columna verificados; borrador propio, proyección de elector por etapa, visibilidad histórica D13; negar consulta raw/joins/export/metadata. No permitir payload restringido hasta diseño separado. |
| REV-09 | Regla stage_config solo comprueba tipo array; flags/defaults y scope no garantizan que exista una única regla completa aprobada. Delegación por tipo/scope/limits no prueba etapa/efecto previo vs cierre ni evidencia institucional. | Validación semántica completa, versión/publicación inmutable, evidencia aprobada y límites precisos. No operar regla ambigua ni incompleta; D02–D11/D12. |
| REV-10 | FK de voto a elector por par y FK de delegation_id independiente no garantizan misma delegación; assigned_to puede discrepar; unique de pending no garantiza orden contiguo ni coherencia con estado. | FK/constraint o comando comprobado de fuente exacta (incluido NULL), vínculo vivo, actor/elector, excluir solicitante y delegante solicitante, orden y transición única, quórum congelado; D20 y política de pérdida de elegibilidad D10. Nunca editar electores/votos. |
| REV-11 | Locks descritos sin dominio/orden físico comprobado, timestamp default now() puede preceder a espera; cambios externos de profiles no comparten los locks portal. | Orden común y punto de decisión tras locks con relectura/tiempo BD, reintentos idempotentes, auditoría atómica, coordinación externa verificada o bloqueo de operaciones estrictas; D10/D11/D17. |
| REV-12 | SELECT Storage podría permitir firmar URL directamente; revocar metadata no invalida por sí sola URL firmada emitida. | Aprobar D15, revisar permisos por operación y OR de políticas existentes; prueba de firma directa, TTL o descarga JWT/proxy exclusiva sin bypass. |
| REV-13 | Solo una tabla tiene ejemplo ALTER RLS y REVOKE, helpers son contratos; grants de roles/esquemas y privilegios efectivos desconocidos. | RLS/default deny todas las 17 tablas y futuras tablas portal, incluidas internas/no expuestas, dentro de su transacción; no exponer antes de probar. ACL/owner/EXECUTE/USAGE efectivos y funciones específicas; no alterar defaults compartidos ni usar service_role. |

No se ha corregido el DDL histórico mediante parches SQL en esta etapa. Debe revisarse físicamente en una etapa autorizada, luego de las decisiones y pruebas del [plan de aceptación](plan-pruebas-autorizacion.md). Una coincidencia sintáctica de los fragmentos no demuestra semántica ni RLS. No se aplican comandos a ninguna base.

Referencias de diseño: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [seguridad Data API](https://supabase.com/docs/guides/api/securing-your-api), [Storage access control](https://supabase.com/docs/guides/storage/security/access-control). Verificar versiones y comportamiento exacto en desarrollo aislado antes de implementar.
