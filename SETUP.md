# 🚀 Guía de Configuración Inicial - Sistema Nattiva

Esta guía te ayudará a configurar el proyecto desde cero para garantizar que esté completamente desvinculado del proyecto anterior.

---

## ✅ Checklist de Configuración

- [ ] Configurar nuevo proyecto de Firebase
- [ ] Crear cuenta de Cloudinary (opcional)
- [ ] Configurar variables de entorno
- [ ] Desplegar reglas de Firestore
- [ ] Crear primer usuario administrador
- [ ] Inicializar repositorio Git
- [ ] Personalizar logo e identidad visual

---

## 1️⃣ Configuración de Firebase

### Paso 1: Crear Nuevo Proyecto

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Click en **"Agregar proyecto"** o **"Add project"**
3. Nombre sugerido: `sistema-nattiva` (puedes usar otro)
4. Desactiva Google Analytics si no lo necesitas (opcional)
5. Click en **"Crear proyecto"**

### Paso 2: Habilitar Authentication

1. En el menú lateral, ve a **Build > Authentication**
2. Click en **"Get started"**
3. Habilita los siguientes métodos:
   - ✅ **Email/Password** (Enable)
   - ✅ **Google** (opcional, recomendado)

### Paso 3: Crear Base de Datos Firestore

1. En el menú lateral, ve a **Build > Firestore Database**
2. Click en **"Create database"**
3. Selecciona modo: **Production mode** (recomendado)
4. Elige la ubicación más cercana a tus usuarios
5. Click en **"Enable"**

### Paso 4: Habilitar Storage (Opcional)

Si vas a usar Firebase Storage en lugar de Cloudinary:

1. Ve a **Build > Storage**
2. Click en **"Get started"**
3. Acepta las reglas predeterminadas
4. Click en **"Done"**

### Paso 5: Obtener Credenciales

1. Ve a **Project Settings** (ícono de engranaje)
2. Scroll hasta **"Your apps"**
3. Click en el ícono web `</>`
4. Registra tu app con el nombre: `Sistema Nattiva Web`
5. **NO** marques Firebase Hosting por ahora
6. Copia el objeto `firebaseConfig`

---

## 2️⃣ Configuración de Variables de Entorno

### Paso 1: Crear archivo .env.production

```bash
# En la raíz del proyecto
cp .env.example .env.production
```

### Paso 2: Completar con tus credenciales

Edita `.env.production` y reemplaza los valores:

```env
VITE_FIREBASE_API_KEY=AIza...tu-key-real
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu-proyecto-id
VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto-id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef123456
```

### Paso 3: Actualizar .firebaserc

Edita `.firebaserc` y reemplaza el project ID:

```json
{
  "projects": {
    "default": "tu-proyecto-id-real"
  }
}
```

---

## 3️⃣ Configuración de Cloudinary (Opcional)

Si quieres usar Cloudinary como CDN de imágenes:

### Paso 1: Crear Cuenta

1. Ve a [Cloudinary](https://cloudinary.com/users/register_free)
2. Crea una cuenta gratuita
3. Verifica tu email

### Paso 2: Crear Upload Preset

1. En el dashboard, ve a **Settings > Upload**
2. Scroll hasta **Upload presets**
3. Click en **Add upload preset**
4. Configura:
   - **Preset name:** `sistema-nattiva`
   - **Signing Mode:** Unsigned
   - **Folder:** `nattiva` (opcional)
5. Click en **Save**

### Paso 3: Obtener Cloud Name

1. En el dashboard principal, copia tu **Cloud name**
2. Actualiza `.env.production`:

```env
VITE_CLOUDINARY_CLOUD_NAME=tu-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=sistema-nattiva
```

---

## 4️⃣ Desplegar Reglas de Firestore

### Instalar Firebase CLI (si no lo tienes)

```bash
npm install -g firebase-tools
```

### Login y Deploy

```bash
# Login
firebase login

# Verificar proyecto
firebase use default

# Desplegar solo las reglas
firebase deploy --only firestore:rules
```

---

## 5️⃣ Crear Primer Usuario Administrador

### Opción A: Desde la Aplicación (Recomendado)

1. Ejecuta el proyecto localmente:
   ```bash
   npm run dev
   ```

2. Regístrate con tu email y contraseña

3. Ve a [Firebase Console](https://console.firebase.google.com/)

4. Ve a **Firestore Database**

5. Crea manualmente una colección `users` con este documento:

```json
{
  "uid": "el-uid-que-aparece-en-authentication",
  "email": "tu-email@dominio.com",
  "role": "admin",
  "displayName": "Tu Nombre",
  "createdAt": "Timestamp (auto)"
}
```

### Opción B: Script de Inicialización

Puedes crear un script Node.js temporal para esto (ver ejemplo en la documentación).

---

## 6️⃣ Personalizar Identidad Visual

### Logo Principal

1. Coloca tu logo en `public/logo-nattiva.png`
2. Actualiza `src/config/brand.js`:

```javascript
export const BRAND = {
  name: "NATTIVA",
  fullName: "Sistema Nattiva",
  logo: "/logo-nattiva.png", // ← actualiza aquí
  slogan: "Tu slogan personalizado",
  description: "Tu descripción personalizada"
};
```

### Favicon

Reemplaza `public/favicon.svg` con tu propio ícono.

---

## 7️⃣ Inicializar Git

```bash
# Inicializar repositorio limpio
git init

# Agregar todos los archivos
git add .

# Primer commit
git commit -m "🎉 Initial commit - Sistema Nattiva"

# Conectar con tu repositorio remoto
git remote add origin https://github.com/tu-usuario/sistema-nattiva.git

# Push
git push -u origin main
```

---

## 8️⃣ Verificación Final

### Checklist de Seguridad

Verifica que NO existan estas referencias del proyecto anterior:

```bash
# Buscar referencias al proyecto antiguo
grep -r "sistema-comercial" . --exclude-dir=node_modules
grep -r "cab54" . --exclude-dir=node_modules
grep -r "SICOM" . --exclude-dir=node_modules
```

✅ **El resultado debe estar vacío** (excepto este archivo de documentación)

### Test de la Aplicación

```bash
# Desarrollo
npm run dev

# Build de producción
npm run build

# Preview del build
npm run preview
```

---

## 9️⃣ Despliegue en Firebase Hosting

```bash
# Build
npm run build

# Deploy completo (hosting + reglas)
firebase deploy

# Solo hosting
firebase deploy --only hosting
```

Tu aplicación estará disponible en:
`https://tu-proyecto-id.web.app`

---

## 🆘 Solución de Problemas

### Error: "Firebase not configured"

- Verifica que `.env.production` exista y tenga las variables correctas
- Reinicia el servidor de desarrollo (`npm run dev`)

### Error: "Missing or insufficient permissions"

- Verifica que las reglas de Firestore estén desplegadas
- Verifica que el usuario tenga el rol `admin` en la colección `users`

### Imágenes no se suben

- Verifica las credenciales de Cloudinary en `.env.production`
- Verifica que el upload preset sea **Unsigned**

---

## 📚 Próximos Pasos

1. Personalizar colores y estilos en `tailwind.config.js`
2. Configurar dominios personalizados en Firebase Hosting
3. Configurar CI/CD con GitHub Actions (opcional)
4. Implementar respaldos automáticos de Firestore
5. Configurar monitoreo con Firebase Analytics

---

## ✅ ¡Listo!

Tu Sistema Nattiva está completamente desvinculado del proyecto anterior y listo para desarrollo.

Para soporte técnico o consultas, revisa la documentación en `/docs` o contacta al equipo.
