# Diccionario de datos propuesto — Portal del Colaborador

> Especificación lógica/física preliminar. No es una migración SQL ni debe ejecutarse en Supabase. Los tipos y restricciones se validarán antes de generar DDL.

## Convenciones comunes

- Identificadores internos: UUID.
- Fechas y horas: timestamptz; fechas laborales sin hora: date.
- Contenido flexible: jsonb solo para snapshots o metadatos controlados, no para sustituir columnas consultables.
- Auditoría: created_at, created_by y, para registros editables, updated_at, updated_by.
- Referencias a identidad: public.profiles(id), nunca correo ni número de empleado como clave Auth.
- Borrado: RESTRICT por defecto para datos históricos; revocar o marcar inactivo en lugar de borrar.
- Todos los códigos y estados deben tener CHECK o FK a catálogo. Los códigos de empleado y números de solicitud deben ser únicos.

## 1. Expediente e identidad

### portal_employees
- id uuid PK.
- employee_code text NOT NULL UNIQUE.
- first_name text NOT NULL; last_name text NOT NULL; display_name text nullable.
- department_id uuid nullable FK portal_departments(id).
- position_id uuid nullable FK portal_positions(id).
- supervisor_employee_id uuid nullable FK portal_employees(id).
- profile_id uuid nullable UNIQUE FK public.profiles(id).
- hire_date date NOT NULL.
- employment_type text NOT NULL: catálogo inicial pendiente.
- employment_status text NOT NULL: catálogo inicial pendiente.
- portal_access_status text NOT NULL: pending, enabled, suspended, revoked.
- created_at timestamptz NOT NULL; created_by uuid FK public.profiles(id).
- updated_at timestamptz; updated_by uuid FK public.profiles(id).
- Índices: employee_code UNIQUE; profile_id UNIQUE (admite múltiples NULL en PostgreSQL); department_id; position_id; supervisor_employee_id; employment_status.
- Reglas: una cuenta Auth como máximo por expediente y viceversa; el acceso no se habilita automáticamente al crear el expediente.

### portal_employee_history
- id uuid PK; employee_id uuid NOT NULL FK portal_employees(id).
- event_type text NOT NULL; title text NOT NULL; description text nullable.
- effective_at timestamptz NOT NULL; created_at timestamptz NOT NULL; created_by uuid NOT NULL FK public.profiles(id).
- Índices: (employee_id, effective_at DESC), (event_type, effective_at DESC).
- Reglas: append-only para usuarios de aplicación; correcciones mediante evento nuevo.

### portal_employee_documents
- id uuid PK; employee_id uuid NOT NULL FK portal_employees(id).
- document_type text NOT NULL; visibility_class text NOT NULL; status text NOT NULL (pending, ready, revoked).
- storage_path text NOT NULL UNIQUE; file_name text NOT NULL; mime_type text nullable; size_bytes bigint nullable.
- uploaded_at timestamptz NOT NULL; uploaded_by uuid NOT NULL FK public.profiles(id).
- Índices: (employee_id, uploaded_at DESC), (visibility_class, document_type).
- Reglas: bucket privado; no guardar URL pública; verificar tamaño y tipo MIME; el acceso al objeto debe comprobar la autorización del registro.

## 2. Estructura organizacional (sin asignaciones reales todavía)

### portal_departments
- id uuid PK; name text NOT NULL; description text nullable; active boolean NOT NULL DEFAULT true.
- created_at timestamptz; created_by uuid FK public.profiles(id); updated_at timestamptz; updated_by uuid FK public.profiles(id).
- Índice UNIQUE sobre nombre normalizado, si se aprueba la regla de no duplicados.

### portal_positions
- id uuid PK; department_id uuid NOT NULL FK portal_departments(id).
- name text NOT NULL; description text nullable.
- reports_to_position_id uuid nullable FK portal_positions(id).
- active boolean NOT NULL DEFAULT true; campos de auditoría.
- Restricción UNIQUE (department_id, name); índice por department_id y reports_to_position_id.
- Reglas: impedir autorreferencia y ciclos jerárquicos mediante validación transaccional; el reporte organizacional no concede autoridad de aprobación.

### portal_employee_position_history
- id uuid PK; employee_id uuid NOT NULL FK portal_employees(id); position_id uuid NOT NULL FK portal_positions(id).
- valid_from date NOT NULL; valid_until date nullable; assigned_by uuid NOT NULL FK public.profiles(id).
- CHECK valid_until IS NULL OR valid_until > valid_from (fin exclusivo propuesto).
- Índice (employee_id, valid_from DESC); evitar periodos vigentes solapados por empleado mediante constraint/validación transaccional.

## 3. Roles y permisos

