# Plan Maestro: Gestión de Re-Trabajos

Este documento detalla la estrategia y el plan de implementación para un sistema que permita registrar y gestionar explícitamente los re-trabajos (tareas que deben repetirse dentro de una misma OT), garantizando la integridad de los datos históricos y la trazabilidad de las acciones correctivas.

## 1. Análisis del Problema Actual

Actualmente, si una tarea completada (ej. "Lavado") necesita ser realizada nuevamente, el único método es un workaround poco intuitivo:
1.  Editar la OT.
2.  Destildar la tarea de "Lavado".
3.  Guardar la OT.
4.  Volver a editar la OT.
5.  Tildar nuevamente la tarea de "Lavado" para que aparezca como "Pendiente" para otro operario.

Aunque funcional, este método presenta problemas graves:
-   **Ambigüedad en los Informes:** En el resumen de la OT, ambas ejecuciones de "Lavado" se agrupan en una sola fila, mostrando a dos operarios y la suma de sus tiempos, lo que se confunde con una colaboración en lugar de un re-trabajo.
-   **Pérdida de Integridad Histórica:** Permite "borrar" del registro de la OT una tarea que sí se realizó, aunque sea temporalmente, lo cual es incorrecto desde el punto de vista de la auditoría.
-   **Mala Experiencia de Usuario:** El proceso es engorroso y propenso a errores.

## 2. Objetivo Principal

Implementar una herramienta **explícita y controlada** para administradores que permita asignar una tarea nuevamente, incluso si ya ha sido completada, sin alterar el registro histórico y dejando una traza clara de la acción.

## 3. Solución Propuesta: Acción "Añadir Tarea / Re-trabajo"

La solución se basa en añadir una nueva funcionalidad específica en lugar de sobrecargar la lógica de edición de la OT.

1.  **Bloquear Edición de Tareas Finalizadas:**
    -   En el formulario de "Editar OT", una vez que una tarea ha sido completada, su `checkbox` aparecerá **marcado y deshabilitado (bloqueado)**. Esto preserva el historial real del equipo.

2.  **Nueva Herramienta Administrativa:**
    -   En el menú de acciones (`...`) de cada OT en la tabla principal, se añadirá una nueva opción: **"Añadir Tarea / Re-trabajo"**, visible solo para roles de Administrador.
    -   Al hacer clic, se abrirá una ventana emergente (modal) que solicitará dos datos:
        -   **Tarea a Repetir:** Un menú desplegable con la lista de tareas disponibles para esa OT.
        -   **Asignar a Operario:** Un menú desplegable para seleccionar el operario que realizará el re-trabajo.

3.  **Lógica Interna:**
    -   Al confirmar, el sistema creará un **documento de tarea completamente nuevo e independiente** en la colección `tasks`, con el estado "Pendiente" y asignado al operario seleccionado.
    -   Este nuevo documento será idéntico a uno normal, pero podría incluir una bandera interna (ej. `"origen": "retrabajo"`) para diferenciarlo en los informes.

## 4. Beneficios y Capacidades

-   **Re-trabajos Ilimitados:** El sistema no tendrá límite en la cantidad de veces que una misma tarea puede ser re-asignada. Se pueden añadir un tercer, cuarto, o quinto "Lavado" si es necesario.
-   **Integridad de Datos:** El registro de la tarea original completada permanece intacto, con su operario y tiempo originales.
-   **Trazabilidad y Auditoría:** Se crea un historial claro y separado para cada ejecución de la tarea, permitiendo un análisis preciso de costos y calidad.
-   **Claridad en los Informes:** Los informes y resúmenes podrán distinguir entre la ejecución original y los re-trabajos, mostrando, por ejemplo, "Lavado" y "Lavado (Re-trabajo)" como ítems separados.

## 5. Dificultad y Prioridad de Implementación

-   **Dificultad:** Se estima como **Baja a Moderada**. La lógica es aditiva y no requiere modificar el núcleo del sistema de seguimiento de tiempo.
-   **Prioridad:** **Alta.** Aunque la funcionalidad básica de OTs es crítica, esta herramienta es fundamental para garantizar la fiabilidad y precisión de los datos que el sistema genera, lo cual es clave para la toma de decisiones.

## Estado de Implementación

-   **Planificado.** Este documento sirve como guía para su futura implementación.
