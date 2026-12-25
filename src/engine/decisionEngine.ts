import {
  ComplianceDecision,
  DetectedPersonRaw,
  DetectionRecord,
  EvaluatedPerson,
  HelmetType,
  HELMET_LABELS,
  TemporalVoteSample,
  TemporalVoteState,
} from '../types/strapsure';

/**
 * Evaluates a single rider or pillion against StrapSure safety criteria.
 * - GREEN (CORRECT): Open-face or Full-face helmet AND strap confidently FASTENED.
 * - RED (NOT_CORRECT): No helmet, Cap-type/Half-shell helmet, OR strap confidently UNDONE.
 * - YELLOW (CANNOT_TELL): Strap NOT_VISIBLE, obscured, or confidence below threshold.
 */
export function evaluatePersonCompliance(
  person: DetectedPersonRaw,
  confidenceThreshold: number
): EvaluatedPerson {
  const effectiveConfidence = Math.min(person.helmetConfidence, person.strapConfidence);

  // 1. Check helmet category first for non-protective head protection
  if (person.helmetType === 'no_helmet') {
    const decision: ComplianceDecision =
      person.helmetConfidence >= Math.max(0.5, confidenceThreshold - 0.1)
        ? 'NOT_CORRECT'
        : 'CANNOT_TELL';
    return {
      ...person,
      decision,
      effectiveConfidence: person.helmetConfidence,
      decisionReason:
        decision === 'NOT_CORRECT'
          ? 'No protective helmet detected on rider head.'
          : `Possible missing helmet, but confidence (${Math.round(person.helmetConfidence * 100)}%) is below threshold.`,
    };
  }

  if (person.helmetType === 'cap_half_shell') {
    const decision: ComplianceDecision =
      person.helmetConfidence >= Math.max(0.5, confidenceThreshold - 0.1)
        ? 'NOT_CORRECT'
        : 'CANNOT_TELL';
    return {
      ...person,
      decision,
      effectiveConfidence: person.helmetConfidence,
      decisionReason:
        decision === 'NOT_CORRECT'
          ? 'Cap-type / half-shell helmet is flagged NOT CORRECT under prototype safety criteria.'
          : `Possible cap-type helmet, but detection confidence (${Math.round(person.helmetConfidence * 100)}%) is too low to flag reliably.`,
    };
  }

  // 2. Protective helmet (open_face or full_face): verify helmet confidence
  if (person.helmetConfidence < confidenceThreshold) {
    return {
      ...person,
      decision: 'CANNOT_TELL',
      effectiveConfidence,
      decisionReason: `Helmet classification (${HELMET_LABELS[person.helmetType]}) confidence ${Math.round(person.helmetConfidence * 100)}% is below ${Math.round(confidenceThreshold * 100)}% threshold.`,
    };
  }

  // 3. Evaluate chin strap condition conservatively (never guess fastened)
  if (person.strapStatus === 'not_visible') {
    return {
      ...person,
      decision: 'CANNOT_TELL',
      effectiveConfidence,
      decisionReason: person.occlusionNote
        ? `Chin strap not visible (${person.occlusionNote}). Refusing to guess.`
        : 'Chin strap is hidden or unclear. System reports CANNOT TELL rather than guessing.',
    };
  }

  if (person.strapConfidence < confidenceThreshold) {
    return {
      ...person,
      decision: 'CANNOT_TELL',
      effectiveConfidence,
      decisionReason: `Chin strap confidence ${Math.round(person.strapConfidence * 100)}% is below the ${Math.round(confidenceThreshold * 100)}% decision threshold.`,
    };
  }

  if (person.strapStatus === 'undone') {
    return {
      ...person,
      decision: 'NOT_CORRECT',
      effectiveConfidence,
      decisionReason: `${HELMET_LABELS[person.helmetType]} detected, but chin strap is confidently UNDONE / unbuckled.`,
    };
  }

  // 4. Both protective helmet & fastened strap met confidence threshold
  return {
    ...person,
    decision: 'CORRECT',
    effectiveConfidence,
    decisionReason: `${HELMET_LABELS[person.helmetType]} detected with chin strap confidently FASTENED (${Math.round(person.strapConfidence * 100)}%).`,
  };
}

/**
 * Aggregates individual rider/pillion evaluations into a single roadside sign decision.
 * Priority: NOT_CORRECT (RED) > CANNOT_TELL (YELLOW) > CORRECT (GREEN).
 */
