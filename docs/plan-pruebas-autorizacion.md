# Plan de pruebas de autorización y RLS — Portal del Colaborador

> Plan de aceptación revisado 31/12/2026, previo a migraciones. [Contrato integral](contrato-autorizacion-portal.md). No contiene SQL ejecutable ni requiere acceso a producción. Las pruebas se implementarán después de aprobar el esquema y disponer de un entorno de desarrollo aislado.

## 1. Objetivo

Demostrar que la autorización se aplica en PostgreSQL/servidor y no depende de la interfaz. Cada prueba debe validar tanto el acceso permitido como el acceso que debe rechazarse.

## 2. Entorno de prueba requerido

- Entorno Supabase local o de desarrollo aislado de producción, autorizado expresamente (no contratar otro proyecto por defecto).
- Perfiles y cuentas Auth sintéticos; nunca usar cuentas ni expedientes reales.
- Fixtures reproducibles para Dirección, Gerencia, Administración, tres integrantes sintéticos de Dirección, dos supervisores, dos colaboradores, caja y producción. Incluir perfiles con roles legacy admin/manager sin concesión portal.
- Al menos dos departamentos ficticios para comprobar límites; relación de equipo únicamente como fixture si D16 se aprueba para esa fase. Antes, team debe denegarse; no equiparar con departamento.
- JWT de cada identidad de prueba, emitidos por Auth; no falsificar claims de rol desde el cliente.
- Datos de documentos ficticios y bucket privado de prueba.
- Restablecimiento del entorno entre suites para que las pruebas sean repetibles.

Si no existe un entorno de desarrollo autorizado, limitar pruebas a revisión estática/documental y pruebas de aplicación aisladas con doble HTTP en loopback, no pruebas RLS reales ni producción. Puede utilizarse instancia Supabase local/desechable aprobada sin nueva suscripción.

## 3. Perfiles y fixtures

| Identidad de prueba | Configuración | Propósito |
|---|---|---|
| direction_a | Dirección vigente | Autoridad institucional |
| direction_b | Dirección vigente | Validar múltiples miembros de Dirección |
| direction_c | Dirección vigente | Mayoría/unanimidad en fixtures, no regla productiva |
| legacy_admin | admin existente sin rol portal | Denegación por defecto |
| legacy_manager | manager existente sin rol portal | Denegación por defecto |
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
- [ ] G01 — Usuario anónimo no puede leer, crear, modificar ni borrar filas privadas.
- [ ] G02 — Auth válido sin expediente vinculado no puede entrar al portal.
- [ ] G03 — Perfil inactivo, onboarding pendiente, acceso suspendido o revocado no puede leer datos privados.
- [ ] G04 — Colaborador A lee solo campos autorizados de su expediente.
- [ ] G05 — Colaborador A no puede leer expediente de B cambiando UUID, URL o parámetro.
- [ ] G06 — Colaborador no puede modificar employee_code, profile_id, departamento, puesto, supervisor ni estado de acceso.
- [ ] G07 — Supervisor A lee personal asignado vigente; no lee equipo B.
- [ ] G08 — Al revocar una asignación de supervisión, el acceso termina sin borrar el historial.
- [ ] G09 — Administración puede gestionar únicamente los campos operativos expresamente habilitados.

### Datos sensibles
- [ ] G10 — Administración sin permiso no puede consultar salarios, contratos, evaluaciones ni auditoría.
- [ ] G11 — Gerencia sin permiso sensible no puede consultar esos datos por el mero rol.
- [ ] G12 — Con permiso explícito vigente, solo accede a la categoría autorizada.
- [ ] G13 — Permiso vencido o revocado deja de autorizar.
- [ ] G14 — Un permiso para salarios no concede acceso a contratos, evaluaciones ni auditoría.
- [ ] G15 — Respuestas de API, vistas y endpoints no filtran columnas sensibles aunque la UI las oculte.

