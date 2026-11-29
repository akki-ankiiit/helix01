import type { BotAvatarGlasses, BotAvatarHat, BotAvatarType } from 'bot-avatars';
import type { OrbState } from '@/components/ai/HelixOrb';
import type { StageId } from '@/types';
import type { IntakeStep } from '@/store/project';

export type AgentId = 'conductor' | 'reader' | 'classifier' | 'site' | 'benchmark' | 'targets' | 'cost' | 'scholar' | 'weaver' | 'mixer' | 'lab' | 'analyst' | 'sentinel' | 'scribe';
export type AgentStatus = 'idle' | 'working' | 'waiting' | 'queued' | 'done' | 'failed' | 'paused' | 'low-confidence';
export type BotType = BotAvatarType;
/** kept for older call sites */
export type MascotForm = BotType;

export interface AgentAccessories {
  hat?: BotAvatarHat;
  glasses?: BotAvatarGlasses;
  headphones?: boolean;
  bowTie?: boolean;
}

export interface AgentDef {
  id: AgentId;
  name: string;
  /** full name, shown in the agent card */
  fullName: string;
  /** body colour of the mascot; also the agent's identity colour */
  color: string;
  /** periodic-table style two-letter symbol, used where a mascot would be too small */
  symbol: string;
  /** position in the crew, shown on the element tile */
  number: number;
  /** what they are known for, one line */
  known: string;
  /** one line shown in the UI */
  role: string;
  /** Non-scientist wording */
  plainRole: string;
  /** short title used in tags, e.g. "Reader" */
  title: string;
  type: BotType;
  face: 'eyes' | 'mouth';
  accessories?: AgentAccessories;
  /** tool names shown in the trace */
  tools: string[];
  defaultOrb: OrbState;
  orbs: OrbState[];
  /** first line it types when it joins a run */
  greeting: string;
  /** screens and stages it works on */
  worksOn: string[];
}

