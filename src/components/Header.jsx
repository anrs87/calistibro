import { formatLongDate, formatMonthTitle } from '../utils/dates.js';

export default function Header({
  analytics,
  todayISO,
  activeMonth,
  settings,
  user,
  syncStatus,
  onOpenTodayLog,
  onOpenCoach,
  onOpenSettings,
}) {
  const { totalDaysInMonth, streak, completedCount, partialCount, overallProgressPct } =
    analytics;

  const dayHeading = formatMonthTitle(activeMonth);
  const subLabel = `${formatLongDate(todayISO)} · Recordatorio ${settings.reminderTime} h`;

  return (
    <header className="border-b border-[#232830] bg-[#0C0E10]">
      <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="./icon.svg"
              alt="Logo Calistibro"
              className="h-9 w-9 rounded-lg border border-[#232830]"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-[#ECEFF4] sm:text-lg">
                  Calistibro
                </h1>
                <span className="font-mono-num rounded border border-[#232830] bg-[#14171B] px-1.5 py-0.5 text-[11px] text-[#94A0B0]">
                  v2.1
                </span>
              </div>
              <p className="text-xs text-[#94A0B0]">15 minutos diarios en casa</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenCoach()}
              className="min-h-[44px] rounded-lg border border-[#232830] bg-[#14171B] px-3.5 text-sm font-medium text-[#ECEFF4] transition-colors hover:border-[#374151] hover:bg-[#1B1F25] active:scale-[0.99]"
            >
              Entrenador
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] rounded-lg border border-[#232830] bg-[#14171B] px-3.5 text-sm font-medium text-[#94A0B0] transition-colors hover:border-[#374151] hover:bg-[#1B1F25] hover:text-[#ECEFF4] active:scale-[0.99]"
            >
              {user
                ? syncStatus === 'syncing'
                  ? 'Sincronizando...'
                  : syncStatus === 'error'
                  ? 'Error nube'
                  : 'Nube activa'
                : 'Ajustes'}
            </button>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-[#232830] bg-[#14171B] p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#94A0B0]">{subLabel}</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="text-2xl font-bold tracking-tight text-[#ECEFF4] sm:text-3xl">
                  {dayHeading}
                </h2>
                <span className="font-mono-num text-sm font-medium text-emerald-400">
                  Racha: {streak} {streak === 1 ? 'día' : 'días'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenTodayLog(todayISO)}
              className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#08130E] transition-colors hover:bg-emerald-400 active:scale-[0.99] sm:w-auto"
            >
              Registrar hoy
            </button>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs text-[#94A0B0]">
              <span>Progreso de {dayHeading}</span>
              <span className="font-mono-num text-[#ECEFF4]">
                {completedCount}/{totalDaysInMonth} días ({overallProgressPct}%)
                {partialCount > 0 ? ` · ${partialCount} parcial` : ''}
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[#0C0E10]"
              role="progressbar"
              aria-valuenow={overallProgressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progreso de ${dayHeading}`}
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${overallProgressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
