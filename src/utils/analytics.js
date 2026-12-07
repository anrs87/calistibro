import { getCurrentProgramDay, getDayDate, getWeekdayIndex, getWeekdayName } from './dates.js';
import { REASON_OPTIONS } from './storage.js';

function getReasonLabel(id) {
  return REASON_OPTIONS.find((r) => r.id === id)?.label || '';
}

export function computeAnalytics(days, startDate) {
  const rawCurrentDay = getCurrentProgramDay(startDate);
  const currentDay = Math.max(0, Math.min(30, rawCurrentDay));

  let completedCount = 0;
  let partialCount = 0;
  let missedCount = 0;
  let loggedCount = 0;
  let highestLoggedDay = 0;

  for (let d = 1; d <= 30; d += 1) {
    const entry = days[String(d)];
    if (!entry) continue;
    loggedCount += 1;
    highestLoggedDay = d;
    if (entry.status === 'completed') completedCount += 1;
    else if (entry.status === 'partial') partialCount += 1;
    else if (entry.status === 'missed') missedCount += 1;
  }

  const executedCount = completedCount + partialCount;
  const elapsedDays = Math.max(currentDay, highestLoggedDay);
  const overallProgressPct = Math.round((completedCount / 30) * 100);
  const realCompletionRate =
    elapsedDays > 0 ? Math.round((executedCount / elapsedDays) * 100) : null;

  // Racha consecutiva: cuenta hacia atrás desde el último día activo (currentDay o highestLoggedDay)
  let streak = 0;
  const anchorDay = Math.max(currentDay, highestLoggedDay);
  if (anchorDay >= 1) {
    let cursor = anchorDay;
    // Si el día actual aún está pendiente (sin registro hoy), la racha se evalúa hasta ayer
    if (cursor === currentDay && !days[String(cursor)] && cursor > 1) {
      cursor -= 1;
    }
    while (cursor >= 1) {
      const entry = days[String(cursor)];
      if (entry && (entry.status === 'completed' || entry.status === 'partial')) {
        streak += 1;
        cursor -= 1;
      } else {
        break;
      }
    }
  }

  // Diagnóstico de fricción por día de la semana
  const weekdayStats = Array.from({ length: 7 }, (_, idx) => ({
    idx,
    name: getWeekdayName(idx),
    total: 0,
    friction: 0,
    reasons: {},
  }));

  for (let d = 1; d <= 30; d += 1) {
    const entry = days[String(d)];
    if (!entry) continue;
    const dateISO = getDayDate(startDate, d);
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

  // Alerta biomecánica: molestias lumbares o de rodillas 2 días seguidos
  const biomechanicalAlerts = [];
  for (let d = 1; d < 30; d += 1) {
    const prev = days[String(d)];
    const next = days[String(d + 1)];
    if (!prev || !next) continue;

    const prevPain = prev.pain || [];
    const nextPain = next.pain || [];

    if (prevPain.includes('lumbar') && nextPain.includes('lumbar')) {
      biomechanicalAlerts.push({
        joint: 'lumbar',
        jointLabel: 'Lumbar',
        days: [d, d + 1],
        message: `Registraste molestia lumbar dos días seguidos (Días ${d} y ${d + 1}). Revisá la alineación de la pelvis y reducí el rango de movimiento antes de la próxima sesión.`,
      });
    }

    if (prevPain.includes('knees') && nextPain.includes('knees')) {
      biomechanicalAlerts.push({
        joint: 'knees',
        jointLabel: 'Rodillas',
        days: [d, d + 1],
        message: `Registraste molestia en rodillas dos días seguidos (Días ${d} y ${d + 1}). Revisá la postura al bajar (rodillas alineadas con la punta del pie) o reducí la profundidad.`,
      });
    }
  }

  const latestBiomechanicalAlert =
    biomechanicalAlerts.length > 0
      ? biomechanicalAlerts[biomechanicalAlerts.length - 1]
      : null;

  return {
    rawCurrentDay,
    currentDay,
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
  };
}
