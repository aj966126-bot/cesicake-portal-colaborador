# Matriz propuesta de roles, permisos y autoridad — Portal del Colaborador

**Revisión 31/12/2026.** Referencia: [contrato integral de autorización](contrato-autorizacion-portal.md). Matriz de capacidades candidatas, no concesiones ni aprobación de negocio. Debe validarse cada asignación y ámbito (D01, D12, D13, D14, D16 y D19). No hay acceso operativo actual.

## Principios

- La identidad se autentica con Supabase Auth; los permisos se consultan desde asignaciones y concesiones controladas del portal. La facultad para concederlas no se infiere de Gerencia o Administración.
- El rol nunca se acepta desde formularios, parámetros, localStorage ni `user_metadata`.
- La interfaz puede ocultar acciones, pero la autorización real debe aplicarse en el servidor y con RLS.
- Acceso mínimo necesario: cada persona consulta únicamente la información requerida para su función.
- El estado de acceso del portal es independiente como campo del estado laboral, pero ambos son requisitos del gate: vínculo vigente, enabled, estado laboral elegible aprobado, perfil activo, flags completados y al menos un rol portal vigente. Deshabilitar cuenta/vínculo no elimina expediente ni historial.
- Los datos salariales, contractuales y de evaluación son categorías restringidas, no simples campos visibles para todo administrador.

## Roles

### Estructura de autoridad y roles

La autoridad institucional superior corresponde a **Dirección**, integrada actualmente por Cesilia, Juanisel y Celianny. Dirección conserva autoridad institucional final; la participación y el quórum de cada trámite se configuran sin presumir que una sola persona pueda decidir. No se define aquí el orden interno entre ellas ni sus relaciones en el organigrama.

**Gerencia** corresponde al usuario: está por debajo de Dirección y por encima de los equipos de caja y producción. Puede aprobar asuntos operativos de esos equipos dentro de las facultades que Dirección le delegue. No debe recibir automáticamente autoridad final sobre todos los asuntos ni acceso irrestricto a información sensible por el simple hecho de ser gerente.

La inspección de solo lectura documentada en una etapa anterior encontró que `public.profiles` ya tiene los roles `admin`, `manager`, `collaborator`, `cashier` y `production`. También existen los controles `active`, `must_change_password` y `onboarding_required`. Las funciones actuales `is_admin()` e `is_management()` consideran activos a `admin` y `manager` únicamente cuando el cambio de contraseña y el onboarding están completados.

No hay equivalencias automáticas entre roles legacy y roles portal. Los códigos propios propuestos son `direction`, `management`, `administration`, `supervisor` y `collaborator`. Se asignan de manera explícita a un perfil efectivamente vinculado y según autorización institucional, no mediante `profiles.role`, nombre o puesto. Caja y Producción son equipos bajo Gerencia; no se crean roles de aprobación para ellos ni se presupone una asignación de colaborador. El mapeo, combinación de roles, incompatibilidades y bootstrap son D01/D12.

### Matriz de capacidades candidatas (no activas)

**Leyenda:** P = capacidad candidata únicamente con permiso funcional explícito, alcance, gate y condiciones aprobadas; Propio = relación propia más permiso/política de campos aprobada; Directo = relación de supervisor directa vigente, no incluye todo el departamento; E = concesión sensible explícita adicional; A = autoridad según elector, regla y delegación; D = diferido, necesita decisión/diseño; — = no por ese rol. P/Propio/Directo/E/A no son permisos por defecto. Una persona con varios roles sigue necesitando cada condición; no existe herencia y no se unen scopes parciales de una misma capacidad. Todos los casos parten de gate activo.

