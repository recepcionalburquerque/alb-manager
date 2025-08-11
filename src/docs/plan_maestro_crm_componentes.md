# Índice de Componentes del Mockup "Bandeja de Entrada de Pedidos"

Este documento sirve como plano y fuente de verdad para la construcción de la interfaz visual de la gestión de pedidos, basada en el mockup proporcionado.

## 1. Contenedor Principal (`Card`)
Es el componente que envuelve toda la interfaz de la bandeja de entrada. Se divide en tres secciones lógicas: cabecera, contenido y pie de página.

---

## 2. Cabecera (`CardHeader`)
Contiene los títulos, acciones principales y herramientas de filtrado.

*   **2.1. Sección de Título:**
    *   **Título Principal:** "Bandeja de Entrada de Pedidos".
    *   **Descripción:** "Listado de solicitudes de servicio y venta de clientes."

*   **2.2. Botón de Acción Principal:**
    *   **Botón `[+ Nuevo Pedido]`:** Punto de entrada para crear un nuevo registro de pedido. Incluye un icono `PackagePlus`.

*   **2.3. Controles de Búsqueda y Filtrado:**
    *   **Campo de Búsqueda (`Input`):** Permite al usuario buscar pedidos por cliente o por el contenido de la descripción. Incluye un icono de `Search`.
    *   **Selector de Estado (`Select`):** Un menú desplegable para filtrar los pedidos por su estado actual (ej: "Nuevo", "Aprobado", "En Presupuesto").
    *   **Selector de Tipo (`Select`):** Un menú desplegable para filtrar si el pedido es de "Servicio" o "Venta".

---

## 3. Contenido Principal (`CardContent`)
Esta sección contiene la tabla que muestra la lista de pedidos.

*   **3.1. Tabla (`Table`):**
    *   **Encabezado de Tabla (`TableHeader`):** Define las columnas:
        *   `Prioridad`
        *   `Tipo`
        *   `Estado`
        *   `Cliente / Pedido`
        *   `Fechas Clave`
        *   `Registrado Por`
        *   `Acciones` (columna para botones).
    *   **Cuerpo de Tabla (`TableBody`):** Contiene las filas (`TableRow`), donde cada una representa un pedido individual.
        *   **Celda de Prioridad:** Muestra un **Icono de Prioridad** (`PriorityIcon`) que varía visualmente según la urgencia ("Normal", "Alto", "Urgente").
        *   **Celda de Tipo:** Muestra una **Etiqueta (`Badge`)** con colores distintivos para "Servicio" y "Venta".
        *   **Celda de Estado:** Muestra una **Etiqueta (`Badge`)** cuyo color corresponde al estado del ciclo de vida del pedido (Nuevo, Aprobado, Rechazado, etc.).
        *   **Celda Cliente / Pedido:** Muestra dos líneas de texto: el nombre del `Cliente` en negrita y la `Descripción` del pedido debajo.
        *   **Celda Fechas Clave:** Muestra la fecha de creación del pedido y, si aplica, la fecha límite.
        *   **Celda Registrado Por:** Muestra un **Avatar** con las iniciales del usuario que creó el pedido.
        *   **Celda de Acciones:** Contiene botones contextuales que cambian según el estado del pedido:
            *   **Botón `[Crear Req.]`:** Aparece cuando un pedido está "Aprobado" para convertirlo en un Requerimiento de compra.
            *   **Botón `[Generar PDF]`:** Aparece cuando un pedido está "Presupuestado" para crear el documento de cotización.
            *   **Menú de Acciones (`...`):** Para otros estados, muestra un menú desplegable con opciones como "Editar" o "Cancelar".

---

## 4. Pie de Página (`CardFooter`)
Contiene los controles para navegar entre las páginas de la tabla.

*   **4.1. Indicador de Página:** Texto que informa al usuario en qué página se encuentra (ej: "Página 1 de 2").
*   **4.2. Botones de Paginación:**
    *   **Botón `[Anterior]`:** Para retroceder a la página anterior de resultados.
    *   **Botón `[Siguiente]`:** Para avanzar a la página siguiente de resultados.

---
---

# Índice de Componentes de Formularios de Pedidos

## 1. Formulario: "Nuevo Pedido"

*   **1.1. Contenedor (`Card`):**
    *   **Cabecera (`CardHeader`):** Título "Simulación: Nuevo Pedido" y descripción.
    *   **Contenido (`CardContent`):** Agrupa todos los campos del formulario.
    *   **Pie de Página (`CardFooter`):** Contiene el botón de acción principal.

*   **1.2. Campos de Formulario:**
    *   **Contenedor de Campos Principales (`Grid`):** Organiza los campos de Cliente y Tipo en dos columnas.
        *   **Campo Cliente (`Input`):** Para ingresar el nombre del cliente.
        *   **Campo Tipo de Pedido (`Select`):** Para elegir entre "Venta" y "Servicio".
    *   **Checkbox "Guardar como nuevo cliente":** Una opción booleana para una acción posterior.
    *   **Campo Fecha Límite (`Input`):** Campo de texto para una fecha opcional, con un ícono `CalendarIcon`.
    *   **Sección de Ítems:**
        *   **Etiqueta (`Label`):** "Ítems del Pedido".
        *   **Lista de Ítems (`div`):** Contiene una o más filas, cada una representando un ítem.
            *   **Fila de Ítem (`div`):**
                *   **Campo Cantidad (`Input`):** Para especificar la cantidad.
                *   **Campo Descripción (`Textarea`):** Para detallar el ítem.
                *   **Botón Eliminar (`Button`):** Con un ícono `Trash2` para quitar el ítem.
        *   **Botón "Añadir Ítem" (`Button`):** Con un ícono `PlusCircle` para agregar una nueva fila de ítem.

*   **1.3. Acción Principal:**
    *   **Botón "Registrar Pedido" (`Button`):** Botón de ancho completo para enviar el formulario.

---

## 2. Formulario: "Editar y Presupuestar Pedido"

*   **2.1. Contenedor (`Card`):** Similar al formulario de nuevo pedido.

*   **2.2. Campos de Formulario:**
    *   **Contenedor de Campos Principales (`Grid`):**
        *   **Campo Cliente (`Input`):** Muestra el nombre del cliente (deshabilitado `disabled`).
        *   **Campo Estado (`Select`):** Permite cambiar el estado del ciclo de vida del pedido (ej: "En Presupuesto").
    *   **Sección de Ítems a Cotizar:**
        *   **Etiqueta (`Label`):** "Ítems a Cotizar".
        *   **Lista de Ítems (`div`):**
            *   **Contenedor de Ítem (`div`):** Un bloque individual con borde para cada ítem.
                *   **Descripción del Ítem (`p`):** Muestra la descripción del ítem.
                *   **Contenedor de Entradas (`Grid`):** Organiza los campos en tres columnas.
                    *   **Campo Cantidad (`Input`):** Muestra la cantidad (deshabilitado `disabled`).
                    *   **Campo Precio Unitario (`Input`):** Campo numérico con un prefijo de "$" para ingresar el costo.
                    *   **Campo Plazo (`Input`):** Campo numérico para los días de entrega.
                *   **Indicador de Plazo (`p`):** Muestra información adicional (ej: "Plazo de entrega: INMEDIATO").

*   **2.3. Acción Principal:**
    *   **Botón "Guardar Cambios y Notificar" (`Button`):** Botón de ancho completo para actualizar el pedido.
