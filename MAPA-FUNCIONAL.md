# Mapa funcional — Mi centro deportivo

Este documento describe cómo se conectan las funciones de la aplicación y qué datos alimentan cada pantalla. Es una referencia para localizar por dónde viaja cada dato y evitar que el mismo valor se guarde de formas distintas.

## 1. Arquitectura actual

La aplicación es una web estática publicada en GitHub Pages. La interfaz y la lógica principal viven en **index.html**; no hay un servidor propio que calcule los entrenamientos.

La fuente de verdad de cada dispositivo es un único objeto **data**:

- Se cifra con AES-GCM en el navegador.
- La copia local se guarda en **localStorage**.
- Si se configura la sincronización opcional, se sube esa copia cifrada a Firebase y los dispositivos conectados reciben cambios.
- Las pantallas se redibujan a partir de **data**; no deberían mantener copias independientes de marcas, entrenamientos o carreras.

~~~mermaid
flowchart LR
  USER[Joan] --> UI[Inicio · Entrenamiento · Calendario · Carreras · Fuerza · Estadísticas · Perfil]
  UI <--> DATA[Objeto central data]
  DATA --> SAVE[Guardar]
  SAVE --> CRYPTO[Cifrado AES-GCM]
  CRYPTO --> LOCAL[localStorage del dispositivo]
  CRYPTO -. si Firebase está configurado .-> CLOUD[Documento cifrado en Firebase]
  CLOUD -. cambios remotos .-> CRYPTO
  DATA --> RENDER[Funciones de renderizado]
  RENDER --> UI
~~~

GitHub Pages aloja los archivos de la aplicación, no los datos personales. Sin sincronización configurada, cada dispositivo conserva su copia local. Garmin y Google Calendar no están conectados a esta versión.

## 2. Mapa general de relaciones

~~~mermaid
flowchart TD
  PROFILE[Perfil: zonas, nivel, km semanales, disponibilidad]
  RACES[Competiciones: fecha, prioridad, tipo, distancia, desnivel]
  HISTORY[Historial: sesiones, distancia real, RPE, sensaciones]
  PLAN[Generador de bloques]
  WORKOUTS[Sesiones fechadas: modalidad, tipo, minutos, km, notas, fase]
  CHECKIN[Check-in: sueño, energía, cansancio, dolor, enfermedad, tiempo]
  COACH[Entrenador: explicación y alternativas]
  ADAPT[Elección de alternativa]
  ACTUAL[Registro al terminar: minutos, km, RPE, sensaciones, desnivel]
  HOME[Inicio: sesión de hoy y semana]
  CAL[Calendario: sesiones, carreras, descarga y recuperación]
  STATS[Estadísticas: marcas, bomberos y evolución]
  STR[Registro de fuerza por ejercicio]
  HABITS[Hábitos y progresión]
  STRATEGY[Sala de estrategia]

  PROFILE --> PLAN
  RACES --> PLAN
  HISTORY --> PLAN
  PLAN --> WORKOUTS
  WORKOUTS --> HOME
  WORKOUTS --> CAL
  WORKOUTS --> CHECKIN
  CHECKIN --> COACH
  HISTORY --> COACH
  COACH --> ADAPT
  ADAPT --> WORKOUTS
  WORKOUTS --> ACTUAL
  ACTUAL --> HISTORY
  ACTUAL --> HOME
  ACTUAL --> CAL
  ACTUAL --> STATS
  RACES --> CAL
  RACES --> STRATEGY
  PROFILE --> STRATEGY
  STR --> STATS
  HABITS --> HOME
  PROFILE --> STATS
~~~

## 3. Planificación: de la carrera al calendario

### Entradas del generador

1. **Carrera elegida:** fecha, importancia, distancia y desnivel. Un objetivo se clasifica como trail por el nombre o por distancia/desnivel.
2. **Perfil:** kilómetros semanales recientes; si no hay actividad reciente, usa los kilómetros semanales definidos en el perfil.
3. **Historial reciente:** sesiones completadas de las últimas cuatro semanas, tirada larga, distancia y desnivel registrados.
4. **Preferencias:** día de fuerza elegido; el domingo se reserva para descanso.
5. **Época del plan:** permite continuar la progresión entre bloques, en vez de empezar de nuevo en el primer escalón.

### Salidas del generador

Cada sesión se guarda como elemento de **data.workouts[]**, con fecha, modalidad, duración, distancia planificada, intensidad, notas, tipo de sesión y fase de carga. El calendario y el Inicio leen esa misma sesión.

El bloque distingue preparación de asfalto/HYROX y de trail; progresa las sesiones específicas y marca descarga periódica. Al acercarse una carrera puede aplicar taper. Tras una carrera A, el generador puede reservar una semana de recuperación.

