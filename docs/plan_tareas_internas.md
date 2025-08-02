# Plan de Implementación: Gestión de Tareas Internas

Este documento detalla la estrategia y el plan de acción para implementar un sistema que permita registrar y gestionar el tiempo productivo de los operarios en tareas no asociadas a Órdenes de Trabajo (OTs) de clientes.

## 1. Objetivo Principal

Eliminar el "tiempo muerto" injustificado que se genera cuando un operario no tiene una OT de cliente asignada, permitiendo registrar su trabajo en tareas internas valiosas para el taller (mantenimiento, organización, etc.) y obteniendo así una métrica de productividad real.

## 2. Análisis del Problema

Actualmente, el sistema define el "tiempo muerto" como cualquier período dentro de la jornada laboral en el que un operario no tiene un cronómetro activo. Esto no distingue entre inactividad real y trabajo productivo en tareas internas, penalizando injustamente las métricas de eficiencia de los operarios y ocultando la inversión de tiempo en el mantenimiento y mejora del taller.

## 3. Solución Propuesta: Asignación de Tareas Internas Controlada

La solución se basa en reutilizar la lógica de asignación y seguimiento de tareas existente, pero a través de un punto de entrada controlado por los coordinadores y administradores para evitar el abuso del sistema.

- **No se creará una "OT-INTERNA" visible en la tabla:** Para mantener el listado de OTs limpio y enfocado en los clientes, no habrá una fila estática para tareas internas.
- **Botón de Acción Dedicado:** Se añadirá un nuevo botón en la página de "Gestión de Órdenes de Trabajo" llamado **"Asignar Tarea Interna"**, accesible solo para roles de Coordinador y Administrador.

## 4. Flujo de Trabajo Detallado

### Para el Coordinador/Administrador:
1.  Un operario queda libre y se lo comunica al coordinador.
2.  El coordinador, desde la página de Órdenes de Trabajo, hace clic en el nuevo botón **"Asignar Tarea Interna"**.
3.  Aparecerá una ventana emergente (modal) que solicitará dos datos:
    - **Tarea a Realizar:** Un menú desplegable con una lista predefinida de tareas internas:
        - `Mantenimiento de Instalaciones`
        - `Fabricación de Herramientas`
        - `Limpieza y Organización de Sector`
        - `Capacitación`
    - **Asignar a Operario:** Un menú desplegable con la lista de operarios que no tengan una tarea activa en ese momento.
4.  El coordinador confirma la asignación.

### Para el Operario:
1.  La tarea interna asignada por el coordinador aparecerá automáticamente en su panel de **"Tareas Asignadas"**.
2.  El operario inicia, pausa y finaliza la tarea interna utilizando exactamente el mismo flujo de trabajo que para una tarea de cliente. El tiempo se registrará de la misma manera.

## 5. Impacto e Integración en el Sistema

- **Live View Panel:** Un operario realizando una tarea interna aparecerá en el panel en tiempo real. La tarjeta indicará claramente que es una tarea interna (ej. "Tarea Interna - ALB Taller") y mostrará el nombre de la tarea específica (ej. "Mantenimiento de Instalaciones").
- **Informes de Rendimiento:** El tiempo invertido en tareas internas contará como **tiempo productivo**, reduciendo a cero el tiempo muerto injustificado. Los informes deberán ser capaces de filtrar y distinguir entre "Tiempo Facturable (OTs de Cliente)" y "Tiempo de Taller (Tareas Internas)".
- **Base de Datos:** El sistema creará un registro de tarea en la colección `tasks` que será estructuralmente idéntico a los demás, garantizando la compatibilidad con todas las funciones existentes.

## 6. Análisis de Riesgos

La implementación se considera de **RIESGO BAJO**.

- **Motivación:** La estrategia se centra en **añadir** funcionalidad de forma paralela y controlada, en lugar de modificar el núcleo lógico existente.
- **Sistema de Tareas:** No se altera la estructura de la base de datos de tareas, solo se añaden nuevos registros con una categorización diferente.
- **Flujo del Operario:** El impacto es nulo, ya que el operario interactúa con un objeto "tarea" que ya conoce.
- **Flujo del Coordinador:** La adición de un botón y un modal es una funcionalidad aislada que no interfiere con la gestión actual de OTs de clientes.

La consideración más importante no es un riesgo técnico, sino un requisito de diseño: asegurar que los informes presenten esta nueva dimensión de tiempo de forma clara y útil para la toma de decisiones.

## Estado de Implementación

- **Planificado.** No implementado aún.
