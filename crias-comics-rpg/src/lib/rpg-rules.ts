import type {
  HeroAttributeKey,
  HeroClassKey,
  TrainingLevelKey,
} from "@/types/rpg";

// ============================================================================
// CLASSES OFICIAIS (CRIAS COMICS RPG)
// ============================================================================
export const HERO_CLASS_OPTIONS: { value: HeroClassKey; label: string }[] = [
  { value: "SENTINELA", label: "Sentinela" },
  { value: "ESTRATEGISTA", label: "Estrategista" },
  { value: "EXTRAORDINARIO", label: "Extraordinário" },
];

export const HERO_CLASS_LABELS: Record<HeroClassKey, string> = {
  SENTINELA: "Sentinela",
  ESTRATEGISTA: "Estrategista",
  EXTRAORDINARIO: "Extraordinário",
};

// ============================================================================
// ATRIBUTOS DE HERÓI (6 ATRIBUTOS — GRADE 2x3)
// Descrições exatas conforme especificação oficial
// ============================================================================
export type AttributeFieldName =
  | "forca"
  | "velocidade"
  | "mente"
  | "poder"
  | "vigor"
  | "carisma";

export interface HeroAttributeMeta {
  code: HeroAttributeKey;
  label: string;
  field: AttributeFieldName;
  description: string;
}

export const HERO_ATTRIBUTES_ORDER: HeroAttributeKey[] = [
  "FOR",
  "VEL",
  "MEN",
  "POD",
  "VIG",
  "CAR",
];

export const HERO_ATTRIBUTE_META: Record<HeroAttributeKey, HeroAttributeMeta> =
  {
    FOR: {
      code: "FOR",
      label: "Força",
      field: "forca",
      description:
        "Capacidade física do herói, incluindo força muscular, impacto dos golpes e capacidade de levantar, empurrar ou destruir objetos.",
    },
    VEL: {
      code: "VEL",
      label: "Velocidade",
      field: "velocidade",
      description:
        "Rapidez, agilidade, coordenação e capacidade de reação, incluindo deslocamento e reflexos.",
    },
    MEN: {
      code: "MEN",
      label: "Mente",
      field: "mente",
      description:
        "Inteligência, raciocínio lógico, conhecimento, memória e capacidade de análise e estratégia.",
    },
    POD: {
      code: "POD",
      label: "Poder",
      field: "poder",
      description:
        "Domínio e potência das capacidades extraordinárias do herói, determinando sua eficiência na utilização de superpoderes.",
    },
    VIG: {
      code: "VIG",
      label: "Vigor",
      field: "vigor",
      description:
        "Resistência física e vitalidade, incluindo capacidade de suportar ferimentos, fadiga e condições extremas.",
    },
    CAR: {
      code: "CAR",
      label: "Carisma",
      field: "carisma",
      description:
        "Presença e influência social, incluindo capacidade de convencer, intimidar, liderar e inspirar outras pessoas.",
    },
  };

// ============================================================================
// FÓRMULAS EXATAS DE DEFESA, INICIATIVA E FAMA
// ============================================================================
export function calculateBaseDefense(velocidade: number): number {
  return 20 + velocidade;
}

export function calculateFinalDefense(
  velocidade: number,
  defenseBonus: number
): number {
  return 20 + velocidade + defenseBonus;
}

export function calculateInitiative(velocidade: number): number {
  return velocidade;
}

export interface FameCategoryInfo {
  label: string;
  range: string;
  penalty: string;
  isNegative: boolean;
  badgeClass: string;
}