### portal_user_roles
- id uuid PK; profile_id uuid NOT NULL FK public.profiles(id).
- role_code text NOT NULL: direction, management, administration, supervisor, collaborator.
- valid_from timestamptz NOT NULL; valid_until timestamptz nullable.
- granted_by uuid NOT NULL FK public.profiles(id); granted_at timestamptz NOT NULL; revoked_at timestamptz nullable; revoked_by uuid nullable FK public.profiles(id).
- reason text nullable.
- CHECK valid_until IS NULL OR valid_until > valid_from.
- Índices por profile_id y role_code; índice único parcial para impedir asignaciones sin revocar duplicadas (revocar/cerrar vencida antes de renovar).
- Reglas: la asignación de Dirección y Gerencia se hace explícitamente a perfiles Auth verificados; nunca por nombre o por role actual de Cesi Cake Gestión.

### portal_permission_catalog
- permission_code text PK; description text NOT NULL; sensitivity text NOT NULL.
- Catálogo inicial sensible: portal.salaries.read, portal.contract_documents.read, portal.evaluations.read, portal.audit.read; catálogo funcional propuesto en la especificación SQL, sin concesiones iniciales.

### portal_user_permissions
- id uuid PK; profile_id uuid NOT NULL FK public.profiles(id).
- permission_code text NOT NULL FK portal_permission_catalog(permission_code).
- granted_by uuid NOT NULL FK public.profiles(id); granted_at timestamptz NOT NULL.
- expires_at timestamptz nullable; revoked_at timestamptz nullable; revoked_by uuid nullable FK public.profiles(id); reason text nullable. scope_kind (all, department, employee), scope_department_id, scope_employee_id; ámbito coherente por CHECK/FK. Auditoría requiere ámbito all.
- Índices (profile_id, permission_code), expires_at.
- Reglas: no conceder implícitamente permisos sensibles por ser Dirección, Gerencia o Administración; definir expresamente qué persona los recibe.

## 4. Aprobaciones

### portal_approval_types
- id uuid PK; code text NOT NULL UNIQUE; name text NOT NULL; description text nullable.
- active boolean NOT NULL DEFAULT false; created_at timestamptz; created_by uuid FK public.profiles(id).
- Se crea sin tipos operativos hasta levantar los procesos reales.

### portal_approval_rules
- id uuid PK; approval_type_id uuid NOT NULL FK portal_approval_types(id).
- version integer NOT NULL; scope_kind text NOT NULL: all, department, employee; team pendiente de una relación organizacional aprobada.
- scope_department_id uuid nullable FK portal_departments(id); scope_employee_id uuid nullable FK portal_employees(id).
- management_can_approve boolean NOT NULL DEFAULT false.
- direction_final_required boolean NOT NULL DEFAULT true.
- stage_config jsonb NOT NULL: etapas ordenadas, modalidad/umbral, rechazo, abstención, vencimiento y devolución; esquema validado al publicar, sin defaults operativos.
- active_from timestamptz NOT NULL; active_until timestamptz nullable; active boolean NOT NULL DEFAULT false.
- created_at timestamptz NOT NULL; created_by uuid NOT NULL FK public.profiles(id).
- UNIQUE (approval_type_id, version); CHECK version > 0; CHECK active_until IS NULL OR active_until > active_from. Alcance consistente; configuración completa antes de activar.
- Índices (approval_type_id, active), (scope_kind, scope_department_id), (scope_employee_id).
- Regla: una regla aplicable debe ser inequívoca para una solicitud; resolver prioridad entre alcance general y específico antes de implementar.

### portal_approval_delegations
- id uuid PK; delegator_profile_id uuid NOT NULL FK public.profiles(id).
- delegate_profile_id uuid NOT NULL FK public.profiles(id).
- approval_type_id uuid NOT NULL FK portal_approval_types(id).
- scope_kind text NOT NULL (all, department, employee; team pendiente); scope_department_id uuid nullable FK portal_departments(id); scope_employee_id uuid nullable FK portal_employees(id).
- valid_from timestamptz NOT NULL; valid_until timestamptz NOT NULL.
- granted_at timestamptz NOT NULL; revoked_at timestamptz nullable; revoked_by uuid nullable FK public.profiles(id).
- reason text NOT NULL; limits jsonb (condiciones validadas por regla; desconocidas deniegan).
- CHECK delegate_profile_id <> delegator_profile_id; CHECK valid_until > valid_from.
- Índices por delegate_profile_id, approval_type_id, (valid_from, valid_until).
- Reglas: Dirección concede/revoca; Gerencia no subdelega; validar que delegante tenga autoridad superior y que la delegación no exceda su alcance.

### portal_approval_requests
- id uuid PK; request_number text NOT NULL UNIQUE.
- approval_type_id uuid NOT NULL FK portal_approval_types(id).
- requested_by uuid NOT NULL FK public.profiles(id).
- employee_id uuid nullable FK portal_employees(id); department_id uuid nullable FK portal_departments(id).
- payload jsonb NOT NULL DEFAULT '{}'; únicamente campos no restringidos validados por tipo. status text NOT NULL: draft, pending_management, pending_direction, approved, rejected, returned, cancelled. rule_id nullable FK, previous_request_id nullable FK, revision integer.
- rule_snapshot jsonb nullable en borrador, obligatorio al enviar; submitted_at timestamptz nullable; resolved_at timestamptz nullable.
- created_at timestamptz NOT NULL; updated_at timestamptz nullable.
- Índices (requested_by, created_at DESC), (status, created_at), (approval_type_id, status), employee_id.
- Reglas: tras enviar, payload y alcance no se editan directamente; cambios se registran mediante nueva versión o solicitud relacionada. El snapshot conserva la regla vigente al presentar.