~~~mermaid
flowchart LR
  R[Carrera A seleccionada] --> GEN[Generador]
  P[Perfil y día de fuerza] --> GEN
  H[Actividad registrada en últimas 4 semanas] --> BASE[Base reciente de volumen]
  P --> BASE
  BASE --> GEN
  E[Época y semana del bloque] --> GEN
  GEN --> S[Sesiones fechadas]
  GEN --> F{Fase}
  F -->|Carga| BUILD[Build]
  F -->|Semana 4| DOWN[Descarga]
  F -->|A ≤14 días| TAPER[Taper]
  F -->|A ≤7 días tras carrera| REC[Recuperación]
  BUILD --> S
  DOWN --> S
  TAPER --> S
  REC --> S
  S --> WS[data.workouts]
  WS --> CAL[Calendario]
  WS --> HOME[Inicio]
~~~

**Límite actual del acoplamiento:** el check-in y la tendencia de RPE ayudan al entrenador a proponer ajustes del día, pero no recalculan por sí solos todo el bloque futuro. Para ampliar el bloque, el generador usa el volumen/tirada reciente, el perfil y la carrera elegida.

## 4. Check-in, entrenador y alternativa por falta de tiempo

El check-in se guarda por fecha en **data.checkins**. Contiene sueño, energía, cansancio, molestia, enfermedad, nota y —cuando se activa— minutos disponibles.

El entrenador combina el check-in con la sesión pendiente de hoy, el descanso previsto, señales de prudencia y la tendencia de RPE/sensaciones de sesiones realizadas. El estilo del entrenador del perfil cambia el umbral para sugerir descanso.

### Adaptación temporal

Al marcar «Hoy tengo menos tiempo», se pide el tiempo real disponible. Si hay sesión pendiente y no aparece una señal importante de dolor/enfermedad, se muestran hasta dos versiones que quepan en ese tiempo:

- **Intervalos/cuestas:** se recortan repeticiones; se conservan calentamiento y vuelta a la calma. Si no cabe una dosis mínima, se propone una salida fácil y se aclara que no conserva el estímulo de calidad.
- **Rodaje fácil/tirada larga:** se recortan minutos y distancia de forma proporcional. En trail manda el tiempo/esfuerzo del terreno, no perseguir kilómetros estimados.
- **HYROX:** se quitan rondas y se conserva la carrera en pareja y la estación prevista. Una versión muy corta se presenta como práctica técnica, no como simulación.
- **Fuerza:** se conservan los patrones principales y se quitan accesorios; no se llega al fallo.
- **Otros:** se conserva el objetivo principal y se recorta volumen secundario.

Al elegir, se modifica la sesión pendiente de hoy, se conserva su plan original y se registra el motivo. No cambia la fecha, el volumen perdido no se traslada y no se aumenta otra sesión para compensar. Enfermedad o dolor importante tiene prioridad sobre la opción de tiempo.

~~~mermaid
flowchart TD
  CI[Check-in del día] --> SIGNAL{¿Enfermedad, dolor alto o señal preocupante?}
  SESS[Sesión pendiente de hoy] --> COACH[Entrenador]
  RPE[RPE/sensaciones recientes] --> COACH
  CI --> COACH
  SIGNAL -->|Sí| SAFE[Alternativas prudentes; sin recorte intenso]
  SIGNAL -->|No| TIME{¿Falta tiempo?}
  TIME -->|No| RECOVERY[Alternativas según recuperación]
  TIME -->|Sí| MIN[Minutos disponibles]
  MIN --> TYPE{Tipo de sesión}
  TYPE -->|Intervalos/cuestas| INT[Menos repeticiones, calentamiento y vuelta a la calma]
  TYPE -->|Fácil/larga/trail| EASY[Menos tiempo y volumen, mismo esfuerzo]
  TYPE -->|HYROX| HY[Menos rondas; mantener trabajo en pareja]
  TYPE -->|Fuerza| ST[Patrones principales; quitar accesorios]
  TYPE -->|Otra| GEN[Conservar objetivo; recortar lo secundario]
  INT --> CHOICE[Joan elige]
  EASY --> CHOICE
  HY --> CHOICE
  ST --> CHOICE
  GEN --> CHOICE
  CHOICE --> SAVESESSION[Guardar ajuste y plan original]
  SAVESESSION --> REFRESH[Actualizar Inicio, Entrenamiento y Calendario]
~~~

La web muestra alternativas y espera una elección. El check-in no convierte un día vacío en descanso ni mueve sesiones futuras.

## 5. Ciclo de sesión y kilómetros semanales

Una sesión vive en **data.workouts[]**. Puede estar pendiente, completada, parcialmente completada, modificada, cancelada o ser descanso.