export function getFameCategory(fameLevel: number): FameCategoryInfo {
  const clamped = Math.max(-10, Math.min(10, Math.trunc(fameLevel)));

  if (clamped <= -9) {
    return {
      label: "Inimigo Público",
      range: "-10 a -9",
      penalty: "-2d8",
      isNegative: true,
      badgeClass: "bg-[#111111] text-comic-red border-comic-red",
    };
  }
  if (clamped <= -7) {
    return {
      label: "Infame",
      range: "-8 a -7",
      penalty: "-2d6",
      isNegative: true,
      badgeClass: "bg-[#7F1D1D] text-white",
    };
  }
  if (clamped <= -5) {
    return {
      label: "Odiado",
      range: "-6 a -5",
      penalty: "-1d8",
      isNegative: true,
      badgeClass: "bg-comic-red text-white",
    };
  }
  if (clamped <= -3) {
    return {
      label: "Desacreditado",
      range: "-4 a -3",
      penalty: "-1d6",
      isNegative: true,
      badgeClass: "bg-[#E26D5A] text-comic-ink",
    };
  }
  if (clamped <= -1) {
    return {
      label: "Malvisto",
      range: "-2 a -1",
      penalty: "-1d4",
      isNegative: true,
      badgeClass: "bg-[#F3C6B6] text-comic-ink",
    };
  }
  if (clamped <= 1) {
    return {
      label: "Vigilante",
      range: "0 a 1",
      penalty: "Nenhuma",
      isNegative: false,
      badgeClass: "bg-comic-paper-alt text-comic-ink",
    };
  }
  if (clamped <= 3) {
    return {
      label: "Promessa",
      range: "2 a 3",
      penalty: "Nenhuma",
      isNegative: false,
      badgeClass: "bg-[#D9EDD8] text-[#14532D]",
    };
  }
  if (clamped <= 5) {
    return {
      label: "Notório",
      range: "4 a 5",
      penalty: "Nenhuma",
      isNegative: false,
      badgeClass: "bg-[#D9E7F4] text-[#1B3A57]",
    };
  }
  if (clamped <= 7) {
    return {
      label: "Celebridade",
      range: "6 a 7",
      penalty: "Nenhuma",
      isNegative: false,
      badgeClass: "bg-comic-blue text-white",
    };
  }
  if (clamped <= 9) {
    return {
      label: "Imortal",
      range: "8 a 9",
      penalty: "Nenhuma",
      isNegative: false,
      badgeClass: "bg-comic-red text-white",
    };
  }
  return {
    label: "Lenda Viva",
    range: "10",
    penalty: "Nenhuma",
    isNegative: false,
    badgeClass: "bg-comic-yellow text-comic-ink",
  };
}

// Texto exato do tutorial de Pontos de Heroísmo
export const HEROISM_TUTORIAL_TITLE = "Pontos de Heroísmo";
export const HEROISM_TUTORIAL_TEXT =
  "Cada ponto de Heroísmo gasto adiciona +1d10 a uma rolagem de teste. Os pontos podem ser recuperados após um descanso longo ou quando o Mestre decidir.";

// ============================================================================
// TREINAMENTO & CÁLCULO EXATO DE PERÍCIAS
// Destreinado = 0 | Treinado = Atributo | Expert = Atributo + 3 | Veterano = Atributo + 5
// Total = Valor do Treinamento + Bônus
// ============================================================================
export const TRAINING_LEVEL_OPTIONS: {
  value: TrainingLevelKey;
  label: string;
}[] = [
  { value: "DESTREINADO", label: "Destreinado" },
  { value: "TREINADO", label: "Treinado" },
  { value: "EXPERT", label: "Expert" },
  { value: "VETERANO", label: "Veterano" },
];

export function calculateSkillTrainingValue(
  training: TrainingLevelKey,
  attributeValue: number
): number {
  switch (training) {
    case "DESTREINADO":
      return 0;
    case "TREINADO":
      return attributeValue;
    case "EXPERT":
      return attributeValue + 3;
    case "VETERANO":
      return attributeValue + 5;
  }
}

export function calculateSkillTotal(
  training: TrainingLevelKey,
  attributeValue: number,
  bonus: number
): number {
  return calculateSkillTrainingValue(training, attributeValue) + bonus;
}

// ============================================================================
// CATÁLOGO OFICIAL DAS 22 PERÍCIAS E SEUS ATRIBUTOS VINCULADOS
// ============================================================================
export interface SkillCatalogEntry {
  name: string;
  attribute: HeroAttributeKey;
  explanation: string;
  examples: string[];
}

