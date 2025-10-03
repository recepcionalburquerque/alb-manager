# Plan de Implementación por Fases: Módulo CRM de Pedidos

Este documento sirve como hoja de ruta para el desarrollo e implementación del nuevo módulo de Gestión de Pedidos (CRM). La implementación se dividirá en fases para asegurar una entrega de valor incremental y controlada.

---

## Fase 1: Creación y Visualización de Pedidos (El Núcleo)

**Objetivo:** Establecer la funcionalidad básica del sistema, permitiendo a los usuarios crear pedidos reales y verlos reflejados en la tabla principal. Esta fase reemplaza todos los datos de ejemplo (`mockup`) por una conexión real a la base de datos.

### Pasos Técnicos a Implementar:

1.  **Definición de Tipos de Datos (`/src/lib/types.ts`):**
    *   Crear y exportar las interfaces TypeScript `Pedido` e `ItemPedido` para estandarizar la estructura de datos en todo el código.

2.  **Conexión de la Interfaz con Firestore (`/src/app/dashboard/admin/crm/page.tsx`):**
    *   Utilizar un `useEffect` con `onSnapshot` de Firestore para establecer una escucha en tiempo real sobre la nueva colección `pedidos`.
    *   Almacenar los pedidos obtenidos de la base de datos en un estado de React (ej: `useState<Pedido[]>()`).
    *   Reemplazar la variable estática `mockOrders` por este nuevo estado, haciendo que la tabla muestre datos dinámicos.
    *   Implementar un estado de carga (`isLoading`) para mejorar la experiencia del usuario mientras se obtienen los datos iniciales.

3.  **Implementación del Formulario "Nuevo Pedido":**
    *   Añadir la lógica de envío al formulario de creación.
    *   Crear una función (`addPedido` en `src/lib/firestore.ts`) que reciba los datos del formulario y cree un nuevo documento en la colección `pedidos`.
    *   Asignar automáticamente el `estado: 'Nuevo'`, la `fechaCreacion` (timestamp actual), el `creadoPor` (ID del usuario logueado) y los datos para `ultimaGestion`.
    *   Integrar `react-hook-form` y `zod` para una validación robusta de los campos.
    *   Mostrar una notificación (`toast`) de éxito o error tras el intento de creación.

---

## Fase 2: Edición y Gestión de Estados

**Objetivo:** Permitir la modificación de pedidos existentes y la gestión de su ciclo de vida.

1.  **Implementación del Formulario "Editar y Presupuestar":**
    *   Conectar el formulario de edición para que actualice el documento correspondiente en Firestore.
    *   Permitir la modificación de ítems, precios, plazos y el cambio de estado del pedido.
    *   Cada vez que se guarde una modificación, actualizar los campos de `ultimaGestion`.

2.  **Funcionalidad de Filtros y Paginación:**
    *   Conectar los controles de la cabecera (búsqueda, filtro por estado, filtro por tipo) para que realicen consultas (`queries`) a Firestore y actualicen la tabla en tiempo real.
    *   Implementar la lógica de paginación para manejar grandes volúmenes de pedidos de manera eficiente.

---

## Fase 3: Integración y Acciones Clave

**Objetivo:** Conectar el módulo de CRM con los flujos de trabajo existentes del taller para automatizar procesos.

1.  **Acción "Crear Requerimiento":**
    *   Implementar la lógica del botón `[Crear Req.]` para pedidos de "Venta" aprobados.
    *   Esta acción leerá los datos del pedido y creará automáticamente un nuevo documento en la colección `requirements`, listo para ser gestionado por el área de compras.

2.  **Acción "Crear Orden de Trabajo" (Futuro):**
    *   Implementar la lógica para pedidos de "Servicio" aprobados.
    *   Esta acción creará una nueva OT en la colección `ots`, precargando la descripción, el cliente y las tareas asociadas.

3.  **Población de Datos en PDF:**
    *   Modificar la página de la plantilla del PDF (`/dashboard/admin/crm/pdf-template/[id]/page.tsx`) para que, en lugar de datos de ejemplo, obtenga los datos del pedido real de Firestore usando su ID.
