import {
  DemoScenario,
  DetectionRecord,
  HelmetType,
  SITES,
  StrapStatus,
  SystemSettings,
} from '../types/strapsure';

export const DEFAULT_SETTINGS: SystemSettings = {
  siteId: 'iitm-main',
  siteName: 'IIT Madras Main Gate',
  language: 'en',
  confidenceThreshold: 0.72,
  temporalWindowMs: 1000,
  detectionMode: 'live_ai',
  signMode: 'ON',
  cameraFacingMode: 'environment',
  selectedDeviceId: '',
  autoAnalyzeIntervalMs: 3500,
  showBoundingBoxes: true,
  showChinZoom: true,
  localProcessingOnly: true,
  anonymousLoggingEnabled: true,
};

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'scene-compliant',
    title: 'Compliant Solo Rider (Full-face)',
    shortLabel: 'Compliant',
    siteId: 'iitm-main',
    description: 'Full-face helmet with visor raised and black chin strap + red clasp visibly buckled under chin.',
    imageUrl: '/src/assets/images/demo_compliant_rider_1798193313710.jpg',
    motorcycleDetected: true,
    motorcycleBbox: { ymin: 535, xmin: 342, ymax: 990, xmax: 755 },
    lightingCondition: 'clear',
    sceneSummary: 'Single approaching motorcycle at campus gate in overcast daylight; helmet and chin clasp clearly visible.',
    persons: [
      {
        id: 'demo-p1',
        role: 'driver',
        helmetType: 'full_face',
        helmetConfidence: 0.96,
        strapStatus: 'fastened',
        strapConfidence: 0.91,
        headBbox: { ymin: 162, xmin: 515, ymax: 448, xmax: 658 },
        chinBbox: { ymin: 355, xmin: 548, ymax: 462, xmax: 626 },
        observation: 'Full-face protective shell with raised visor and visibly secured black chin strap clasp under jaw.',
        occlusionNote: '',
      },
    ],
    temporalSequence: [
      { decision: 'CORRECT', confidence: 0.87, note: 'Initial entry frame' },
      { decision: 'CORRECT', confidence: 0.91, note: 'Clasp contrast confirmed' },
      { decision: 'CORRECT', confidence: 0.93, note: 'Full jaw angle clear' },
      { decision: 'CORRECT', confidence: 0.9, note: 'Sustained fastened state' },
      { decision: 'CORRECT', confidence: 0.92, note: 'Consensus reached' },
    ],
  },
  {
    id: 'scene-mixed-pillion',
    title: 'Driver & Pillion Mixed Compliance',
    shortLabel: 'Driver + Pillion',
    siteId: 'techpark-south',
    description: 'Two riders approaching gate: driver with open-face helmet & fastened strap; pillion wearing open-face helmet with unfastened strap.',
    imageUrl: '/src/assets/images/demo_driver_pillion_mixed_1798193316772.jpg',
    motorcycleDetected: true,
    motorcycleBbox: { ymin: 550, xmin: 452, ymax: 990, xmax: 822 },
    lightingCondition: 'clear',
    sceneSummary: 'Two distinct people detected on one motorcycle. Independent helmet and chin-strap checks executed per rider.',
    persons: [
      {
        id: 'demo-p1',
        role: 'driver',
        helmetType: 'open_face',
        helmetConfidence: 0.95,
        strapStatus: 'fastened',
        strapConfidence: 0.9,
        headBbox: { ymin: 178, xmin: 590, ymax: 450, xmax: 716 },
        chinBbox: { ymin: 358, xmin: 608, ymax: 472, xmax: 695 },
        observation: 'White open-face helmet covering ears; black chin strap visibly snug beneath the chin.',
        occlusionNote: '',
      },
      {
        id: 'demo-p2',
        role: 'pillion',
        helmetType: 'open_face',
        helmetConfidence: 0.92,
        strapStatus: 'undone',
        strapConfidence: 0.84,
        headBbox: { ymin: 170, xmin: 702, ymax: 398, xmax: 810 },
        chinBbox: { ymin: 325, xmin: 715, ymax: 422, xmax: 782 },
        observation: 'Dark blue open-face helmet detected; chin strap demonstrates unfastened tension below jaw (demo scenario).',
        occlusionNote: '',
      },
    ],
    temporalSequence: [
      { decision: 'NOT_CORRECT', confidence: 0.8, note: 'Pillion strap unbuckled candidate' },
      { decision: 'CANNOT_TELL', confidence: 0.64, note: 'Brief overlap from driver shoulder' },
      { decision: 'NOT_CORRECT', confidence: 0.84, note: 'Driver OK, pillion strap loose' },
      { decision: 'NOT_CORRECT', confidence: 0.86, note: 'Confirmed split compliance' },
      { decision: 'NOT_CORRECT', confidence: 0.85, note: 'Sign triggers pillion alert' },
    ],
  },
  {
    id: 'scene-cap-helmet',
    title: 'Cap-type Half-shell Helmet',
    shortLabel: 'Cap Helmet',
    siteId: 'iocl-pilot',
    description: 'Shallow cap-style novelty half-shell helmet lacking ear/side protection, flagged NOT CORRECT under StrapSure criteria.',
    imageUrl: '/src/assets/images/demo_cap_helmet_noncompliant_1798193317393.jpg',
    motorcycleDetected: true,
    motorcycleBbox: { ymin: 482, xmin: 196, ymax: 990, xmax: 482 },
    lightingCondition: 'clear',
    sceneSummary: 'Single rider at fuel station forecourt wearing a shallow cap-type novelty half-shell helmet.',
    persons: [
      {
        id: 'demo-p1',
        role: 'driver',
        helmetType: 'cap_half_shell',
        helmetConfidence: 0.93,
        strapStatus: 'undone',
        strapConfidence: 0.79,
        headBbox: { ymin: 118, xmin: 262, ymax: 300, xmax: 348 },
        chinBbox: { ymin: 222, xmin: 274, ymax: 318, xmax: 332 },
        observation: 'Shallow cap-type half-shell helmet sits high above jaw/ears; flagged non-protective under prototype safety policy.',
        occlusionNote: '',
      },
    ],
    temporalSequence: [
      { decision: 'NOT_CORRECT', confidence: 0.89, note: 'Cap-type profile matched' },
      { decision: 'NOT_CORRECT', confidence: 0.92, note: 'No ear/jaw shell coverage' },
      { decision: 'NOT_CORRECT', confidence: 0.91, note: 'Policy violation confirmed' },
      { decision: 'NOT_CORRECT', confidence: 0.93, note: 'Stable red classification' },
      { decision: 'NOT_CORRECT', confidence: 0.92, note: 'Sign triggers alert' },
    ],
  },
  {
    id: 'scene-obscured-glare',
    title: 'Obscured Strap (Glare & Scarf)',
    shortLabel: 'Cannot Tell',
    siteId: 'hub-velachery',
    description: 'Open-face helmet with neck scarf and strong sunset glare directly over the chin region. System refuses to guess.',
    imageUrl: '/src/assets/images/demo_obscured_strap_1798193315792.jpg',
    motorcycleDetected: true,
    motorcycleBbox: { ymin: 558, xmin: 348, ymax: 990, xmax: 762 },
    lightingCondition: 'glare',
    sceneSummary: 'Backlit dusk entry with intense solar glare and cloth scarf occluding the chin strap inspection zone.',
    persons: [
      {
        id: 'demo-p1',
        role: 'driver',
        helmetType: 'open_face',
        helmetConfidence: 0.91,
        strapStatus: 'not_visible',
        strapConfidence: 0.34,
        headBbox: { ymin: 105, xmin: 525, ymax: 345, xmax: 650 },
        chinBbox: { ymin: 265, xmin: 535, ymax: 405, xmax: 625 },
        observation: 'Open-face helmet visible, but neck scarf and strong backlit sun glare completely occlude the chin strap area.',
        occlusionNote: 'Cloth scarf and intense golden sun glare covering chin strap',
      },
    ],
    temporalSequence: [
      { decision: 'CANNOT_TELL', confidence: 0.38, note: 'Glare saturation > 92% in chin ROI' },
      { decision: 'CANNOT_TELL', confidence: 0.32, note: 'Cloth occlusion across jaw' },
      { decision: 'CANNOT_TELL', confidence: 0.35, note: 'Below 72% strap threshold' },
      { decision: 'CANNOT_TELL', confidence: 0.34, note: 'Refusing to guess fastened' },
      { decision: 'CANNOT_TELL', confidence: 0.34, note: 'Yellow prompt displayed' },
    ],
  },
];

