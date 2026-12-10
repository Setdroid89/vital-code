/* Herramientas psicoeducativas breves para momentos puntuales.
   Adaptaciones de estrategias descritas por OMS, NHS y servicios universitarios. */
export const orientationTools = [
  {
    id: "ansiedad-anclaje",
    icon: "◉",
    title: "Anclaje sensorial 5-4-3-2-1",
    situation: "Ansiedad",
    target: "Pensamientos acelerados, preocupación intensa o sensación de estar sobrepasado.",
    duration: "2–5 min",
    summary: "Usa los sentidos para volver a prestar atención al entorno inmediato.",
    steps: [
      "Haz una pausa y apoya ambos pies en el suelo. No necesitas cerrar los ojos.",
      "Nombra 5 cosas que puedas ver. Observa su forma, color o ubicación.",
      "Identifica 4 cosas que puedas sentir con el tacto: el apoyo de la silla, tus pies o la textura de tu ropa.",
      "Reconoce 3 sonidos que puedas escuchar, cercanos o lejanos.",
      "Identifica 2 olores. Si no percibes olores, nombra dos aromas familiares.",
      "Reconoce 1 sabor presente o uno que recuerdes. Termina mirando alrededor y notando dónde estás."
    ],
    guideSteps: [
      { title: "Prepara tu atención", instruction: "Haz una pausa y apoya ambos pies en el suelo. Mantén los ojos abiertos si eso te resulta más cómodo. No necesitas cambiar tu respiración.", action: "Nota el apoyo de tus pies y mira lentamente a tu alrededor." },
      { title: "Encuentra 5 cosas que puedas ver", instruction: "Mira alrededor y nombra cinco elementos. Fíjate en sus colores, formas, tamaños o ubicación.", input: { label: "Opcional: escribe lo que estás viendo", placeholder: "Por ejemplo: una ventana, una mesa, una planta…", rows: 3 } },
      { title: "Reconoce 4 cosas que puedas sentir", instruction: "Dirige la atención al tacto: el contacto de tus pies con el suelo, la espalda con la silla o la textura de tu ropa.", input: { label: "Opcional: ¿qué sensaciones táctiles notas?", placeholder: "Por ejemplo: los pies apoyados, la tela de la ropa…", rows: 3 } },
      { title: "Escucha 3 sonidos", instruction: "Identifica tres sonidos. Pueden ser cercanos o lejanos; no necesitas buscarlos ni moverte.", input: { label: "Opcional: anota los sonidos", placeholder: "Por ejemplo: ventilador, voces, tráfico…", rows: 2 } },
      { title: "Identifica 2 olores", instruction: "Reconoce dos olores presentes. Si no percibes ninguno, puedes recordar dos aromas familiares. No inhales profundamente para encontrarlos.", input: { label: "Opcional: ¿qué olores reconoces o recuerdas?", placeholder: "Puedes dejar este espacio vacío.", rows: 2 } },
      { title: "Reconoce 1 sabor y vuelve al presente", instruction: "Nota un sabor que esté presente o recuerda uno familiar. Luego mira alrededor y reconoce el lugar y el momento en que estás.", action: "Para terminar, di mentalmente: «Estoy aquí, en este momento». No importa si no completaste todos los sentidos." }
    ],
    rationale: "Se seleccionó porque es una pauta concreta, fácil de recordar y realizable en distintos lugares. Un material clínico del NHS describe el anclaje 5-4-3-2-1 para momentos de preocupación o ansiedad y señala que, si resulta difícil completar todos los sentidos, se puede simplificar.",
    mechanism: "La atención pasa de quedar atrapada únicamente en preocupaciones o sensaciones internas a observar datos concretos del entorno. Eso puede ayudar a interrumpir momentáneamente el ciclo de preocupación y recuperar orientación en el presente. No elimina la causa de la ansiedad ni funciona igual para todas las personas.",
    sources: [
      { label: "Kent Community Health NHS Foundation Trust — Panic attacks y ejercicios de grounding", url: "https://www.kentcht.nhs.uk/leaflet/panic-attacks/" },
      { label: "South Tees Hospitals NHS Foundation Trust — Brief techniques to manage anxiety", url: "https://www.southtees.nhs.uk/resources/brief-techniques-to-manage-anxiety/" }
    ]
  },
  {
    id: "angustia-hacer-espacio",
    icon: "◇",
    title: "Hacer espacio a la emoción",
    situation: "Angustia",
    target: "Tristeza intensa, nudo en el pecho, agobio emocional o sensación de no poder ordenar lo que sientes.",
    duration: "2–4 min",
    summary: "Reconoce la emoción sin pelear con ella y recupera contacto con el momento presente.",
    steps: [
      "Detente un momento y, si es posible, adopta una postura estable. Apoya los pies y nota el contacto con el suelo.",
      "Ponle un nombre sencillo a lo que ocurre: «Estoy notando angustia», «Estoy sintiendo tristeza» o «Hay preocupación aquí».",
      "Observa dónde se siente en el cuerpo. Describe la sensación con palabras neutrales: presión, calor, nudo o tensión. No necesitas cambiarla.",
      "Permite que la sensación esté presente durante unos instantes, sin obligarte a que desaparezca. Respira naturalmente; no retengas el aire.",
      "Amplía la atención: mira el lugar donde estás y elige una acción pequeña y cuidadosa para los próximos minutos, como beber agua, sentarte o salir a un espacio tranquilo."
    ],
    guideSteps: [
      { title: "Encuentra una postura estable", instruction: "Detente un momento. Si puedes, apoya ambos pies en el suelo y nota el contacto con la silla o con una superficie firme.", action: "No tienes que cerrar los ojos ni respirar de una forma especial." },
      { title: "Ponle un nombre a lo que sientes", instruction: "Elige palabras sencillas y sin juzgarte. Por ejemplo: «Estoy notando angustia», «Estoy sintiendo tristeza» o «Hay preocupación aquí».", input: { label: "Opcional: completa la frase «Ahora estoy sintiendo…»", placeholder: "Escribe una palabra o frase breve. No necesitas explicar todo.", rows: 2 } },
      { title: "Observa la sensación en el cuerpo", instruction: "Nota si aparece en el pecho, garganta, estómago, hombros u otra zona. Descríbela con palabras neutrales: presión, calor, nudo o tensión. No intentes cambiarla.", input: { label: "Opcional: ¿dónde la notas y cómo se siente?", placeholder: "Por ejemplo: tensión en los hombros, nudo en el estómago…", rows: 2 } },
      { title: "Dale espacio sin forzar", instruction: "Durante unos instantes, permite que la emoción esté presente. No tienes que hacer que desaparezca. Respira con naturalidad y no retengas el aire.", action: "Si observar la sensación aumenta el malestar, deja este paso y vuelve a mirar el entorno o a sentir los pies en el suelo." },
      { title: "Vuelve al presente y elige un cuidado pequeño", instruction: "Mira el lugar donde estás. Elige una acción sencilla y cuidadosa para los próximos minutos; no necesitas resolver todo ahora.", input: { label: "Mi siguiente acción pequeña será…", placeholder: "Por ejemplo: beber agua, sentarme en un lugar tranquilo, estirarme suavemente…", rows: 2 } }
    ],
    rationale: "Se seleccionó como adaptación breve de dos habilidades de la guía de la OMS «En tiempos de estrés, haz lo que importa»: grounding (volver al entorno y al cuerpo) y making room (hacer espacio a pensamientos y emociones difíciles). La guía está diseñada para enseñar habilidades prácticas de manejo del estrés que pueden practicarse de forma autónoma.",
    mechanism: "Nombrar la emoción y observarla como una experiencia que está ocurriendo —en vez de tratarla como una orden o luchar para borrarla— puede crear una pequeña distancia respecto de la reacción automática. Volver a sentir los pies y observar el entorno ayuda a orientarse en el presente. La meta no es eliminar la angustia, sino atravesar el momento con algo más de espacio para elegir el siguiente paso.",
    sources: [
      { label: "Organización Mundial de la Salud — En tiempos de estrés, haz lo que importa (guía ilustrada en español)", url: "https://www.who.int/publications/i/item/9789240003910" },
      { label: "OMS — Doing What Matters in Times of Stress: Grounding y Making Room", url: "https://www.who.int/publications/i/item/9789240003927" }
    ]
  },
  {
    id: "sobrecarga-plan",
    icon: "▤",
    title: "Descarga mental y siguiente paso",
    situation: "Sobrecarga académica",
    target: "Demasiadas tareas pendientes, dificultad para empezar o sensación de que todo es urgente.",
    duration: "5–10 min",
    summary: "Saca los pendientes de la cabeza, ordénalos y convierte uno en una acción concreta.",
    steps: [
      "Durante 2 minutos, escribe todas las tareas académicas que tienes en mente. No las ordenes todavía.",
      "Anota junto a cada una la fecha límite y, si corresponde, cuánto trabajo falta. Evita estimaciones perfectas: basta una aproximación.",
      "Marca la tarea con la fecha más cercana o con la consecuencia más importante. Elige una prioridad para este bloque, no toda tu semana.",
      "Divide esa tarea en acciones pequeñas y observables. Por ejemplo: abrir la pauta, reunir dos fuentes, crear el esquema o resolver el primer ejercicio.",
      "Elige la primera acción que puedas empezar ahora y trabaja en ella durante 15 minutos. Después haz una pausa breve y decide el siguiente paso."
    ],
    guideSteps: [
      { title: "Vacía tu mente en una lista", instruction: "Durante unos minutos, escribe todos los pendientes académicos que tienes en mente. No los ordenes, filtres ni intentes resolverlos todavía.", input: { label: "Mis tareas pendientes", placeholder: "Una tarea por línea…", rows: 5 } },
      { title: "Anota fechas y cuánto falta", instruction: "Junto a cada tarea, agrega su fecha límite y una estimación sencilla del trabajo pendiente. No busques una planificación perfecta.", input: { label: "Fechas límite y trabajo pendiente", placeholder: "Informe — viernes — falta redactar resultados…\nPrueba — lunes — repasar dos unidades…", rows: 5 } },
      { title: "Elige una prioridad para este bloque", instruction: "Marca la tarea con la fecha más cercana o con la consecuencia más importante. Elige solo una prioridad para este momento, no para toda la semana.", input: { label: "Mi prioridad ahora es…", placeholder: "Escribe una sola tarea.", rows: 2 } },
      { title: "Divide la tarea en acciones pequeñas", instruction: "Convierte la tarea elegida en acciones que puedas observar y completar. Evita objetivos vagos como «estudiar todo».", input: { label: "Primeras acciones concretas", placeholder: "1. Abrir la pauta.\n2. Reunir dos fuentes.\n3. Escribir el esquema…", rows: 4 } },
      { title: "Define cómo empezar durante 15 minutos", instruction: "Elige la primera acción y trabaja solo en ella durante 15 minutos. Al terminar, haz una pausa breve y decide el siguiente paso. Si no puedes comenzar ahora, deja definido cuándo lo harás.", input: { label: "Mi primer paso de 15 minutos será…", placeholder: "Por ejemplo: abrir el documento y escribir el título y tres ideas…", rows: 3 }, action: "No necesitas terminar la tarea en 15 minutos. El objetivo es comenzar con una acción manejable." }
    ],
    rationale: "Se seleccionó porque aborda un problema frecuente de la vida estudiantil: los trabajos grandes y simultáneos pueden sentirse difíciles de iniciar. Los servicios de apoyo académico de Monash University recomiendan dividir tareas complejas, priorizar y planificar; la University of Iowa propone reducir la tarea a pasos muy pequeños para facilitar el inicio.",
    mechanism: "Escribir los pendientes reduce la necesidad de mantenerlos todos activos en la memoria. Priorizar limita la cantidad de decisiones inmediatas y dividir el trabajo transforma una meta vaga («estudiar todo») en una conducta visible («abrir la pauta y resolver el primer ejercicio»). No reduce por sí sola la carga real, pero ayuda a organizarla y empezar por una parte manejable.",
    sources: [
      { label: "Monash University — Break down and track your tasks", url: "https://www.monash.edu/student-academic-success/goal-setting-and-time-management/manage-complex-tasks" },
      { label: "University of Iowa, University Counseling Service — Procrastination Self-help Workshop", url: "https://counseling.uiowa.edu/procrastination-self-help-workshop" },
      { label: "NHS — Stress: split up big tasks", url: "https://www.nhs.uk/every-mind-matters/mental-health-issues/stress/" }
    ]
  }
];
