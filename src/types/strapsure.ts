export type HelmetType =
  | 'no_helmet'
  | 'cap_half_shell'
  | 'open_face'
  | 'full_face';

export type StrapStatus = 'fastened' | 'undone' | 'not_visible';

export type ComplianceDecision = 'CORRECT' | 'NOT_CORRECT' | 'CANNOT_TELL';

export type PersonRole = 'driver' | 'pillion';

export type InferenceMode = 'live_ai' | 'demo';

export type Language = 'en' | 'ta';

export type SignMode = 'ON' | 'OFF';

export type NavPage =
  | 'overview'
  | 'monitor'
  | 'analysis'
  | 'sign'
  | 'analytics'
  | 'settings';

export type LightingCondition = 'clear' | 'low_light' | 'glare' | 'obstructed';

export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface DetectedPersonRaw {
  id: string;
  role: PersonRole;
  helmetType: HelmetType;
  helmetConfidence: number;
  strapStatus: StrapStatus;
  strapConfidence: number;
  headBbox: BoundingBox;
  chinBbox: BoundingBox;
  observation: string;
  occlusionNote: string;
}

export interface EvaluatedPerson extends DetectedPersonRaw {
  decision: ComplianceDecision;
  decisionReason: string;
  effectiveConfidence: number;
}

export interface AnalysisResult {
  id: string;
  source: 'live_ai' | 'demo';
  model: string;
  latencyMs: number;
  timestamp: string;
  siteId: string;
  inputKind: 'webcam' | 'image' | 'video' | 'sample';
  imageUrl?: string;
  motorcycleDetected: boolean;
  motorcycleBbox: BoundingBox | null;
  sceneSummary: string;
  lightingCondition: LightingCondition;
  persons: EvaluatedPerson[];
  sceneDecision: ComplianceDecision;
  sceneReason: string;
  isiDisclaimer: string;
  labelNote?: string;
}

export interface TemporalVoteSample {
  id: string;
  frameIndex: number;
  timestampMs: number;
  decision: ComplianceDecision;
  confidence: number;
  source: 'live_ai' | 'demo';
}

export interface TemporalVoteState {
  windowMs: number;
  sampleCount: number;
  stableDecision: ComplianceDecision;
  stabilityRatio: number;
  counts: {
    CORRECT: number;
    NOT_CORRECT: number;
    CANNOT_TELL: number;
  };
  samples: TemporalVoteSample[];
  isStabilized: boolean;
}

export interface DetectionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO
  siteId: string;
  siteName: string;
  signMode: SignMode;
  source: 'live_ai' | 'demo';
  role: PersonRole;
  helmetType: HelmetType;
  strapStatus: StrapStatus;
  decision: ComplianceDecision;
  confidence: number;
}

export interface SiteOption {
  id: string;
  name: string;
  category: string;
  location: string;
}

export interface SystemSettings {
  siteId: string;
  siteName: string;
  language: Language;
  confidenceThreshold: number;
  temporalWindowMs: number;
  detectionMode: InferenceMode;
  signMode: SignMode;
  cameraFacingMode: 'user' | 'environment';
  selectedDeviceId: string;
  autoAnalyzeIntervalMs: number;
  showBoundingBoxes: boolean;
  showChinZoom: boolean;
  localProcessingOnly: boolean;
  anonymousLoggingEnabled: boolean;
}

export interface DemoScenario {
  id: string;
  title: string;
  shortLabel: string;
  siteId: string;
  description: string;
  imageUrl: string;
  motorcycleDetected: boolean;
  motorcycleBbox: BoundingBox;
  lightingCondition: LightingCondition;
  sceneSummary: string;
  persons: DetectedPersonRaw[];
  temporalSequence: Array<{
    decision: ComplianceDecision;
    confidence: number;
    note: string;
  }>;
}

export const HELMET_LABELS: Record<HelmetType, string> = {
  no_helmet: 'No Helmet',
  cap_half_shell: 'Cap-type / Half-shell',
  open_face: 'Open-face Helmet',
  full_face: 'Full-face Helmet',
};

export const STRAP_LABELS: Record<StrapStatus, string> = {
  fastened: 'FASTENED',
  undone: 'UNDONE',
  not_visible: 'NOT VISIBLE',
};

export const DECISION_LABELS: Record<ComplianceDecision, string> = {
  CORRECT: 'CORRECT',
  NOT_CORRECT: 'NOT CORRECT',
  CANNOT_TELL: 'CANNOT TELL',
};

export const SIGN_MESSAGES: Record<
  ComplianceDecision,
  { en: string; ta: string; subEn: string; subTa: string }
> = {
  CORRECT: {
    en: 'THANK YOU! RIDE SAFE',
    ta: 'நன்றி! பாதுகாப்பான பயணம்',
    subEn: 'Protective helmet and fastened chin strap verified',
    subTa: 'பாதுகாப்பான தலைக்கவசம் மற்றும் கட்டப்பட்ட பட்டை உறுதிசெய்யப்பட்டது',
  },
  NOT_CORRECT: {
    en: 'FASTEN YOUR STRAP',
    ta: 'பட்டையைக் கட்டுங்கள்',
    subEn: 'Wear a full/open-face helmet and buckle the chin strap',
    subTa: 'முழு/திறந்த முக தலைக்கவசம் அணிந்து பட்டையைக் கட்டவும்',
  },
  CANNOT_TELL: {
    en: 'PLEASE CHECK YOUR HELMET',
    ta: 'தயவுசெய்து தலைக்கவசத்தை சரிபார்க்கவும்',
    subEn: 'Chin strap unclear due to glare, angle or obstruction',
    subTa: 'வெளிச்சம் அல்லது தடையால் பட்டையைத் தெளிவாகப் பார்க்க முடியவில்லை',
  },
};

export const SITES: SiteOption[] = [
  {
    id: 'iitm-main',
    name: 'IIT Madras Main Gate',
    category: 'College Gate',
    location: 'Chennai, TN',
  },
  {
    id: 'techpark-south',
    name: 'Tech Park South Gate',
    category: 'Factory / Campus Gate',
    location: 'Guindy, TN',
  },
  {
    id: 'iocl-pilot',
    name: 'Fuel Station Pilot #2',
    category: 'Fuel Station',
    location: 'Adyar, TN',
  },
  {
    id: 'hub-velachery',
    name: 'Delivery Hub West',
    category: 'Delivery Hub',
    location: 'Velachery, TN',
  },
];

export const ISI_DISCLAIMER =
  'Visual classification evaluates helmet coverage category and visible chin strap state only. Computer vision cannot verify ISI, DOT, or ECE certification marks.';
