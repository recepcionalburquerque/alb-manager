# Plan Maestro: Módulo de Gestión de Pedidos (CRM)

Este documento detalla la estrategia y planificación para implementar el módulo de Gestión de Pedidos (CRM), diseñado para formalizar y centralizar el flujo desde la solicitud inicial de un cliente hasta su conversión en una acción concreta dentro del taller (OT de servicio o Requerimiento de compra).

## 1. Objetivo Principal

Crear un sistema unificado que capture todas las solicitudes de los clientes, permitiendo a los administradores y coordinadores presupuestar, hacer seguimiento y, finalmente, convertir esos pedidos en Órdenes de Trabajo (si es un servicio) o en Requerimientos de Compra (si es una venta de repuestos), manteniendo una trazabilidad completa del proceso comercial.

## 2. Flujo de Trabajo y Ciclo de Vida de un Pedido

El sistema gestionará un nuevo tipo de entidad llamada **"Pedido"**. Cada pedido pasará por un ciclo de vida claro y definido mediante estados:

1.  **Nuevo:** Un coordinador o administrador crea un nuevo pedido a partir de una llamada, un correo o una solicitud directa del cliente. Se registra el cliente, la descripción y los ítems solicitados.
2.  **En Presupuesto:** El equipo de compras o coordinación trabaja en la cotización, añadiendo precios, plazos y proveedores a cada ítem del pedido.
3.  **Presupuestado:** Se genera un **PDF de cotización formal** y se envía al cliente. El pedido queda en espera de una respuesta.
4.  **Aprobado:** ¡Éxito! El cliente acepta la cotización. En este punto, el sistema ofrecerá la acción clave:
    -   Si es un **Servicio**: Convertir el pedido en una **Nueva Orden de Trabajo (OT)**, precargando todos los datos relevantes.
    -   Si es una **Venta**: Convertir el pedido en un **Nuevo Requerimiento de Compra**, listo para ser gestionado por el área de compras.
5.  **Rechazado / Cancelado:** El cliente no aprueba el presupuesto, o el pedido se cancela por otro motivo. Queda registrado en el historial para futuras consultas.

## 3. Características Clave

-   **Bandeja de Entrada Unificada:** Una única pantalla (`/dashboard/pedidos`) que mostrará todos los pedidos, con potentes filtros por estado, prioridad y cliente.
-   **Generación de PDF Profesional:** Integración con `jsPDF` para crear cotizaciones con el logo y formato de la empresa, listas para ser enviadas a los clientes.
-   **Integración Total:** La conversión de "Pedido Aprobado" a "OT" o "Requerimiento" será un proceso de un solo clic, evitando la doble carga de datos y minimizando errores.
-   **Historial y Trazabilidad:** Se mantendrá un registro de todos los pedidos, aprobados o no, creando una valiosa base de datos de la actividad comercial.

## 4. Modelo de Datos (Firestore)

Se creará una nueva colección en Firestore llamada `pedidos`. Cada documento tendrá una estructura similar a esta:

```json
{
  "id": "PED-001",
  "cliente": "Acindar",
  "tipo": "Servicio", // "Venta" o "Servicio"
  "estado": "Aprobado", // "Nuevo", "En Presupuesto", etc.
  "prioridad": "Alto",
  "creadoPor": "ID_DEL_USUARIO",
  "fechaCreacion": 1672531200000, // Timestamp
  "fechaLimiteCotizacion": 1672617600000, // Timestamp
  "items": [
    {
      "cantidad": 1,
      "descripcion": "Reparación de motor 75 HP con vibraciones.",
      "precioUnitario": 250000,
      "plazoEntrega": "7 días"
    }
  ],
  "otGeneradaId": "OT-24055", // Se llena al convertir
  "requerimientoGeneradoId": null // Se llena al convertir
}
```

## 5. Módulo de Informes Técnicos (Generador de PDF para OTs Finalizadas)

Para las OTs en estado "Finalizado", se implementará un generador de informes que permitirá crear un documento PDF técnico para el cliente.

### 5.1. Lógica de la Galería de Imágenes

La sección de "Galería de Imágenes" del informe no será un simple volcado, sino una herramienta de curación de contenido con la siguiente lógica:

1.  **Carga de Imágenes Existentes:** Al activar la sección, el sistema buscará en Firestore todas las tareas de "Desarmado" y "Armado" asociadas a la OT y cargará las URLs de sus imágenes en dos galerías separadas: "Antes" y "Después".
2.  **Interfaz de Selección:** El usuario verá las miniaturas de todas las imágenes disponibles. Podrá hacer clic en ellas para seleccionarlas. Las imágenes seleccionadas mostrarán un número de orden (1, 2, 3...), permitiendo al usuario no solo elegir qué fotos incluir, sino también definir su secuencia en el informe final. Se aplicará un límite (ej. 10 imágenes) para mantener el informe conciso.
3.  **Subida de Nuevas Imágenes:**
    -   Un botón `[+ Subir Otra Imagen]` permitirá añadir fotos que no se hayan registrado previamente.
    -   Al hacer clic, el sistema preguntará al usuario si la nueva imagen corresponde a "Antes (Desarmado)" o "Después (Armado)".
    -   Basado en la selección, la imagen se subirá a la ruta correcta en Firebase Storage (ej: `/ots/[ID_DE_LA_OT]/[ID_TAREA_ARMADO]/...`).
    -   La URL de la imagen se guardará permanentemente en el array `imageUrls` del documento de la tarea correspondiente en Firestore, garantizando la integridad y centralización de los datos.
    -   La nueva imagen aparecerá inmediatamente en la galería del generador de informes, lista para ser seleccionada.

## 6. Impacto en el Sistema Actual

-   **Mínimo:** Este módulo es aditivo. No modifica la lógica existente de OTs o Requerimientos, sino que actúa como una nueva "puerta de entrada" para ellos.
-   **Menú de Navegación:** Se añadirá un nuevo ítem en el menú lateral para "Pedidos" o "CRM", accesible para Administradores y Coordinadores.
-   **Clientes:** Este módulo se beneficiará enormemente de tener un catálogo de clientes bien definido en la sección de "Clientes", permitiendo autocompletar y vincular pedidos de forma más eficiente.

## 7. Riesgos y Consideraciones

-   **Riesgo:** Bajo. La implementación es aislada y no interfiere con las operaciones críticas del taller.
-   **Consideración Clave:** La correcta definición del flujo de aprobación y conversión es fundamental para que el módulo sea eficiente y adoptado por el equipo.

## Estado de Implementación

-   **Planificado.** No implementado aún. La simulación visual (`crm-mockup`) está completa y validada. La implementación se llevará a cabo después de finalizar las mejoras en la gestión de "Clientes".
