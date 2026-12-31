# Registro de decisiones pendientes — Portal del Colaborador

Estado: todas las decisiones siguientes requieren validación de responsables de Cesi Cake. No son defaults ni autorizaciones. La jerarquía Dirección > Gerencia > Caja/Producción, Administración separada, no subdelegación y prohibición de autoaprobación ya están confirmadas. No definir organigrama por inferencia.

| ID | Decisión | Responsable propuesto | Bloquea |
|---|---|---|---|
| D01 | Identificar de forma segura los perfiles existentes correspondientes a Dirección, Gerencia y demás roles portal; aprobar mapeo y bootstrap/revocación | Dirección | Roles/acceso |
| D02 | Modalidad de Dirección por trámite: individual, mayoría, unanimidad, umbral; quiénes son electores y cómo se define denominador | Dirección | Activar reglas |
| D03 | Qué ocurre con rechazo individual: veto, umbral, escalamiento u otra modalidad | Dirección | Resolver etapa |
| D04 | Si se admite abstención, si cuenta para quórum de participación y cómo resolver | Dirección | Resolver etapa |
| D05 | No respuesta, empate, quórum imposible, plazo, inicio de plazo y escalamiento; nunca aprobación automática por omisión sin regla explícita | Dirección | Vencimientos |
| D06 | Devolución a Gerencia/solicitante, correcciones, versiones y si deben votar nuevamente | Dirección/Gerencia | Flujo de corrección |
| D07 | Tipos de solicitudes, quién puede solicitarlas, cuáles requieren visto bueno de Gerencia | Dirección/Gerencia | Catálogo |
| D08 | Qué asuntos requieren final Dirección, cuáles puede cerrar Gerencia; límites por tipo, alcance, condición y monto (si procede) | Dirección | Autoridad/delegaciones |
| D09 | Cancelación: actores, estados permitidos, comentario requerido y consecuencias | Dirección | Comando cancelar |
| D10 | Vencimiento/revocación de delegación durante trámite: votos previos, reemplazo de elector y destino de solicitud | Dirección | Gestión de pendientes |
| D11 | Precedencia de reglas generales/específicas y delegaciones solapadas; cambio de departamento/empleado durante trámite | Dirección/Gerencia | Selección de regla |
| D12 | Quién puede conceder/revocar roles, permisos y clasificaciones sensibles; matrículas de autorizaciones, separación de funciones, autorización de cambios sobre Dirección | Dirección | Seguridad / bootstrap |
| D13 | Permisos sensibles (salarios, contratos, evaluaciones, auditoría) por persona, categoría y scope; acceso propio, visibilidad de votación y retención | Dirección/Administración | Lecturas confidenciales |
| D14 | Catálogos de tipo/estado laboral, estados que permiten login y campos personales editables por colaborador; normalización/numeración de códigos | Gerencia/Administración, Dirección valida | Expediente/Auth |
| D15 | Tipos/clasificación documental, límites/tipos permitidos, antivirus, retención, borrado legal, revocación inmediata vs TTL y descarga | Dirección/Administración | Storage |
| D16 | Organigrama y equipos/supervisión efectiva, nombres únicos de departamentos y puestos; diferenciar departamento de equipo | Dirección/Gerencia | Ámbito team/estructura |
| D17 | Identificador decidido para esta etapa: correo y contraseña (30/12/2026); quedan recuperación, desvinculación/baja, MFA si corresponde e impacto de Auth compartida | Dirección/Gerencia | Inicio de sesión |
| D18 | Entorno aislado (local Supabase u otro aprobado, sin suscripción adicional automática), responsables, respaldos, pruebas y autorización separada de producción | Dirección | Todo cambio de infraestructura |
| D19 | Datos/catálogos de capacitaciones, comunicados, documentos institucionales, reconocimientos, actividades, salarios y evaluaciones estructuradas; audiencia y permisos | Dirección/Gerencia | Persistencia de módulos diferidos |
| D20 | Conflictos de interés: solicitud en nombre de tercero, delegado/delegante interesado y beneficiario; el solicitante jamás vota | Dirección | Reglas de elegibilidad |
| D21 | Formato/normalización de código empleado y solicitud, retención y extracción auditada; política de baja de Auth compartida y efecto de FKs históricas | Dirección/Gerencia | Numeración y preservación |
| D22 | Visibilidad pública del repositorio: confirmar que es intencional; no incluir datos laborales, credenciales ni identificadores de personas | Dirección/responsable repo | Publicación de datos sensibles |

Registro de aprobación futuro: ID, decisión exacta, fecha, responsables, alcance, versión, documentos afectados y evidencia interna (sin datos sensibles en GitHub). Una decisión incompleta o ambigua bloquea exclusivamente el componente que depende de ella; mantener denegación por defecto y continuar diseño. Tras aprobación, actualizar [matriz de permisos](matriz-permisos.md), [modelo](modelo-aprobaciones.md), [diccionario](diccionario-datos-portal.md), [propuesta SQL](propuesta-migracion-portal.sql.md) y pruebas relevantes sin duplicar reglas.
