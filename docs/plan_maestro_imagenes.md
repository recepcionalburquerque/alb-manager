# Plan Maestro de Imágenes

Este documento resume la estrategia y planificación para el manejo de todo tipo de imágenes dentro de ALB Manager, desde avatares hasta el registro fotográfico de las Órdenes de Trabajo.

## 1. Avatares de Usuario

- **Objetivo:** Dar una identidad visual a cada miembro del equipo.
- **Implementación:**
    - **Por Defecto:** Avatares generados con las iniciales del usuario.
    - **Personalización:** Carga de imágenes por parte de un administrador.
    - **Almacenamiento:** `localStorage` del navegador. Es un sistema simple, rápido y eficiente para el contexto actual.
- **Estado:** Implementado y funcional.

## 2. Iconografía del Sistema

- **Objetivo:** Proporcionar una comunicación visual clara, consistente y profesional.
- **Implementación:**
    - **Biblioteca Principal:** Se utiliza **Lucide Icons**.
    - **Iconos Personalizados:** SVGs únicos para elementos clave (Logotipo ALB, iconos de Prioridad, etc.).
- **Estado:** Implementado y funcional.

## 3. Registro Fotográfico de Órdenes de Trabajo (Funcionalidad Futura Clave)

- **Objetivo Estratégico:** Crear un registro visual del "antes y después" de los equipos, vinculando las fotos a tareas específicas para máxima contextualización y auditoría.

- **Disponibilidad de la Función:**
    - La carga de imágenes se habilitará **exclusivamente** para dos tareas clave:
        1.  **"Desarmado y presupuesto"** (para registrar el "antes").
        2.  **"Armado / ensayos"** (para registrar el "después").
    - En las demás tareas, la opción no será visible.

- **Plan de Implementación Técnico:**
    1.  **Habilitación del Servicio:** Se activará **Firebase Storage**. Las reglas de seguridad se configurarán para que **solo usuarios autenticados** puedan subir y leer imágenes.
    2.  **Flujo de Carga:**
        -   El operario, desde la pantalla de la tarea, podrá **abrir la cámara directamente** desde un dispositivo móvil o seleccionar una foto de la galería.
    3.  **Calidad y Eficiencia:**
        -   Se implementará una **compresión de imagen inteligente** en el navegador antes de la subida. El objetivo es reducir las imágenes a un tamaño manejable (ej. 1-2 MB) sin pérdida de calidad perceptible, optimizando la velocidad y el uso de almacenamiento.
    4.  **Almacenamiento y Vinculación:**
        -   Cada foto se subirá a una ruta estructurada en Firebase Storage (ej: `/ots/[ID_DE_LA_OT]/[ID_DE_LA_TAREA]/...`).
        -   La URL de la imagen se guardará en la base de datos (Firestore), dentro del documento de la **tarea específica** a la que pertenece.
    5.  **Visualización:**
        -   **Operario:** Verá las miniaturas de las fotos que ha subido en la misma pantalla de la tarea.
        -   **Coordinadores/Admins:** Tendrán acceso a una galería en los detalles de la OT que mostrará las fotos agrupadas por tarea, permitiendo una clara comparación del "Antes" y "Después".

- **Estado:** Planificado. No implementado aún.
