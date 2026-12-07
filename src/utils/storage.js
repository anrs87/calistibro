import { getTodayISO, getTomorrowISO } from './dates.js';

export const STORAGE_KEY = 'calistibro_v1';

export const REASON_OPTIONS = [
  { id: 'morning_time', label: 'Falta de tiempo matutino' },
  { id: 'fatigue', label: 'Fatiga excesiva o cansancio acumulado' },
  { id: 'joint_pain', label: 'Molestia articular o dolor muscular' },
  { id: 'motivation', label: 'Falta de motivación' },
  { id: 'other', label: 'Otro' },
];

export const JOINT_OPTIONS = [
  { id: 'shoulders', label: 'Hombros' },
  { id: 'knees', label: 'Rodillas' },
  { id: 'wrists', label: 'Muñecas' },
  { id: 'lumbar', label: 'Lumbar' },
];

export function createInitialState() {
  return {
    version: 1,
    settings: {
      startDate: getTomorrowISO(),
      reminderTime: '08:00',
      geminiApiKey: '',
      geminiModel: 'gemini-3.8-flash',
    },
    days: {},
    chatHistory: [],
  };
}

export function normalizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const days = raw.days && typeof raw.days === 'object' ? raw.days : {};
  const chatHistory = Array.isArray(raw.chatHistory) ? raw.chatHistory : [];

  const normalizedDays = {};
  for (let i = 1; i <= 30; i += 1) {
    const entry = days[String(i)] || days[i];
    if (entry && typeof entry === 'object' && ['completed', 'partial', 'missed'].includes(entry.status)) {
      normalizedDays[String(i)] = {
        status: entry.status,
        reason: typeof entry.reason === 'string' ? entry.reason : '',
        reasonOther: typeof entry.reasonOther === 'string' ? entry.reasonOther : '',
        notes: typeof entry.notes === 'string' ? entry.notes : '',
        pain: Array.isArray(entry.pain)
          ? entry.pain.filter((p) => ['shoulders', 'knees', 'wrists', 'lumbar', 'none'].includes(p))
          : ['none'],
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
      };
    }
  }

  return {
    version: 1,
    settings: {
      startDate:
        typeof settings.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(settings.startDate)
          ? settings.startDate
          : base.settings.startDate,
      reminderTime:
        typeof settings.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(settings.reminderTime)
          ? settings.reminderTime
          : '08:00',
      geminiApiKey: typeof settings.geminiApiKey === 'string' ? settings.geminiApiKey : '',
      geminiModel:
        typeof settings.geminiModel === 'string' && settings.geminiModel.trim()
          ? settings.geminiModel
          : 'gemini-3.8-flash',
    },
    days: normalizedDays,
    chatHistory: chatHistory
      .filter(
        (m) =>
          m &&
          typeof m === 'object' &&
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string'
      )
      .slice(-60),
  };
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function exportStateAsJSON(state) {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `calistibro-backup-${getTodayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedJSON(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('El archivo no contiene un objeto JSON válido.');
  }
  if (!parsed.settings && !parsed.days) {
    throw new Error('El archivo no coincide con el formato de respaldo de Calistibro.');
  }
  return normalizeState(parsed);
}
