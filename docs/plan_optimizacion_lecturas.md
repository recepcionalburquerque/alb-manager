# Plan Integral de Optimización de Lecturas en Firestore

Este documento detalla el análisis y la estrategia para reducir de manera significativa el consumo de lecturas en la base de datos Firestore, asegurando la escalabilidad y rentabilidad de la aplicación a largo plazo.

## 1. Análisis de Consumo Actual

### Perfiles con Mayor Consumo (De mayor a menor)

1.  **Administrador y Coordinador:** Son los mayores consumidores de lecturas.
    *   **Razón:** Sus paneles de control (`Panel Admin`, `Vista General`, `Informes`) requieren una visión global y en tiempo real de toda la planta. Utilizan escuchas activas (`onSnapshot`) sobre colecciones enteras (`ots`, `tasks`), lo que significa que cada actualización de un operario genera una lectura para cada uno de ellos. El "Plano en Vivo" (`LiveViewPanel`) es el principal responsable.

2.  **Operario:** Consumo moderado y controlado.
    *   **Razón:** Sus escuchas son específicas a su ID de usuario (`where('userId', '==', currentUser.id)`), lo cual es una práctica eficiente y necesaria.

3.  **Comprador:** Consumo bajo a moderado.
    *   **Razón:** Su enfoque es principalmente la colección `requirements`, que tiene un volumen de cambios menor que `tasks`.

### Colecciones (Tablas) con Más Lecturas

1.  **`tasks`**: La colección más "caliente". Cada acción de un operario (inicio, pausa, fin) dispara lecturas para todos los administradores/coordinadores.
2.  **`ots`**: La segunda más leída. Es una colección grande que se carga y escucha en múltiples paneles de alto nivel.
3.  **`requirements`**, **`authorizations`**, **`collaborations`**: Generan lecturas, pero su impacto es menor debido a una frecuencia de cambio más baja.

---

## 2. Plan Integral para la Reducción de Lecturas

El objetivo es migrar de un modelo de "todo en tiempo real para todos" a uno más inteligente: "tiempo real solo donde es crítico, y datos bajo demanda para lo demás".

### Fase 1: Mitigación de Bajo Impacto (Sin Perder Funcionalidad)

**Estrategia:** Optimizar las escuchas en tiempo real para que sean más inteligentes.

*   **Acción 1.1: Aislar el Plano en Vivo (`LiveViewPanel`).**
    *   **Problema:** El `LiveViewPanel` está incrustado en varias páginas, manteniendo su costosa escucha siempre activa.
    *   **Solución:** Convertir el `LiveViewPanel` en una página dedicada (ej. `/dashboard/live-view`). Los usuarios irían a esa página específica solo cuando necesiten la supervisión minuto a minuto.
    *   **Impacto:** Reducción masiva de lecturas.
    *   **Pérdida de Funcionalidad:** Mínima. Se pierde la comodidad de ver el estado en vivo en todas las páginas.

*   **Acción 1.2: Refinar Escuchas en Paneles de Listado (Ej. Página de OTs).**
    *   **Problema:** La página de OTs escucha cambios en toda la colección constantemente.
    *   **Solución:** Implementar un sistema híbrido:
        1.  La página carga los datos una sola vez (`getDocs`).
        2.  Se añade un botón de "Refrescar" para que el usuario actualice los datos bajo demanda.
        3.  Se mantiene una escucha muy ligera solo para notificaciones críticas (ej. nueva OT Urgente), sin recargar toda la lista.
    *   **Impacto:** Muy alto.
    *   **Pérdida de Funcionalidad:** La lista de OTs no se actualizaría automáticamente, requiriendo una acción del usuario. Es un trade-off muy razonable.

### Fase 2: Optimización de Informes (Trade-off de Inmediatez)

**Estrategia:** Cambiar los informes de "en vivo" a "generados bajo demanda".

*   **Acción 2.1: Carga de Datos Bajo Demanda para Informes.**
    *   **Problema:** La página de informes utiliza `onSnapshot` para recalcular KPIs en tiempo real, lo cual es innecesario.
    *   **Solución:** Modificar la página para que los datos se carguen una única vez con `getDocs` cuando el usuario selecciona un rango de fechas y presiona "Generar Informe".
    *   **Impacto:** Drástico. Las lecturas solo ocurrirían cuando un administrador genera activamente un informe.
    *   **Pérdida de Funcionalidad:** Ninguna pérdida real. Los informes se volverían "fotos" consistentes de un período, lo cual es el comportamiento deseado.

### Fase 3: Caching Básico (Mejora de Rendimiento)

**Estrategia:** Evitar re-lecturas de datos que cambian con poca frecuencia.

*   **Acción 3.1: Cachear Datos "Fríos".**
    *   **Problema:** Datos como la lista de clientes o los tiempos ideales se leen de Firestore cada vez que se carga la página.
    *   **Solución:** Implementar un caché simple en el cliente (`sessionStorage` o estado global). La app leería de Firestore la primera vez y luego del caché en navegaciones posteriores.
    *   **Impacto:** Moderado en costos, pero mejora la velocidad percibida de la aplicación.
    *   **Pérdida de Funcionalidad:** Ninguna, salvo un posible retraso mínimo en ver cambios realizados por otro administrador en la misma sesión.

## 3. Veredicto y Recomendación

Este plan aborda el problema desde múltiples ángulos. La recomendación es empezar por la **Fase 1**, ya que ofrece la mayor reducción de costos con un trade-off de funcionalidad muy aceptable.

**Acciones prioritarias:**
1.  **Aislar el `LiveViewPanel`** en su propia página.
2.  **Cambiar la página de OTs** a un modelo de "Cargar y Refrescar".

Estas dos acciones por sí solas tendrán un impacto masivo e inmediato en la reducción de lecturas.

## Estado de Implementación

- **Planificado.** No implementado aún.