### Dirección, Gerencia y delegaciones
- [ ] G16 — Solo perfiles explícitamente asignados a Dirección pueden ejercer autoridad de Dirección.
- [ ] G17 — Dirección puede consultar y administrar reglas/delegaciones según la política aprobada.
- [ ] G18 — Gerencia sin delegación no puede cerrar una aprobación reservada.
- [ ] G19 — Gerencia con delegación vigente puede resolver solo tipo, alcance y periodo autorizados.
- [ ] G20 — Delegación expirada, revocada o todavía no vigente no autoriza.
- [ ] G21 — Gerencia no puede subdelegar.
- [ ] G22 — Caja y producción no reciben autoridad por su rol laboral.
- [ ] G23 — Administración no obtiene facultad de aprobación por administrar expedientes.
- [ ] G24 — Una persona no puede aprobar su propia solicitud.
- [ ] G25 — Una delegación no puede exceder la autoridad ni el alcance de quien la concede.

### Aprobaciones grupales y concurrencia
- [ ] G26 — Una etapa asignada a persona concreta solo admite el voto de esa persona.
- [ ] G27 — Una etapa asignada a grupo solo admite perfiles elegibles de ese grupo.
- [ ] G28 — No se admiten dos votos del mismo perfil en una misma etapa.
- [ ] G29 — Dos miembros distintos de Dirección pueden emitir votos separados si la regla futura lo requiere.
- [ ] G30 — El quórum no se alcanza contando votos duplicados, de personas no elegibles o nuevos votos con delegación revocada. La política sobre votos válidos anteriores a una revocación queda pendiente; probar la opción que se apruebe.
- [ ] G31 — Dos decisiones concurrentes no pueden aprobar dos veces ni saltarse una etapa.
- [ ] G32 — El rechazo, devolución y quorum siguen la regla versionada de la solicitud.
- [ ] G33 — Una modificación posterior de la regla no cambia retroactivamente el snapshot de una solicitud enviada.
- [ ] G34 — El solicitante no puede editar payload, tipo, alcance ni aprobadores después de enviar. El elector congelado no se modifica silenciosamente; cambios requieren nueva revisión/política aprobada.

### Storage y documentos
- [ ] G35 — El bucket no permite lectura pública.
- [ ] G36 — Un usuario sin autorización no puede descargar el objeto usando storage_path conocido.
- [ ] G37 — La URL firmada expira y no se emite si falta autorización.
- [ ] G38 — Un documento contractual exige el permiso sensible correspondiente además del acceso al expediente.
- [ ] G39 — Un usuario no puede sobrescribir o eliminar documentos de otro empleado.

### Auditoría
- [ ] G40 — El usuario de aplicación no puede actualizar ni borrar eventos de auditoría.
- [ ] G41 — Cada decisión conserva actor, timestamp, etapa y resultado.
- [ ] G42 — No se registran contraseñas, tokens, claves ni contenido documental.
- [ ] G43 — La lectura de auditoría está limitada a las personas con autorización explícita.

## 5. Pruebas contra manipulación del cliente

Ejecutar intentos directos por REST/RPC, no solo mediante la interfaz:
- X01 — Sustituir profile_id, employee_id, requested_by, created_by, assigned_to o decided_by.
- X02 — Cambiar localStorage y parámetros de URL.
- X03 — Enviar campos extra no visibles en formularios.
- X04 — Invocar RPC con IDs de otra persona.
- X05 — Reutilizar URL firmada expirada.
- X06 — Repetir una solicitud de aprobación o enviar votos simultáneos.
- X07 — Usar un JWT de usuario revocado o perfil inactivo según las reglas de sesión definidas.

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

Plan de pruebas documentado. No se han creado usuarios, fixtures, migraciones ni pruebas ejecutables. No se ha realizado ninguna operación en Supabase. El smoke existente de autenticación usa un doble HTTP, no una prueba de autorización/RLS implementada.

## 9. Casos adicionales de aceptación (no ejecutados)

