import { DEFAULT_SETTINGS, buildSeedAnalyticsRecords } from '../data/demoData';
import { DetectionRecord, SystemSettings } from '../types/strapsure';

const SETTINGS_KEY = 'strapsure_settings_v1';
const RECORDS_KEY = 'strapsure_anonymised_counts_v1';

export function loadSettings(): SystemSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SystemSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: SystemSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function loadRecords(): DetectionRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return buildSeedAnalyticsRecords();
    const parsed = JSON.parse(raw) as DetectionRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return buildSeedAnalyticsRecords();
    }
    return parsed;
  } catch {
    return buildSeedAnalyticsRecords();
  }
}

export function saveRecords(records: DetectionRecord[]): void {
  try {
    // Cap stored anonymised rows to keep localStorage lightweight
    const trimmed = records.slice(-1500);
    localStorage.setItem(RECORDS_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetRecordsToSeed(): DetectionRecord[] {
  const seed = buildSeedAnalyticsRecords();
  saveRecords(seed);
  return seed;
}

export function clearAllRecords(): DetectionRecord[] {
  try {
    localStorage.removeItem(RECORDS_KEY);
  } catch {
    // Ignore
  }
  return [];
}
