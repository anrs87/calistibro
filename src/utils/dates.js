const WEEKDAYS_ES = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
];

const MONTHS_SHORT_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

const MONTHS_LONG_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function toLocalISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO() {
  return toLocalISO(new Date());
}

export function getTomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toLocalISO(d);
}

export function parseLocalDate(iso) {
  if (!iso || typeof iso !== 'string') return new Date();
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

export function addDays(iso, offset) {
  const date = parseLocalDate(iso);
  date.setDate(date.getDate() + offset);
  return toLocalISO(date);
}

export function getDayDate(startDateISO, dayNumber) {
  return addDays(startDateISO, dayNumber - 1);
}

export function getCurrentProgramDay(startDateISO) {
  const start = parseLocalDate(startDateISO);
  const today = parseLocalDate(getTodayISO());
  const diffMs = today.getTime() - start.getTime();
  return Math.floor(diffMs / 86400000) + 1;
}

export function getWeekdayIndex(iso) {
  return parseLocalDate(iso).getDay();
}

export function getWeekdayName(index, capitalize = false) {
  const name = WEEKDAYS_ES[index] || '';
  if (!capitalize || !name) return name;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function formatShortDate(iso) {
  const d = parseLocalDate(iso);
  const day = d.getDate();
  const month = MONTHS_SHORT_ES[d.getMonth()];
  return `${day} ${month}`;
}

export function formatLongDate(iso) {
  const d = parseLocalDate(iso);
  const weekday = WEEKDAYS_ES[d.getDay()];
  const day = d.getDate();
  const month = MONTHS_SHORT_ES[d.getMonth()];
  return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)} ${day} ${month}`;
}

export function getMonthKey(iso) {
  if (typeof iso === 'string' && /^\d{4}-\d{2}/.test(iso)) {
    return iso.slice(0, 7);
  }
  return getTodayISO().slice(0, 7);
}

export function getCurrentMonthKey() {
  return getMonthKey(getTodayISO());
}

export function getDaysInMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function getMonthDates(monthKey) {
  const count = getDaysInMonth(monthKey);
  return Array.from({ length: count }, (_, idx) => {
    const day = String(idx + 1).padStart(2, '0');
    return `${monthKey}-${day}`;
  });
}

export function shiftMonthKey(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthTitle(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const name = MONTHS_LONG_ES[(m || 1) - 1] || '';
  return `${name} ${y}`;
}

export function getFirstWeekdayOffset(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const dayOfWeek = new Date(y, (m || 1) - 1, 1).getDay();
  return (dayOfWeek + 6) % 7;
}
