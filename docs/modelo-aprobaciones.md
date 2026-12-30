# Modelo de autoridad y aprobaciones — Portal del Colaborador

## Autoridad institucional confirmada

- **Dirección:** Cesilia, Juanisel y Celianny. Dirección está por encima de Gerencia y conserva autoridad institucional final. Por trámite se configurarán miembros elegibles y modalidad de decisión.
- **Gerencia:** el usuario. Está por debajo de Dirección y por encima de los equipos de caja y producción. Puede aprobar asuntos de esos equipos dentro de las facultades delegadas por Dirección.
- **Caja y producción:** equipos que quedan bajo la autoridad operativa de Gerencia, sujetos a las reglas de aprobación correspondientes.

Esta definición describe niveles de autoridad, no el organigrama completo. No establece relaciones internas entre las tres integrantes de Dirección, ni puestos, departamentos o líneas de reporte adicionales. El organigrama se definirá posteriormente.

## Cuatro conceptos que no deben mezclarse

1. **Rol de acceso:** determina qué módulos y datos puede consultar o administrar una persona.
2. **Relación organizacional:** determina a qué equipo o persona reporta un empleado.
3. **Facultad de aprobación:** determina qué asuntos puede aprobar una persona, en qué etapa y dentro de qué alcance.
4. **Confidencialidad:** permiso explícito y ámbito de lectura independiente de los tres anteriores.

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
