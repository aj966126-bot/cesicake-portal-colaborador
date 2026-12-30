# Matriz de roles y permisos — Portal del Colaborador

## Principios

- La identidad se autentica con Supabase Auth; los permisos se consultan desde asignaciones y concesiones controladas del portal. La facultad para concederlas no se infiere de Gerencia o Administración.
- El rol nunca se acepta desde formularios, parámetros, localStorage ni `user_metadata`.
- La interfaz puede ocultar acciones, pero la autorización real debe aplicarse en el servidor y con RLS.
- Acceso mínimo necesario: cada persona consulta únicamente la información requerida para su función.
- El acceso al portal es independiente del estado del expediente laboral. Deshabilitar una cuenta no elimina el expediente ni su historial.
- Los datos salariales, contractuales y de evaluación son categorías restringidas, no simples campos visibles para todo administrador.

## Roles

### Estructura de autoridad y roles

La autoridad institucional superior corresponde a **Dirección**, integrada actualmente por Cesilia, Juanisel y Celianny. Dirección conserva autoridad institucional final; la participación y el quórum de cada trámite se configuran sin presumir que una sola persona pueda decidir. No se define aquí el orden interno entre ellas ni sus relaciones en el organigrama.

**Gerencia** corresponde al usuario: está por debajo de Dirección y por encima de los equipos de caja y producción. Puede aprobar asuntos operativos de esos equipos dentro de las facultades que Dirección le delegue. No debe recibir automáticamente autoridad final sobre todos los asuntos ni acceso irrestricto a información sensible por el simple hecho de ser gerente.

La inspección de solo lectura del esquema actual encontró que `public.profiles` ya tiene los roles `admin`, `manager`, `collaborator`, `cashier` y `production`. También existen los controles `active`, `must_change_password` y `onboarding_required`. Las funciones actuales `is_admin()` e `is_management()` consideran activos a `admin` y `manager` únicamente cuando el cambio de contraseña y el onboarding están completados.

Correspondencia técnica orientativa, pendiente de validación; ninguna de estas equivalencias concede acceso automáticamente:

- `manager` → Gerencia operativa del portal, sujeto a vincular la cuenta correcta. No representa la autoridad institucional superior.
- `admin` → Administración del portal, con permisos limitados a la matriz; no hereda automáticamente acceso a salarios, contratos ni evaluaciones.
- `collaborator` → Colaborador, solo con expediente `portal_` vinculado y acceso habilitado.
- `cashier` y `production` → usuarios de nivel colaborador, con acceso únicamente a las funciones de portal que se les habiliten; quedan bajo la autoridad operativa de Gerencia. No se convierten automáticamente en supervisores.
- `supervisor` → rol propio del portal, concedido mediante asignación controlada; no se añadirá al `CHECK` de `profiles.role`.
- `direction` → nivel de autoridad propio del portal para las personas autorizadas por Dirección. No se añadirá al `CHECK` de `profiles.role` ni modificará los roles de Cesi Cake Gestión.

El portal no modificará `profiles.role` ni reutilizará `employee_invitations` como expediente laboral. Mantendrá su autorización y vínculo de personal en tablas `portal_`, referenciando `profiles.id`. Los roles de la aplicación, la jerarquía organizacional y las facultades de aprobación serán conceptos separados.

| Capacidad | Dirección | Gerencia | Administración | Supervisor | Colaborador |
|---|---:|---:|---:|---:|---:|
| Consultar directorio completo | Sí | Sí | Sí | No | No |
| Crear y editar expedientes | Sí | Sí | Sí | No | No |
| Cambiar departamento, puesto y supervisor | Sí | Sí | Sí | No | No |
| Activar, suspender o revocar acceso al portal | Sí | Sí | Sí | No | No |
| Consultar expediente propio | Sí | Sí | Sí | Sí | Sí |
| Consultar expediente de subordinados asignados | Sí | Sí | Sí | Sí | No |
| Consultar salarios y compensaciones | Permiso explícito | Permiso explícito | Permiso explícito | No por defecto | No por defecto |
| Consultar documentos contractuales | Permiso explícito | Permiso explícito | Permiso explícito | No por defecto | No por defecto |
| Consultar evaluaciones de desempeño | Permiso explícito | Permiso explícito | Permiso explícito | No por defecto | No por defecto |
| Consultar y administrar departamentos/puestos | Sí | Sí | Sí | No | No |
| Consultar organigrama | Sí | Sí | Sí | Sí | Sí |
| Registrar capacitaciones de empleados | Sí | Sí | Sí | Solo equipo asignado | No |
| Consultar capacitaciones | Sí | Sí | Sí | Equipo asignado | Propias |
| Registrar reconocimientos | Sí | Sí | Sí | Equipo asignado | No |
| Consultar reconocimientos | Sí | Sí | Sí | Equipo asignado | Propios |
| Crear y publicar comunicados | Sí | Sí | Sí | No por defecto | No |
| Consultar comunicados según audiencia | Sí | Sí | Sí | Sí | Sí |
| Administrar catálogo de documentos institucionales | Sí | Sí | Sí | No | No |
| Consultar documentos según audiencia | Sí | Sí | Sí | Sí | Sí |
| Administrar actividades internas | Sí | Sí | Sí | No por defecto | No |
| Consultar actividades según audiencia | Sí | Sí | Sí | Sí | Sí |
| Consultar auditoría de accesos y cambios | Permiso explícito | Permiso explícito | Permiso explícito | No por defecto | No por defecto |
| Aprobar solicitudes y decisiones | Según etapa y regla configurada | Solo facultades delegadas por Dirección | No por función administrativa | No por rol | No por rol |

