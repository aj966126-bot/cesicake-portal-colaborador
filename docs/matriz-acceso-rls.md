# Matriz de acceso y controles RLS — Portal del Colaborador

> Diseño documental previo a migraciones. No ejecutar SQL ni aplicar cambios en Supabase a partir de este archivo.

## 1. Autoridad y delegación

- **Dirección:** Cesilia, Juanisel y Celianny. Nivel institucional superior; conserva la autoridad final, puede aprobar cualquier tipo de asunto y conceder, limitar o revocar delegaciones.
- **Gerencia:** el usuario. Nivel operativo inmediatamente inferior a Dirección y superior a los equipos de caja y producción. Puede aprobar decisiones concretas cuando exista una delegación vigente y aplicable.
- **Caja y producción:** personal bajo la autoridad operativa de Gerencia. No reciben permisos de aprobación por el mero hecho de pertenecer a esos equipos.
- **Administración:** rol funcional separado. Administrar expedientes o accesos no concede automáticamente autoridad de aprobación ni acceso a datos sensibles.

La autoridad superior de Dirección no significa que las tres personas deban aprobar conjuntamente cada solicitud. El portal debe admitir reglas futuras de aprobación por una persona autorizada o por varias, pero el modo exacto queda pendiente de decisión. No se codifica unanimidad ni aprobación individual como supuesto.

Una delegación puede permitir que Gerencia emita la decisión operativa final para el asunto y alcance delegados. Dirección mantiene la facultad superior de revisar o revocar esa delegación. Cuando una regla requiera validación expresa de Dirección, la aprobación de Gerencia será un paso previo, no el cierre del trámite.

## 2. Matriz de acceso por recurso

| Recurso | Dirección | Gerencia | Administración | Supervisor | Colaborador |
|---|---|---|---|---|---|
| Expediente propio | Lectura | Lectura | Lectura propia | Lectura propia | Lectura propia |
| Expedientes de personal | Según función | Gestión operativa | Gestión autorizada | Solo equipo asignado | No |
| Salarios | Según permiso sensible | Solo con permiso explícito | Solo con permiso explícito | No | No |
| Contratos y documentos sensibles | Permiso explícito + ámbito | Permiso explícito + ámbito | Permiso explícito + ámbito | No por defecto | No por defecto |
| Evaluaciones | Permiso explícito + ámbito | Permiso explícito + ámbito | Permiso explícito + ámbito | No por defecto | No por defecto |
| Departamentos y puestos | Gestión con permiso | Gestión cuando se habilite | Gestión con permiso | Lectura por ámbito | Lectura de activos con permiso |
| Organigrama | Lectura habilitada | Lectura habilitada | Lectura habilitada | Lectura habilitada | Lectura habilitada |
| Comunicados y actividades | Administrar | Administrar | Administrar | Según audiencia | Según audiencia |
| Catálogo institucional de documentos | Administrar | Administrar | Administrar | Según audiencia | Según audiencia |
| Solicitudes propias | Sí | Sí | Sí | Sí | Sí |
| Solicitudes de su equipo | Según permiso y ámbito | Según alcance | Según función | Según asignación | No |
| Resolver aprobaciones | Solo pasos y electores habilitados | Solo delegadas y dentro del alcance | No por función administrativa | No por rol | No por rol |
| Reglas y delegaciones | Administrar | Consultar las propias | No | No | No |
| Auditoría | Permiso explícito | Permiso explícito | Permiso explícito | No por defecto | No por defecto |

Esta matriz es una base de diseño, no una concesión de permisos activa. Los permisos sensibles se asignan de manera independiente y auditable. “Según función” no autoriza acceso automático: debe traducirse a una concesión concreta antes de implementar.

## 3. Clasificación de datos