// Deterministic PRNG so sample analytics stay consistent across reloads
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates anonymised aggregate demonstration records across 14 days and 4 sites,
 * contrasting Sign OFF baseline (days 1-7) vs Sign ON feedback pilot (days 8-14).
 */
export function buildSeedAnalyticsRecords(): DetectionRecord[] {
  const rand = mulberry32(202702);
  const records: DetectionRecord[] = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  let idx = 1;
  for (let daysAgo = 13; daysAgo >= 0; daysAgo--) {
    const d = new Date(today);
    d.setDate(today.getDate() - daysAgo);
    const dateStr = d.toISOString().slice(0, 10);

    // First 7 days primarily Sign OFF baseline; last 7 days primarily Sign ON pilot
    const isPilotWeek = daysAgo < 7;

    for (const site of SITES) {
      const riderCount = 12 + Math.floor(rand() * 8);
      for (let i = 0; i < riderCount; i++) {
        const signMode = isPilotWeek
          ? rand() < 0.88 ? 'ON' : 'OFF'
          : rand() < 0.14 ? 'ON' : 'OFF';

        const isPillion = rand() < 0.3;
        const role = isPillion ? 'pillion' : 'driver';

        // Pilot Sign ON measurably improves fastened strap compliance in demo dataset
        const cannotTellProb = 0.12;
        const r = rand();

        let helmetType: HelmetType = 'open_face';
        let strapStatus: StrapStatus = 'fastened';
        let decision: DetectionRecord['decision'] = 'CORRECT';

        if (r < cannotTellProb) {
          helmetType = rand() < 0.55 ? 'open_face' : 'full_face';
          strapStatus = 'not_visible';
          decision = 'CANNOT_TELL';
        } else {
          // Base compliance probability varies between Sign OFF vs Sign ON and driver vs pillion
          const baseCompliantProb =
            signMode === 'ON'
              ? isPillion ? 0.64 : 0.81
              : isPillion ? 0.42 : 0.59;

          if (rand() < baseCompliantProb) {
            helmetType = rand() < 0.48 ? 'full_face' : 'open_face';
            strapStatus = 'fastened';
            decision = 'CORRECT';
          } else {
            const failRoll = rand();
            if (failRoll < 0.52) {
              helmetType = rand() < 0.4 ? 'full_face' : 'open_face';
              strapStatus = 'undone';
            } else if (failRoll < 0.8) {
              helmetType = 'cap_half_shell';
              strapStatus = rand() < 0.6 ? 'undone' : 'not_visible';
            } else {
              helmetType = 'no_helmet';
              strapStatus = 'undone';
            }
            decision = 'NOT_CORRECT';
          }
        }

        const hour = 8 + Math.floor(rand() * 11);
        const minute = Math.floor(rand() * 60);
        const ts = new Date(d);
        ts.setHours(hour, minute, 0, 0);

        records.push({
          id: `seed-${idx++}`,
          date: dateStr,
          timestamp: ts.toISOString(),
          siteId: site.id,
          siteName: site.name,
          signMode,
          source: 'demo',
          role,
          helmetType,
          strapStatus,
          decision,
          confidence: decision === 'CANNOT_TELL'
            ? Number((0.35 + rand() * 0.28).toFixed(2))
            : Number((0.76 + rand() * 0.2).toFixed(2)),
        });
      }
    }
  }

  return records;
}