| Operación (permiso candidato / condición) | Dirección | Gerencia | Administración | Supervisor | Colaborador |
|---|---|---|---|---|---|
| Expediente propio, proyección base (`portal.employees.read`) | Propio | Propio | Propio | Propio | Propio |
| Directorio/expediente ajeno base (`portal.employees.read`) | P | P | P | Directo | — |
| Crear/editar expediente base e historial operativo (`portal.employees.manage`) | P | P | P | — | — |
| Editar campos personales propios (lista aprobada D14) | D | D | D | D | D |
| Cambiar departamento/puesto/supervisor (`portal.organization.manage` + ámbito) | P/D16 | P/D16 | P/D16 | — | — |
| Leer estructura/organigrama (`portal.organization.read`) | P/D16 | P/D16 | P/D16 | P/D16 | P/D16 |
| Gestionar catálogos de estructura (`portal.organization.manage`) | P/D16 | P/D16 | P/D16 | — | — |
| Vincular o habilitar/suspender/revocar acceso (`portal.access.manage` + acto autorizado D12) | P | P pendiente mandato | P pendiente mandato | — | — |
| Administrar asignación/revocación de roles (`portal.roles.manage` + decisión institucional) | P/D12 | — por rol | — por rol | — | — |
| Administrar concesión/revocación de permisos (`portal.permissions.manage` + decisión institucional) | P/D12 | — por rol | — por rol | — | — |
| Consultar documento/metadata privado (`portal.documents.read` + acceso expediente) | P | P | P | Directo/P | Propio/P |
| Reservar/finalizar/revocar documento (`portal.documents.manage`, alcance y clase) | P/D15 | P/D15 | P/D15 | — | — |
| Salarios (`portal.salaries.read`) | E | E | E | Sin concesión; D13 | Sin concesión; D13 |
| Contratos (`portal.contract_documents.read`) | E | E | E | Sin concesión; D13 | Sin concesión; D13 |
| Evaluaciones (`portal.evaluations.read`) | E | E | E | Sin concesión; D13 | Sin concesión; D13 |
| Auditoría (`portal.audit.read`, ámbito global no aprobado D13) | E/D13 | E/D13 | E/D13 | Sin concesión; D13 | Sin concesión; D13 |
| Crear solicitud (`portal.requests.create`, tipo y alcance aprobados) | P/D07 | P/D07 | P/D07 | P/D07 | P/D07 |
| Leer solicitud propia (permiso/política, no payload restringido) | Propio/P | Propio/P | Propio/P | Propio/P | Propio/P |
| Leer solicitud ajena (`portal.requests.read`, ámbito/relación; elector solo solicitud enviada/etapa elegible con autorización expresa de lectura D13) | P; proyección elector D13 | P; proyección elector D13 | P según función | P + relación directa | —; proyección elector solo si D13 autoriza |
| Publicar tipos/reglas (`portal.approval_rules.manage` + aprobación institucional) | P/D02–D12 | — | — | — | — |
| Conceder/limitar/revocar delegaciones (`portal.delegations.manage` + aprobación institucional) | P/D08/D12 | —; solo proyección propia aprobada | — | — | — |
| Votar/resolver etapa | A (elector válido) | A (delegación vigente específica) | — por función | — por rol | — por rol |
| Capacitaciones: administrar/leer | D (función/ámbito) | D (función/ámbito) | D (función/ámbito) | D (directo) | D (propias) |
| Reconocimientos: administrar/leer | D (función/ámbito) | D (función/ámbito) | D (función/ámbito) | D (directo) | D (propios) |
| Comunicados/actividades: administrar/leer | D (gestión/audiencia) | D (gestión/audiencia) | D (gestión/audiencia) | D (audiencia) | D (audiencia) |
| Catálogo institucional documental: administrar/leer | D (gestión/audiencia) | D (gestión/audiencia) | D (gestión/audiencia) | D (audiencia) | D (audiencia) |

Los módulos institucionales, salarios/evaluaciones estructuradas y PII adicional permanecen bloqueados por D19; las capacidades candidatas no son tablas ni códigos activos. No confundir documentos laborales de expediente con futuro catálogo institucional. Leer su expediente no otorga el derecho a alterar la identidad, el vínculo ni consultar sus datos restringidos sin decisión aprobada. No otorgar acceso a vistas/raw SELECT que proyecten campos no autorizados. Los códigos funcionales coinciden con el catálogo propuesto del [SQL documental](propuesta-migracion-portal.sql.md); no sembrar concesiones ni asumir que un rol permite ejecutar una acción. Los operadores de seguridad no reciben permisos sensibles ni autoridad de aprobación implícitos.

## Permisos sensibles separados

Los siguientes permisos no se heredan automáticamente de ningún rol, incluida Dirección:

- `portal.salaries.read`: consultar salarios y compensaciones.
- `portal.contract_documents.read`: consultar documentos contractuales.
- `portal.evaluations.read`: consultar evaluaciones.
- `portal.audit.read`: consultar registros de auditoría.

Dirección gobierna las concesiones sensibles explícitas y revocables, sin que ello implique lectura automática de esos datos. Gerencia solo tendrá los permisos que Dirección le conceda expresamente; ser gerente no activa por sí solo el acceso a salarios, documentos contractuales, evaluaciones ni auditoría. Toda concesión debe quedar registrada. No se asignan a supervisores o colaboradores por defecto. D13 debe resolver si, bajo qué política y ámbito alguna excepción o acceso propio es autorizado; no se presume denegación permanente ni concesión.

## Facultades de aprobación

La aprobación se modelará de forma independiente del rol y del organigrama. Dirección tendrá autoridad final sobre todos los tipos de asunto configurados. Gerencia podrá aprobar únicamente los tipos de solicitud y los equipos (inicialmente caja y producción) que Dirección le delegue. Una aprobación de Gerencia dentro de su alcance no elimina ni reduce la autoridad final de Dirección.

