import { formatShortDate, getDayDate } from '../utils/dates.js';

const STATUS_STYLES = {
  pending:
    'border-[#232830] bg-[#14171B] text-[#94A0B0] hover:border-[#3B4252] hover:text-[#ECEFF4]',
  completed:
    'border-emerald-700/60 bg-emerald-950/50 text-emerald-300 hover:border-emerald-500/80',
  partial:
    'border-amber-700/60 bg-amber-950/40 text-amber-300 hover:border-amber-500/80',
  missed:
    'border-rose-800/60 bg-rose-950/40 text-rose-300 hover:border-rose-600/80',
};

const STATUS_LABELS = {
  pending: 'Pendiente',
  completed: 'Realizado',
  partial: 'Parcial',
  missed: 'No realizado',
};

export default function CalendarGrid({ days, startDate, rawCurrentDay, onSelectDay }) {
  const maxEditableDay = rawCurrentDay < 1 ? 1 : Math.min(30, rawCurrentDay);

  return (
    <section aria-labelledby="calendar-heading" className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="calendar-heading" className="text-base font-semibold text-[#ECEFF4]">
            Calendario de 30 días
          </h2>
          <p className="text-xs text-[#94A0B0]">
            Tocá el día actual o cualquier día anterior para registrar o editar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#94A0B0]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-[#3B4252] bg-[#14171B]" />
            Pendiente
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Realizado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Parcial
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
            No realizado
          </span>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 sm:gap-2.5">
        {Array.from({ length: 30 }, (_, idx) => {
          const dayNum = idx + 1;
          const entry = days[String(dayNum)];
          const status = entry?.status || 'pending';
          const isToday = dayNum === rawCurrentDay;
          const isLocked = dayNum > maxEditableDay;
          const hasPain =
            entry &&
            Array.isArray(entry.pain) &&
            entry.pain.some((p) => p !== 'none');
          const dateLabel = formatShortDate(getDayDate(startDate, dayNum));

          return (
            <button
              key={dayNum}
              type="button"
              disabled={isLocked}
              onClick={() => onSelectDay(dayNum)}
              aria-label={`Día ${dayNum} (${dateLabel}): ${
                isLocked ? 'bloqueado hasta su fecha' : STATUS_LABELS[status]
              }`}
              className={`relative flex min-h-[58px] flex-col items-start justify-between rounded-lg border p-2 text-left transition-colors sm:min-h-[68px] sm:p-2.5 ${
                isLocked
                  ? 'cursor-not-allowed border-[#1B1F25] bg-[#101215] text-[#525D6D]'
                  : STATUS_STYLES[status]
              } ${isToday ? 'ring-2 ring-emerald-400/80 ring-offset-2 ring-offset-[#0C0E10]' : ''}`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="font-mono-num text-sm font-semibold leading-none">
                  {dayNum}
                </span>
                {hasPain && (
                  <span
                    className="h-2 w-2 rounded-full bg-amber-400"
                    title="Molestia articular registrada"
                  />
                )}
                {isToday && !hasPain && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                    Hoy
                  </span>
                )}
              </div>

              <span className="mt-1 truncate text-[11px] leading-tight opacity-85">
                {dateLabel}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
