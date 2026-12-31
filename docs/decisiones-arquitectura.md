# Decisión de arquitectura — Portal del Colaborador

## Decisión de infraestructura

El Portal del Colaborador no tendrá un proyecto Supabase adicional por ahora. Reutilizará el proyecto Supabase que Cesi Cake ya mantiene contratado, evitando una segunda suscripción.

Esta decisión no autoriza cambios sobre producción. La conexión, las tablas y las políticas se prepararán en el repositorio y solo se aplicarán después de revisar el diseño y recibir autorización expresa.

## Separación de datos

- El portal tendrá tablas propias, identificadas con el prefijo `portal_` dentro de `public`.
- No creará una segunda tabla de usuarios ni duplicará las credenciales de Supabase Auth.
- Cada expediente podrá vincularse al perfil existente mediante `profiles.id`.
- Los datos del portal no modificarán ventas, caja, inventario, producción ni finanzas.
- No se copiarán datos de empleados al repositorio ni se incluirán datos reales en archivos de ejemplo.

## Identidad y acceso

- Supabase Auth seguirá siendo la autoridad de autenticación.
- Por la decisión de la etapa de autenticación del 30/12/2026, el identificador de acceso es el correo electrónico de la cuenta Auth existente y su contraseña; el número de empleado permanece como identificador laboral, no credencial. Se sustituye la propuesta anterior de resolución de código a cuenta.
- El inicio y cierre de sesión se ejecutan en servidor mediante SSR y la clave publicable. No se consulta un directorio anónimo ni se expone una clave privilegiada.
- La autorización se validará en el servidor y mediante Row Level Security (RLS), por cada operación. El gate futuro requiere perfil elegible, expediente vigente con vínculo, estado laboral aprobado elegible, enabled y al menos un rol portal explícito vigente; no basta autenticación ni roles legacy. Ver [contrato integral de autorización](contrato-autorizacion-portal.md).
- Las decisiones de acceso no dependerán de metadatos editables por el propio usuario.
- No usar service_role para CRUD, voto ni autorización ordinaria. Cualquier uso administrativo excepcional queda fuera de alcance, requiere aprobación aparte y nunca se expone al navegador.

## Inspección histórica de esquema existente (solo lectura, no repetida en esta etapa)

La revisión histórica del proyecto Supabase documentó que `public.profiles` ya existe y usa `id` como UUID vinculado a `auth.users.id`. Sus roles permitidos actuales son `admin`, `manager`, `collaborator`, `cashier` y `production`; también incluye `active`, `must_change_password` y `onboarding_required`. Existen las funciones `is_admin()` e `is_management()` y políticas RLS propias para `profiles`. El portal no debe cambiar estas columnas, restricciones, funciones ni políticas porque pertenecen a Cesi Cake Gestión.

La tabla `employee_invitations` existe, pero no es un expediente laboral completo; no se reutilizará como directorio de personal. No se encontró una tabla de empleados que cubra los campos requeridos por el portal. Por tanto, el portal necesitará sus propias tablas `portal_`, con vínculo opcional/único a `profiles.id`.

Esta inspección fue exclusivamente de lectura: no se ejecutó DDL, no se modificaron políticas, perfiles ni datos.

## Autoridad, roles y aprobaciones

La autoridad superior del portal corresponde a Dirección (Cesilia, Juanisel y Celianny), con autoridad institucional final sobre los asuntos configurados, sin presuponer voto individual, mayoría o unanimidad. El usuario ocupa Gerencia, por debajo de Dirección y por encima de los equipos de caja y producción. Gerencia podrá aprobar asuntos operativos dentro de las facultades que Dirección delegue, como decisión final delegada o paso previo según la regla vigente. No puede subdelegar. No se presume que Gerencia tenga autoridad final universal ni acceso automático a datos sensibles.

