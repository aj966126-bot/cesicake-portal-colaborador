# Modelo de autoridad y aprobaciones — Portal del Colaborador

## Autoridad institucional confirmada

- **Dirección:** Cesilia, Juanisel y Celianny. Las tres están por encima de Gerencia y conservan la autoridad final; pueden aprobar todos los asuntos sujetos a aprobación.
- **Gerencia:** el usuario. Está por debajo de Dirección y por encima de los equipos de caja y producción. Puede aprobar asuntos de esos equipos dentro de las facultades delegadas por Dirección.
- **Caja y producción:** equipos que quedan bajo la autoridad operativa de Gerencia, sujetos a las reglas de aprobación correspondientes.

Esta definición describe niveles de autoridad, no el organigrama completo. No establece relaciones internas entre las tres integrantes de Dirección, ni puestos, departamentos o líneas de reporte adicionales. El organigrama se definirá posteriormente.

## Tres conceptos que no deben mezclarse

1. **Rol de acceso:** determina qué módulos y datos puede consultar o administrar una persona.
2. **Relación organizacional:** determina a qué equipo o persona reporta un empleado.
3. **Facultad de aprobación:** determina qué asuntos puede aprobar una persona, en qué etapa y dentro de qué alcance.

Una persona puede tener permisos administrativos sin ser autoridad final. Del mismo modo, Gerencia puede aprobar ciertos asuntos sin recibir acceso automático a salarios, contratos o evaluaciones.

## Reglas de aprobación

- Dirección mantiene autoridad final sobre todos los tipos de asunto que el portal gestione.
- Gerencia solo aprueba los asuntos expresamente delegados por Dirección.
- Las delegaciones pueden limitarse por tipo de asunto, equipo, monto o condición, cuando esos criterios sean definidos por el negocio.
- Una aprobación de Gerencia no elimina la autoridad final de Dirección cuando el proceso requiera validación superior.
- Administración no obtiene facultades de aprobación por el mero hecho de administrar expedientes o usuarios.
- Los equipos de caja y producción no pueden aprobar sus propias solicitudes salvo que una regla futura lo autorice expresamente.
- Toda decisión debe conservar quién solicitó, quién aprobó, fecha, resultado, comentario y etapa.
- Las delegaciones deben poder revocarse sin borrar el historial de decisiones.

## Modelo de datos que se preparará

Diseñar entidades propias `portal_` para:

- **Tipos de asunto:** catálogo de procesos que requieren aprobación. Se definirá con los procesos reales; no se inventan categorías en esta etapa.
- **Reglas de aprobación:** establecen las etapas, autoridad requerida y si la aprobación de Gerencia basta o requiere aprobación final de Dirección.
- **Delegaciones:** asignan a Gerencia facultades específicas, con alcance, vigencia, actor que concede y estado.
- **Solicitudes:** identifican solicitante, equipo, tipo de asunto, datos de la solicitud y estado.
- **Pasos de aprobación:** registran cada decisión, actor, fecha, comentario y resultado.

Las reglas y delegaciones se validarán en servidor y mediante RLS/funciones controladas; nunca dependerán de valores de localStorage ni de metadatos editables por el usuario. Las tablas estarán vinculadas a `profiles.id` cuando corresponda y no modificarán roles ni políticas existentes de Cesi Cake Gestión.

## Pendiente para una fase posterior

1. Definir cuáles asuntos puede aprobar Gerencia directamente.
2. Definir cuáles asuntos requieren aprobación final de Dirección.
3. Acordar si habrá límites por monto, frecuencia, departamento u otras condiciones.
4. Definir el organigrama y las relaciones de reporte, sin asumirlas a partir de los permisos.
5. Revisar el diseño de tablas, funciones y pruebas RLS antes de preparar migraciones.

**Estado:** definición funcional documentada; no se han creado tablas, migraciones ni cambios en Supabase. No se han modificado datos ni permisos de producción.