| ID | Operación directa con fixtures | Resultado verificable |
|---|---|---|
| A01 | JWT válido de legacy_admin/manager sin asignación portal, Auth anónimo, must_change_password o onboarding pendiente | Cero filas privadas, ningún comando ni URL; sin cambios de base |
| A02 | Caja/Producción como colaborador, otro expediente, manipulación de área | Solo datos propios autorizados; cero filas ajenas; voto denegado |
| A03 | Administración edita campos operativos pero intenta asignarse dirección/permiso salarial | Edición permitida solo en alcance habilitado; asignación rechazada; auditoría de edición |
| A04 | Dirección/Gerencia/Administración sin los cuatro permisos sensibles; conceder solo uno a fixture | Denegar las otras tres categorías; comprobar metadata, joins, vistas y exports. Probar alcance distinto y revocación |
| A05 | Regla incompleta, ambigua, sin candidato o quórum imposible | No se envía ni crea paso pendiente; transacción revertida |
| A06 | Dos votos simultáneos del mismo perfil y dos distintos al alcanzar umbral | Único voto por perfil; una resolución y una transición; sin doble auditoría de éxito |
| A07 | Solicitante también elector o delegado; elector ajeno, rol retirado, delegante inactivo | Voto denegado incluso si se altera actor; ningún cambio |
| A08 | Dos reglas solapadas; concurrente publicación/creación; modificación de configuración enviada | No elegir arbitrariamente; snapshot/elección inmutables; reglas no activas no operan |
| A09 | Alcance all/department/employee con FKs incompatibles, cambio de departamento o de supervisor | CHECK rechaza combinaciones inválidas; no ampliar acceso por datos enviados; política de cambio de alcance aprobada |
| A10 | Roles/permisos revocados con JWT aún válido y sesiones simultáneas | Acceso denegado en petición posterior; verificar getClaims/getUser y consulta viva de BD |
| A11 | Archivo privado conocido, metadata de otro documento, upload con ruta/bucket ajeno, overwrite, link expirada | Denegación; sin objeto nuevo/sobrescrito; autorización en bucket exacto; validar políticas preexistentes |
| A12 | Usuario con URL firmada emitida antes de revocar | No se emite otra; URL previa puede seguir viva hasta TTL; si revocación inmediata requerida, usar descarga autenticada y comprobarla |
| A13 | INSERT/UPDATE/DELETE desde REST sobre roles, reglas, pasos, electores, votos y auditoría; RPC con valores falsos | Denegados; recuento y estados sin cambio; no se filtran datos mediante errores |
| A14 | Fallo entre voto y auditoría; operaciones concurrentes revocación/voto | Todo o nada; orden de serialización definido; ningún éxito sin traza redactada |
| A15 | Reglas sintéticas individual, mayoría, unanimidad, umbral y opciones pendientes | Solo la variante explícitamente configurada produce resultado; no activar trámites reales hasta decisión |
| A16 | Inyección en campos texto/URL/JSON, datos locales corruptos, navegación sin sesión, teclado/móvil | Validación servidor y DB; errores sin secretos; sesión obligatoria en rutas privadas; UI no autoriza |
| A17 | Inspección de grants efectivos y acceso anónimo a funciones privadas, propietarios y search_path | Sin ejecución pública ni grants amplios; helpers no aceptan identidad del cliente; RLS habilitada en todas las tablas portal |
| A18 | Rollback en base desechable (con y sin fixtures), verificación de objetos ajenos | Orden inverso correcto; respaldo y restauración de datos; no toca Gestión ni schemas compartidos |

Evidencia por prueba: ID, SHA, versión SQL, fixture (sin JWT), petición/operación sanitizada, filas antes/después, status, resultado y traza. Cero fallos críticos, cero operaciones indebidas y cero fugas son condición de aceptación. No ejecutar hasta disponer de autorización y entorno aislado.


## 10. Matriz de aceptación ampliada de la revisión integral (propuesta, no ejecutada contra BD)