Al marcarla como realizada, la web pregunta por duración real, RPE, sensaciones, distancia, comentarios y, en trail, desnivel. Se guardan en **workout.actual**.

### Regla de kilómetros

- Si la sesión está realizada y tiene distancia real positiva, se usa **esa distancia real**.
- Si está realizada y no se introdujo distancia real, se usa como referencia la distancia planificada.
- Si sigue pendiente, no suma como kilómetro realizado.
- La distancia planificada se mantiene separada para comparar con el objetivo semanal.

Los kilómetros alimentan el resumen del Inicio, el panel semanal, el calendario y las estadísticas que usan historial de sesiones. El RPE real alimenta el resumen de esfuerzo y la revisión reciente del entrenador. Sensaciones/comentarios dan contexto; no se convierten en kilómetros ni en una nota automática.

~~~mermaid
flowchart LR
  PLAN[Distancia planificada] --> STATUS{Estado de sesión}
  REAL[Distancia real introducida] --> DONE{¿Realizada?}
  STATUS -->|Pendiente| TARGET[Km planificados]
  DONE -->|Sí y km real > 0| KMREAL[Km realizados = distancia real]
  DONE -->|Sí, sin km real| KMFALLBACK[Km realizados estimados = distancia planificada]
  DONE -->|No realizada/cancelada| ZERO[No suma km realizados]
  KMREAL --> HOME[Inicio: km semanales]
  KMFALLBACK --> HOME
  KMREAL --> PROG[Progreso semanal]
  KMFALLBACK --> PROG
  TARGET --> PROG
  PLAN --> CAL[Calendario]
  ACTUAL[RPE, sensación, minutos, desnivel] --> HISTORY[Historial de sesión]
  HISTORY --> COACH[Entrenador]
  HISTORY --> STATS[Estadísticas]
~~~

Para comprobar un total semanal, abre las sesiones que contribuyen a él y revisa estado, distancia real y planificada. Una actividad sin distancia real se estima con lo planificado; ese valor no equivale a una medición GPS.

## 6. Qué alimenta cada apartado

| Apartado | Lee principalmente | Escribe o cambia |
|---|---|---|
| Inicio | Perfil, sesiones de hoy, semana, carreras futuras, hábitos | Check-in, completar sesión, marcar hábito |
| Entrenamiento | Sesiones y fase de bloque | Crear/editar sesiones, generar/ampliar bloque, día de fuerza |
| Calendario | Fechas de sesiones y competiciones | Estado de sesiones y mes visible |
| Carreras | **data.races[]** | Alta/edición/borrado, prioridad, fecha y datos del recorrido |
| Sala de estrategia | Carrera activa, perfil y configuración HYROX | Ritmo de pareja y estrategia de esa carrera |
| Fuerza | **data.strengthRecords[]** | Ejercicio, peso, reps, fecha y notas |
| Estadísticas | Sesiones realizadas, marcas, pruebas físicas y fuerza | Registro de récords/tests; selección de vitrina |
| Perfil | Datos físicos, objetivos, preferencias y equipo | Actualiza entradas usadas por planificación |
| Rutina de hábitos | Nivel, fecha de etapa y checks diarios | **habitLevel**, **habitStageSince**, **habitLog[fecha]** |

## 7. Carreras, bomberos, fuerza y hábitos

### Carreras y sala de estrategia

La ficha de carrera se conserva en **data.races[]**. Fecha e importancia ordenan objetivos y permiten seleccionar la carrera para planificar. El calendario presenta esa ficha. La sala de estrategia usa la carrera activa y los valores específicos de HYROX/T3T para mostrar referencias y cálculos.

Editar una carrera no debe alterar una distancia real ya registrada ni modificar el historial de otra carrera.

### Pruebas de bombero y récords

Los ensayos se guardan en **data.tests[]**: prueba, resultado, fecha e intento. Gráficas y tarjetas leen esas marcas con su unidad. No convierten una marca en otra prueba como si fuese una predicción exacta. La estimación de equivalencia de carrera es orientativa y debe mostrarse separada de resultados medidos.

Los récords configurables se guardan aparte de las pruebas de oposición. La selección de vitrina decide qué se destaca, no qué marcas existen.

### Fuerza

Las entradas se guardan en **data.strengthRecords[]**. La gráfica agrupa por ejercicio y fecha; peso y repeticiones son datos manuales. Una rutina propuesta no es una marca ni añade datos al historial.

### Hábitos

La rutina diaria se guarda aparte del entrenamiento. Marcar un hábito suma cumplimiento diario; la progresión depende de constancia, no de kilómetros ni de carga deportiva. Respetar el descanso puede ser un hábito, pero no crea una sesión.

## 8. Persistencia y sincronización

