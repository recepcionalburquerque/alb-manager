# ALB Manager - Sistema de Gestión de Taller

Este es el sistema de control de órdenes de trabajo y gestión de taller para Alburquerque S.R.L.

## 🚀 Ejecución en Local

Para correr este proyecto en tu computadora personal, sigue estos pasos:

### 1. Requisitos Previos
*   **Node.js**: Versión 18.0 o superior.
*   **NPM**: Incluido con Node.js.

### 2. Instalación
1.  Clona el repositorio o descarga el código.
2.  Abre una terminal en la carpeta raíz del proyecto.
3.  Instala las dependencias necesarias:
    ```bash
    npm install
    ```

### 3. Configuración de Firebase
Este proyecto utiliza Firebase (Firestore, Auth y Storage).
1.  Crea un archivo llamado `.env.local` en la raíz del proyecto.
2.  Copia el contenido de `.env.example` en tu nuevo archivo.
3.  Ve a la [Consola de Firebase](https://console.firebase.google.com/).
4.  Crea un nuevo proyecto (o usa uno existente).
5.  Registra una "Web App" para obtener tus credenciales.
6.  Copia los valores (`apiKey`, `authDomain`, etc.) en tu archivo `.env.local`.

### 4. Configuración de Base de Datos
1.  En la Consola de Firebase, activa **Cloud Firestore** en modo producción o prueba.
2.  Activa **Firebase Authentication** y habilita el método "Correo electrónico/contraseña".
3.  Activa **Firebase Storage** para permitir la subida de fotos.

### 5. Iniciar el Servidor de Desarrollo
Ejecuta el siguiente comando:
```bash
npm run dev
```
Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## 🔑 Usuarios por Defecto
El sistema utiliza una base de datos de usuarios simulada en `src/lib/mock-data.ts`. Para ingresar por primera vez, crea un usuario en Firebase Authentication con uno de los correos listados en ese archivo (ej: `albur1987@gmail.com`) y la contraseña que elijas.

## 🛠 Tecnologías Utilizadas
*   **Framework**: Next.js 14 (App Router)
*   **Lenguaje**: TypeScript
*   **Estilos**: Tailwind CSS + Shadcn UI
*   **Backend**: Firebase (Firestore, Auth, Storage)
*   **IA**: Google Genkit (Gemini 2.0 Flash)