export const OFFICIAL_SKILLS: SkillCatalogEntry[] = [
  {
    name: "Acrobacia",
    attribute: "VEL",
    explanation:
      "Mede o equilíbrio corporal, a flexibilidade e a capacidade de realizar manobras aéreas, saltos precisos e amortecer quedas.",
    examples: [
      "Saltar entre telhados de arranha-céus durante uma perseguição.",
      "Executar uma cambalhota para escapar de um agarrão ou amortecer uma queda.",
      "Manter o equilíbrio sobre cabos de energia ou superfícies escorregadias.",
    ],
  },
  {
    name: "Atletismo",
    attribute: "FOR",
    explanation:
      "Representa o condicionamento físico bruto aplicado a escaladas, natação, corridas de esforço intenso, arremessos e deslocamento de cargas pesadas.",
    examples: [
      "Arrombar uma porta metálica reforçada ou erguer um veículo tombado.",
      "Escalar a fachada de um prédio sem auxílio de equipamentos especiais.",
      "Nadar contra uma correnteza violenta carregando um civil ferido.",
    ],
  },
  {
    name: "Briga",
    attribute: "FOR",
    explanation:
      "Abrange técnicas de combate corpo a corpo, golpes desarmados, imobilizações e o uso de armas de impacto ou combate próximo.",
    examples: [
      "Desferir um soco certeiro contra um vilão blindado em combate direto.",
      "Imobilizar um criminoso armado antes que ele aperte um detonador.",
      "Desarmar um adversário utilizando golpes marciais.",
    ],
  },
  {
    name: "Ciências",
    attribute: "MEN",
    explanation:
      "Conhecimento teórico e prático em física, química, biologia, genética, astrofísica e fenômenos científicos extraordinários.",
    examples: [
      "Analisar uma amostra de soro mutagênico encontrado em um laboratório secreto.",
      "Identificar a composição de um meteoro radioativo que altera superpoderes.",
      "Estimar o raio de explosão de um reator instável.",
    ],
  },
  {
    name: "Crime",
    attribute: "VEL",
    explanation:
      "Familiaridade com práticas clandestinas, arrombamento de fechaduras, furto silencioso, desativação de alarmes físicos e leitura do submundo.",
    examples: [
      "Abrir uma fechadura eletrônica ou mecânica sem deixar sinais de invasão.",
      "Bater a carteira de um informante para recuperar um cartão de acesso.",
      "Reconhecer códigos e territórios de facções criminosas da cidade.",
    ],
  },
  {
    name: "Discurso",
    attribute: "CAR",
    explanation:
      "Capacidade de persuadir, negociar, acalmar multidões, inspirar aliados e conduzir declarações públicas com clareza e carisma.",
    examples: [
      "Convencer uma multidão em pânico a evacuar a praça com segurança.",
      "Negociar a rendição de um sequestrador antes que o combate comece.",
      "Conceder uma coletiva de imprensa que melhora a imagem da equipe.",
    ],
  },
  {
    name: "Enganação",
    attribute: "CAR",
    explanation:
      "Habilidade de blefar, disfarçar intenções reais, sustentar identidades falsas e desviar suspeitas por meio de atuações convincentes.",
    examples: [
      "Infiltrar-se em um baile de gala usando um disfarce e credenciais falsas.",
      "Fingir ter perdido os poderes para atrair um vilão a uma armadilha.",
      "Ocultar sua identidade secreta sob interrogatório de um repórter insistente.",
    ],
  },
  {
    name: "Esquiva",
    attribute: "VEL",
    explanation:
      "Reflexos defensivos usados para desviar de ataques, explosões, disparos de energia e armadilhas de área no último instante.",
    examples: [
      "Desviar de uma rajada de laser disparada por um drone de segurança.",
      "Saltar para fora da zona de impacto de um carro arremessado.",
      "Esquivar de golpes rápidos em um corredor estreito.",
    ],
  },
  {
    name: "Fortitude",
    attribute: "VIG",
    explanation:
      "Resiliência orgânica contra venenos, gases tóxicos, radiação, temperaturas extremas, exaustão prolongada e efeitos que agridem o corpo.",
    examples: [
      "Resistir a um gás sonífero liberado dentro de um cofre fechado.",
      "Continuar lutando mesmo sob frio glacial ou calor extremo.",
      "Suportar o impacto de uma onda de choque sem perder a consciência.",
    ],
  },
  {
    name: "Furtividade",
    attribute: "VEL",
    explanation:
      "Capacidade de mover-se silenciosamente, esconder-se nas sombras, evitar câmeras e passar despercebido por sentinelas.",
    examples: [
      "Aproximar-se pelas vigas superiores de um galpão sem alertar os capangas.",
      "Acompanhar um suspeito pelas ruas movimentadas sem ser notado.",
      "Ocultar-se rapidamente durante uma varredura de holofotes.",
    ],
  },
  {
    name: "Heroísmo",
    attribute: "POD",
    explanation:
      "Expressão direta do espírito heroico e do domínio extraordinário para realizar feitos épicos, canalizar poderes sob pressão e resistir ao impossível.",
    examples: [
      "Canalizar energia extraordinária além do normal para conter um portal dimensional.",
      "Sustentar uma estrutura prestes a desabar usando o auge do seu poder.",
      "Superar um bloqueio energético imposto por um dispositivo anti-heróis.",
    ],
  },
  {
    name: "Intimidação",
    attribute: "CAR",
    explanation:
      "Uso de presença imponente, postura ameaçadora ou reputação para coagir adversários, obter informações sob pressão ou quebrar a moral inimiga.",
    examples: [
      "Interrogar um capanga no topo de um prédio para descobrir o esconderijo do chefe.",
      "Fazer um grupo de assaltantes recuar apenas ao surgir nas sombras.",
      "Pressionar um executivo corrupto a entregar provas incriminadoras.",
    ],
  },
  {
    name: "Intuição",
    attribute: "MEN",
    explanation:
      "Sensibilidade para ler linguagem corporal, detectar mentiras, pressentir emboscadas e compreender motivações ocultas.",
    examples: [
      "Perceber que uma testemunha está escondendo um detalhe crucial por medo.",
      "Sentir que uma proposta de trégua de um vilão é na verdade uma armadilha.",
      "Avaliar o estado emocional de um aliado abalado antes de uma missão.",
    ],
  },
  {
    name: "Investigação",
    attribute: "MEN",
    explanation:
      "Análise metódica de cenas de crime, cruzamento de pistas, reconstrução de eventos e pesquisa detalhada para desvendar mistérios.",
    examples: [
      "Examinar marcas de queimadura em um banco para identificar o poder utilizado.",
      "Cruzar registros financeiros e mapas para localizar a base secreta de um sindicato.",
      "Reconstruir a rota de fuga de um vilão a partir de resíduos encontrados no local.",
    ],
  },
  {
    name: "Maquinário",
    attribute: "VEL",
    explanation:
      "Pilotagem e operação ágil de veículos terrestres, aéreos ou aquáticos, além do manuseio preciso de maquinário pesado e controles mecânicos.",
    examples: [
      "Pilotar um jato tático em alta velocidade entre prédios sob fogo antiaéreo.",
      "Realizar manobras evasivas com uma motocicleta blindada no trânsito intenso.",
      "Assumir o controle de um guindaste ou trem desgovernado para evitar um desastre.",
    ],
  },
  {
    name: "Medicina",
    attribute: "MEN",
    explanation:
      "Primeiros socorros, diagnóstico clínico, tratamento de ferimentos graves, estabilização de vítimas e conhecimento de anatomia e fármacos.",
    examples: [
      "Estabilizar um civil gravemente ferido nos escombros de uma batalha.",
      "Identificar os sintomas de um veneno desconhecido e improvisar um antídoto.",
      "Realizar uma avaliação forense inicial em uma vítima.",
    ],
  },
  {
    name: "Mira",
    attribute: "POD",
    explanation:
      "Precisão para atingir alvos à distância com disparos de energia, projéteis, equipamentos arremessados ou ataques direcionados de superpoderes.",
    examples: [
      "Disparar um feixe concussivo para destruir o controle remoto na mão de um vilão.",
      "Acertar um drone em movimento rápido a longa distância.",
      "Arremessar um disco tático com ricochete preciso para neutralizar dois alvos.",
    ],
  },
  {
    name: "Notícias",
    attribute: "MEN",
    explanation:
      "Conhecimento atualizado sobre acontecimentos da cidade, mídia, figuras públicas, política, celebridades, heróis famosos e rumores urbanos.",
    examples: [
      "Lembrar o histórico público e as fraquezas conhecidas de um supervilão famoso.",
      "Identificar rapidamente um político, empresário ou jornalista influente.",
      "Saber quais regiões da cidade têm registrado ocorrências estranhas recentemente.",
    ],
  },
  {
    name: "Ofício",
    attribute: "MEN",
    explanation:
      "Criação, manutenção, reparo e adaptação de equipamentos físicos, trajes táticos, dispositivos mecânicos e ferramentas artesanais.",
    examples: [
      "Reparar uma armadura danificada entre uma patrulha e outra.",
      "Construir um gancho improvisado ou modificar um traje para resistir a descargas.",
      "Avaliar a qualidade estrutural de uma liga metálica especial.",
    ],
  },
  {
    name: "Percepção",
    attribute: "MEN",
    explanation:
      "Atenção ativa aos sentidos — visão, audição e olfato — para notar perigos ocultos, detalhes sutis no ambiente e movimentos suspeitos.",
    examples: [
      "Avistar um atirador posicionado em um terraço distante antes do disparo.",
      "Ouvir o tique-taque discreto de um explosivo escondido sob uma bancada.",
      "Detectar a silhueta distorcida de um inimigo usando camuflagem óptica.",
    ],
  },
  {
    name: "Tecnologia",
    attribute: "MEN",
    explanation:
      "Domínio de computadores, invasão de sistemas, segurança digital, eletrônica avançada, inteligência artificial e engenharia cibernética.",
    examples: [
      "Invadir o servidor de uma corporação para baixar plantas de uma instalação secreta.",
      "Desativar remotamente uma rede de câmeras e torres automatizadas.",
      "Decodificar um transmissor criptografado apreendido com um mercenário.",
    ],
  },
  {
    name: "Vontade",
    attribute: "POD",
    explanation:
      "Força mental e controle emocional para resistir a ataques psíquicos, ilusões, controle mental, medo sobrenatural e manter o foco absoluto.",
    examples: [
      "Resistir à tentativa de um telepata de invadir suas memórias.",
      "Romper uma ilusão aterrorizante que tenta paralisar a equipe.",
      "Manter a concentração e a calma sob intensa pressão psicológica.",
    ],
  },
];

export const SKILL_CATALOG_MAP = new Map(
  OFFICIAL_SKILLS.map((skill, idx) => [skill.name, { ...skill, index: idx }])
);
