import { formatShortDate } from '../utils/dates.js';

export default function Header({
  analytics,
  settings,
  user,
  syncStatus,
  onOpenTodayLog,
  onOpenCoach,
  onOpenSettings,
}) {
  const { rawCurrentDay, currentDay, streak, completedCount, partialCount, overallProgressPct } =
    analytics;

  let dayHeading = `Día ${currentDay} de 30`;
  let subLabel = `Recordatorio diario ${settings.reminderTime} h`;
  let primaryActionDay = currentDay;
  let primaryLabel = `Registrar Día ${currentDay}`;

  if (rawCurrentDay < 1) {
    dayHeading = 'Programa listo';
    subLabel = `Inicia el ${formatShortDate(settings.startDate)} a las ${settings.reminderTime} h`;
    primaryActionDay = 1;
    primaryLabel = 'Previsualizar Día 1';
  } else if (rawCurrentDay > 30) {
    dayHeading = 'Ciclo de 30 días completo';
    subLabel = `Iniciado el ${formatShortDate(settings.startDate)}`;
    primaryActionDay = 30;
    primaryLabel = 'Revisar Día 30';
  }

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
              <h1 className="text-base font-semibold tracking-tight text-[#ECEFF4] sm:text-lg">
                Calistibro 30
              </h1>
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
              onClick={() => onOpenTodayLog(primaryActionDay)}
              className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#08130E] transition-colors hover:bg-emerald-400 active:scale-[0.99] sm:w-auto"
            >
              {primaryLabel}
            </button>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs text-[#94A0B0]">
              <span>Progreso general completado</span>
              <span className="font-mono-num text-[#ECEFF4]">
                {completedCount}/30 días ({overallProgressPct}%)
                {partialCount > 0 ? ` · ${partialCount} parcial` : ''}
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[#0C0E10]"
              role="progressbar"
              aria-valuenow={overallProgressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progreso general del programa de 30 días"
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
