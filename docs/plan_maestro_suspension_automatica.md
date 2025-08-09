# Plan Maestro: Gestión Automática de Fin de Jornada

Este documento detalla la estrategia y el plan de implementación para un sistema automatizado que gestiona el estado de las tareas al final del día laboral, garantizando la integridad de los datos de tiempo y fomentando buenas prácticas en los operarios.

## 1. Objetivo Principal

Eliminar la distorsión de datos causada por operarios que olvidan pausar, suspender o finalizar sus tareas al retirarse. El sistema asegurará que ninguna tarea productiva quede "corriendo" fuera del horario laboral, mejorando drásticamente la precisión de los informes de rendimiento y los KPIs.

## 2. Lógica Central y Disparador

-   **Disparador Basado en Hora:** La lógica se activará a una hora predefinida y configurable (ej. 18:05).
-   **Ejecución Local:** Un temporizador (`setInterval`) se ejecutará en el navegador del operario **únicamente cuando tenga una tarea activa**. Esta verificación es local (usa el reloj del dispositivo) y **no consume lecturas de Firestore**.
-   **Notificación al Usuario:** Antes de realizar una acción, el sistema mostrará una notificación clara con una cuenta regresiva de 10 segundos, similar a la de "Solicitud Rechazada", para evitar sorpresas.

## 3. Configuración Global y Sincronización en Tiempo Real

Para asegurar que la regla aplique a toda la planta de manera uniforme y flexible, la implementación incluirá:

1.  **Almacenamiento Centralizado:** Se creará una nueva colección `settings` en Firestore con un único documento para guardar la configuración global, incluyendo el campo `horaDeSuspensionAutomatica`.
2.  **Interfaz de Administrador:** Se añadirá una nueva tarjeta en la página de **Soporte** (`/dashboard/admin/debug`) que permitirá a los administradores modificar esta hora de corte para toda la empresa.
3.  **Sincronización en Tiempo Real (`onSnapshot`):**
    -   La aplicación establecerá una "escucha" a nivel de la sesión de cada usuario sobre este documento de configuración.
    -   Si un administrador cambia la hora, el nuevo valor se propagará **instantáneamente** a todos los operarios con una sesión activa. Esto garantiza que la regla siempre esté actualizada, incluso si se cambia a mitad del día.
    -   Este método es altamente eficiente, consumiendo una única lectura inicial y luego solo si el dato cambia.

## 4. Reglas Detalladas por Estado y Tipo de Tarea

A la hora de corte definida, el sistema evaluará la tarea activa del operario y aplicará las siguientes reglas:

| Estado Actual | Tipo de Tarea | Acción del Sistema |
| :--- | :--- | :--- |
| **En Proceso** | **OT Normal** | Muestra cuenta regresiva de 10 seg. y **Suspende** la tarea. |
| **En Proceso** | **Tarea Interna** | Muestra cuenta regresiva de 10 seg. y **Finaliza** la tarea. |
| **En Proceso** | **Servicio Externo**| **No hace nada.** |
| **Pausada** | Cualquiera | **Suspende** la tarea **inmediatamente** (sin cuenta regresiva), tras calcular y registrar la duración final de la pausa para no perder datos. |
| **En Almuerzo** | Cualquiera | **No hace nada.** |
| **Esperando Autorización** | Cualquiera | **No hace nada.** |

## 5. Consistencia y Comportamiento del Sistema

-   Una tarea suspendida automáticamente será **funcionalmente idéntica** a una suspendida manualmente.
-   Aparecerá en los listados de tareas suspendidas (tanto del operario como del coordinador).
-   Será reasignable.
-   Se visualizará correctamente en el Panel en Vivo.
-   El único diferenciador será el motivo de la suspensión ("final de jornada automático"), lo que facilitará la auditoría.

## 6. Riesgos y Consideraciones

-   **Riesgo:** Bajo. La lógica está aislada en el componente de la tarea en curso y no afecta otras partes críticas del sistema.
-   **Consideración de Horas Extra:** El sistema está diseñado para manejar esto. Un operario que necesite trabajar más allá de la hora de corte verá su tarea suspendida. Al día siguiente (o si regresa al taller), podrá reanudarla desde el panel de "Tareas Suspendidas", y el tiempo se acumulará correctamente.

## Estado de Implementación

-   **Planificado.** Este documento representa el consenso final sobre el diseño y la lógica de la funcionalidad.