La matriz se documenta en [`matriz-permisos.md`](./matriz-permisos.md). Los roles de aplicación, la jerarquía organizacional y las facultades de aprobación se mantendrán separados. El esquema deberá permitir reglas configurables por tipo de asunto, equipo y nivel de aprobación, con historial auditable. Los nombres de los perfiles actuales de `public.profiles` no determinan por sí solos quién pertenece a Dirección o Gerencia. El organigrama se definirá en una etapa posterior.

## Expediente de personal

El registro administrativo será independiente del acceso al portal. Un empleado podrá existir en Gestión de Personal sin tener todavía una cuenta habilitada para el portal.

Campos iniciales previstos:
- Código interno único (por ejemplo, CC-2027-001).
- Nombre y apellidos.
- Departamento y puesto.
- Supervisor, cuando corresponda.
- Fecha de ingreso.
- Tipo de vinculación.
- Estado laboral.
- Referencia al perfil existente, cuando se habilite el acceso.

Los salarios, documentos contractuales y evaluaciones tendrán permisos diferenciados. No se mostrarán al colaborador por el simple hecho de tener una cuenta en el portal.

## Orden de implementación revisado (31/12/2026)

La autenticación SSR por correo y contraseña ya está implementada en código y verificada en loopback; nunca se presume conexión real aprobada. La etapa actual es revisión documental, no rehace Auth ni modifica Supabase. El [plan P0–P8](contrato-autorizacion-portal.md) define entregas pequeñas con dependencias y criterios de aceptación: entorno aislado y contrato de perfil; vínculo, roles y concesiones; caso de uso de expediente con proyecciones; documentos/Storage; reglas/delegaciones; solicitudes/voto; módulos restantes. No desbloquear rutas demo hasta que su caso de uso esté autorizado, persistente y probado. Ninguna etapa autoriza crear migración o aplicar cambios sin autorización separada.

## Límites actuales

Hasta que se complete la conexión real, las pantallas operativas utilizan datos de demostración en localStorage del navegador. El directorio y la estructura organizacional, así como la edición del expediente y sus registros de historial, referencias documentales y capacitaciones, no son compartidos entre usuarios ni constituyen expedientes oficiales. La relación de documentos no almacena archivos. No se deben presentar estadísticas, empleados ni acciones de ejemplo como datos reales.

## Precisiones de seguridad

La inspección histórica de perfiles no equivale a aprobación de correspondencias. Los roles del portal se asignan explícitamente al vínculo vigente. Desvinculación/reingreso no debe recuperar facultades de vínculos anteriores y debe preservar expediente y atribución histórica; contrato físico y compatibilidad con baja de Auth compartida pendientes. Los permisos sensibles y su ámbito requieren concesión expresa, incluida Dirección; los cambios de autoridad, concesiones y activaciones son operaciones separadas. Ningún solicitante puede votar su propia solicitud, tampoco como delegado. Las cuentas anónimas de Auth, perfiles inactivos, onboarding/cambio de contraseña pendientes y accesos suspendidos o revocados quedan fuera. El significado exacto de los estados laborales se resolverá antes de habilitar acceso real. Usar [pendientes de decisión](pendientes-decision-negocio.md) como registro de acuerdos y [plan de integración](plan-integracion-supabase.md) para la transición.

**Consolidación P0:** el [contrato principal, §2](contrato-autorizacion-portal.md#2-hallazgos-y-disposición) conserva los H01–H19 originales, REV-01–REV-14, AUTH-01–AUTH-23 y C01–C06. Los términos candidatos de este documento no autorizan ejecución, acceso ni DDL; ante ambigüedad rige la denegación hasta aprobación de la decisión D## aplicable.

Los estados de implementación y los límites son los del contrato P0: ninguna decisión D01–D22 queda resuelta por consolidación. No se presume acceso global de auditoría, lectura por voto, aprobación por silencio ni ejecución por rol; RLS incluye tablas internas; `direction_final_required` requiere regla explícita aprobada. No iniciar P1 ni habilitar módulos.
