# Diccionario de datos propuesto — Portal del Colaborador

> Especificación lógica/física preliminar revisada 31/12/2026. No es una migración SQL ni debe ejecutarse en Supabase. Se mantiene inventario anterior y se añade revisión de campos/constraints pendiente; ver [contrato integral](contrato-autorizacion-portal.md).

## Convenciones comunes

- Identificadores internos: UUID.
- Fechas y horas: timestamptz; fechas laborales sin hora: date.
- Contenido flexible: jsonb solo para snapshots o metadatos controlados, no para sustituir columnas consultables.
- Auditoría: created_at, created_by y, para registros editables, updated_at, updated_by.
- Referencias a identidad: public.profiles(id), nunca correo ni número de empleado como clave Auth.
- Borrado: preservar datos históricos; revocar o marcar inactivo en lugar de borrar. RESTRICT se plantea para historial del portal, no adoptar una restricción física que cambie la baja de cuentas del sistema compartido sin resolver D21 y probar compatibilidad.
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
- Reglas: una cuenta Auth como máximo por expediente y viceversa en vínculo actual; no habilitar por creación. Estado laboral elegible D14, perfil elegible, acceso enabled y rol portal vigente de vínculo actual. La identidad/versión histórica del vínculo está pendiente de diseño físico REV-03/D17/D21.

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
- Reglas: asignación explícita a vínculo de perfil verificado, evidencia de autoridad aprobada D01/D12, nunca nombre o role legacy. Definir combinación de roles y separación de funciones; no reactivar asignación antigua al relink.

### portal_permission_catalog
- permission_code text PK; description text NOT NULL; sensitivity text NOT NULL.
- Catálogo inicial sensible: portal.salaries.read, portal.contract_documents.read, portal.evaluations.read, portal.audit.read; catálogo funcional propuesto en la especificación SQL, sin concesiones iniciales.

### portal_user_permissions
- id uuid PK; profile_id uuid NOT NULL FK public.profiles(id).
- permission_code text NOT NULL FK portal_permission_catalog(permission_code).
- granted_by uuid NOT NULL FK public.profiles(id); granted_at timestamptz NOT NULL.
- expires_at timestamptz nullable; revoked_at timestamptz nullable; revoked_by uuid nullable FK public.profiles(id); reason text nullable. scope_kind (all, department, employee), scope_department_id, scope_employee_id; ámbito coherente por CHECK/FK. Auditoría: `all` es únicamente una alternativa física histórica pendiente D13/C01; no es requisito de negocio aprobado ni concesión por defecto.
- Índices (profile_id, permission_code), expires_at.
- Reglas: concesiones funcionales, sensibles y de seguridad deliberadas para vínculo vigente, nunca implícitas por rol. Actor/evidencia D12, código, ámbito exacto, vigencia y motivo; sin autoasignación. Audit.read con scope all es propuesta física no aprobada D13.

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
- direction_final_required boolean NOT NULL DEFAULT true (fragmento histórico; C06: valor y coherencia con management_can_approve, etapas, modalidad, elector y efecto de delegación requieren aprobación explícita D02/D08/D12; no aplicar default operativo).
- stage_config jsonb NOT NULL: etapas ordenadas, modalidad/umbral, rechazo, abstención, vencimiento y devolución; esquema validado al publicar, sin defaults operativos.
- active_from timestamptz NOT NULL; active_until timestamptz nullable; active boolean NOT NULL DEFAULT false.
- created_at timestamptz NOT NULL; created_by uuid NOT NULL FK public.profiles(id).
- UNIQUE (approval_type_id, version); CHECK version > 0; CHECK active_until IS NULL OR active_until > active_from. Alcance consistente; configuración completa antes de activar.
- Índices (approval_type_id, active), (scope_kind, scope_department_id), (scope_employee_id).
- Regla: evidencia institucional aprobada, versión publicada inmutable y regla aplicable inequívoca para una solicitud; resolver prioridad entre alcance general y específico antes de implementar.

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
- Reglas: Dirección concede/revoca mediante decisión institucional aprobada (D08/D12), Gerencia no subdelega; validar vínculo y autoridad viva de ambos y que tipo, etapa/efecto, alcance, condiciones y periodo no se amplíen. La evidencia y delimitación de etapa/efecto faltan en el DDL ilustrativo.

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
- assigned_to uuid nullable FK public.profiles(id); NULL significa grupo de electores congelados, no acceso público. Si no es NULL debe coincidir con único elector; el conjunto explícito es fuente de verdad.
- required_approvals smallint NOT NULL; config_snapshot jsonb NOT NULL; deadline_at timestamptz nullable.
- decision text NOT NULL: waiting, pending, approved, rejected, returned, cancelled.
- resolved_at timestamptz nullable.
- UNIQUE (request_id, step_number); CHECK required_approvals >= 1.
- Índices (assigned_to, decision), (request_id, step_number).
- Reglas: no permitir UPDATE directo desde cliente; el estado se calcula desde los votos válidos. No usar un único decided_by cuando la etapa pueda requerir varias personas.

