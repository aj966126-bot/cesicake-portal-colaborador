# Plan de pruebas de autorización y RLS — Portal del Colaborador

> Plan de aceptación previo a migraciones. No contiene SQL ejecutable ni requiere acceso a producción. Las pruebas se implementarán después de aprobar el esquema y disponer de un entorno de desarrollo aislado.

## 1. Objetivo

Demostrar que la autorización se aplica en PostgreSQL/servidor y no depende de la interfaz. Cada prueba debe validar tanto el acceso permitido como el acceso que debe rechazarse.

## 2. Entorno de prueba requerido

- Proyecto Supabase de desarrollo separado de producción, autorizado expresamente.
- Perfiles y cuentas Auth sintéticos; nunca usar cuentas ni expedientes reales.
- Fixtures reproducibles para Dirección, Gerencia, Administración, dos supervisores, dos colaboradores, caja y producción.
- Al menos dos departamentos y dos equipos ficticios para comprobar límites de alcance.
- JWT de cada identidad de prueba, emitidos por Auth; no falsificar claims de rol desde el cliente.
- Datos de documentos ficticios y bucket privado de prueba.
- Restablecimiento del entorno entre suites para que las pruebas sean repetibles.

Si no existe un proyecto de desarrollo autorizado, las pruebas se limitan a revisión estática del SQL y no se ejecutan contra producción.

## 3. Perfiles y fixtures

| Identidad de prueba | Configuración | Propósito |
|---|---|---|
| direction_a | Dirección vigente | Autoridad institucional |
| direction_b | Dirección vigente | Validar múltiples miembros de Dirección |
| management | Gerencia vigente | Facultades delegadas |
| administration | Administración vigente, sin permisos sensibles | Separación de funciones |
| supervisor_a | Supervisor del equipo A | Alcance de supervisión |
| supervisor_b | Supervisor del equipo B | Aislamiento entre equipos |
| collaborator_a | Colaborador del equipo A | Acceso propio |
| collaborator_b | Colaborador del equipo B | Acceso ajeno denegado |
| cashier | Caja sin delegación | No hereda autoridad |
| production | Producción sin delegación | No hereda autoridad |
| disabled_user | Perfil inactivo o acceso revocado | Revocación |
| unlinked_user | Auth activo sin expediente vinculado | Sin acceso al portal |

No crear usuarios reales ni asignar estos perfiles a personas por coincidencia de nombre.

## 4. Matriz de pruebas RLS

### Identidad y expediente
- [ ] Usuario anónimo no puede leer, crear, modificar ni borrar filas privadas.
- [ ] Auth válido sin expediente vinculado no puede entrar al portal.
- [ ] Perfil inactivo, onboarding pendiente, acceso suspendido o revocado no puede leer datos privados.
- [ ] Colaborador A lee solo campos autorizados de su expediente.
- [ ] Colaborador A no puede leer expediente de B cambiando UUID, URL o parámetro.
- [ ] Colaborador no puede modificar employee_code, profile_id, departamento, puesto, supervisor ni estado de acceso.
- [ ] Supervisor A lee personal asignado vigente; no lee equipo B.
- [ ] Al revocar una asignación de supervisión, el acceso termina sin borrar el historial.
- [ ] Administración puede gestionar únicamente los campos operativos expresamente habilitados.

### Datos sensibles
- [ ] Administración sin permiso no puede consultar salarios, contratos, evaluaciones ni auditoría.
- [ ] Gerencia sin permiso sensible no puede consultar esos datos por el mero rol.
- [ ] Con permiso explícito vigente, solo accede a la categoría autorizada.
- [ ] Permiso vencido o revocado deja de autorizar.
- [ ] Un permiso para salarios no concede acceso a contratos, evaluaciones ni auditoría.
- [ ] Respuestas de API, vistas y endpoints no filtran columnas sensibles aunque la UI las oculte.

### Dirección, Gerencia y delegaciones
- [ ] Solo perfiles explícitamente asignados a Dirección pueden ejercer autoridad de Dirección.
- [ ] Dirección puede consultar y administrar reglas/delegaciones según la política aprobada.
- [ ] Gerencia sin delegación no puede cerrar una aprobación reservada.
- [ ] Gerencia con delegación vigente puede resolver solo tipo, alcance y periodo autorizados.
- [ ] Delegación expirada, revocada o todavía no vigente no autoriza.
- [ ] Gerencia no puede subdelegar.
- [ ] Caja y producción no reciben autoridad por su rol laboral.
- [ ] Administración no obtiene facultad de aprobación por administrar expedientes.
- [ ] Una persona no puede aprobar su propia solicitud.
- [ ] Una delegación no puede exceder la autoridad ni el alcance de quien la concede.