export function exportAggregateCsv(records: DetectionRecord[], filenamePrefix = 'strapsure-anonymised-report') {
  const headers = [
    'date',
    'site_name',
    'sign_mode',
    'data_source',
    'total_persons',
    'drivers',
    'pillions',
    'correct_count',
    'incorrect_count',
    'cannot_tell_count',
    'classifiable_count',
    'correct_use_rate_pct',
    'strap_fastened_count',
    'strap_undone_count',
    'strap_not_visible_count',
    'full_face_count',
    'open_face_count',
    'cap_half_shell_count',
    'no_helmet_count',
  ];

  const grouped = new Map<string, DetectionRecord[]>();
  for (const r of records) {
    const key = `${r.date}|${r.siteName}|${r.signMode}|${r.source}`;
    const list = grouped.get(key) ?? [];
    list.push(r);
    grouped.set(key, list);
  }

  const rows: string[] = [headers.join(',')];
  const sortedKeys = Array.from(grouped.keys()).sort();

  for (const key of sortedKeys) {
    const list = grouped.get(key) ?? [];
    if (list.length === 0) continue;
    const sample = list[0];
    const correct = list.filter((x) => x.decision === 'CORRECT').length;
    const incorrect = list.filter((x) => x.decision === 'NOT_CORRECT').length;
    const cannotTell = list.filter((x) => x.decision === 'CANNOT_TELL').length;
    const classifiable = correct + incorrect;
    const rate = classifiable > 0 ? ((correct / classifiable) * 100).toFixed(1) : '0.0';

    const row = [
      sample.date,
      `"${sample.siteName.replace(/"/g, '""')}"`,
      sample.signMode,
      sample.source,
      list.length,
      list.filter((x) => x.role === 'driver').length,
      list.filter((x) => x.role === 'pillion').length,
      correct,
      incorrect,
      cannotTell,
      classifiable,
      rate,
      list.filter((x) => x.strapStatus === 'fastened').length,
      list.filter((x) => x.strapStatus === 'undone').length,
      list.filter((x) => x.strapStatus === 'not_visible').length,
      list.filter((x) => x.helmetType === 'full_face').length,
      list.filter((x) => x.helmetType === 'open_face').length,
      list.filter((x) => x.helmetType === 'cap_half_shell').length,
      list.filter((x) => x.helmetType === 'no_helmet').length,
    ];
    rows.push(row.join(','));
  }

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