export function evaluateSceneCompliance(persons: EvaluatedPerson[]): {
  decision: ComplianceDecision;
  reason: string;
} {
  if (persons.length === 0) {
    return {
      decision: 'CANNOT_TELL',
      reason: 'No rider or pillion confidently detected in frame.',
    };
  }

  const incorrect = persons.filter((p) => p.decision === 'NOT_CORRECT');
  if (incorrect.length > 0) {
    const roles = incorrect.map((p) => (p.role === 'driver' ? 'Driver' : 'Pillion')).join(' & ');
    return {
      decision: 'NOT_CORRECT',
      reason: `${roles} flagged NOT CORRECT. Safety sign alerts rider before gate entry.`,
    };
  }

  const unknown = persons.filter((p) => p.decision === 'CANNOT_TELL');
  if (unknown.length > 0) {
    const roles = unknown.map((p) => (p.role === 'driver' ? 'Driver' : 'Pillion')).join(' & ');
    return {
      decision: 'CANNOT_TELL',
      reason: `${roles} chin strap could not be verified reliably. Prompting rider to check helmet.`,
    };
  }

  return {
    decision: 'CORRECT',
    reason:
      persons.length > 1
        ? `All ${persons.length} riders verified with protective helmets and fastened chin straps.`
        : 'Rider verified with protective helmet and fastened chin strap.',
  };
}

/**
 * Rolling temporal voting window (~1 second default) that prevents unstable frame-by-frame flickering.
 */
export function computeTemporalVote(
  samples: TemporalVoteSample[],
  windowMs: number,
  nowMs?: number
): TemporalVoteState {
  const referenceNow = nowMs ?? (samples.length > 0 ? samples[samples.length - 1].timestampMs : Date.now());
  const inWindow = samples.filter((s) => referenceNow - s.timestampMs <= windowMs);
  const active = inWindow.length > 0 ? inWindow : samples.slice(-1);

  const counts = {
    CORRECT: 0,
    NOT_CORRECT: 0,
    CANNOT_TELL: 0,
  };
  const weights = {
    CORRECT: 0,
    NOT_CORRECT: 0,
    CANNOT_TELL: 0,
  };

  let totalWeight = 0;
  for (const s of active) {
    counts[s.decision] += 1;
    const w = Math.max(0.1, s.confidence);
    weights[s.decision] += w;
    totalWeight += w;
  }

  if (active.length === 0) {
    return {
      windowMs,
      sampleCount: 0,
      stableDecision: 'CANNOT_TELL',
      stabilityRatio: 0,
      counts,
      samples: [],
      isStabilized: false,
    };
  }

  // Deterministic tie-breaking favoring safety caution: NOT_CORRECT > CANNOT_TELL > CORRECT
  let winner: ComplianceDecision = 'CANNOT_TELL';
  let bestWeight = -1;
  const order: ComplianceDecision[] = ['NOT_CORRECT', 'CANNOT_TELL', 'CORRECT'];
  for (const key of order) {
    if (weights[key] > bestWeight) {
      bestWeight = weights[key];
      winner = key;
    }
  }

  const stabilityRatio = totalWeight > 0 ? bestWeight / totalWeight : 0;
  const isStabilized = active.length >= 2 && stabilityRatio >= 0.55;

  return {
    windowMs,
    sampleCount: active.length,
    stableDecision: isStabilized ? winner : active.length === 1 ? winner : 'CANNOT_TELL',
    stabilityRatio: Number(stabilityRatio.toFixed(2)),
    counts,
    samples: active,
    isStabilized,
  };
}

export interface ComputedAnalytics {
  totalPersons: number;
  totalDrivers: number;
  totalPillions: number;
  correctCount: number;
  incorrectCount: number;
  cannotTellCount: number;
  classifiableCount: number;
  /** Exact formula: (Correct / Classifiable) * 100, excluding Cannot Tell */
  correctUseRate: number;
  cannotTellShare: number;
  strapFastenedCount: number;
  strapUndoneCount: number;
  strapNotVisibleCount: number;
  strapFastenedPct: number;
  strapUndonePct: number;
  strapNotVisiblePct: number;
  helmetDistribution: Array<{ type: HelmetType; label: string; count: number; color: string }>;
  roleComparison: Array<{
    role: string;
    correct: number;
    incorrect: number;
    cannotTell: number;
    correctRate: number;
  }>;
  dailyTrends: Array<{
    date: string;
    label: string;
    correct: number;
    incorrect: number;
    cannotTell: number;
    correctRate: number;
    total: number;
  }>;
  signComparison: Array<{
    mode: string;
    correctRate: number;
    correct: number;
    incorrect: number;
    cannotTell: number;
    strapFastenedPct: number;
  }>;
}

