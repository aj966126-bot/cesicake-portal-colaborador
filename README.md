# Cesi Cake – Portal del Colaborador

Portal institucional independiente para la gestión del personal de Cesi Cake.

## Stack
- Next.js 15 + TypeScript
- Supabase Auth y PostgreSQL
- Vercel

## Desarrollo local
1. Instalar Node.js 20.9 o superior.
2. Ejecutar `npm install`.
3. Para demo, sin credenciales reales. Solo tras autorización, copiar `.env.example` a `.env.local` con variables del entorno aislado de pruebas (no producción).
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
La interfaz y los flujos de demostración se están construyendo por etapas. Las pantallas que utilizan localStorage no comparten información entre usuarios y no constituyen registros oficiales. La conexión de autenticación y el almacenamiento persistente compartido se incorporarán después de aprobar el diseño y el entorno correspondiente.

Las rutas actuales no están protegidas, el login no autentica (botón deshabilitado) y no hay CRUD persistente ni RLS implementado. El repositorio está configurado públicamente según consulta GitHub; no añadir datos personales, expedientes, llaves o configuraciones privadas. La propuesta SQL es Markdown, no migración: no ejecutar hasta revisión y autorización separadas. No considerar aptitud operativa a partir de CI solamente.
