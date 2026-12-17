# 🏢 Sistema Nattiva — Plataforma de Gestión Empresarial

![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)
![Vite](https://img.shields.io/badge/Vite-8-purple?style=for-the-badge&logo=vite)
![Firebase](https://img.shields.io/badge/Firebase-Backend-yellow?style=for-the-badge&logo=firebase)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css)

> Sistema web moderno y completo para la gestión integral de negocios. Incluye catálogo público y panel administrativo con autenticación y control de roles.

---

## ✨ Características Principales

- 📊 **Dashboard Analítico:** Métricas en tiempo real y visualización de datos con gráficos interactivos
- 📦 **Gestión de Productos:** CRUD completo con soporte para imágenes, categorías y control de inventario
- 🗂️ **Categorías Dinámicas:** Organización flexible del catálogo de productos
- 🛒 **Sistema de Pedidos:** Gestión completa del ciclo de vida de pedidos con múltiples estados
- 👥 **Gestión de Clientes:** Registro y seguimiento de clientes con historial de compras
- 💰 **Punto de Venta (POS):** Interfaz optimizada para ventas rápidas
- 🔐 **Autenticación Segura:** Sistema de roles (Admin/Usuario) con Firebase Authentication
- 📱 **100% Responsive:** Diseño Mobile First optimizado para todos los dispositivos
- ✅ **Validación Robusta:** Formularios con validación en tiempo real usando React Hook Form + Zod
- 🎨 **UI/UX Moderna:** Interfaz fluida con animaciones y microinteracciones

---

## 🛠️ Stack Tecnológico

### Frontend
- **Framework:** React 19 con Vite 8
- **Estilos:** Tailwind CSS 4
- **Enrutamiento:** React Router DOM v7
- **Formularios:** React Hook Form + Zod (validación de esquemas)
- **Animaciones:** Framer Motion
- **Gráficos:** Recharts
- **Iconos:** Lucide React
- **Notificaciones:** React Hot Toast

### Backend & Servicios (BaaS)
- **Autenticación:** Firebase Authentication
- **Base de Datos:** Firebase Firestore (NoSQL en tiempo real)
- **Almacenamiento:** Firebase Storage / Cloudinary
- **Hosting:** Firebase Hosting

---

## 🏗️ Arquitectura del Proyecto

```text
src/
├── components/      # Componentes UI reutilizables
│   ├── ui/          # Componentes base (Button, Modal, Card, etc.)
│   ├── layout/      # Componentes de estructura (Header, Sidebar)
│   ├── products/    # Componentes específicos de productos
│   └── ...
├── context/         # Contextos de React (Auth, Theme)
├── hooks/           # Custom Hooks
├── layouts/         # Layouts principales (Public, Admin)
├── pages/           # Vistas/Páginas de la aplicación
│   ├── public/      # Páginas públicas (Catálogo, Detalle)
│   └── admin/       # Panel administrativo
├── routes/          # Configuración de rutas y protección
├── schemas/         # Esquemas de validación con Zod
├── services/        # Lógica de negocio e integración con Firebase
├── utils/           # Funciones auxiliares
├── lib/             # Configuraciones y utilidades de librerías
└── firebase/        # Configuración de Firebase
```

### Principios Arquitectónicos

- ✅ Componentes máximo 300 líneas
- ✅ Lógica de negocio separada en `services/`
- ✅ Nunca consultar Firestore directamente desde componentes
- ✅ Formularios con React Hook Form + Zod
- ✅ 100% responsive con Tailwind CSS
- ✅ Sin CSS tradicional (excepto estilos globales)

---

## 🚀 Instalación y Configuración

### Prerrequisitos

- Node.js 18+ y npm/pnpm/yarn
- Cuenta de Firebase (gratuita)
- Cuenta de Cloudinary (opcional, para CDN de imágenes)

### 1. Clonar e Instalar Dependencias

```bash
# Clonar el repositorio
git clone <tu-repositorio>
cd sistema_nattiva

# Instalar dependencias
npm install
```

### 2. Configurar Firebase

1. Crea un nuevo proyecto en [Firebase Console](https://console.firebase.google.com/)
2. Habilita **Authentication** (Email/Password y Google)
3. Crea una base de datos **Firestore** en modo producción
4. Habilita **Storage** (opcional)
5. Copia las credenciales de configuración

### 3. Configurar Variables de Entorno

Crea un archivo `.env.production` en la raíz del proyecto:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=tu-api-key
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu-proyecto-id
VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=tu-sender-id
VITE_FIREBASE_APP_ID=tu-app-id
VITE_FIREBASE_MEASUREMENT_ID=

# Cloudinary (opcional)
VITE_CLOUDINARY_CLOUD_NAME=tu-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=tu-preset

# WhatsApp (opcional)
VITE_WHATSAPP_NUMBER=+595983986775
```

### 4. Configurar Firestore Rules

Despliega las reglas de seguridad desde `firestore.rules`:

```bash
firebase deploy --only firestore:rules
```

### 5. Crear Primer Usuario Administrador

Una vez iniciada la aplicación, registra un usuario y manualmente (desde Firebase Console) añade este documento en la colección `users`:

```json
{
  "uid": "el-uid-del-usuario",
  "email": "admin@tudominio.com",
  "role": "admin",
  "createdAt": "timestamp"
}
```

### 6. Ejecutar en Desarrollo

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`

---

## 📦 Scripts Disponibles

```bash
npm run dev       # Servidor de desarrollo
npm run build     # Build de producción
npm run preview   # Preview del build
npm run lint      # Linter con ESLint
```

---

## 🚀 Despliegue en Firebase Hosting

```bash
# Build de producción
npm run build

# Deploy
firebase deploy
```

---

## 📱 Mobile First

Este sistema está diseñado con filosofía **Mobile First**. Todas las interfaces están optimizadas para:

1. 📱 **Smartphones** (prioridad máxima)
2. 📱 **Tablets** (prioridad alta)
3. 💻 **Desktop** (responsive adaptativo)

Ver más detalles en [docs/MOBILE_FIRST.md](docs/MOBILE_FIRST.md)

---

## 🔐 Seguridad

- ✅ Autenticación con Firebase Authentication
- ✅ Autorización basada en roles (Admin/Usuario)
- ✅ Rutas protegidas con validación de sesión
- ✅ Reglas de seguridad de Firestore
- ✅ Validación de datos en cliente y servidor
- ✅ Variables de entorno para credenciales sensibles

---

## 📄 Licencia

Este proyecto es de código privado. Todos los derechos reservados.

---

## 👨‍💻 Desarrollo

**Sistema Nattiva** - Plataforma de gestión empresarial moderna y escalable.

Para consultas o soporte técnico, contacta al equipo de desarrollo.