export function computeAnalytics(records: DetectionRecord[]): ComputedAnalytics {
  const totalPersons = records.length;
  const totalDrivers = records.filter((r) => r.role === 'driver').length;
  const totalPillions = records.filter((r) => r.role === 'pillion').length;

  const correctCount = records.filter((r) => r.decision === 'CORRECT').length;
  const incorrectCount = records.filter((r) => r.decision === 'NOT_CORRECT').length;
  const cannotTellCount = records.filter((r) => r.decision === 'CANNOT_TELL').length;
  const classifiableCount = correctCount + incorrectCount;

  const correctUseRate =
    classifiableCount > 0 ? Number(((correctCount / classifiableCount) * 100).toFixed(1)) : 0;
  const cannotTellShare =
    totalPersons > 0 ? Number(((cannotTellCount / totalPersons) * 100).toFixed(1)) : 0;

  const strapFastenedCount = records.filter((r) => r.strapStatus === 'fastened').length;
  const strapUndoneCount = records.filter((r) => r.strapStatus === 'undone').length;
  const strapNotVisibleCount = records.filter((r) => r.strapStatus === 'not_visible').length;

  const strapDenom = Math.max(1, totalPersons);
  const strapFastenedPct =
    totalPersons > 0 ? Number(((strapFastenedCount / strapDenom) * 100).toFixed(1)) : 0;
  const strapUndonePct =
    totalPersons > 0 ? Number(((strapUndoneCount / strapDenom) * 100).toFixed(1)) : 0;
  const strapNotVisiblePct =
    totalPersons > 0 ? Number(((strapNotVisibleCount / strapDenom) * 100).toFixed(1)) : 0;

  const helmetOrder: Array<{ type: HelmetType; color: string }> = [
    { type: 'full_face', color: '#10B981' },
    { type: 'open_face', color: '#3B82F6' },
    { type: 'cap_half_shell', color: '#F59E0B' },
    { type: 'no_helmet', color: '#EF4444' },
  ];

  const helmetDistribution = helmetOrder.map((h) => ({
    type: h.type,
    label: HELMET_LABELS[h.type],
    count: records.filter((r) => r.helmetType === h.type).length,
    color: h.color,
  }));

  const buildRoleRow = (roleKey: 'driver' | 'pillion', label: string) => {
    const sub = records.filter((r) => r.role === roleKey);
    const c = sub.filter((r) => r.decision === 'CORRECT').length;
    const i = sub.filter((r) => r.decision === 'NOT_CORRECT').length;
    const u = sub.filter((r) => r.decision === 'CANNOT_TELL').length;
    const cls = c + i;
    return {
      role: label,
      correct: c,
      incorrect: i,
      cannotTell: u,
      correctRate: cls > 0 ? Number(((c / cls) * 100).toFixed(1)) : 0,
    };
  };

  const roleComparison = [
    buildRoleRow('driver', 'Drivers'),
    buildRoleRow('pillion', 'Pillion Passengers'),
  ];

  const dateMap = new Map<string, DetectionRecord[]>();
  for (const r of records) {
    const bucket = dateMap.get(r.date) ?? [];
    bucket.push(r);
    dateMap.set(r.date, bucket);
  }

  const dailyTrends = Array.from(dateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, list]) => {
      const c = list.filter((r) => r.decision === 'CORRECT').length;
      const i = list.filter((r) => r.decision === 'NOT_CORRECT').length;
      const u = list.filter((r) => r.decision === 'CANNOT_TELL').length;
      const cls = c + i;
      const parsed = new Date(`${date}T00:00:00`);
      const label = parsed.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      return {
        date,
        label,
        correct: c,
        incorrect: i,
        cannotTell: u,
        correctRate: cls > 0 ? Number(((c / cls) * 100).toFixed(1)) : 0,
        total: list.length,
      };
    });

  const buildSignRow = (mode: 'OFF' | 'ON', label: string) => {
    const sub = records.filter((r) => r.signMode === mode);
    const c = sub.filter((r) => r.decision === 'CORRECT').length;
    const i = sub.filter((r) => r.decision === 'NOT_CORRECT').length;
    const u = sub.filter((r) => r.decision === 'CANNOT_TELL').length;
    const f = sub.filter((r) => r.strapStatus === 'fastened').length;
    const cls = c + i;
    return {
      mode: label,
      correctRate: cls > 0 ? Number(((c / cls) * 100).toFixed(1)) : 0,
      correct: c,
      incorrect: i,
      cannotTell: u,
      strapFastenedPct: sub.length > 0 ? Number(((f / sub.length) * 100).toFixed(1)) : 0,
    };
  };

  const signComparison = [
    buildSignRow('OFF', 'Sign OFF (Baseline)'),
    buildSignRow('ON', 'Sign ON (Active Feedback)'),
  ];

  return {
    totalPersons,
    totalDrivers,
    totalPillions,
    correctCount,
    incorrectCount,
    cannotTellCount,
    classifiableCount,
    correctUseRate,
    cannotTellShare,
    strapFastenedCount,
    strapUndoneCount,
    strapNotVisibleCount,
    strapFastenedPct,
    strapUndonePct,
    strapNotVisiblePct,
    helmetDistribution,
    roleComparison,
    dailyTrends,
    signComparison,
  };
}
