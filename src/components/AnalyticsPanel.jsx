import { formatShortDate } from '../utils/dates.js';

const NOTE_STATUS_BADGE = {
  completed: { label: 'Realizado', cls: 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300' },
  partial: { label: 'Parcial', cls: 'border-amber-700/60 bg-amber-950/40 text-amber-300' },
  missed: { label: 'No realizado', cls: 'border-rose-800/60 bg-rose-950/40 text-rose-300' },
  pending: { label: 'Pendiente', cls: 'border-[#3B4252] bg-[#0C0E10] text-[#94A0B0]' },
};

export default function AnalyticsPanel({ analytics, onAskCoachAboutAlert, onSelectDate }) {
  const {
    realCompletionRate,
    elapsedDays,
    completedCount,
    partialCount,
    missedCount,
    frictionInsight,
    biomechanicalAlert,
    monthNotes = [],
  } = analytics;

  return (
    <section aria-labelledby="analytics-heading" className="mt-8">
      <h2 id="analytics-heading" className="mb-3 text-base font-semibold text-[#ECEFF4]">
        Diagnóstico y patrones
      </h2>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-[#232830] bg-[#14171B] p-4">
          <p className="text-xs font-medium text-[#94A0B0]">Tasa de cumplimiento real</p>
          {realCompletionRate === null ? (
            <p className="mt-2 text-sm text-[#94A0B0]">
              Sin días transcurridos aún. Registrá tu primer entrenamiento para calcular la adherencia.
            </p>
          ) : (
            <>
              <p className="font-mono-num mt-1.5 text-2xl font-bold text-[#ECEFF4]">
                {realCompletionRate}%
              </p>
              <p className="mt-1 text-xs text-[#94A0B0]">
                {completedCount} completas, {partialCount} parciales y {missedCount} omitidas en{' '}
                {elapsedDays} {elapsedDays === 1 ? 'día transcurrido' : 'días transcurridos'}.
              </p>
            </>
          )}
        </div>

        <div className="rounded-xl border border-[#232830] bg-[#14171B] p-4">
          <p className="text-xs font-medium text-[#94A0B0]">Diagnóstico de fricción</p>
          {!frictionInsight ? (
            <p className="mt-2 text-sm text-[#94A0B0]">
              Sin patrones de abandono detectados todavía. Los días parciales u omitidos aparecerán aquí.
            </p>
          ) : (
            <>
              <p className="mt-1.5 text-sm font-medium text-[#ECEFF4]">{frictionInsight.message}</p>
              {frictionInsight.topReason && (
                <p className="mt-1.5 text-xs text-[#94A0B0]">
                  Motivo frecuente: {frictionInsight.topReason}
                </p>
              )}
            </>
          )}
        </div>

        <div
          className={`rounded-xl border p-4 ${
            biomechanicalAlert
              ? 'border-amber-700/60 bg-amber-950/20'
              : 'border-[#232830] bg-[#14171B]'
          }`}
        >
          <p className="text-xs font-medium text-[#94A0B0]">Alerta biomecánica</p>
          {!biomechanicalAlert ? (
            <p className="mt-2 text-sm text-[#94A0B0]">
              Sin alertas consecutivas en lumbar o rodillas. Si sentís molestia dos días seguidos, se avisará acá.
            </p>
          ) : (
            <div className="mt-1.5">
              <p className="text-sm font-medium text-amber-200">{biomechanicalAlert.message}</p>
              <button
                type="button"
                onClick={() =>
                  onAskCoachAboutAlert(
                    `Tuve molestia en ${biomechanicalAlert.jointLabel.toLowerCase()} dos días seguidos (${biomechanicalAlert.dates[0]} y ${biomechanicalAlert.dates[1]}). ¿Qué ajuste de postura o variante de menor palanca me recomendás?`
                  )
                }
                className="mt-3 min-h-[44px] rounded-lg border border-amber-600/60 bg-amber-950/50 px-3 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-900/50"
              >
                Consultar al entrenador
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-[#232830] bg-[#14171B] p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#ECEFF4]">Notas del mes</h3>
          <span className="font-mono-num text-xs text-[#94A0B0]">
            {monthNotes.length} {monthNotes.length === 1 ? 'nota' : 'notas'}
          </span>
        </div>

        {monthNotes.length === 0 ? (
          <p className="mt-2 text-sm text-[#94A0B0]">
            Todavía no hay notas registradas en este mes.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {monthNotes.map((item) => {
              const badge = NOTE_STATUS_BADGE[item.status] || NOTE_STATUS_BADGE.pending;
              return (
                <li key={item.dateISO}>
                  <button
                    type="button"
                    onClick={() => onSelectDate(item.dateISO)}
                    className="flex w-full flex-col gap-1.5 rounded-lg border border-[#232830] bg-[#0C0E10] p-3 text-left transition-colors hover:border-[#374151]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#ECEFF4]">
                        {formatShortDate(item.dateISO)}
                      </span>
                      <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-sm text-[#C6CFD9]">{item.notes}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