### portal_approval_steps
- id uuid PK; request_id uuid NOT NULL FK portal_approval_requests(id).
- step_number smallint NOT NULL; authority_level text NOT NULL: management o direction.
- assigned_to uuid nullable FK public.profiles(id); NULL significa grupo de autoridades elegibles, no acceso público.
- required_approvals smallint NOT NULL; config_snapshot jsonb NOT NULL; deadline_at timestamptz nullable.
- decision text NOT NULL: waiting, pending, approved, rejected, returned, cancelled.
- resolved_at timestamptz nullable.
- UNIQUE (request_id, step_number); CHECK required_approvals >= 1.
- Índices (assigned_to, decision), (request_id, step_number).
- Reglas: no permitir UPDATE directo desde cliente; el estado se calcula desde los votos válidos. No usar un único decided_by cuando la etapa pueda requerir varias personas.

### portal_approval_step_assignees (adición técnica propuesta)
- step_id uuid FK portal_approval_steps(id), voter_profile_id uuid FK public.profiles(id); PK compuesta; delegation_id uuid nullable FK portal_approval_delegations(id).
- Materializa el electorado congelado al envío; evita duplicados y cambios de denominador por cambios de roles. No habilita un voto sin comprobar autoridad viva. No se edita desde cliente.

### portal_approval_step_votes
- id uuid PK; step_id uuid NOT NULL FK portal_approval_steps(id); voter_profile_id uuid NOT NULL FK public.profiles(id).
- decision text NOT NULL: approved, rejected, returned, abstained (las dos últimas solo si se permiten por regla). FK compuesta (step_id, voter_profile_id) a electores; delegation_id nullable (fuente validada).
- comment text nullable; voted_at timestamptz NOT NULL.
- UNIQUE (step_id, voter_profile_id); índices (voter_profile_id, voted_at DESC), (step_id, decision).
- Reglas: append-only; un voto por persona y etapa; el servidor valida autoridad vigente, elegibilidad, alcance, delegación, no autoaprobación y etapa pendiente. No permitir voto duplicado ni voto de alguien que no pertenece al grupo autorizado. La política de rechazo y quorum se definirá por tipo de trámite antes de implementar.

## 5. Auditoría

### portal_audit_log
- id uuid PK; actor_profile_id uuid nullable FK public.profiles(id).
- action text NOT NULL; entity_type text NOT NULL; entity_id uuid nullable.
- occurred_at timestamptz NOT NULL; before_state y after_state jsonb nullable; context jsonb NOT NULL; metadata jsonb NOT NULL DEFAULT '{}'. Proyecciones redactadas y contextos generados por servidor.
- Índices (occurred_at DESC), (actor_profile_id, occurred_at DESC), (entity_type, entity_id).
- Reglas: append-only; no incluir credenciales, tokens, secretos ni contenido de documentos. Lectura restringida.

## 6. Decisiones técnicas que deben cerrarse antes de DDL

1. Definir catálogos finales de employment_type, employment_status, document_type, visibility_class y estados de solicitudes.
2. Decidir si Dirección aprueba por una persona autorizada, por varias o por quorum, y si un rechazo individual detiene la etapa. El modelo de votos permite representar las alternativas sin asumir una regla.
3. Definir el comportamiento de Gerencia: aprobación final delegada o visto bueno previo a Dirección, por tipo de asunto.
4. Definir estrategia de número de empleado y número de solicitud, incluyendo concurrencia y formato.
5. Resolver solapamiento/prioridad entre reglas de aprobación y delegaciones.
6. Definir retención documental, límites de Storage y tratamiento de datos laborales.
7. Probar constraints, índices, funciones y RLS con cuentas de prueba.

## Estado

Documento de diseño solamente. No contiene una migración lista para aplicar, no crea tablas ni modifica el proyecto Supabase.

## Alcance de esta fase documental

La [especificación SQL](propuesta-migracion-portal.sql.md) detalla PK/FK, constraints, auditoría y acceso propuestos. No se crean todavía tablas de salarios, evaluaciones estructuradas, PII adicional o módulos institucionales; si se aprueban exigirán diseño separado de campos, ámbito, permisos, retención y pruebas. La categoría documental de contrato/evaluación debe aplicar el permiso correspondiente también a sus metadatos. Un grant sensible expreso no reemplaza el alcance del recurso. Los periodos temporales usan [inicio, fin); si una concesión se renueva, cerrar/revocar la anterior en operación transaccional. Fechas laborales finales exclusivas propuestas para evitar solapamientos. Los estados y catálogos de negocio pendientes bloquean activación.