### portal_approval_step_assignees (adición técnica propuesta)
- step_id uuid FK portal_approval_steps(id), voter_profile_id uuid FK public.profiles(id); PK compuesta; delegation_id uuid nullable FK portal_approval_delegations(id).
- Materializa electorado congelado, vínculo/fuente exacta de autoridad al envío; evita duplicados y cambios de denominador. No habilita voto sin autoridad viva. No se edita desde cliente ni se reactiva por otro vínculo.

### portal_approval_step_votes
- id uuid PK; step_id uuid NOT NULL FK portal_approval_steps(id); voter_profile_id uuid NOT NULL FK public.profiles(id).
- decision text NOT NULL: approved, rejected, returned, abstained (las dos últimas solo si se permiten por regla). FK compuesta (step_id, voter_profile_id) a electores; delegation_id nullable debe coincidir exactamente con fuente del elector (incluido NULL), más vínculo actual. FK individual no garantiza igualdad; revisar constraint o comando transaccional obligatorio.
- comment text nullable; voted_at timestamptz NOT NULL.
- UNIQUE (step_id, voter_profile_id); índices (voter_profile_id, voted_at DESC), (step_id, decision).
- Reglas: append-only; un voto por persona y etapa; el servidor valida autoridad vigente, elegibilidad, alcance, delegación, no autoaprobación y etapa pendiente. No permitir voto duplicado, del solicitante, de un delegado de solicitante ni de quien no pertenece al grupo autorizado; regla de conflicto adicional D20. La política de rechazo y quorum se definirá por tipo de trámite antes de implementar.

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


## Revisión de integridad pendiente antes de DDL

| Revisión | Campos/relaciones que requieren especificación adicional | Evidencia de aceptación |
|---|---|---|
| REV-03/REV-04 | Versión de vínculo vigente e histórico preservado: portal_employees.profile_id, roles/concesiones, delegaciones/electores; FK histórica de perfil vs baja Auth compartida (D17/D21) | No resucitan permisos/votos al desvincular/revincular; se conserva expediente y trazas; no se impide ni altera baja de Gestión sin acuerdo. |
| REV-05/REV-06 | Referencia verificable de aprobación para altas, acceso, roles, grants y delegaciones; scope exacto de cada capacidad (D12/D13/D16) | Sin autoasignación, grants indirectos o scope más amplio; actor/fecha/evidencia, sin campos del cliente como fuente. |
| REV-07/REV-08 | Proyecciones base por columna, documento/metadata, JSON de request/auditoría y texto libre; campos personales, confidencialidad y visibilidad voto D13/D14/D15/D19 | Ningún acceso raw ni fuga por join, búsqueda, count, export, error o firma alternativa. |
| REV-09/REV-10 | Regla publicada aprobada e inmutable, versión/scope/etapa/efecto exacto de delegación, elector/voto con fuente exacta, assigned_to coherente, conjunto/umbral congelado, sujeto/beneficiario D20 y revisión no editable | Ninguna regla ambigua/incompleta operativa, ningún salto/duplicado/delegación distinta/autoaprobación. PK/FK y comandos verificados. |
| REV-11 | Orden común de locks, vigencia comprobada después de espera, idempotencia ligada a actor/vínculo/operación, auditoría integral; cambios externos de perfil verificables | Carreras reproducidas en entorno desechable, un resultado válido y sin efecto parcial; bloqueo cuando falta política de cómputo de voto revocado. |
| REV-12/REV-13 | Grants/EXECUTE/proyecciones y políticas efectivas en todas las tablas y Storage; clase y estado exactos de documento, TTL/descarga autenticada D15 | Denegaciones por API directa, sin bypass por otro permiso/grant/política, sin cambios compartidos. |

Esta tabla no aporta nuevas entidades, catálogos ni DDL ejecutable. La representación física final y su compatibilidad requieren otra autorización y pruebas; falta de una restricción comprobada implica no abrir el recurso. Los períodos [inicio, fin) se evalúan en el punto de decisión después de bloqueos. Para documentos revocados, no prometer que una URL firmada previa expira inmediatamente.

**Consolidación P0:** el [contrato principal, §2](contrato-autorizacion-portal.md#2-hallazgos-y-disposición) conserva los H01–H19 originales, REV-01–REV-14, AUTH-01–AUTH-23 y C01–C06. Los términos candidatos de este documento no autorizan ejecución, acceso ni DDL; ante ambigüedad rige la denegación hasta aprobación de la decisión D## aplicable.

C02: distinguir lectura propia autorizada (borrador reservado), ajena ordinaria con `portal.requests.read` + ámbito/relación, y proyección mínima de elector enviado/etapa elegible solo con autorización expresa de lectura D13; nunca se deriva del voto. C04: RLS y denegación por defecto en toda tabla portal, incluso interna. C05: distinguir decisión aprobada y acto técnico autorizado; `created_by`/`granted_by` no prueban por sí solos una decisión institucional. H03: el DTO operativo futuro debe incluir estado de acceso autorizado (`portalAccessStatus`) sin usar TS como control de seguridad. H05: preservar historial append-only en cada caso de uso y no trasladar datos demo ni recuperar acceso por nuevo vínculo.
