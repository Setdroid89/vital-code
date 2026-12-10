/* Catálogo editable de Vital Code 2.0.
   cover: fotografía horizontal de la serie (añádela en assets/exercises/covers/).
   image: ilustración de cada ejercicio (assets/exercises/illustrations/).
   seconds: duración total del ejercicio en segundos.
   phases: [nombre, segundos por fase, instrucción, movimiento opcional].
   Movimiento: inhale, exhale, hold, neutral. Solo se usa cuando orbMode es "breathing".
   repeatPhases: true repite el ciclo; false recorre las fases una sola vez.
*/
export const exerciseSeries = [
  {
    id: "diafragmatica",
    title: "Respiración diafragmática",
    duration: "5 min",
    level: "Principiante",
    desc: "Aprende a inhalar sin elevar los hombros y a notar cómo el abdomen se expande y desciende.",
    recommendedFor: ["Estrés", "Tensión física", "Respiración acelerada"],
    cover: "assets/exercises/illustrations/diafragma.svg",
    coverAlt: "Fotografía de una persona practicando respiración diafragmática",
    steps: [
      {
        name: "Adopta una postura cómoda",
        seconds: 60,
        orbMode: "awareness",
        repeatPhases: false,
        image: "assets/exercises/illustrations/postura.svg",
        imageAlt: "Ilustración de una postura cómoda y estable",
        phases: [
          ["Prepárate", 20, "Siéntate o recuéstate con apoyo. Afloja hombros y mandíbula."],
          ["Observa", 20, "Coloca una mano sobre el abdomen si te resulta cómodo."],
          ["Respira naturalmente", 20, "Observa el movimiento natural del abdomen, sin forzarlo."]
        ]
      },
      {
        name: "Respiración abdominal suave",
        seconds: 240,
        orbMode: "breathing",
        repeatPhases: true,
        image: "assets/exercises/illustrations/diafragma.svg",
        imageAlt: "Ilustración del movimiento abdominal durante la respiración",
        phases: [
          ["Inhala suavemente", 4, "Toma aire por la nariz sin elevar los hombros.", "inhale"],
          ["Exhala lentamente", 6, "Suelta el aire sin empujarlo ni vaciar los pulmones a la fuerza.", "exhale"]
        ]
      }
    ]
  },
  {
    id: "cuadrada",
    title: "Respiración cuadrada",
    duration: "4 min",
    level: "Principiante",
    desc: "Sigue cuatro momentos con un ritmo estable. Las pausas son opcionales y nunca deben sentirse forzadas.",
    recommendedFor: ["Estrés situacional", "Agitación", "Dificultad para concentrarse"],
    cover: "assets/exercises/illustrations/cuadrada.svg",
    coverAlt: "Fotografía de una persona sentada realizando una pausa consciente",
    steps: [
      {
        name: "Ciclo cuadrado",
        seconds: 240,
        orbMode: "breathing",
        repeatPhases: true,
        image: "assets/exercises/illustrations/cuadrada.svg",
        imageAlt: "Diagrama del ciclo de respiración cuadrada",
        phases: [
          ["Inhala", 4, "Inhala suavemente durante cuatro segundos.", "inhale"],
          ["Mantén", 4, "Mantén solo si resulta cómodo; puedes respirar normalmente y omitir esta pausa.", "hold"],
          ["Exhala", 4, "Exhala lentamente durante cuatro segundos.", "exhale"],
          ["Pausa", 4, "Espera sin forzar. Si necesitas respirar, hazlo con naturalidad.", "hold"]
        ]
      }
    ]
  },
  {
    id: "relajacion",
    title: "Relajación muscular guiada",
    duration: "8 min",
    level: "Intermedio",
    desc: "Alterna una tensión muscular leve con la relajación para reconocer y soltar la rigidez. No contraigas zonas doloridas.",
    recommendedFor: ["Tensión muscular", "Rigidez corporal", "Estrés acumulado"],
    cover: "assets/exercises/illustrations/relajacion.svg",
    coverAlt: "Fotografía de una persona descansando en una postura relajada",
    steps: [
      {
        name: "Hombros y brazos",
        seconds: 120,
        orbMode: "awareness",
        repeatPhases: true,
        image: "assets/exercises/illustrations/relajacion.svg",
        imageAlt: "Ilustración de relajación de hombros y brazos",
        phases: [
          ["Tensa suavemente", 5, "Contrae suavemente hombros y brazos, sin dolor. Sigue respirando con naturalidad."],
          ["Relaja", 10, "Libera la tensión y deja caer hombros y brazos; no fuerces la exhalación."],
          ["Observa", 5, "Nota la diferencia entre tensión y relajación. Respira con naturalidad."]
        ]
      },
      {
        name: "Recorrido corporal",
        seconds: 360,
        orbMode: "awareness",
        repeatPhases: false,
        image: "assets/exercises/illustrations/escaneo.svg",
        imageAlt: "Ilustración de atención consciente al cuerpo",
        phases: [
          ["Rostro y cuello", 60, "Afloja frente, mandíbula y cuello sin hacer fuerza."],
          ["Brazos y manos", 60, "Suelta brazos, muñecas y manos."],
          ["Pecho y abdomen", 60, "Observa la zona y permite que la respiración fluya sin modificarla."],
          ["Espalda", 60, "Nota los puntos de apoyo y libera tensión sin forzar."],
          ["Piernas y pies", 60, "Relaja muslos, pantorrillas y pies."],
          ["Cuerpo completo", 60, "Observa el cuerpo completo y respira con naturalidad."]
        ]
      }
    ]
  },
  {
    id: "escaneo",
    title: "Escaneo corporal consciente",
    duration: "6 min",
    level: "Principiante",
    desc: "Dirige la atención por distintas zonas del cuerpo y observa las sensaciones sin intentar cambiarlas.",
    recommendedFor: ["Desconexión corporal", "Estrés", "Dificultad para identificar tensión"],
    cover: "assets/exercises/illustrations/escaneo.svg",
    coverAlt: "Fotografía de un entorno tranquilo para una práctica de atención corporal",
    steps: [
      {
        name: "Recorrido corporal",
        seconds: 360,
        orbMode: "awareness",
        repeatPhases: false,
        image: "assets/exercises/illustrations/escaneo.svg",
        imageAlt: "Ilustración de recorrido corporal",
        phases: [
          ["Rostro", 45, "Observa frente, ojos y mandíbula."],
          ["Cuello y hombros", 45, "Nota la zona sin exigir que cambie."],
          ["Pecho y abdomen", 45, "Observa el movimiento respiratorio natural."],
          ["Espalda", 45, "Percibe los puntos de contacto con el apoyo."],
          ["Piernas", 45, "Lleva la atención a muslos y pantorrillas."],
          ["Pies", 45, "Nota las sensaciones de ambos pies."],
          ["Cuerpo completo", 45, "Amplía la atención al cuerpo completo."],
          ["Cierre", 45, "Respira con naturalidad y termina cuando estés listo."]
        ]
      }
    ]
  },
  {
    id: "pausa",
    title: "Pausa para recuperar la calma",
    duration: "3 min",
    level: "Principiante",
    desc: "Adopta una postura estable, afloja hombros y mandíbula y observa tu respiración natural.",
    recommendedFor: ["Estrés momentáneo", "Agobio", "Necesidad de una pausa breve"],
    cover: "assets/exercises/illustrations/postura.svg",
    coverAlt: "Fotografía de una persona haciendo una pausa tranquila",
    steps: [
      {
        name: "Respiración natural",
        seconds: 180,
        orbMode: "awareness",
        repeatPhases: false,
        image: "assets/exercises/illustrations/postura.svg",
        imageAlt: "Ilustración de postura cómoda",
        phases: [
          ["Acomódate", 30, "Busca una postura estable y cómoda."],
          ["Observa", 60, "Siente el aire entrar y salir sin controlar el ritmo."],
          ["Suelta tensión", 60, "Afloja mandíbula, hombros y manos mientras respiras naturalmente."],
          ["Cierra la práctica", 30, "Observa cómo te encuentras antes de continuar."]
        ]
      }
    ]
  }
];
