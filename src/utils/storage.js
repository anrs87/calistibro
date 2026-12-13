import { getDayDate, getTodayISO, getTomorrowISO } from './dates.js';

export const STORAGE_KEY = 'calistibro_v1';

const VALID_STATUSES = ['completed', 'partial', 'missed', 'pending'];
const VALID_PAIN = ['shoulders', 'knees', 'wrists', 'lumbar', 'none'];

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
    version: 2,
    settings: {
      startDate: getTomorrowISO(),
      reminderTime: '08:00',
      geminiApiKey: '',
      geminiModel: 'gemini-3.8-flash',
    },
    entries: {},
    chatHistory: [],
  };
}

function normalizeExercise(item) {
  if (!item || typeof item !== 'object') return null;
  const nombre = typeof item.nombre === 'string' ? item.nombre.trim() : '';
  if (!nombre) return null;

  return {
    nombre,
    repeticiones: typeof item.repeticiones === 'string' ? item.repeticiones.trim() : '',
    fase_inicial: typeof item.fase_inicial === 'string' ? item.fase_inicial.trim() : '',
    fase_final: typeof item.fase_final === 'string' ? item.fase_final.trim() : '',
    biomecanica: typeof item.biomecanica === 'string' ? item.biomecanica.trim() : '',
    variante_inicial: typeof item.variante_inicial === 'string' ? item.variante_inicial.trim() : '',
    variante_avanzada: typeof item.variante_avanzada === 'string' ? item.variante_avanzada.trim() : '',
  };
}

export function normalizeRoutine(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const titulo = typeof raw.titulo === 'string' ? raw.titulo.trim() : '';
  const rawEjercicios = Array.isArray(raw.ejercicios) ? raw.ejercicios : [];
  const ejercicios = rawEjercicios.map(normalizeExercise).filter(Boolean);
  if (!titulo || ejercicios.length === 0) return null;

  const fecha =
    typeof raw.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.fecha.trim())
      ? raw.fecha.trim()
      : '';
  const dia = Number.isFinite(Number(raw.dia)) && Number(raw.dia) > 0 ? Number(raw.dia) : null;

  return {
    fecha,
    dia,
    titulo,
    estructura: typeof raw.estructura === 'string' ? raw.estructura.trim() : '',
    ejercicios,
    dato_anatomico: typeof raw.dato_anatomico === 'string' ? raw.dato_anatomico.trim() : '',
  };
}

export function validateAndParseRoutineJSON(rawText) {
  const clean = typeof rawText === 'string' ? rawText.trim() : '';
  if (!clean) {
    throw new Error('Pegá el JSON de la rutina antes de cargarla.');
  }

  let parsed;
  try {
    parsed = JSON.parse(clean);
  } catch {
    throw new Error('El texto no es un JSON válido. Revisá llaves, comillas y comas.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('El JSON debe ser un objeto con la estructura de la rutina.');
  }

  if (typeof parsed.titulo !== 'string' || !parsed.titulo.trim()) {
    throw new Error('Falta el campo obligatorio "titulo" en el JSON.');
  }

  if (!Array.isArray(parsed.ejercicios) || parsed.ejercicios.length === 0) {
    throw new Error('El JSON debe incluir una lista "ejercicios" con al menos un ejercicio.');
  }

  const normalized = normalizeRoutine(parsed);
  if (!normalized || normalized.ejercicios.length === 0) {
    throw new Error('Cada ejercicio dentro de "ejercicios" debe incluir al menos "nombre".');
  }

  return normalized;
}

function normalizeEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const status = VALID_STATUSES.includes(entry.status) ? entry.status : null;
  const routine = normalizeRoutine(entry.routine);
  const routineText = typeof entry.routineText === 'string' ? entry.routineText : '';
  if (!status && !routine && !routineText) return null;

  return {
    status: status || 'pending',
    reason: typeof entry.reason === 'string' ? entry.reason : '',
    reasonOther: typeof entry.reasonOther === 'string' ? entry.reasonOther : '',
    notes: typeof entry.notes === 'string' ? entry.notes : '',
    pain: Array.isArray(entry.pain)
      ? entry.pain.filter((p) => VALID_PAIN.includes(p))
      : ['none'],
    routine,
    routineText,
    updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
  };
}

export function normalizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const rawEntries = raw.entries && typeof raw.entries === 'object' ? raw.entries : {};
  const rawDays = raw.days && typeof raw.days === 'object' ? raw.days : {};
  const chatHistory = Array.isArray(raw.chatHistory) ? raw.chatHistory : [];

  const startDate =
    typeof settings.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(settings.startDate)
      ? settings.startDate
      : base.settings.startDate;

  const normalizedEntries = {};
  for (const [key, value] of Object.entries(rawEntries)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    const normalized = normalizeEntry(value);
    if (normalized) {
      normalizedEntries[key] = normalized;
    }
  }

  // Migración retrocompatible desde v1 (days: 1..30) si aún no existen entries
  if (Object.keys(normalizedEntries).length === 0 && Object.keys(rawDays).length > 0) {
    for (let i = 1; i <= 30; i += 1) {
      const entry = rawDays[String(i)] || rawDays[i];
      const normalized = normalizeEntry(entry);
      if (normalized) {
        const dateISO = getDayDate(startDate, i);
        normalizedEntries[dateISO] = normalized;
      }
    }
  }

  return {
    version: 2,
    settings: {
      startDate,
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
    entries: normalizedEntries,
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
  if (!parsed.settings && !parsed.entries && !parsed.days) {
    throw new Error('El archivo no coincide con el formato de respaldo de Calistibro.');
  }
  return normalizeState(parsed);
}