export const AGENTS: Record<AgentId, AgentDef> = {
  conductor: {
    id: 'conductor',
    name: 'Mendeleev',
    fullName: 'Dmitri Mendeleev',
    color: '#7357F6',
    symbol: 'Md',
    number: 1,
    known: 'The periodic table',
    title: 'Conductor',
    role: 'Orchestrator — plans the run, hands work to the crew, answers in Ask Helix',
    plainRole: 'Runs the team and answers your questions',
    type: 'hexagon',
    face: 'mouth',
    accessories: { headphones: true },
    tools: ['plan_run', 'handoff', 'answer'],
    defaultOrb: 'weaving',
    orbs: ['weaving', 'composing', 'listening'],
    greeting: 'On it. Pulling the crew together.',
    worksOn: ['Magic Start', 'Agent console', 'Ask Helix', 'Task queue'],
  },
  reader: {
    id: 'reader',
    name: 'Curie',
    fullName: 'Marie Curie',
    color: '#E2588F',
    symbol: 'Cm',
    number: 2,
    known: 'Radioactivity, two Nobel prizes',
    title: 'Reader',
    role: 'Reads links, TDS/MSDS PDFs and spreadsheets; extracts values',
    plainRole: 'Reads the links and data sheets you share',
    type: 'cat',
    face: 'eyes',
    accessories: { glasses: 'round' },
    tools: ['fetch_url', 'detect_doc_type', 'extract_tds', 'extract_table', 'map_columns'],
    defaultOrb: 'searching',
    orbs: ['searching'],
    greeting: "I'll read the link.",
    worksOn: ['Magic Start link / PDF', 'Benchmark upload & extraction review', 'Raw material Excel import', 'Literature — upload own source'],
  },
  classifier: {
    id: 'classifier',
    name: 'Pauling',
    fullName: 'Linus Pauling',
    color: '#3A8EE6',
    symbol: 'Pl',
    number: 3,
    known: 'The nature of the chemical bond',
    title: 'Classifier',
    role: 'Maps the need to group, category, sub-SKU, standard and property template',
    plainRole: 'Works out what kind of product you need',
    type: 'square',
    face: 'eyes',
    accessories: { bowTie: true },
    tools: ['classify_product', 'lookup_standard', 'load_template'],
    defaultOrb: 'connecting',
    orbs: ['connecting'],
    greeting: "I'll pick the category.",
    worksOn: ['Steps 1–2', 'Templates page'],
  },
  site: {
    id: 'site',
    name: 'Arrhenius',
    fullName: 'Svante Arrhenius',
    color: '#E9A82F',
    symbol: 'Ar',
    number: 4,
    known: 'Acids, bases and activation energy',
    title: 'Site agent',
    role: 'Turns site situations into use-case fields; asks the guided questions',
    plainRole: 'Asks about your site and how the product is used',
    type: 'pebble',
    face: 'mouth',
    accessories: { hat: 'beanie' },
    tools: ['infer_use_case', 'ask_guided_question', 'map_answer_to_fields'],
    defaultOrb: 'listening',
    orbs: ['listening', 'connecting'],
    greeting: "I'll work out the use case.",
    worksOn: ['Step 3 (leads in Non-scientist view)'],
  },
  benchmark: {
    id: 'benchmark',
    name: 'Lavoisier',
    fullName: 'Antoine Lavoisier',
    color: '#1FA37D',
    symbol: 'Lv',
    number: 5,
    known: 'Conservation of mass',
    title: 'Benchmarker',
    role: 'Finds and compares the closest benchmarks (up to 3)',
    plainRole: 'Finds a product to match or beat',
    type: 'triangle',
    face: 'eyes',
    tools: ['search_benchmarks', 'create_benchmark', 'compare_values'],
    defaultOrb: 'searching',
    orbs: ['searching', 'connecting'],
    greeting: "I'll find the closest benchmark.",
    worksOn: ['Benchmark step', 'Benchmark library', 'Analysis benchmark column'],
  },
  targets: {
    id: 'targets',
    name: 'Lewis',
    fullName: 'Gilbert N. Lewis',
    color: '#C9643E',
    symbol: 'Lw',
    number: 6,
    known: 'Electron-pair bonds',
    title: 'Target setter',
    role: 'Sets targets, operators, priorities and the top-3 ranking; checks against standards',
    plainRole: 'Decides how well the product must perform',
    type: 'star',
    face: 'eyes',
    tools: ['draft_targets', 'compare_to_standard', 'rank_priorities'],
    defaultOrb: 'solving',
    orbs: ['solving'],
    greeting: "I'll set the targets.",
    worksOn: ['Targets step', 'Target below standard validation'],
  },
  cost: {
    id: 'cost',
    name: 'Bosch',
    fullName: 'Carl Bosch',
    color: '#6E7F93',
    symbol: 'Bo',
    number: 7,
    known: 'Ammonia at industrial scale',
    title: 'Cost agent',
    role: 'Cost ceiling, raw-material limits, cost per kg, constraint checks',
    plainRole: 'Keeps an eye on price and budget',
    type: 'pill',
    face: 'eyes',
    accessories: { glasses: 'square' },
    tools: ['estimate_cost', 'check_ceiling', 'check_material_limits'],
    defaultOrb: 'solving',
    orbs: ['solving'],
    greeting: "I'll set the cost limits.",
    worksOn: ['Constraints step', 'Trials footer rows', 'Raw material master'],
  },
  scholar: {
    id: 'scholar',
    name: 'Boyle',
    fullName: 'Robert Boyle',
    color: '#B556D6',
    symbol: 'By',
    number: 8,
    known: 'The Sceptical Chymist',
    title: 'Scholar',
    role: 'Literature review: Analyse, Identify, Strategy, Search, Cluster, Extract',
    plainRole: 'Reads research papers and patents',
    type: 'ghost',
    face: 'eyes',
    accessories: { glasses: 'round' },
    tools: ['analyse_brief', 'identify_concepts', 'build_strategy', 'search_literature', 'cluster_sources', 'extract_findings'],
    defaultOrb: 'searching',
    orbs: ['searching', 'connecting'],
    greeting: "I'll search the literature.",
    worksOn: ['Literature stage', 'Processing showcase (left)'],
  },
  weaver: {
    id: 'weaver',
    name: 'Woodward',
    fullName: 'Robert Burns Woodward',
    color: '#4DAA4F',
    symbol: 'Wo',
    number: 9,
    known: 'Total synthesis',
    title: 'Pathway designer',
    role: 'Synthesises pathways, scores them, makes variants',
    plainRole: 'Designs possible recipes to try',
    type: 'flower',
    face: 'eyes',
    tools: ['generate_pathways', 'predict_properties', 'score_pathway', 'make_variant'],
    defaultOrb: 'weaving',
    orbs: ['weaving'],
    greeting: "I'll design the pathways.",
    worksOn: ['Pathways stage', 'Compare page', 'Processing showcase (right)'],
  },
  mixer: {
    id: 'mixer',
    name: 'Carothers',
    fullName: 'Wallace Carothers',
    color: '#17A8C2',
    symbol: 'Ca',
    number: 10,
    known: 'Nylon and polymer design',
    title: 'Trial designer',
    role: 'Designs trial recipes (DOE), mixing protocol and test plan; swaps materials',
    plainRole: 'Writes the trial recipes for the lab',
    type: 'droid',
    face: 'eyes',
    tools: ['design_trials', 'balance_recipe', 'write_protocol', 'plan_tests', 'swap_material'],
    defaultOrb: 'shaping',
    orbs: ['shaping'],
    greeting: "I'll build the trial recipes.",
    worksOn: ['Trials stage', 'Export trial sheet'],
  },
  lab: {
    id: 'lab',
    name: 'Franklin',
    fullName: 'Rosalind Franklin',
    color: '#D9B22C',
    symbol: 'Fr',
    number: 11,
    known: 'X-ray crystallography',
    title: 'Lab agent',
    role: 'Reads lab results, parses Excel pastes, tracks aged-test due dates',
    plainRole: 'Reads the lab results',
    type: 'mech',
    face: 'eyes',
    tools: ['parse_paste', 'compute_mean', 'schedule_aged_tests'],
    defaultOrb: 'working',
    orbs: ['working', 'listening'],
    greeting: "I'll read the lab results.",
    worksOn: ['Results stage'],
  },
  analyst: {
    id: 'analyst',
    name: 'Dalton',
    fullName: 'John Dalton',
    color: '#EA7F2E',
    symbol: 'Da',
    number: 12,
    known: 'Atomic theory',
    title: 'Analyst',
    role: 'Pass / borderline / fail matrix, proposes the next iteration',
    plainRole: 'Checks the results and suggests what to change',
    type: 'alien',
    face: 'eyes',
    tools: ['evaluate_targets', 'propose_iteration'],
    defaultOrb: 'solving',
    orbs: ['solving', 'composing'],
    greeting: "I'll analyse the results.",
    worksOn: ['Analysis stage', '"Targets met?" loop'],
  },
  sentinel: {
    id: 'sentinel',
    name: 'Priestley',
    fullName: 'Joseph Priestley',
    color: '#E0504F',
    symbol: 'Pr',
    number: 13,
    known: 'Discovered oxygen',
    title: 'Safety agent',
    role: 'Safety and compliance: hazard flags, VOC/chloride limits, validation errors',
    plainRole: 'Checks safety and rules',
    type: 'circle',
    face: 'eyes',
    accessories: { glasses: 'shades' },
    tools: ['check_hazards', 'check_compliance', 'validate_recipe'],
    defaultOrb: 'solving',
    orbs: ['solving'],
    greeting: "I'll check safety and compliance.",
    worksOn: ['Pathway hazard flags', 'Recipe ≠ 100 %', 'Cost over ceiling', 'Compliance chips'],
  },
  scribe: {
    id: 'scribe',
    name: 'Levi',
    fullName: 'Primo Levi',
    color: '#4F64B8',
    symbol: 'Le',
    number: 14,
    known: 'The Periodic Table, in prose',
    title: 'Writer',
    role: 'Writes the summary, brief, R&D handoff, reports and the final dossier',
    plainRole: 'Writes it all up',
    type: 'blob',
    face: 'mouth',
    accessories: { hat: 'beret' },
    tools: ['write_summary', 'write_brief', 'render_report'],
    defaultOrb: 'composing',
    orbs: ['composing', 'shaping'],
    greeting: "I'll write it up.",
    worksOn: ['Preview summary', 'Brief review', 'Reports', 'Final'],
  },
};