1. **Institucional publicado:** comunicados, actividades y documentos de consulta con audiencia definida.
2. **Laboral privado:** datos del expediente necesarios para la relación laboral.
3. **Laboral restringido:** salarios, contratos, evaluaciones y documentación sensible.
4. **Seguridad y auditoría:** delegaciones, permisos, decisiones y trazas de actividad.

No se deben devolver todos los campos de un expediente para luego ocultarlos en el navegador. Los campos restringidos deben separarse en tablas o vistas seguras con autorización propia.

## 4. Contrato de autorización por operación

- **SELECT:** validar identidad activa, expediente vinculado, recurso solicitado y alcance del usuario.
- **INSERT:** validar quién crea el registro, si puede crear ese tipo y si el empleado o recurso pertenece a su ámbito.
- **UPDATE:** validar el estado anterior con USING y validar el nuevo estado con WITH CHECK; impedir que el cliente cambie created_by, propietario, alcance o actor de aprobación.
- **DELETE:** denegar por defecto para expedientes, historial, decisiones, auditoría y documentos. Usar estados de baja o anulación.
- **Aprobaciones:** no permitir INSERT/UPDATE directo de decisiones desde el cliente. Resolver mediante operación de servidor que valide solicitud pendiente, etapa, delegación vigente, alcance, actor y prohibición de autoaprobación.
- **Storage:** bucket privado; validar el documento y su clasificación antes de emitir URL firmada de corta duración.

## 5. Funciones de autorización — contratos esperados

Las funciones se diseñarán con privilegio mínimo. Preferir SECURITY INVOKER; usar SECURITY DEFINER únicamente cuando sea estrictamente necesario para evitar recursión RLS o leer una tabla interna, con propietario controlado, search_path vacío, nombres totalmente cualificados, comprobación interna de auth.uid() y EXECUTE revocado a PUBLIC/anon. No crear funciones privilegiadas en el esquema expuesto public sin justificación revisada.

- portal_is_active_user(): sesión Auth válida, perfil activo, onboarding completado y acceso al portal habilitado.
- portal_has_role(text): rol portal vigente del usuario autenticado.
- portal_has_permission(text): permiso sensible vigente y no revocado.
- portal_can_read_employee(uuid): acceso propio, Dirección asignada, Gerencia/Administración por función o supervisor con asignación vigente.
- portal_can_manage_employee(uuid): facultad de gestión del expediente dentro del alcance.
- portal_can_approve(uuid): paso pendiente y delegación o autoridad de Dirección válida para ese tipo y alcance.
- portal_can_read_document(uuid): permiso para el empleado y la clasificación documental.
- portal_can_read_request(uuid): solicitante, aprobador autorizado o autoridad institucional habilitada.

Ninguna función debe aceptar un profile_id arbitrario como identidad del actor. Revisar también `must_change_password` y el claim `is_anonymous`; la ausencia de configuración de acceso válida es denegación. La identidad se obtiene de auth.uid() y se comprueba contra el perfil existente.

## 6. Reglas RLS que no se deben omitir

- Habilitar RLS en cada tabla portal_* expuesta en public.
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

La [propuesta SQL](propuesta-migracion-portal.sql.md) contiene el catálogo por tabla y el modelo GRANT/políticas. No se conceden INSERT/UPDATE/DELETE directos a clientes; las escrituras se realizan mediante comandos transaccionales específicos, con validación de columnas permitidas, ámbito, actor y auditoría. Cuando se habilite un UPDATE directo futuro, exigirá GRANT por columnas, SELECT, USING y WITH CHECK. Las tablas internas de roles/permisos, reglas, candidatos y delegaciones no se publican como CRUD; su consulta se limita a proyecciones autorizadas. En Storage validar bucket exacto, ruta única y estado documental; verificar políticas existentes permisivas (se combinan con OR). No hay descarga inmediata revocable por URL firmada ya emitida: usar TTL corto o descarga autenticada/proxy si se requiere revocación estricta. No hay catálogos de trámites operativos por defecto.