### Aprobaciones grupales y concurrencia
- [ ] Una etapa asignada a persona concreta solo admite el voto de esa persona.
- [ ] Una etapa asignada a grupo solo admite perfiles elegibles de ese grupo.
- [ ] No se admiten dos votos del mismo perfil en una misma etapa.
- [ ] Dos miembros distintos de Dirección pueden emitir votos separados si la regla futura lo requiere.
- [ ] El quorum no se alcanza contando votos duplicados, revocados o de personas no elegibles.
- [ ] Dos decisiones concurrentes no pueden aprobar dos veces ni saltarse una etapa.
- [ ] El rechazo, devolución y quorum siguen la regla versionada de la solicitud.
- [ ] Una modificación posterior de la regla no cambia retroactivamente el snapshot de una solicitud enviada.
- [ ] El solicitante no puede editar payload, tipo, alcance ni aprobadores después de enviar.

### Storage y documentos
- [ ] El bucket no permite lectura pública.
- [ ] Un usuario sin autorización no puede descargar el objeto usando storage_path conocido.
- [ ] La URL firmada expira y no se emite si falta autorización.
- [ ] Un documento contractual exige el permiso sensible correspondiente además del acceso al expediente.
- [ ] Un usuario no puede sobrescribir o eliminar documentos de otro empleado.

### Auditoría
- [ ] El usuario de aplicación no puede actualizar ni borrar eventos de auditoría.
- [ ] Cada decisión conserva actor, timestamp, etapa y resultado.
- [ ] No se registran contraseñas, tokens, claves ni contenido documental.
- [ ] La lectura de auditoría está limitada a las personas con autorización explícita.

## 5. Pruebas contra manipulación del cliente

Ejecutar intentos directos por REST/RPC, no solo mediante la interfaz:
- Sustituir profile_id, employee_id, requested_by, created_by, assigned_to o decided_by.
- Cambiar localStorage y parámetros de URL.
- Enviar campos extra no visibles en formularios.
- Invocar RPC con IDs de otra persona.
- Reutilizar URL firmada expirada.
- Repetir una solicitud de aprobación o enviar votos simultáneos.
- Usar un JWT de usuario revocado o perfil inactivo según las reglas de sesión definidas.

Resultado esperado: el servidor o PostgreSQL rechaza la operación; la UI no es el mecanismo de seguridad.

## 6. Estrategia de implementación de pruebas

1. Usar pgTAP para constraints, funciones y políticas RLS cuando el entorno lo soporte.
2. Usar pruebas de integración con JWT reales de las cuentas sintéticas para verificar el comportamiento de PostgREST/RPC y Storage.
3. Separar pruebas de acceso permitido de pruebas de acceso denegado.
4. Comprobar conteos y filas devueltas, no solo códigos HTTP; RLS puede responder con cero filas en operaciones UPDATE/DELETE.
5. Probar también que UPDATE requiere política SELECT y que USING/WITH CHECK impiden reasignar propietarios.
6. Ejecutar pruebas de concurrencia para decisiones y votos.
7. Guardar resultados de CI y versión de migración junto al informe de aceptación.

No se considerará aprobado el modelo por pasar TypeScript, ESLint o build: esas verificaciones no prueban RLS.

## 7. Criterios de salida

- Todas las pruebas críticas de denegación pasan.
- No hay lectura cruzada de expedientes o documentos.
- No hay escalamiento de privilegios por cambio de rol, metadata o parámetros.
- Delegaciones vencidas/revocadas no autorizan.
- No se permite autoaprobación ni doble voto.
- La auditoría es íntegra y no expone secretos.
- Migración aplicada y revertida correctamente en el entorno de desarrollo.
- Revisión manual del SQL, políticas, funciones, grants y Storage completada.

Cualquier fallo crítico bloquea el despliegue y requiere corregir el diseño o la implementación antes de repetir la suite.

## 8. Estado

Plan de pruebas documentado. No se han creado usuarios, fixtures, migraciones ni pruebas ejecutables. No se ha realizado ninguna operación en Supabase.
