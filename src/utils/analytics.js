import {
  addDays,
  formatShortDate,
  getCurrentMonthKey,
  getMonthDates,
  getMonthKey,
  getWeekdayIndex,
  getWeekdayName,
} from './dates.js';
import { REASON_OPTIONS } from './storage.js';

function getReasonLabel(id) {
  return REASON_OPTIONS.find((r) => r.id === id)?.label || '';
}

function isExecutedStatus(status) {
  return status === 'completed' || status === 'partial';
}

export function computeAnalytics(entries, monthKey, todayISO) {
  const safeEntries = entries && typeof entries === 'object' ? entries : {};
  const currentMonthKey = getMonthKey(todayISO) || getCurrentMonthKey();
  const monthDates = getMonthDates(monthKey);
  const totalDaysInMonth = monthDates.length;
  const isCurrentMonth = monthKey === currentMonthKey;
  const isPastMonth = monthKey < currentMonthKey;

  let completedCount = 0;
  let partialCount = 0;
  let missedCount = 0;
  let loggedCount = 0;
  let highestLoggedDayOfMonth = 0;
  const monthNotes = [];

  monthDates.forEach((dateISO, idx) => {
    const entry = safeEntries[dateISO];
    if (!entry) return;

    if (entry.notes && entry.notes.trim()) {
      monthNotes.push({
        dateISO,
        status: entry.status || 'pending',
        notes: entry.notes.trim(),
      });
    }

    if (entry.status === 'completed' || entry.status === 'partial' || entry.status === 'missed') {
      loggedCount += 1;
      highestLoggedDayOfMonth = idx + 1;
      if (entry.status === 'completed') completedCount += 1;
      else if (entry.status === 'partial') partialCount += 1;
      else if (entry.status === 'missed') missedCount += 1;
    }
  });

  const executedCount = completedCount + partialCount;
  let elapsedDays = 0;
  if (isPastMonth) {
    elapsedDays = totalDaysInMonth;
  } else if (isCurrentMonth) {
    const todayDayOfMonth = Number(todayISO.slice(8, 10)) || 0;
    elapsedDays = Math.max(todayDayOfMonth, highestLoggedDayOfMonth);
  }

  const overallProgressPct =
    totalDaysInMonth > 0 ? Math.round((completedCount / totalDaysInMonth) * 100) : 0;
  const realCompletionRate =
    elapsedDays > 0 ? Math.round((executedCount / elapsedDays) * 100) : null;

  // Racha consecutiva global hacia atrás desde hoy (o ayer si hoy aún no tiene registro completado/parcial)
  let streak = 0;
  let cursor = todayISO;
  const todayEntry = safeEntries[cursor];
  if (!todayEntry || !isExecutedStatus(todayEntry.status)) {
    cursor = addDays(cursor, -1);
  }
  while (safeEntries[cursor] && isExecutedStatus(safeEntries[cursor].status)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  // Diagnóstico de fricción por día de la semana dentro del mes
  const weekdayStats = Array.from({ length: 7 }, (_, idx) => ({
    idx,
    name: getWeekdayName(idx),
    total: 0,
    friction: 0,
    reasons: {},
  }));

  for (const dateISO of monthDates) {
    const entry = safeEntries[dateISO];
    if (!entry) continue;
    if (!['completed', 'partial', 'missed'].includes(entry.status)) continue;

    const wd = getWeekdayIndex(dateISO);
    const bucket = weekdayStats[wd];
    bucket.total += 1;
    if (entry.status === 'partial' || entry.status === 'missed') {
      bucket.friction += 1;
      if (entry.reason) {
        const label =
          entry.reason === 'other' && entry.reasonOther.trim()
            ? entry.reasonOther.trim()
            : getReasonLabel(entry.reason);
        if (label) {
          bucket.reasons[label] = (bucket.reasons[label] || 0) + 1;
        }
      }
    }
  }

  const frictionDays = weekdayStats
    .filter((w) => w.friction > 0)
    .sort((a, b) => {
      if (b.friction !== a.friction) return b.friction - a.friction;
      return b.friction / b.total - a.friction / a.total;
    });

  let frictionInsight = null;
  if (frictionDays.length > 0) {
    const top = frictionDays[0];
    const topReasonEntry = Object.entries(top.reasons).sort((a, b) => b[1] - a[1])[0];
    const topReason = topReasonEntry ? topReasonEntry[0] : null;
    frictionInsight = {
      weekday: top.name,
      frictionCount: top.friction,
      totalOnWeekday: top.total,
      topReason,
      message: `Los ${top.name} suele caer tu adherencia (${top.friction} de ${top.total} sesiones parciales u omitidas). Programá una versión más suave ese día.`,
    };
  }

  // Alerta biomecánica: molestias lumbares o de rodillas 2 días seguidos en el mes
  const biomechanicalAlerts = [];
  for (let i = 0; i < monthDates.length - 1; i += 1) {
    const prevDate = monthDates[i];
    const nextDate = monthDates[i + 1];
    const prev = safeEntries[prevDate];
    const next = safeEntries[nextDate];
    if (!prev || !next) continue;

    const prevPain = prev.pain || [];
    const nextPain = next.pain || [];

    if (prevPain.includes('lumbar') && nextPain.includes('lumbar')) {
      const prevLabel = formatShortDate(prevDate);
      const nextLabel = formatShortDate(nextDate);
      biomechanicalAlerts.push({
        joint: 'lumbar',
        jointLabel: 'Lumbar',
        dates: [prevLabel, nextLabel],
        message: `Registraste molestia lumbar dos días seguidos (${prevLabel} y ${nextLabel}). Revisá la alineación de la pelvis y reducí el rango de movimiento antes de la próxima sesión.`,
      });
    }

    if (prevPain.includes('knees') && nextPain.includes('knees')) {
      const prevLabel = formatShortDate(prevDate);
      const nextLabel = formatShortDate(nextDate);
      biomechanicalAlerts.push({
        joint: 'knees',
        jointLabel: 'Rodillas',
        dates: [prevLabel, nextLabel],
        message: `Registraste molestia en rodillas dos días seguidos (${prevLabel} y ${nextLabel}). Revisá la postura al bajar (rodillas alineadas con la punta del pie) o reducí la profundidad.`,
      });
    }
  }

  const latestBiomechanicalAlert =
    biomechanicalAlerts.length > 0
      ? biomechanicalAlerts[biomechanicalAlerts.length - 1]
      : null;

  const monthSet = new Set([currentMonthKey]);
  for (const dateISO of Object.keys(safeEntries)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
      monthSet.add(getMonthKey(dateISO));
    }
  }
  const availableMonths = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

  return {
    monthKey,
    totalDaysInMonth,
    isCurrentMonth,
    isPastMonth,
    elapsedDays,
    completedCount,
    partialCount,
    missedCount,
    executedCount,
    loggedCount,
    overallProgressPct,
    realCompletionRate,
    streak,
    frictionInsight,
    biomechanicalAlert: latestBiomechanicalAlert,
    monthNotes,
    availableMonths,
  };
}
