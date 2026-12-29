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
- El número de empleado será el identificador que el colaborador escriba en la pantalla de acceso.
- La resolución del número de empleado a la cuenta Auth ocurrirá exclusivamente en el servidor; nunca se expondrá el correo interno ni una clave privilegiada al navegador.
- La autorización se validará en el servidor y mediante Row Level Security (RLS).
- Las decisiones de acceso no dependerán de metadatos editables por el propio usuario.
- La clave service role, si llegara a ser necesaria para una operación administrativa controlada, permanecerá exclusivamente en el servidor.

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

## Orden de implementación

1. Completar la interfaz y los tipos de datos del portal.
2. Revisar el esquema real de `profiles` y las funciones de autorización existentes, en modo de solo lectura.
3. Preparar las migraciones y políticas RLS para las tablas `portal_`.
4. Revisar y probar las migraciones en un entorno seguro antes de producción.
5. Implementar el acceso por número de empleado y contraseña.
6. Activar el registro y la administración de expedientes.

## Límites actuales

Hasta que se complete la conexión real, las pantallas operativas utilizan datos de demostración en localStorage del navegador. El directorio y la estructura organizacional, así como la edición del expediente y sus registros de historial, referencias documentales y capacitaciones, no son compartidos entre usuarios ni constituyen expedientes oficiales. La relación de documentos no almacena archivos. No se deben presentar estadísticas, empleados ni acciones de ejemplo como datos reales.