## Permisos sensibles separados

Los siguientes permisos no se heredan automáticamente de ningún rol, incluida Dirección:

- `portal.salaries.read`: consultar salarios y compensaciones.
- `portal.contract_documents.read`: consultar documentos contractuales.
- `portal.evaluations.read`: consultar evaluaciones.
- `portal.audit.read`: consultar registros de auditoría.

Dirección gobierna las concesiones sensibles explícitas y revocables, sin que ello implique lectura automática de esos datos. Gerencia solo tendrá los permisos que Dirección le conceda expresamente; ser gerente no activa por sí solo el acceso a salarios, documentos contractuales, evaluaciones ni auditoría. Toda concesión debe quedar registrada. No se recomienda habilitar estos permisos para supervisores o colaboradores.

## Facultades de aprobación

La aprobación se modelará de forma independiente del rol y del organigrama. Dirección tendrá autoridad final sobre todos los tipos de asunto configurados. Gerencia podrá aprobar únicamente los tipos de solicitud y los equipos (inicialmente caja y producción) que Dirección le delegue. Una aprobación de Gerencia dentro de su alcance no elimina ni reduce la autoridad final de Dirección.

La configuración deberá permitir definir por tipo de asunto: quién puede solicitarlo, quién puede aprobarlo en primera instancia, si requiere aprobación final de Dirección, si admite delegación y qué personas/equipos están dentro del alcance. Debe conservarse el actor, decisión, fecha, comentario y estado de cada paso. No se inventarán ahora categorías concretas de aprobación: se configurarán después de revisar los procesos reales.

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
- Modelo de aprobaciones independiente: tipos de asunto, reglas/alcances de aprobación, delegaciones vigentes y pasos de aprobación auditables. Dirección y Gerencia no se codificarán como una única jerarquía rígida en el rol de Auth.
- Tablas propias `portal_*` para departamentos, puestos, historial, capacitaciones, comunicados, documentos, reconocimientos y actividades.
- Funciones SQL de autorización pequeñas y revisables para determinar rol, permisos sensibles y pertenencia al equipo.
- RLS habilitada en todas las tablas expuestas del portal. Las políticas deben combinar `TO authenticated` con condiciones de pertenencia y permisos; nunca usar autenticación como única condición.
- Las vistas que se creen deberán usar `security_invoker = true` cuando corresponda.
- No se usarán `user_metadata` para decisiones de autorización ni se expondrá la clave service role al navegador.

## Pendientes antes de crear migraciones

- La inspección previa de `profiles` está documentada en decisiones-arquitectura.md; revalidar el contrato técnico solo cuando se autorice el entorno de desarrollo.
- Vincular las cuentas concretas de Dirección y Gerencia sin asumir que los nombres de roles actuales en `profiles` determinan la autoridad institucional.
- Definir posteriormente los tipos de solicitudes que Gerencia podrá aprobar y cuáles requerirán aprobación final de Dirección.
- Definir el organigrama en una etapa posterior, sin inferir ahora relaciones internas entre Cesilia, Juanisel y Celianny.
- Confirmar el alcance final de Administración sobre evaluaciones y documentos contractuales.
- Diseñar y revisar pruebas RLS para cada rol y para usuarios sin vínculo, revocados y supervisores con distintos equipos.
- Ejecutar pruebas en un entorno de desarrollo autorizado antes de considerar cualquier cambio en producción.

## Aplicación física y ámbitos

La tabla anterior expresa capacidades objetivo; «Sí» no es una concesión productiva. La propuesta usa permisos funcionales explícitos para gestionar personal, estructura, acceso, reglas, delegaciones y concesiones. Conceder permisos de seguridad exige autorización separada y control de escalamiento; administrar acceso no implica asignar Dirección. Los cuatro permisos sensibles requieren concesión válida y alcance del recurso; no se autoriza lectura de contratos propios ni evaluaciones propias por omisión. Salarios y evaluaciones estructuradas, PII adicional y módulos institucionales quedan bloqueados hasta disponer de modelo y permisos aprobados. Véase [contrato RLS](matriz-acceso-rls.md) y [SQL documental](propuesta-migracion-portal.sql.md).