Para cada caso, registrar fixture sintético, gate, permiso/categoría/scope y decisión D## utilizada, API/operación real, conteo/columnas/estado antes-después, resultado, auditoría redactada y no regresión del entorno compartido simulado. Una prueba positiva solo se ejecutará con la variante sintética explícitamente aprobada para ese ambiente; no convierte decisiones de negocio en defaults. Las denegaciones deben comprobar ausencia de filas/datos/efectos y no solo código HTTP. Cero fallos de denegación o integridad constituyen puerta de salida de la etapa aplicable.

| ID | Positivo condicionado | Negativo obligatorio | Evidencia / bloqueo |
|---|---|---|---|
| N01 | Perfil propio, Auth no anónimo y flags exactos consulta mínima | JWT falso/vencido, perfil ausente/inactivo/null, onboarding/clave, Auth anónimo o error del proveedor | Gate falso sin permiso; D18/D17 |
| N02 | Vínculo único, enabled y estado laboral elegible con rol vigente | Perfil válido sin expediente, pending/suspended/revoked, estado laboral desconocido/no elegible o expediente enabled sin rol | Cero acceso rutas/REST/RPC; D14/D01 |
| N03 | Usuario con rol portal explícito y permiso scope correcto | Legacy admin/manager/collaborator/cashier/production sin rol portal o role válido sin permiso; metadata manipulada | Denegar incluso si login/perfil válidos |
| N04 | Crear expediente pending y vincular perfil libre; activar como acto distinto | Dos vinculaciones concurrentes, acceso habilitado sin perfil y actor no autorizado | Un único vínculo; sin alta Auth; D01/D12/D14 |
| N05 | Revocar/desvincular, historial intacto; nuevo vínculo pending con asignaciones nuevas aprobadas | Mismo perfil revinculado, reingreso/rehabilitación intenta recuperar roles/grants/delegación/voto/elector antiguos | Generación distinta; cero resurrección; D17/D21 |
| N06 | Gestor de expediente autorizado solo campos base | Gestión de expediente intenta cambiar profile_id, estado de acceso, rol, permisos o sus propios campos protegidos | Denegar por comando/REST, auditar solo edición legítima |
| N07 | Institucional autoriza concesión específica y operador autorizado la ejecuta | Self-grant, conceder permiso/rol superior, scope mayor, otorgar solo por poseer permiso o access.manage, doble alta concurrente | No mutación, no bootstrap de app; D12 |
| N08 | Permiso válido en intervalo, scope aplicable; revocar/renovar con evento | Antes de vigencia, al expirar, revocado, vínculo distinto, scopes parciales mezclados, otra concesión válida no revocada confundida con revocación total | Una concesión completa; gate deniega si revoca acceso; D12 |
| N09 | Supervisor directo vigente con permiso de lectura base | Supervisor de otro empleado/departamento, cadena indirecta, relación revocada, team sin D16, scope pasado por cliente | Cero fila ajena; no equiparar departamento/equipo |
| N10 | Lectura de propio expediente con proyección permitida | UUID ajeno, selects embebidos, búsqueda/export/carnet con profile_id, flags de seguridad o campos restringidos | DTO mínimo; no acceso raw; D14 |
| N11 | Cada permiso sensible separado y scope válido, también Dirección | Dirección/Gerencia/Admin con mero rol, documents.manage, propio sin permiso, categoría contraria, metadata/count/joins | Denegar cada categoría incl. auditoría y proyección; D13/D15/D19 |
| N12 | Regla sintética completa, publicada por autoridad aprobada, versión única | JSON inválido, defaults ambiguos, falta evidencia, scope solapado, flags/etapas/umbral contradictorios | No activar/publicar/enviar; D02–D11/D12 |
| N13 | Solicitud propia autorizada, envío congela alcance, regla, payload permitido y electores | Borrador visto por elector, manipular actor/ámbito/payload, elector solicitante, beneficiario/conflicto sin política, sin quórum suficiente | No envío/filtración; D07/D20 |
| N14 | Gerencia asignada con delegación y límites exactos de tipo/etapa/efecto/scope | Sin delegación, otro tipo/etapa, autorización de visto bueno usada para cierre, delegante inactivo, intento de subdelegar o elegir delegación distinta | Voto denegado, etapa intacta; D08/D10/D12 |
| N15 | Voto de elector congelado con mismo vínculo y fuente exacta | Nuevo rol tras envío, elector retirado, assigned_to distinto, otro delegation_id o NULL improcedente, actor solicitante/delegado por solicitante | Sin voto nuevo, N congelado; D02/D10/D20 |
| N16 | Varios electores distintos según regla sintética individual/mayoría/unanimidad/umbral explícito | Dos votos de mismo actor concurrentes, saltar paso, cerrar dos veces, autoaprobación por timeout o silencio | Único voto, única transición, regla congelada; D02–D05 |
| N17 | Modificar regla/roles después de envío no cambia snapshot ni denominador | Cambiar elector in situ, añadir reemplazo por rol nuevo, alterar regla/payload/voto anterior | Sin cambio histórico; si quórum imposible no resolver automáticamente; D05/D06/D10 |
| N18 | Revocación y voto concurrentes en ambos órdenes, expiry tras espera, autorización de acceso revalidada | Voto/concesión después de revocación anterior, token anterior aún válido, actor comparte perfil que cambia fuera de portal sin coordinación | Sin nuevo efecto; voto previo histórico, política de cómputo D10; comprobar coordinación o bloquear; D17 |
| N19 | Cancelación/devolución/revisión vinculada solo según variante aprobada, retries idempotentes | Cambiar estado directo, reutilizar idempotency key con argumentos distintos, reenviar conserva votos, editar decisión, resolver etapa sin actas | Un efecto, nuevas revisiones y trazas inmutables; D06/D09/D21 |
| N20 | Voto/solicitud y auditoría exitosa misma transacción | Fallo de auditoría a mitad, error de constraint, intento de editar/borrar logs, actor/timestamp del cliente | Rollback íntegro, ningún éxito sin traza; intento denegado redactado fuera de transacción |
| N21 | Elector lee solo proyección necesaria de solicitud enviada y etapa elegible | Elector lee borrador, payload confidencial, otros votos/metadata, etapa ajena o historia sin política aprobada | No permiso derivado a expediente; D13 |
| N22 | Reserva/finalización de objeto privado, ruta exacta, metadata y descarga autorizada | Bucket ajeno, ruta conocida, overwrite, clase desconocida/quarantine/pending/revoked, permiso otro expediente, downgrading | Sin fuga/objeto indebido; políticas efectivas OR, D15 |
| N23 | Validar modalidad aprobada TTL o descarga autenticada con revocación estricta | Crear signed URL vía Storage REST aunque proxy deniegue, URL previa tras revocación, caché o API alternativa | TTL residual documentado o ausencia de firma/bypass si estricta; D15 |
| N24 | Permisos efectivos mínimos de tablas/columnas/RPC/helpers para actor habilitado | SELECT completo, INSERT/UPDATE/DELETE/TRUNCATE directo, EXECUTE anon/PUBLIC, función interna llamada directa, vistas owner-bypass, parámetros actor/scope, grants heredados | Revisar los 17 objetos y cualquier adicional; no grants de Gestión; D18 |
| N25 | Ruta concreta de módulo después de persistencia y autorización aprobada; fallo de API muestra error | Layout/control cliente omitidos, Server Action/Route Handler invocado directo, manipular localStorage o DTO cacheado, rutas demo abiertas | Cero acceso/efectos; no fallback demo, datos no cache compartida; D19 |

