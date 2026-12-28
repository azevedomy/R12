(function () {
  const STD_PROG = [
    "2x10a15", "2x8a12", "2x5a9", "2x3a7", "3x3a7", "3x3a7",
    "2x8a12", "2x8a12", "3x3a7", "2x5a9", "4x3a7", "2x5a9"
  ];
  const EXT_PROG = [
    "2x20", "2x25", "2x30", "2x30", "3x20", "3x20",
    "2x25", "2x40", "2x20", "2x20", "2x40", "3x40"
  ];
  const FROG_PROG = [
    "1x30", "2x30", "2x50", "2x50", "3x30", "3x50",
    "2x50", "2x30", "2x30", "2x50", "4x30", "2x50"
  ];
  const WALK_INCLINE_PROG = Array(12).fill("1x40 min");
  const RUN_FINISHER_PROG = Array(12).fill("1x30–40 min");

  const FINISHER_LEGS = {
    name: "Cardio Final — Caminhada na Esteira Inclinada (12%)",
    prog: WALK_INCLINE_PROG,
    rest: 0,
    isCardio: true,
    cardioType: "incline",
    instructions: "40 min de caminhada contínua com elevação de 12%. Velocidade máxima de 4 km/h — sem corrida."
  };

  const FINISHER_ARMS = {
    name: "Cardio Final — Corrida (30 a 40 min)",
    prog: RUN_FINISHER_PROG,
    rest: 0,
    isCardio: true,
    cardioType: "run",
    instructions: "Encerramento com corrida contínua de 30 a 40 minutos conforme a disposição e o ritmo do dia."
  };

  window.WORKOUTS = [
    {
      id: "A",
      title: "Treino A — Quadríceps & Panturrilha",
      focus: "Inferiores A • Barra + 12%",
      groupTag: "Pernas",
      exercises: [
        { name: "Abertura c/ Barra — Agachamento Frontal / Livre com Barra", prog: STD_PROG, rest: 90, instructions: "Início do treino de perna com barra. Coluna neutra, joelhos acompanhando a ponta dos pés. Descanso: 90s–300s." },
        { name: "Goblet Squat", prog: STD_PROG, rest: 90, instructions: "Original da ficha. Halter junto ao peito, desça com controle e suba forte. Descanso: 90s–300s." },
        { name: "Cadeira Extensora c/ Rest Pause (Estação 300M)", prog: EXT_PROG, rest: 90, instructions: "Rest Pause: faça o máximo de reps, descanse 10s e siga até completar a meta. Atenção ao limite de placas/curso da 300M." },
        { name: "Passada / Afundo com Halteres", prog: STD_PROG, rest: 90, instructions: "Original da ficha. Empurre pelo calcanhar da perna da frente mantendo o tronco firme. Descanso: 90s–300s." },
        { name: "Gêmeos Leg Press → Panturrilha em pé c/ halter no degrau", prog: STD_PROG, rest: 90, instructions: "Substitui gêmeos no leg press. Amplitude total, pausa embaixo e em cima. Descanso: 90s–300s." },
        FINISHER_LEGS
      ]
    },
    {
      id: "B",
      title: "Treino B — Peito, Ombros & Tríceps",
      focus: "Empurrar • Barra + Corrida",
      groupTag: "Peito/Ombros/Tríceps",
      exercises: [
        { name: "Supino Reto / Inclinado com Barra (ou Crucifixo halteres/300M)", prog: STD_PROG, rest: 90, instructions: "Barra incluída no bloco de empurrar. Escápulas firmes e descida controlada. Descanso: 90s–300s." },
        { name: "Militar Press com Barra em pé → Desenvolvimento c/ halteres", prog: STD_PROG, rest: 90, instructions: "Em pé ou sentado (sentado reduz exigência lombar). Descanso: 90s–300s." },
        { name: "Elevação Lateral 45° (halteres ou polia baixa 300M)", prog: STD_PROG, rest: 90, instructions: "Elevação controlada até a altura dos ombros, sem impulso. Descanso: 90s–300s." },
        { name: "Tríceps Coice Cross Unilateral (polia baixa 300M)", prog: STD_PROG, rest: 90, instructions: "Original adaptado para polia baixa da 300M (ou halter). Pico de contração na extensão. Descanso: 90s–300s." },
        { name: "Tríceps Testa com Barra (W/reta) → Francês c/ halteres", prog: STD_PROG, rest: 90, instructions: "Cotovelos apontados para cima, controlando a descida e protegendo os punhos. Descanso: 90s–300s." },
        { name: "Tríceps Corda (polia alta 300M)", prog: STD_PROG, rest: 90, instructions: "Original na polia alta da 300M. Afaste as pontas da corda no final da extensão. Descanso: 90s–300s." },
        FINISHER_ARMS
      ]
    },
    {
      id: "C",
      title: "Treino C — Posterior de Coxa & Glúteos",
      focus: "Inferiores B • Barra + 12%",
      groupTag: "Posterior/Glúteos",
      exercises: [
        { name: "Abertura c/ Barra — Stiff / RDL com Barra", prog: STD_PROG, rest: 90, instructions: "Início do treino com barra. Quadril para trás e barra rente às pernas com coluna neutra. Descanso: 90s–300s." },
        { name: "Flexão de Joelhos na Polia Baixa c/ Tornozeleira (300M)", prog: STD_PROG, rest: 90, instructions: "Flexão principal estável na estação 300M, alternando pernas com controle excêntrico. Descanso: 90s–300s." },
        { name: "Elevação Pélvica Unilateral", prog: STD_PROG, rest: 90, instructions: "Original no chão ou banco com halter. Contraia o glúteo no topo. Descanso: 90s–300s." },
        { name: "Flexão de Joelhos c/ Halter entre os Pés (opcional de volume)", prog: STD_PROG, rest: 90, instructions: "Use como complemento controlado ou ajuste fino do volume semanal. Descanso: 90s–300s." },
        FINISHER_LEGS
      ]
    },
    {
      id: "D",
      title: "Treino D — Costas & Bíceps",
      focus: "Puxar • Barra + Corrida",
      groupTag: "Costas/Bíceps",
      exercises: [
        { name: "Remada Curvada com Barra → Remada Triângulo (300M)", prog: STD_PROG, rest: 90, instructions: "Barra incluída no bloco de costas. Tronco estável e puxada aproximando as escápulas. Descanso: 90s–300s." },
        { name: "Puxada com triângulo (polia alta 300M ou barra fixa)", prog: STD_PROG, rest: 90, instructions: "Original na polia alta da 300M. Puxe até a parte superior do peito sem balançar. Descanso: 90s–300s." },
        { name: "Pullover (polia alta 300M ou halter)", prog: STD_PROG, rest: 90, instructions: "Braços quase estendidos, foque em empurrar pela dorsal. Descanso: 90s–300s." },
        { name: "Crucifixo Reverso Cross → Inclinado c/ halteres ou cabo 300M", prog: STD_PROG, rest: 90, instructions: "Foco em deltoide posterior e romboides. Descanso: 90s–300s." },
        { name: "Rosca Direta com Barra → Rosca Scott (300M)", prog: STD_PROG, rest: 90, instructions: "Barra incluída no bloco de bíceps (ou use o apoio Scott da 300M). Descanso: 90s–300s." },
        { name: "Rosca Corda Cross (polia baixa 300M)", prog: STD_PROG, rest: 90, instructions: "Original na polia baixa da 300M. Pegada neutra, cotovelos fixos. Descanso: 90s–300s." },
        FINISHER_ARMS
      ]
    },
    {
      id: "E",
      title: "Treino E — Glúteos & Posterior (Ênfase)",
      focus: "Glúteos • Barra + 12%",
      groupTag: "Glúteos",
      exercises: [
        { name: "Abertura c/ Barra — Levantamento Terra Sumô / Elevação c/ Barra", prog: STD_PROG, rest: 90, instructions: "Início do treino com barra. Pés afastados, joelhos alinhados e coluna neutra. Descanso: 90s–300s." },
        { name: "Frog Pumps c/ Rest Pause", prog: FROG_PROG, rest: 90, instructions: "Rest Pause de 10s até completar todas as repetições prescritas na semana." },
        { name: "Agachamento Sumô c/ Halter Pesado", prog: STD_PROG, rest: 90, instructions: "Complemento de glúteo e adutores com amplitude controlada. Descanso: 90s–300s." },
        { name: "Abdução de Quadril no Cross (polia baixa 300M)", prog: STD_PROG, rest: 90, instructions: "Com tornozeleira na perna externa (mais distante da polia). Controle o tronco. Descanso: 90s–300s." },
        { name: "Glúteo Coice Cross (polia baixa 300M)", prog: STD_PROG, rest: 90, instructions: "Com tornozeleira na polia baixa da 300M. Evite arquear a lombar. Descanso: 90s–300s." },
        { name: "Agachamento Búlgaro com Halteres", prog: STD_PROG, rest: 90, instructions: "Original da ficha. Tronco levemente inclinado para maior ênfase em glúteo. Descanso: 90s–300s." },
        FINISHER_LEGS
      ]
    }
  ];
})();
