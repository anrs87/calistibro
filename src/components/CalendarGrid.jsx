import {
  formatMonthTitle,
  formatShortDate,
  getFirstWeekdayOffset,
  getMonthDates,
  getMonthKey,
  shiftMonthKey,
} from '../utils/dates.js';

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

const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function CalendarGrid({
  entries,
  mediaDates,
  activeMonth,
  todayISO,
  availableMonths,
  onChangeMonth,
  onSelectDate,
}) {
  const currentMonthKey = getMonthKey(todayISO);
  const canGoNext = activeMonth < currentMonthKey;
  const monthDates = getMonthDates(activeMonth);
  const leadingEmpty = getFirstWeekdayOffset(activeMonth);

  return (
    <section aria-labelledby="calendar-heading" className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="calendar-heading" className="text-base font-semibold text-[#ECEFF4]">
            Calendario · {formatMonthTitle(activeMonth)}
          </h2>
          <p className="text-xs text-[#94A0B0]">
            Tocá el día actual o cualquier día anterior para registrar rutina, estado y notas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(activeMonth, -1))}
            aria-label="Mes anterior"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[#232830] bg-[#14171B] text-sm font-medium text-[#ECEFF4] hover:border-[#374151] hover:bg-[#1B1F25]"
          >
            &lt;
          </button>

          {availableMonths.length > 1 && (
            <select
              aria-label="Seleccionar mes"
              value={activeMonth}
              onChange={(e) => onChangeMonth(e.target.value)}
              className="min-h-[38px] rounded-lg border border-[#232830] bg-[#14171B] px-2.5 text-xs font-medium text-[#ECEFF4]"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthTitle(m)}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => onChangeMonth(shiftMonthKey(activeMonth, 1))}
            aria-label="Mes siguiente"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[#232830] bg-[#14171B] text-sm font-medium text-[#ECEFF4] hover:border-[#374151] hover:bg-[#1B1F25] disabled:cursor-not-allowed disabled:opacity-40"
          >
            &gt;
          </button>

          {activeMonth !== currentMonthKey && (
            <button
              type="button"
              onClick={() => onChangeMonth(currentMonthKey)}
              className="min-h-[38px] rounded-lg border border-emerald-700/60 bg-emerald-950/30 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/60"
            >
              Hoy
            </button>
          )}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-[#94A0B0]">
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
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-400" />
          Rutina
        </span>
      </div>

      <div className="mb-1.5 grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEKDAY_HEADERS.map((wd) => (
          <div
            key={wd}
            className="text-center text-[11px] font-medium uppercase tracking-wide text-[#6E7A8A]"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {Array.from({ length: leadingEmpty }, (_, idx) => (
          <div key={`empty-${idx}`} aria-hidden="true" />
        ))}

        {monthDates.map((dateISO) => {
          const dayNum = Number(dateISO.slice(8, 10));
          const entry = entries[dateISO];
          const status = entry?.status || 'pending';
          const isToday = dateISO === todayISO;
          const isLocked = dateISO > todayISO;
          const hasPain =
            entry &&
            Array.isArray(entry.pain) &&
            entry.pain.some((p) => p !== 'none');
          const hasNotes = Boolean(entry?.notes?.trim());
          const hasRoutine = Boolean(
            entry?.routine || entry?.routineText?.trim() || mediaDates?.has(dateISO)
          );
          const dateLabel = formatShortDate(dateISO);

          return (
            <button
              key={dateISO}
              type="button"
              disabled={isLocked}
              onClick={() => onSelectDate(dateISO)}
              aria-label={`${dateLabel}: ${
                isLocked ? 'bloqueado hasta su fecha' : STATUS_LABELS[status]
              }`}
              className={`relative flex min-h-[58px] flex-col items-start justify-between rounded-lg border p-1.5 text-left transition-colors sm:min-h-[68px] sm:p-2.5 ${
                isLocked
                  ? 'cursor-not-allowed border-[#1B1F25] bg-[#101215] text-[#525D6D]'
                  : STATUS_STYLES[status]
              } ${isToday ? 'ring-2 ring-emerald-400/80 ring-offset-2 ring-offset-[#0C0E10]' : ''}`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="font-mono-num text-xs font-semibold leading-none sm:text-sm">
                  {dayNum}
                </span>
                <div className="flex items-center gap-1">
                  {hasRoutine && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-sky-400"
                      title="Rutina guardada"
                    />
                  )}
                  {hasPain && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-amber-400"
                      title="Molestia articular registrada"
                    />
                  )}
                </div>
              </div>

              <div className="mt-1 flex w-full items-center justify-between gap-1">
                {isToday ? (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                    Hoy
                  </span>
                ) : (
                  <span className="truncate text-[10px] leading-tight opacity-75 sm:text-[11px]">
                    {hasNotes ? 'Nota' : ''}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
