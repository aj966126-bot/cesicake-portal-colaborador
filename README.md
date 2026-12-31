# Cesi Cake – Portal del Colaborador

Portal institucional independiente para la gestión del personal de Cesi Cake.

## Stack
- Next.js 15 + TypeScript
- Supabase Auth y PostgreSQL
- Vercel

## Desarrollo local
1. Instalar Node.js 22 (versión utilizada por CI).
2. Ejecutar `npm ci` para instalar las versiones del lockfile.
3. Solo tras autorización, copiar `.env.example` a `.env.local` con la URL y clave publicable (o anon heredada) del entorno aislado de pruebas (no producción). Sin configuración, el login informa el bloqueo. No introducir una clave privada.
4. Ejecutar `npm run dev`.

## Módulos
- Gestión de personal y expedientes
- Departamentos, puestos y organigrama
- Perfiles y carnets digitales
- Capacitaciones y comunicados internos
- Catálogo de documentos institucionales (referencias locales; sin carga de archivos ni permisos reales)
- Reconocimientos del personal (registros locales de demostración)
- Agenda de actividades internas (registros locales de demostración)

## Documentación técnica
- [Contrato integral de autorización y trazabilidad H01–H19/AUTH-01–AUTH-23/C01–C06 — P0](docs/contrato-autorizacion-portal.md)
- [Matriz de roles y permisos](docs/matriz-permisos.md)
- [Decisiones de arquitectura](docs/decisiones-arquitectura.md)
- [Modelo de autoridad y aprobaciones](docs/modelo-aprobaciones.md)
- [Propuesta de esquema de datos, autorización y RLS](docs/esquema-datos-autorizacion.md)
- [Matriz de acceso y controles RLS](docs/matriz-acceso-rls.md)
- [Diccionario de datos propuesto](docs/diccionario-datos-portal.md)
- [Plan de pruebas de autorización y RLS](docs/plan-pruebas-autorizacion.md)
- [Propuesta de migración SQL documental (NO ejecutar)](docs/propuesta-migracion-portal.sql.md)
- [Plan de integración Supabase](docs/plan-integracion-supabase.md)
- [Pendientes de decisión del negocio](docs/pendientes-decision-negocio.md)
- [Estado técnico, CI, dependencias y revisión de interfaz](docs/estado-tecnico-proyecto.md)

## Seguridad y ambientes
El portal es independiente de Cesi Cake Gestión. La autenticación se vinculará a los perfiles existentes; no se duplicarán usuarios. Los roles y permisos del portal son independientes de los roles existentes en `public.profiles`. La autoridad institucional, la estructura organizacional y las facultades de aprobación son conceptos separados.

El proyecto Supabase contratado por Cesi Cake se reutilizará, pero esta decisión no autoriza cambios en producción. No ejecutar migraciones ni cambios sobre producción sin autorización expresa. El diseño de tablas, funciones, políticas RLS y Storage debe probarse primero en un entorno de desarrollo autorizado.

## Estado
La interfaz y los flujos de demostración se están construyendo por etapas. Las pantallas que utilizan localStorage no comparten información entre usuarios y no constituyen registros oficiales. La autenticación SSR por correo y contraseña está implementada; el almacenamiento persistente compartido se incorporará tras aprobar el diseño y el entorno correspondiente.

El login llama a Supabase Auth desde una Server Action y la sesión se valida en el servidor. Todas las rutas operativas quedan bloqueadas hasta contar con una autorización de portal verificable; `/acceso` muestra únicamente el estado y permite cerrar sesión. No existe CRUD persistente ni RLS del portal implementados. No se ha validado contra producción. El repositorio está configurado públicamente según consulta GitHub; no añadir datos personales, expedientes, llaves o configuraciones privadas. La propuesta SQL es Markdown, no migración: no ejecutar hasta revisión y autorización separadas. No considerar aptitud operativa a partir de CI solamente.


**P0 consolidada documentalmente, pendiente de revisión y autorización:** [contrato](docs/contrato-autorizacion-portal.md), [plan de pruebas](docs/plan-pruebas-autorizacion.md) y [decisiones pendientes](docs/pendientes-decision-negocio.md). Los 43 escenarios A/N son propuestas, no ejecuciones aprobadas; no iniciar P1 ni activar acceso por esta consolidación.
