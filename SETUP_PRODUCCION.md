# Guía de Puesta en Producción Estricta ($0/mes) — Kualli AutoTrack

Sigue estos **5 pasos** para publicar hoy mismo Kualli AutoTrack en modo 100% producción (Supabase Postgres + Storage + Netlify/Vercel):

### 1. Crear proyecto gratuito en Supabase
Entra a [supabase.com](https://supabase.com) → **New Project** (plan Free), elige una contraseña de base de datos, región cercana a México (`us-east-1` o `us-west-1`) y espera ~60 segundos a que termine de aprovisionar.

### 2. Ejecutar `supabase/schema.sql`
En el menú izquierdo de Supabase abre **SQL Editor → New Query**, pega completo el contenido de `supabase/schema.sql` y haz clic en **Run**. Esto crea las tablas multi-taller, las políticas RLS estrictas y el bucket de fotos `autos`.

### 3. Copiar tus llaves de Supabase
En Supabase abre **Project Settings (engrane) → API** y ten a la mano:
- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **Project API Keys → `anon` `public`** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Project API Keys → `service_role` `secret`** → `SUPABASE_SERVICE_ROLE_KEY` *(solo backend para `/admin`)*

### 4. Subir a GitHub y conectar en Vercel o Netlify
Sube esta carpeta a un repositorio privado de GitHub e impórtalo en [Vercel](https://vercel.com/new) o [Netlify](https://app.netlify.com). En **Environment Variables** agrega las 4 variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_PASSWORD` *(elige tu contraseña maestra privada para `/admin`; si no se define, `/admin` permanece bloqueado)*

### 5. Desplegar y lanzar prospección
Haz clic en **Deploy**:
- **Panel Super-Admin Kualli Web:** `https://tu-dominio.com/admin`
- **Links de prueba 7 días personalizados para prospectos:**  
  `https://tu-dominio.com/probar?n=Taller+Mendoza&tel=4421234567&giro=hojalateria`