export const AGENT_IDS = Object.keys(AGENTS) as AgentId[];

/** Types not used by the crew — kept for agents users create later. */
export const RESERVED_TYPES: BotType[] = ['clover', 'drop', 'cloud', 'puddle'];

export const STAGE_OWNER: Record<StageId, AgentId> = {
  literature: 'scholar',
  pathways: 'weaver',
  trials: 'mixer',
  results: 'lab',
  analysis: 'analyst',
  final: 'scribe',
};

export const INTAKE_OWNER: Record<IntakeStep, AgentId> = {
  who: 'conductor',
  category: 'classifier',
  subcategory: 'classifier',
  usecase: 'site',
  benchmark: 'benchmark',
  preview: 'scribe',
  targets: 'targets',
  constraints: 'cost',
  showcase: 'scholar',
  review: 'scribe',
};

/** Crew on a Magic Start run, in plan order. */
export const MAGIC_CREW: AgentId[] = ['conductor', 'reader', 'classifier', 'site', 'benchmark', 'targets', 'cost', 'scribe'];

/** Who filled a field, for values stored before agents signed their work. */
export function agentForPath(path?: string): AgentId {
  if (!path) return 'conductor';
  const p = path.replace(/^p\.[^.]+\./, '');
  if (p === 'mode') return 'conductor';
  if (/^(group|categoryId|subcategoryId|chemistry|forms|standard)$/.test(p)) return 'classifier';
  if (p.startsWith('useCase.') || p.startsWith('guided.')) return 'site';
  if (p.startsWith('benchmarks')) return 'benchmark';
  if (p.startsWith('targets') || p === 'top3') return 'targets';
  if (p === 'constraints.compliance') return 'sentinel';
  if (p.startsWith('constraints')) return 'cost';
  if (p === 'summary') return 'scribe';
  if (p.startsWith('trial') || p.startsWith('recipe')) return 'mixer';
  return 'conductor';
}

export function findAgentByName(name: string): AgentId | undefined {
  const n = name.toLowerCase();
  return AGENT_IDS.find((id) => AGENTS[id].name.toLowerCase() === n);
}
