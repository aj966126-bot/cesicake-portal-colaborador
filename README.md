# Cesi Cake – Portal del Colaborador

Portal institucional independiente para la gestión del personal de Cesi Cake.

## Stack
- Next.js 15 + TypeScript
- Supabase Auth y PostgreSQL
- Vercel

## Desarrollo local
1. Instalar Node.js 20.9 o superior.
2. Ejecutar `npm install`.
3. Copiar `.env.example` a `.env.local` y completar las variables del entorno de pruebas.
4. Ejecutar `npm run dev`.

## Módulos
- Gestión de personal y expedientes
- Departamentos, puestos y organigrama
- Perfiles y carnets digitales
- Capacitaciones y comunicados internos
- Catálogo de documentos institucionales (referencias locales; sin carga de archivos ni permisos reales)
- Reconocimientos del personal (registros locales de demostración)
- Agenda de actividades internas (registros locales de demostración)

## Seguridad y ambientes
El portal es independiente de Cesi Cake Gestión. La autenticación se vinculará a los perfiles existentes; no se duplicarán usuarios. Los roles y permisos propuestos están documentados en `docs/matriz-permisos.md`, y las decisiones técnicas en `docs/decisiones-arquitectura.md`. El desarrollo y las pruebas deben realizarse en un entorno separado. No ejecutar migraciones ni cambios sobre producción sin autorización expresa.

## Estado
La interfaz y los flujos de demostración se están construyendo por etapas. La conexión de autenticación y el almacenamiento compartido se incorporarán después de definir y autorizar el entorno correspondiente.
