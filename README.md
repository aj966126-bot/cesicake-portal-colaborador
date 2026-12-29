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
- Catálogo de documentos institucionales (referencias locales; sin carga de archivos ni permisos reales)\n- Reconocimientos del personal (registros locales de demostración)

## Seguridad y ambientes
El portal es independiente de Cesi Cake Gestión. La autenticación se vinculará a los perfiles existentes; no se duplicarán usuarios. El desarrollo y las pruebas deben realizarse en un entorno separado. No ejecutar migraciones ni cambios sobre producción sin autorización expresa.

## Estado
Base inicial de interfaz creada. La conexión de autenticación y los módulos de datos se incorporarán en las siguientes etapas.
