export default function AnalyticsPanel({ analytics, onAskCoachAboutAlert }) {
  const {
    realCompletionRate,
    elapsedDays,
    completedCount,
    partialCount,
    missedCount,
    frictionInsight,
    biomechanicalAlert,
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
                    `Tuve molestia en ${biomechanicalAlert.jointLabel.toLowerCase()} dos días seguidos (Días ${biomechanicalAlert.days[0]} y ${biomechanicalAlert.days[1]}). ¿Qué ajuste de postura o variante de menor palanca me recomendás?`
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
    </section>
  );
}
