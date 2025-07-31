# Plan de Herramientas de Supervisión y Corrección Administrativa

Este documento resume la planificación y el debate sobre la implementación de nuevas herramientas para el rol de Administrador en ALB Manager.

## 1. Funcionalidad: Forzar Cambio de Estado de una OT

### Objetivo
Proporcionar a los administradores una herramienta para corregir errores humanos o manejar casos excepcionales cambiando manualmente el estado de una Orden de Trabajo (Ingresado, En Proceso, Finalizado).

### Análisis y Estrategia
- **Utilidad:** Se considera una herramienta necesaria para resolver inconsistencias (ej. una OT iniciada por error) o situaciones no estándar (ej. cancelación de un cliente).
- **Riesgo:** Potencial inconsistencia de datos si se usa incorrectamente.
- **Mitigación del Riesgo:**
    - La funcionalidad será accesible **únicamente para el rol de Administrador**.
    - Se implementará mediante una **ventana de confirmación (AlertDialog)** que advierta sobre las consecuencias.
    - Se requerirá una **justificación obligatoria** para cada cambio de estado manual.
    - La acción y la justificación quedarán registradas en un **historial de auditoría** dentro de la OT.

### Impacto en Datos de Tiempo y KPIs
- **Al forzar a "Finalizado":**
    - Las tareas ya completadas **sí contarán** para los KPIs.
    - Las tareas pendientes o en curso se marcarán como "Canceladas" y **no afectarán** los KPIs ni el tiempo promedio.
- **Al forzar a "Ingresado" (Revertir):**
    - Es una acción drástica que **eliminará todos los registros de tiempo asociados** a la OT para evitar la contaminación de datos históricos. La ventana de confirmación será explícita al respecto.

### Ubicación en la Interfaz
- La opción se ubicará en el **menú de acciones (...)** de cada OT en la tabla principal de la página de Órdenes de Trabajo (`/dashboard/ots`).

## 2. Funcionalidad: Añadir Registro de Tarea Manualmente

### Objetivo
Permitir a los administradores registrar un trabajo que se realizó pero que, por un error humano (ej. imputado a una OT incorrecta), no tiene un registro de tiempo correcto. Es una herramienta de **corrección**, no de seguimiento.

### Análisis y Estrategia
- **Flujo de Corrección:**
    1. El administrador primero revertiría la OT errónea (eliminando el tiempo incorrecto).
    2. Luego, iría a la OT correcta y usaría esta nueva herramienta para registrar el trabajo.
- **Implementación:**
    - Se creará un formulario accesible solo para administradores.
    - El formulario solicitará: **Operario, Tarea, Tiempo Empleado (Horas/Minutos), Fecha y Justificación Obligatoria**.
- **Integridad y Auditoría:**
    - El registro creado será idéntico a uno automático pero tendrá una bandera interna (`"origen": "manual"`) y la justificación guardada.
    - La tarea manual **sí contará** para los KPIs del operario y para el cálculo del "Promedio Real" de la tarea, ya que refleja un trabajo real.

### Ubicación en la Interfaz
- La opción se ubicará en el **menú de acciones (...)** de cada OT en la tabla principal, visible solo para administradores, junto con la opción de forzar estado.

## 3. Estimación de Implementación

- **Dificultad:** Moderada. La complejidad radica en la correcta implementación de la lógica de datos, no tanto en la interfaz.
- **Archivos Implicados:** Mínimo. Principalmente `ots/page.tsx` (interfaz) y `firestore.ts` (lógica).
- **Tiempo Estimado (incl. pruebas):**
    - **Bloque 1 (Forzar Estado):** ~6 horas.
    - **Bloque 2 (Añadir Tarea Manual):** ~6 horas.
    - **Total:** **~12 horas / 2 días de desarrollo.**

Este plan asegura que las nuevas herramientas administrativas sean potentes, seguras y mantengan la integridad y trazabilidad de los datos del sistema.