~~~mermaid
sequenceDiagram
  participant A as App dispositivo A
  participant L as Almacenamiento local cifrado
  participant F as Firebase opcional
  participant B as App dispositivo B
  A->>L: Guarda data cifrada
  opt Cuenta y Firebase configurados
    A->>F: Sube la copia cifrada
    F-->>B: Notifica versión remota
    B->>F: Lee/reconcilia la copia
    B->>L: Guarda la versión aplicada
  end
~~~

El código de la web alojado en GitHub Pages es el mismo para todos; los datos personales permanecen en local o en la copia cifrada opcional. Sin cuenta remota conectada, los datos de dos dispositivos no se sincronizan. El reloj Garmin no escribe en data automáticamente en esta versión.

## 9. Reglas para que las modificaciones mantengan coherencia

1. **Un dato, una fuente:** la sesión registrada vive en **data.workouts[]**; Inicio, progreso y calendario la consultan, no guardan copias separadas.
2. **Real y planificado no se mezclan:** conservar **actual.distance** y la distancia planificada como valores distintos; identificar cuándo el total usa una estimación.
3. **Reorganizar no debe borrar historial:** actuar sobre sesiones futuras pendientes y respetar descarga, carrera y progresión.
4. **Adaptación trazable:** conservar **originalPlan**, el motivo, el tipo de ajuste y el resultado final.
5. **No compensar automáticamente:** recortar hoy no suma mañana ni reinicia el ciclo.
6. **No inventar mediciones:** carreras, tests, RPE, fuerza, sueño y sensaciones son datos de Joan; distinguir dato medido de estimación.
7. **Consejo ≠ acción:** mostrar alternativas no cambia una sesión hasta que Joan la elige.
8. **La salud prevalece sobre el tiempo:** enfermedad o dolor importante no debe ofrecer una versión intensa por tener pocos minutos.
9. **Refrescar todas las vistas tras guardar:** cambios de una sesión deben redibujar Inicio, Entrenamiento, Calendario y Estadísticas que usen ese dato.

## 10. Laboratorio deportivo

El laboratorio calcula hallazgos al guardar cambios en el historial. Inicio muestra un hallazgo y la sala de estrategia muestra los relacionados con HYROX.

- **Limitaciones:** compara transiciones de la misma estación y contexto. Los datos pueden introducirse en la actividad realizada o en el laboratorio.
- **Evolución:** compara ritmo y pulso de sesiones con recorrido, condiciones y distancia similares. La señal es orientativa.
- **Experimentos:** sigue automáticamente las medidas registradas en las sesiones del tipo elegido desde la fecha indicada.
- **Simulación:** calcula el efecto estimado de mover, quitar o acortar una sesión. El usuario decide cualquier cambio en el plan.
- **Ensayo de carrera:** vincula alimentación, líquido y material a la competición desde la actividad completada.

Los tiempos y pulsaciones de tramo introducidos en una actividad alimentan también la estrategia HYROX. Los registros siguen siendo manuales cuando no existe una fuente automática conectada. La planificación recibe avisos de esfuerzo reciente para orientar el check-in. Los datos incompletos no producen conclusiones de rendimiento.

## 11. Revisión de conexiones y navegación

- La navegación actualiza todos los botones de escritorio y móvil antes de dibujar cada apartado.
- Una actividad admite varias estaciones y mediciones de pulso. Se editan desde **Entrenamiento → Editar datos reales → Datos opcionales**. Las mediciones se muestran en Laboratorio y Sala de estrategia.
- Los registros manuales idénticos a los vinculados se muestran una sola vez. Las transiciones se comparan por atleta, estación y contexto; las sugerencias de reparto requieren igual cantidad, RPE parecido y ensayos próximos en el tiempo.
- Los ensayos de carrera se muestran en su ficha de estrategia, incluida T3T. El perfil interactivo utiliza el mismo cálculo de desnivel estimado que las fichas de tramo.
- La fuerza compara la mejor serie estimada por fecha, incluyendo el peso corporal del perfil en movimientos con peso corporal. Las estimaciones siguen dependiendo de la técnica y del número de repeticiones.
- La fecha local se actualiza al volver a la app o cambiar de día. Los guardados cifrados se procesan en orden para reducir sobrescrituras cuando se guardan cambios seguidos.
- Los kilómetros previstos usan la distancia guardada. Las sesiones realizadas sin distancia real siguen usando la previsión, indicada en el seguimiento semanal.

## Inicio y Progreso

Inicio resume la próxima competición, los kilómetros semanales, la constancia, la sesión de hoy y la recomendación del entrenador. El check-in y las alternativas se despliegan dentro del entrenador. Progreso conserva el radar semanal, el cierre, los hábitos y la biblioteca de consejos. El Laboratorio mantiene los hallazgos completos. Todas las vistas leen el mismo objeto de datos.
