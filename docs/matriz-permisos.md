# Matriz de roles y permisos — Portal del Colaborador

## Principios

- La identidad se autentica con Supabase Auth; los permisos se consultan desde datos administrados por Gerencia.
- El rol nunca se acepta desde formularios, parámetros, localStorage ni `user_metadata`.
- La interfaz puede ocultar acciones, pero la autorización real debe aplicarse en el servidor y con RLS.
- Acceso mínimo necesario: cada persona consulta únicamente la información requerida para su función.
- El acceso al portal es independiente del estado del expediente laboral. Deshabilitar una cuenta no elimina el expediente ni su historial.
- Los datos salariales, contractuales y de evaluación son categorías restringidas, no simples campos visibles para todo administrador.

## Roles

### Correspondencia con perfiles existentes

La inspección de solo lectura del esquema actual encontró que `public.profiles` ya tiene los roles `admin`, `manager`, `collaborator`, `cashier` y `production`. También existen los controles `active`, `must_change_password` y `onboarding_required`. Las funciones actuales `is_admin()` e `is_management()` consideran activos a `admin` y `manager` únicamente cuando el cambio de contraseña y el onboarding están completados.

Correspondencia inicial propuesta para el portal:

- `manager` → Gerencia (incluye el perfil Gerencia Administrativa y Auditoría, sujeto a confirmación del perfil concreto).
- `admin` → Administración, con permisos limitados a la matriz del portal; no hereda automáticamente acceso a salarios, contratos ni evaluaciones.
- `collaborator` → Colaborador, solo si existe un expediente `portal_` vinculado y acceso habilitado.
- `cashier` y `production` → sin acceso automático al portal en la primera versión; requieren decisión explícita de Gerencia.
- `supervisor` → rol propio del portal, concedido mediante asignación controlada; no se añadirá al `CHECK` de `profiles.role`.

El portal no modificará `profiles.role` ni reutilizará `employee_invitations` como expediente laboral. Mantendrá su autorización y vínculo de personal en tablas `portal_`, referenciando `profiles.id`. Así se evita alterar los permisos de Cesi Cake Gestión.

| Capacidad | Gerencia | Administración | Supervisor | Colaborador |
|---|---:|---:|---:|---:|
| Consultar directorio completo | Sí | Sí | No | No |
| Crear y editar expedientes | Sí | Sí | No | No |
| Cambiar departamento, puesto y supervisor | Sí | Sí | No | No |
| Activar, suspender o revocar acceso al portal | Sí | Sí | No | No |
| Consultar expediente propio | Sí | Sí | Sí | Sí |
| Consultar expediente de subordinados asignados | Sí | Sí | Sí | No |
| Consultar salarios y compensaciones | Sí | No por defecto | No | No |
| Consultar documentos contractuales | Sí | No por defecto | No | No |
| Consultar evaluaciones de desempeño | Sí | Solo con permiso explícito | Solo las de su equipo cuando se habilite | No |
| Consultar y administrar departamentos/puestos | Sí | Sí | No | No |
| Consultar organigrama | Sí | Sí | Sí | Sí |
| Registrar capacitaciones de empleados | Sí | Sí | Solo equipo asignado | No |
| Consultar capacitaciones | Sí | Sí | Equipo asignado | Propias |
| Registrar reconocimientos | Sí | Sí | Equipo asignado | No |
| Consultar reconocimientos | Sí | Sí | Equipo asignado | Propios |
| Crear y publicar comunicados | Sí | Sí | No por defecto | No |
| Consultar comunicados según audiencia | Sí | Sí | Sí | Sí |
| Administrar catálogo de documentos institucionales | Sí | Sí | No | No |
| Consultar documentos según audiencia | Sí | Sí | Sí | Sí |
| Administrar actividades internas | Sí | Sí | No por defecto | No |
| Consultar actividades según audiencia | Sí | Sí | Sí | Sí |
| Consultar auditoría de accesos y cambios | Sí | Sí, según alcance | No | No |

## Permisos sensibles separados

Los siguientes permisos no se heredan automáticamente del rol Administración:

- `portal.salaries.read`: consultar salarios y compensaciones.
- `portal.contract_documents.read`: consultar documentos contractuales.
- `portal.evaluations.read`: consultar evaluaciones.
- `portal.audit.read`: consultar registros de auditoría.

Gerencia puede conceder permisos sensibles de forma explícita a una persona autorizada. La asignación debe quedar registrada y ser revocable. No se recomienda habilitar estos permisos para supervisores o colaboradores.

## Alcance de supervisión

El supervisor solo puede consultar información laboral no sensible de los empleados que estén vinculados directamente a su supervisión activa. No puede consultar otros departamentos ni buscar expedientes ajenos a su equipo. La relación de supervisión se valida en base de datos, no a partir de identificadores enviados por el navegador.

## Reglas de acceso

1. Una cuenta autenticada sin vínculo activo a un expediente no obtiene acceso al portal.
2. Una cuenta con expediente terminado, suspendido o con acceso revocado no puede entrar a las áreas privadas.
3. Un colaborador puede consultar y actualizar únicamente los campos de perfil personal que se definan como editables; no puede modificar su código, puesto, departamento, estado laboral, supervisor ni permisos.
4. Administración puede gestionar expedientes, pero no ve salarios, contratos ni evaluaciones sin concesión expresa.
5. Los documentos y comunicados se filtran por audiencia en servidor/RLS. El valor de audiencia guardado en una tarjeta no constituye control de acceso.
6. Toda modificación administrativa relevante debe registrar actor, fecha, entidad y operación, evitando guardar secretos o contraseñas en auditoría.

## Implementación técnica prevista

- Tabla `portal_employees` vinculada uno a uno con `profiles.id` cuando se habilite el acceso. El código de empleado y los datos laborales vivirán aquí; no se creará una tabla paralela de credenciales.
- Tabla `portal_user_roles` para el rol vigente del portal, separada de `profiles.role`.
- Tabla `portal_user_permissions` para concesiones sensibles explícitas y revocables.
- Tablas propias `portal_*` para departamentos, puestos, historial, capacitaciones, comunicados, documentos, reconocimientos y actividades.
- Funciones SQL de autorización pequeñas y revisables para determinar rol, permisos sensibles y pertenencia al equipo.
- RLS habilitada en todas las tablas expuestas del portal. Las políticas deben combinar `TO authenticated` con condiciones de pertenencia y permisos; nunca usar autenticación como única condición.
- Las vistas que se creen deberán usar `security_invoker = true` cuando corresponda.
- No se usarán `user_metadata` para decisiones de autorización ni se expondrá la clave service role al navegador.

## Pendientes antes de crear migraciones

- Inspeccionar en solo lectura la estructura real de `profiles`, su clave primaria y las funciones/roles existentes.
- Confirmar si el rol Gerencia Administrativa y Auditoría se identifica mediante un perfil existente o se debe modelar únicamente dentro del portal.
- Confirmar el alcance final de Administración sobre evaluaciones y documentos contractuales.
- Diseñar y revisar pruebas RLS para cada rol y para usuarios sin vínculo, revocados y supervisores con distintos equipos.
- Ejecutar pruebas en un entorno de desarrollo autorizado antes de considerar cualquier cambio en producción.
