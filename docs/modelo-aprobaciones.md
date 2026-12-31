# Modelo de autoridad y aprobaciones — Portal del Colaborador

## Autoridad institucional confirmada

- **Dirección:** Cesilia, Juanisel y Celianny. Dirección está por encima de Gerencia y conserva autoridad institucional final. Por trámite se configurarán miembros elegibles y modalidad de decisión.
- **Gerencia:** el usuario. Está por debajo de Dirección y por encima de los equipos de caja y producción. Puede aprobar asuntos de esos equipos dentro de las facultades delegadas por Dirección.
- **Caja y producción:** equipos que quedan bajo la autoridad operativa de Gerencia, sujetos a las reglas de aprobación correspondientes.

Esta definición describe niveles de autoridad, no el organigrama completo. No establece relaciones internas entre las tres integrantes de Dirección, ni puestos, departamentos o líneas de reporte adicionales. El organigrama se definirá posteriormente.

## Cinco conceptos que no deben mezclarse

1. **Rol de acceso:** identifica una asignación funcional del portal, sin otorgar por sí mismo permisos sobre módulos ni datos.
2. **Permiso funcional:** habilita una acción concreta dentro de un ámbito aprobado, sujeto al gate y demás condiciones.
3. **Relación organizacional:** determina a qué equipo o persona reporta un empleado.
4. **Facultad de aprobación:** determina qué asuntos puede aprobar una persona, en qué etapa y dentro de qué alcance.
5. **Confidencialidad:** permiso explícito y ámbito de lectura independiente de los cuatro anteriores.

Una persona puede tener permisos administrativos sin ser autoridad final. Del mismo modo, Gerencia puede aprobar ciertos asuntos sin recibir acceso automático a salarios, contratos o evaluaciones.

## Reglas de aprobación

- Dirección mantiene autoridad final sobre todos los tipos de asunto que el portal gestione.
- Gerencia solo aprueba los asuntos expresamente delegados por Dirección.
- Las delegaciones pueden limitarse por tipo de asunto, equipo, monto o condición, cuando esos criterios sean definidos por el negocio.
- Una aprobación de Gerencia no elimina la autoridad final de Dirección cuando el proceso requiera validación superior.
- Administración no obtiene facultades de aprobación por el mero hecho de administrar expedientes o usuarios.
- Nadie puede votar o aprobar su propia solicitud, ni directa ni indirectamente por delegación. Caja y Producción no adquieren autoridad por su pertenencia al área.
- Toda decisión debe conservar quién solicitó, quién aprobó, fecha, resultado, comentario y etapa.
- Las delegaciones deben poder revocarse sin borrar el historial de decisiones; Gerencia no puede subdelegar y la vigencia se revalida al emitir el voto.

## Modelo de datos que se preparará

Diseñar entidades propias `portal_` para:

- **Tipos de asunto:** catálogo de procesos que requieren aprobación. Se definirá con los procesos reales; no se inventan categorías en esta etapa.
- **Reglas de aprobación:** establecen las etapas, autoridad requerida y si la aprobación de Gerencia basta o requiere aprobación final de Dirección.
- **Delegaciones:** asignan a Gerencia facultades específicas, con alcance, vigencia, actor que concede y estado.
- **Solicitudes:** identifican solicitante, equipo, tipo de asunto, datos de la solicitud y estado.
- **Pasos de aprobación:** registran etapa, regla congelada y resolución agregada.
- **Electores asignados:** conjunto explícito e inmutable por etapa, con identidad y autoridad elegible (propuesta técnica adicional para evitar que un cambio de roles altere el denominador).
- **Votos individuales:** un voto inmutable por perfil y etapa; actor real, decisión, comentario, fecha, delegación cuando corresponda.

Las reglas y delegaciones se validarán en servidor y mediante RLS/funciones controladas; nunca dependerán de valores de localStorage ni de metadatos editables por el usuario. Las tablas estarán vinculadas a `profiles.id` cuando corresponda y no modificarán roles ni políticas existentes de Cesi Cake Gestión.

