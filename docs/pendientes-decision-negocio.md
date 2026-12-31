# Registro de decisiones pendientes — Portal del Colaborador

Revisión 31/12/2026. Estado: los aspectos pendientes de las siguientes decisiones requieren validación de responsables de Cesi Cake. No son defaults ni concesiones. La jerarquía Dirección > Gerencia > Caja/Producción, Administración separada, no subdelegación y prohibición de autoaprobación directa e indirecta (incluido delegado del solicitante) ya están confirmadas. El login por correo y contraseña ya fue decidido e implementado en la etapa previa; no se reabre. No definir organigrama por inferencia.

| ID | Decisión | Responsable propuesto | Bloquea |
|---|---|---|---|
| D01 | Identificar de forma segura los perfiles existentes correspondientes a Dirección, Gerencia y demás roles portal; aprobar mapeo explícito, elegibilidad de rol portal, bootstrap/revocación, sin mapeo automático legacy | Dirección | Roles/acceso |
| D02 | Modalidad de Dirección por trámite: individual, mayoría, unanimidad, umbral; quiénes son electores y cómo se define denominador | Dirección | Activar reglas |
| D03 | Qué ocurre con rechazo individual: veto, umbral, escalamiento u otra modalidad | Dirección | Resolver etapa |
| D04 | Si se admite abstención, si cuenta para quórum de participación y cómo resolver | Dirección | Resolver etapa |
| D05 | No respuesta, empate, quórum imposible, plazo, inicio de plazo y escalamiento; nunca aprobación automática por omisión sin regla explícita | Dirección | Vencimientos |
| D06 | Devolución a Gerencia/solicitante, correcciones, versiones y si deben votar nuevamente | Dirección/Gerencia | Flujo de corrección |
| D07 | Tipos de solicitudes, quién puede solicitarlas, cuáles requieren visto bueno de Gerencia | Dirección/Gerencia | Catálogo |
| D08 | Qué asuntos requieren final Dirección, cuáles puede cerrar Gerencia; límites por tipo, etapa/efecto (visto bueno o cierre), alcance, condición y monto (si procede) | Dirección | Autoridad/delegaciones |
| D09 | Cancelación: actores, estados permitidos, comentario requerido y consecuencias | Dirección | Comando cancelar |
| D10 | Vencimiento/revocación de delegación, rol o vínculo durante trámite: cómputo de votos previamente válidos, quórum imposible, procedimiento de revisión/reemplazo de elector y destino de solicitud; no cambiar lista o denominador retroactivamente sin regla aprobada | Dirección | Gestión de pendientes |
| D11 | Precedencia de reglas generales/específicas y delegaciones solapadas; efecto de cambio de ámbito/estado laboral durante trámite y comprobación de alcance congelado vs autorización viva | Dirección/Gerencia | Selección de regla |
| D12 | Quién y mediante qué modalidad institucional aprueba y ejecuta altas/vínculos/habilitaciones/revocaciones, roles/grants y publicación de reglas/delegaciones; evidencia de autorizaciones, bootstrap, combinación/incompatibilidad de roles, límites y separación de funciones; cambios sobre Dirección, ningún auto-grant | Dirección | Seguridad / bootstrap |
| D13 | Permisos sensibles (salarios, contratos, evaluaciones, auditoría) por persona, categoría y scope; ámbito global de auditoría no aprobado, acceso propio y excepciones, campos/metadata/export, visibilidad de solicitudes, votos e historial y retención | Dirección/Administración | Lecturas confidenciales |
| D14 | Catálogos de tipo/estado laboral, estados elegibles para gate operativo y campos personales legibles/editables por colaborador; normalización/numeración de códigos. Login Auth no equivale a gate operativo | Gerencia/Administración, Dirección valida | Expediente/Auth |
| D15 | Tipos/clasificación documental, metadata, límites/tipos permitidos, antivirus, retención/borrado, modalidad TTL vs revocación estricta/descarga JWT o proxy sin vía de firma directa; no prometer revocación de URL emitida | Dirección/Administración | Storage |
| D16 | Organigrama y equipos/supervisión efectiva, nombres únicos de departamentos y puestos; diferenciar departamento de equipo | Dirección/Gerencia | Ámbito team/estructura |
| D17 | Identificador decidido para esta etapa: correo y contraseña (30/12/2026); quedan recuperación, suspensión/reactivación y desvinculación/reingreso, invalidación de vínculo y revisión de autoridad anterior, MFA si corresponde, coordinación y efecto de Auth compartida | Dirección/Gerencia | Inicio de sesión |
| D18 | Entorno aislado (local Supabase u otro aprobado, sin suscripción adicional), responsables, respaldos, pruebas y autorización separada de producción | Dirección | Todo cambio de infraestructura |
| D19 | Datos/catálogos de capacitaciones, comunicados, documentos institucionales, reconocimientos, actividades, salarios y evaluaciones estructuradas; audiencia y permisos | Dirección/Gerencia | Persistencia de módulos diferidos |
| D20 | Conflictos adicionales: solicitud en nombre de tercero, representante/delegado/delegante interesado y beneficiario; prohibido incondicionalmente que el solicitante vote o se autoapruebe mediante delegado. Si conflicto adicional no resuelto, bloquear | Dirección | Reglas de elegibilidad |
| D21 | Formato/normalización de código empleado y solicitud, retención y extracción auditada; baja Auth compartida, efecto de FKs históricas, identidad/historial del vínculo y conservación de atribución sin recuperar facultades antiguas | Dirección/Gerencia | Numeración y preservación |
| D22 | Visibilidad pública del repositorio: confirmar que es intencional; no incluir datos laborales, credenciales ni identificadores de personas | Dirección/responsable repo | Publicación de datos sensibles |

