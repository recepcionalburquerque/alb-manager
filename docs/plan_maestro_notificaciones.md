# Plan Maestro de Notificaciones en Tiempo Real

Este documento detalla la estrategia para implementar un sistema de notificaciones activas que alerte a los Coordinadores y Administradores sobre eventos críticos, mejorando la capacidad de respuesta del taller.

## 1. Objetivo Principal

Alertar a Coordinadores y Administradores de eventos críticos en tiempo real, permitiéndoles tomar acciones inmediatas sin necesidad de estar constantemente revisando la aplicación.

## 2. Eventos de Notificación

Se implementarán alertas para los siguientes eventos clave:

### Evento 1: Solicitudes de Autorización
- **Disparador:** Un operario envía una nueva solicitud de autorización (ej. para suspender una tarea).
- **Objetivo:** Reducir a cero el tiempo de espera del operario.

### Evento 2: Órdenes de Trabajo (OTs) Urgentes
- **Disparadores:**
    1. Se crea una nueva OT con la prioridad establecida en **"Urgente"**.
    2. Una OT existente es editada y su prioridad cambia a **"Urgente"**.
- **Objetivo:** Asegurar que el equipo de coordinación esté al tanto inmediatamente de los trabajos más críticos para poder planificar y asignar recursos de manera prioritaria.

## 3. Mecanismo de Alerta (Adaptativo)

El sistema de notificaciones será inteligente y se adaptará al dispositivo del usuario:

- **En PC (Escritorio):**
    1. **Parpadeo del Título de la Pestaña:** El título de la pestaña del navegador parpadeará para llamar la atención visual si el usuario está en otra ventana.
    2. **Notificaciones Nativas del Escritorio:** Se solicitará permiso al usuario para mostrar notificaciones del sistema operativo, que aparecerán como un pop-up en la esquina de la pantalla.

- **En Celular/Tablet:**
    1. **Notificaciones Push Web:** Se utilizará el estándar de notificaciones web para móviles, que puede incluir sonido y/o vibración (dependiendo de la configuración del dispositivo del usuario).
    2. **Vibración Directa:** Si el usuario tiene la aplicación abierta y en primer plano, el dispositivo vibrará para dar una alerta inmediata.

## 4. Control del Usuario

- Se añadirá un **interruptor (switch)** en la página de perfil de cada usuario (Coordinador y Administrador) que le permitirá **habilitar o deshabilitar** la recepción de estas notificaciones activas. Esto da control al usuario sobre cómo interactúa con la aplicación.

## 5. Análisis Técnico

- **¿Cómo se detectaría una OT Urgente?**
    - Se implementará un nuevo "escucha" en tiempo real (`onSnapshot`) sobre la colección de OTs en Firestore.
    - Este escucha estará diseñado para detectar específicamente dos condiciones en los cambios que recibe:
        1. La **adición** de un nuevo documento donde `prioridad === 'Urgente'`.
        2. La **modificación** de un documento donde el nuevo estado es `prioridad: 'Urgente'` y el estado anterior no lo era.
    - Este enfoque es altamente eficiente y solo procesa los cambios relevantes, sin necesidad de consultar toda la base de datos repetidamente.

- **Riesgos:**
    - **Nulos.** La implementación es segura y se basa en la misma tecnología de tiempo real (`onSnapshot`) que ya se utiliza en toda la aplicación para sincronizar datos. Es una funcionalidad aditiva que no interfiere con las operaciones existentes.

- **Costo:**
    - **Cero.** El sistema de notificaciones no introduce costos económicos adicionales en Firebase, ya que se aprovecha de las lecturas en tiempo real que ya están incluidas en el plan Spark.

## Estado de Implementación

- **Planificado.** No implementado aún.