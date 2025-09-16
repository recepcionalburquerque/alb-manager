# Plan Maestro: Editor de Registros por Operario

Este documento detalla la planificación de una nueva herramienta administrativa de alto nivel que permite la edición granular de la línea de tiempo completa de un operario, incluyendo tareas productivas, pausas y almuerzos.

## 1. Objetivo Principal

Proporcionar a los administradores una vista centrada en el operario para analizar, corregir y añadir registros de tiempo de toda su jornada laboral. Esta herramienta complementa al "Editor de Registros de OT" al resolver casos de uso donde el punto de partida es la persona y no la orden de trabajo.

**Casos de Uso Clave a Resolver:**
- Corregir un registro de almuerzo que se inició tarde o se finalizó temprano.
- Eliminar una pausa duplicada o registrada por error.
- Añadir manualmente una tarea que un operario realizó pero olvidó registrar, sin necesidad de saber en qué OT estaba.
- Analizar la secuencia de actividades de un operario durante un día específico para identificar tiempos muertos no justificados.

## 2. Descripción de la Funcionalidad y Flujo de Trabajo

La nueva sección, llamada **"Registros de Operarios"**, se ubicará en el menú de "Configuración" para administradores.

### 2.1. Interfaz Principal
- **Filtros:** La vista principal presentará dos filtros clave:
    1.  **Selector de Operario:** Un menú desplegable para elegir al operario a analizar.
    2.  **Selector de Rango de Fechas:** Para definir el período de interés.
- **Vista de Resultados:** Al aplicar los filtros, la interfaz mostrará una lista de tarjetas o `Accordion`, donde cada uno representa un **día** dentro del rango seleccionado.

### 2.2. Desglose Diario
- Al expandir el acordeón de un día específico, se mostrará una **línea de tiempo cronológica** con todas las sesiones registradas para ese operario en ese día:
    - Sesiones de tareas productivas (indicando la OT y tarea).
    - Sesiones de almuerzo.
    - Sesiones de pausa (indicando el motivo si existe).
- Cada sesión en esta vista será un ítem editable.

### 2.3. Capacidades de Edición
- **Editar Sesión Existente:**
    - Se podrá hacer clic en un botón de "Editar" en cualquier sesión.
    - Se abrirá un `Dialog` que permitirá modificar:
        - **Fecha y Hora de Inicio.**
        - **Fecha y Hora de Fin.**
        - **(Solo para Pausas/Almuerzos):** El tipo de actividad y el motivo.
    - **Validación de Solapamiento:** Al guardar, el sistema realizará una validación exhaustiva para asegurar que el nuevo rango horario **NO se solape** con ninguna otra actividad (tarea, pausa o almuerzo) registrada para ese operario en ese día.
- **Eliminar Sesión:**
    - Se podrá eliminar cualquier tipo de sesión (tarea, pausa o almuerzo) a través de un botón, protegido por una confirmación.
    - La eliminación recalculará los totales de la tarea principal si corresponde (en el caso de una sesión de tarea).
- **Añadir Sesión Manual:**
    - Un botón `[+ Añadir Sesión]` permitirá crear un nuevo registro de tiempo para ese día.
    - El formulario de creación solicitará:
        - **Tipo de Sesión:** Tarea, Pausa o Almuerzo.
        - **(Si es Tarea):** Un buscador para seleccionar la OT y la Tarea específica a la que pertenece.
        - **Fecha y Hora de Inicio y Fin.**
    - Se aplicará la misma validación de no-solapamiento al guardar.

## 3. Lógica y Consideraciones Técnicas

- **Fuente de Datos:** La vista consultará y combinará datos de dos colecciones de Firestore:
    1.  La subcolección `history` dentro de cada documento de la colección `tasks` para las sesiones de trabajo.
    2.  La colección `daily_activity` para los registros de pausas y almuerzos.
- **Atomicidad:** Todas las operaciones de escritura (crear, editar, eliminar) se realizarán mediante **transacciones de Firestore** para garantizar la atomicidad y la integridad de los datos. Si se edita una sesión de tarea, se debe actualizar la sesión y el `actualTime` de la tarea principal en la misma transacción.
- **Reutilización de Código:** Gran parte de la lógica de negocio (`updateTaskSession`, `deleteTaskSession`, `addTaskSession`) desarrollada para el "Editor de Registros de OT" será adaptada y reutilizada aquí.

## 4. Diferencia Clave con el Editor de OT

- **Editor de Registros de OT:**
    - **Enfoque:** Orientado a la **Orden de Trabajo**.
    - **Pregunta que responde:** "¿Quién trabajó en esta OT y cuándo?"
    - **Limitación:** No muestra ni permite editar actividades no productivas como pausas o almuerzos.

- **Editor de Registros de Operarios:**
    - **Enfoque:** Orientado al **Operario**.
    - **Pregunta que responde:** "¿Qué hizo este operario durante toda su jornada ayer?"
    - **Capacidad Ampliada:** Permite editar el 100% del tiempo cronometrado del operario, ofreciendo una herramienta de corrección completa.

## Estado de Implementación
- **Planificado.** Este documento sirve como guía para su futura implementación.