Registro de aprobación futuro: ID, decisión exacta, fecha, responsables, alcance, versión, documentos afectados y evidencia interna (sin datos sensibles en GitHub). Una decisión incompleta o ambigua bloquea exclusivamente el componente que depende de ella; mantener denegación por defecto y continuar diseño. Tras aprobación, actualizar [matriz de permisos](matriz-permisos.md), [modelo](modelo-aprobaciones.md), [diccionario](diccionario-datos-portal.md), [propuesta SQL](propuesta-migracion-portal.sql.md) y pruebas relevantes sin duplicar reglas.


## Prioridad y dependencia de las decisiones

- D01/D12/D14/D17/D18/D21 bloquean abrir el gate o activar los permisos del portal; D16 bloquea organización/supervisión efectiva.
- D13/D15/D19 bloquean datos restringidos y documentos/módulos sin clasificación/alcance aprobados.
- D02–D11/D20 bloquean publicación de reglas, delegaciones y envío/voto/resolución que dependan de la decisión; D12 y D13 también aplican a publicación/concesiones y lectura de votos.
- D22 bloquea exponer datos o identificadores reales; conservar repositorio sin datos de empleados ni secretos independientemente de su visibilidad.
- Incertidumbre física (FK, versión de vínculo, evidencia de aprobación y grants, scope, locking, proyecciones de RLS/Storage) bloquea DDL aun si se confirma negocio. [Hallazgos y plan de etapas](contrato-autorizacion-portal.md) vincula cada punto a pruebas.
- Decisiones confirmadas no son autorización para una migración, acceso a producción o despliegue. No registrar correspondencias de personas/cuentas, credenciales ni documentación confidencial en GitHub.

**Consolidación P0 (sin alterar ninguna fila D01–D22):** ver [C01–C06 y AUTH-01–AUTH-23 en el contrato](contrato-autorizacion-portal.md#24-consolidación-de-coherencia-c01c06-p0). C01/C02 quedan sujetos a D13 (y D06/D11/D20 para lectura histórica/ámbito/conflictos); C03 a D05 y reglas asociadas, sin aprobación automática por defecto; C04 a validación técnica D18; C05 a D01/D08/D12; C06 a D02/D08/D12. Ninguna modalidad, asignación, scope, ejecutor ni infraestructura está aprobada por esta nota. P1 no autorizado.
