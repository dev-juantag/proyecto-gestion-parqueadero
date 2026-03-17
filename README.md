# 🚗 SGP - Sistema de Gestión de Parqueadero

### Proyecto: Gestión integral de parqueaderos

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)
![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E.svg)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3-38B2AC.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)

**SGP** es una aplicación web moderna para la **administración y control de un parqueadero**, permitiendo el registro de entradas y salidas, gestión de tarifas, control de disponibilidad y reportes gráficos exportables.

---

## 🚀 Características Principales

### 🕤 Flujo de Parqueo (Entrada/Salida)

- Registro rápido de **ingreso** y **salida** de vehículos.
- Seguimiento del estado del vehículo en el parqueadero.
- Control de **cupos disponibles** en tiempo real.

### 🔐 Seguridad y Control (RBAC)

- **Roles**: `admin` y `operador`.
- Accesos y acciones restringidas según rol.

### 💰 Gestión de Tarifas

- Tarifas **estándar** configuradas por defecto.
- El **admin** puede **modificar tarifas** desde el panel de administración.

### 📊 Reportes

- Reportes **gráficos** (dashboard) para visualizar actividad e indicadores.
- Exportación de reportes a **CSV**.

---

## 📰 Stack Tecnológico

- **Frontend**: [Next.js](https://nextjs.org/) (App Router), React
- **UI**: TailwindCSS
- **Base de Datos**: Supabase (PostgreSQL)
- **Autenticación**: Supabase Auth + RBAC por roles (`admin`, `operador`)
- **Reportes**: Gráficos en dashboard + exportación CSV

---

## ⚙️ Configuración e Instalación

### Requisitos Previos

- Node.js v18+
- Cuenta/proyecto en Supabase

### Instalación

1. Clona el repositorio:
   ```bash
   git clone https://github.com/dev-juantag/proyecto-gestion-parqueadero.git
   cd proyecto-gestion-parqueadero
   ```

2. Instala dependencias:
   ```bash
   npm install
   ```

3. Configura las variables de entorno (`.env.local`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL="<tu_supabase_url>"
   NEXT_PUBLIC_SUPABASE_ANON_KEY="<tu_supabase_anon_key>"
   # Opcional (si usas Service Role en backend)
   SUPABASE_SERVICE_ROLE_KEY="<tu_service_role_key>"
   ```

4. Ejecuta el entorno de desarrollo:
   ```bash
   npm run dev
   ```

5. Abre en el navegador:
   - http://localhost:3000

---

## 🧪 Scripts disponibles

- `npm run dev` → Desarrollo
- `npm run build` → Build de producción
- `npm run start` → Ejecutar en producción
- `npm run lint` → Linter

---

## 📜 Licencia

Este proyecto está bajo licencia **MIT**.

---

**Desarrollado por Juan Taguado**  
_Optimizando la gestión y operación de parqueaderos._