La configuración deberá permitir definir por tipo de asunto: quién puede solicitarlo, quién puede aprobarlo en primera instancia, si requiere aprobación final de Dirección, si admite delegación y qué personas/equipos están dentro del alcance. Debe conservarse el actor, decisión, fecha, comentario y estado de cada paso. No se inventarán ahora categorías concretas de aprobación: se configurarán después de revisar los procesos reales.

## Alcance de supervisión

El supervisor solo puede consultar información laboral no sensible de los empleados que estén vinculados directamente a su supervisión activa. No puede consultar otros departamentos ni buscar expedientes ajenos a su equipo. La relación de supervisión se valida en base de datos, no a partir de identificadores enviados por el navegador.

## Reglas de acceso

1. Una cuenta autenticada sin perfil elegible, vínculo vigente, estado laboral permitido, acceso enabled y al menos un rol portal asignado vigente no obtiene acceso al portal. Los códigos de estado laboral se decidirán en D14; el desconocido no es elegible.
2. Acceso pending/suspended/revoked o expediente no elegible impiden entrada. Desvincular/revocar no borra historial ni restaura facultades al revincular; validar versión del vínculo.
3. Un colaborador puede consultar únicamente los campos propios autorizados; la edición de campos propios queda D14, no habilitada; no puede modificar su código, puesto, departamento, estado laboral, supervisor ni permisos.
4. Administración puede gestionar expedientes, pero no ve salarios, contratos ni evaluaciones sin concesión expresa.
5. Los documentos y comunicados se filtran por audiencia en servidor/RLS. El valor de audiencia guardado en una tarjeta no constituye control de acceso.
6. Toda modificación administrativa relevante debe registrar actor, fecha, entidad y operación, evitando guardar secretos o contraseñas en auditoría.

## Implementación técnica prevista

- Tabla `portal_employees` vinculada uno a uno con `profiles.id` cuando se habilite el acceso. El código de empleado y los datos laborales vivirán aquí; no se creará una tabla paralela de credenciales.
- Tabla `portal_user_roles` para asignaciones vigentes del portal, separadas de `profiles.role` y con referencia/validación del vínculo vigente. No asumir asignaciones múltiples compatibles (D12).
- Tabla `portal_user_permissions` para concesiones funcionales, sensibles y administrativas de seguridad explícitas y revocables; código, alcance, vigencia y vínculo comprobados por recurso.
- Modelo de aprobaciones independiente: tipos de asunto, reglas/alcances de aprobación, delegaciones vigentes y pasos de aprobación auditables. Dirección y Gerencia no se codificarán como una única jerarquía rígida en el rol de Auth.
- Tablas propias `portal_*` para departamentos, puestos, historial, capacitaciones, comunicados, documentos, reconocimientos y actividades.
- Funciones SQL de autorización pequeñas y revisables para determinar rol, permisos sensibles y pertenencia al equipo.
- RLS habilitada en todas las tablas del portal, incluidas las internas, desde su creación. Las políticas deben combinar `TO authenticated` con condiciones de pertenencia y permisos; nunca usar autenticación como única condición.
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

La tabla anterior expresa capacidades objetivo; ninguna celda es una concesión productiva. La propuesta usa permisos funcionales explícitos para gestionar personal, estructura, acceso, reglas, delegaciones y concesiones. Conceder permisos de seguridad exige autorización institucional verificable, autoridad vigente, límites y control de escalamiento (D12); no concederse a sí mismo ni inferir facultad de otorgar por poseer permiso; administrar acceso no implica asignar Dirección. Los cuatro permisos sensibles requieren concesión válida y alcance del recurso; no se autoriza lectura de contratos propios ni evaluaciones propias por omisión. Salarios y evaluaciones estructuradas, PII adicional y módulos institucionales quedan bloqueados hasta disponer de modelo y permisos aprobados. Véase [contrato RLS](matriz-acceso-rls.md) y [SQL documental](propuesta-migracion-portal.sql.md).

**Consolidación P0:** el [contrato principal, §2](contrato-autorizacion-portal.md#2-hallazgos-y-disposición) conserva los H01–H19 originales, REV-01–REV-14, AUTH-01–AUTH-23 y C01–C06. Los términos candidatos de este documento no autorizan ejecución, acceso ni DDL; ante ambigüedad rige la denegación hasta aprobación de la decisión D## aplicable.

C01/C02: auditoría `all` no aprobada D13; propia exige permiso/política y relación, ajena ordinaria `portal.requests.read` y ámbito/relación; A (autoridad de aprobación) no otorga lectura, elector necesita autorización expresa D13 para proyección mínima y nunca borrador ajeno ni expediente sensible por votar. C05: la tabla indica capacidad candidata, no persona autorizada a ejecutar; aprobación institucional y acto técnico son distintos, la modalidad y ejecutores siguen en D12. C04/C06/C03: RLS en todas las tablas, flags y reglas explícitamente aprobados, sin aprobación automática por silencio mientras D05 pendiente.