## Pendiente para una fase posterior

1. Definir cuáles asuntos puede aprobar Gerencia directamente.
2. Definir cuáles asuntos requieren aprobación final de Dirección.
3. Acordar si habrá límites por monto, frecuencia, departamento u otras condiciones.
4. Definir el organigrama y las relaciones de reporte, sin asumirlas a partir de los permisos.
5. Revisar el diseño de tablas, funciones y pruebas RLS antes de preparar migraciones.

**Estado:** definición funcional documentada; no se han creado tablas, migraciones ni cambios en Supabase. No se han modificado datos ni permisos de producción.

## Configuración y transición

El modelo admite modalidad individual, mayoría, unanimidad o umbral explícito, rechazo, abstención, plazo/no respuesta, devolución, corrección y cancelación, pero ninguna se activa por defecto. Regla sin configuración aprobada, ambigua, sin electores suficientes o sin vigencia: no se envía. La resolución transaccional bloquea solicitud y etapa, revalida actor/autoridad, inserta voto único y aplica la regla congelada; no permite saltar etapas. Si caduca una delegación, se deniegan nuevos votos con ella; la validez de votos anteriores y respuesta ante quórum imposible quedan pendientes. Véanse [pendientes del negocio](pendientes-decision-negocio.md) y [SQL documental](propuesta-migracion-portal.sql.md).

## Contrato técnico revisado (31/12/2026)

Complementa el [contrato integral](contrato-autorizacion-portal.md) y la [matriz de pruebas](plan-pruebas-autorizacion.md). Las modalidades siguen pendientes D02–D11/D20; no existen trámites aprobados. Dirección conserva autoridad institucional final, no un permiso para que cualquier integrante apruebe individualmente. Cinco dimensiones distintas: rol portal de participación, permiso funcional, relación organizacional, autoridad por trámite y acceso confidencial. Administración es independiente de Dirección/Gerencia y no obtiene aprobación por función.

| Entidad | Invariante al publicar/enviar/resolver |
|---|---|
| Tipo | Inactivo hasta aprobar quién solicita, alcance, datos y autoridad. |
| Regla | Una versión aprobada inequívoca, etapa ordenada, modalidad/denominador/umbral, tratamiento de rechazo, abstención, plazo, no respuesta, devolución/cancelación y efecto final. La edición crea nueva versión; no altera una solicitud enviada. Una regla de Gerencia previa no puede producir cierre si se requiere Dirección. |
| Delegación | Dirección aprueba institucionalmente según mecanismo autorizado; ejecución por actor con permiso y mandato D12 (aún no asignado), actor real y evidencia, delegado Gerencia, vínculo de ambos, tipo, ámbito, vigencia, condición y etapa/efecto previo o final. No inferir decisión individual ni autoridad ilimitada. No subdelegar ni aceptar delegación interesada del solicitante. El elector identifica una fuente exacta, no elegir la más amplia o sustituirla al votar. |
| Solicitud | Actor real, ámbito y beneficiario comprobados; borrador no visible a electores; al envío congelar regla, alcance, payload autorizado y revisión; no modificar después salvo nueva revisión vinculada conforme D06/D09. |
| Paso | Número contiguo, autoridad, configuración y plazo congelados, único pendiente; assigned_to, si se conserva, debe coincidir con el único elector de la etapa. Estado derivado por transacción, no editable. |
| Elector | Perfil/vínculo explícito, autoridad y delegación exacta si corresponde; distinto por etapa, lista/denominador congelados. Ninguna ampliación automática por nuevo rol o revinculación. |
| Voto | Solo actor autenticado que coincide con elector y vínculo, autoridad/delegación actuales y fuente exacta; no voto de solicitante ni por delegación de solicitante. Único (paso, actor), append-only, comentario validado, timestamps BD. Efectos/votos previos tras revocación pendientes D10. |
| Auditoría | Actor, etapa, regla/versión, resultado, motivo no sensible y hora; misma transacción que el cambio; no copiar contenido restringido ni secretos. Intentos fallidos canal separado. |