**Prueba de no regresión de baja Auth compartida:** N05/N18/N24 han de incluir eliminación/desvinculación en instancia desechable para comprobar si FK históricas impiden el flujo de otro sistema, antes de adoptar un contrato físico D17/D21. No realizarlo contra datos reales. **Estado:** N01–N25 son escenarios de aceptación futura; la revisión documental no los ejecuta. Solo constan pruebas estáticas y cualquier smoke de autenticación aislado documentado en [estado técnico](estado-tecnico-proyecto.md).

## 11. Inventario, trazabilidad y límites P0

- Se conservan **18 escenarios A01–A18 + 25 escenarios N01–N25 = 43 escenarios identificados**. No son 43 pruebas atómicas independientes; cada fila puede contener positivos condicionados y varios negativos.
- Se identifican por separado **43 comprobaciones generales G01–G43** de §4 (texto conservado) y **7 vectores de manipulación X01–X07** de §5. Los 8 criterios de salida de §7 son condiciones de aceptación, no escenarios ejecutados. Las identidades de fixture y la tabla de casos resumidos de la matriz RLS tampoco se cuentan como pruebas adicionales.
- Los conjuntos A/N/G/X se solapan (p. ej., A01/N01–N03/G01–G03/X07, A06/N16/G28–G31/X06, A11/N22/G35–G39/X05). No sumar 43+43+7 como pruebas únicas; la deduplicación atómica y número de ejecuciones se determinarán al diseñar el harness autorizado.
- La [matriz de cobertura AUTH-01–AUTH-23 y H01–H19](contrato-autorizacion-portal.md#23-requisitos-estables-de-autorización-y-trazabilidad-a-pruebas) es canónica. Cada asociación es cobertura prevista, no evidencia de ejecución. Registrar después SHA, ID, variante D## aprobada, ambiente, resultado y prueba de ausencia de cambios/fugas.
- **Ejecutadas en esta consolidación P0: 0 pruebas A/N/G/X de autorización/RLS, 0 operaciones de BD/Storage y 0 pruebas de aplicación.** Solo validación de coherencia, identificadores, enlaces y alcance Markdown. El smoke histórico SSR con doble HTTP/SDK en loopback, builds, typecheck, lint y CI están en [estado técnico](estado-tecnico-proyecto.md); no son pruebas de RLS ni contra Supabase real. No trasladar un resultado histórico a estos escenarios ni marcar casillas.

### Extensiones exigidas a escenarios existentes (sin generar nuevos IDs de aceptación)

| Escenario | Extensión / criterio futuro | Relación |
|---|---|---|
| A01/N02/N25 | Verificar DTO/contrato de estado de acceso autorizado (`portalAccessStatus`) y gate servidor; tipos cliente no autorizan. | H03, AUTH-03/18/20 |
| A02/A16/N25 | Dos identidades y vínculos, estado local de una no se utiliza en otra; error de API no recupera demo ni importa datos locales; historial real no se sobrescribe. | H04/H05/H14/H15, AUTH-21 |
| A10/A16/N01/N18/N25 | Coherencia cookie SSR/cliente navegador, que no genere acceso paralelo; JWT vencido/revocado y request directo denegados, sin datos cacheados. | H16, AUTH-01/02/18 |
| A04/N11/N24/G43 | `all` no autorizado no concede auditoría, incluso con código sensible y rol; comprobar alcance aprobado y proyección. | C01 |
| A07/N13/N21 | Tres vías de lectura separadas: propia aprobada, ajena requests.read y scope, elector proyección explícita de enviada/etapa elegible. Sin autorización de lectura denegar aun con facultad de votar; no borradores, expediente o votos ajenos. | C02 |
| A05/A15/N16/N17 | Silencio, plazo vencido, abstención, empate o quórum imposible no producen aprobación automática mientras D05 no esté resuelta; conservar histórico. | C03 |
| A17/A18/N24/G01 | Inspectar todas las tablas portal incluidas internas/no expuestas desde creación y transacción de grants cerrados; sin acceso directo no autorizado. | C04 |
| A03/A13/N07/N12/N20 | Separar aprobación institucional y ejecución técnica; faltar mandato/evidencia, actor no autorizado o self-grant deniega. | C05 |
| A05/A08/A15/N12/N14/N16 | Flag `direction_final_required` ausente/default, conflicto con `management_can_approve`, etapa/modalidad/electores/umbral o efecto delegado: no publicar/enviar; no cierre si Dirección final exigida. Positivo condicionado D02/D08/D12. | C06 |

P1, ejecución de fixtures, SQL y acceso a infraestructura requieren autorización separada; ningún escenario se activa en esta consolidación.