### Transición propuesta (sin activar reglas)

| Acción | Estado origen | Condición | Estado destino/efecto |
|---|---|---|---|
| Crear | Sin solicitud | Gate, permiso, tipo/ámbito permitido | draft |
| Enviar | draft | Regla y electores completos y no ambiguos, conflictos comprobados; congelar configuración | pending_management o pending_direction según primer paso; restantes waiting |
| Votar | Única etapa pending | Actor/elector, vínculo y autoridad viva, delegación exacta si aplica, plazo y decisión permitida, no autoaprobación | Se inserta voto; pending mientras regla aprobada no resuelva |
| Completar etapa | pending | Resultado agregado conforme snapshot; ejecutar atómicamente | Etapa resuelta y siguiente pending o solicitud final approved/rejected según regla |
| Devolver/cancelar | Estado permitido que se apruebe | Actor y regla D06/D09; nunca mutación directa | returned/cancelled; cerrar etapas abiertas coherentemente |
| Corregir/reenvío | returned u otro estado aprobado | D06, nueva revisión y nuevo snapshot/votación según política | Nueva solicitud vinculada, historial previo inmutable |
| Revocación o quórum imposible | pending | Denegar nuevos votos inválidos; no añadir/reemplazar elector ni variar denominador | Mantener sin resolver automáticamente hasta aplicar política aprobada D05/D10 |

Las transiciones son contratos técnicos candidatos, no reglas de negocio decididas. En particular, no se presume que todo rechazo individual cierre una etapa ni que ausencia, empate o abstención sean aprobación. Reglas sintéticas en pruebas no autorizan trámites reales. Ante conflicto adicional (beneficiario, representante o delegante interesado) no enviar/votar hasta que la política D20 permita resolverlo. La prohibición de que el solicitante se autoapruebe es incondicional, incluyendo que lo haga indirectamente mediante delegado.

El comando transaccional usa actor derivado de BD y bloqueos comunes con revocación/publicación, valida la vigencia tras esperas, inserta voto único y audit log; no enviar rule_snapshot, decisión agregada ni actor desde cliente. Lectura de solicitud/voto/expediente son permisos separados; ser elector no concede lectura de salarios ni documentos. D13 determina proyección de votos y acceso histórico; no exponer lecturas por defecto. Si una regla, delegación o fuente de autoridad es incompleta, no publicar, enviar o resolver. No se altera Auth compartida.

**Consolidación P0:** el [contrato principal, §2](contrato-autorizacion-portal.md#2-hallazgos-y-disposición) conserva los H01–H19 originales, REV-01–REV-14, AUTH-01–AUTH-23 y C01–C06. Los términos candidatos de este documento no autorizan ejecución, acceso ni DDL; ante ambigüedad rige la denegación hasta aprobación de la decisión D## aplicable.

C02: distinguir lectura propia autorizada, ajena ordinaria (`portal.requests.read` + ámbito/relación) y proyección mínima del elector de solicitud enviada/etapa elegible con autorización expresa D13. Votar no concede lectura de expediente, payload, votos ajenos ni borradores. C03: no aprobación automática por silencio, timeout o falta de quórum mientras D05 esté pendiente; cualquier modificación de esta salvaguarda exige aprobación y revisión contractual explícita. C05: Dirección aprueba institucionalmente según modalidad futura; quien ejecuta requiere permiso, mandato y evidencia específicos, D12 pendiente. C06: validar `direction_final_required` y `management_can_approve` con etapas, modalidad, electores y autoridad delegada; no confiar en DEFAULT ni permitir cierre contrario a la regla aprobada. C01/C04: proyección de auditoría y RLS según contrato.
