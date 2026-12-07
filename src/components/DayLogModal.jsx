import { useEffect, useState } from 'react';
import { formatLongDate, getDayDate } from '../utils/dates.js';
import { JOINT_OPTIONS, REASON_OPTIONS } from '../utils/storage.js';

const STATUS_CHOICES = [
  {
    id: 'completed',
    title: 'Completado',
    desc: '15 minutos completos',
    activeClass: 'border-emerald-500 bg-emerald-950/50 text-emerald-200',
  },
  {
    id: 'partial',
    title: 'Parcial',
    desc: 'Menos ejercicios o vueltas',
    activeClass: 'border-amber-500 bg-amber-950/40 text-amber-200',
  },
  {
    id: 'missed',
    title: 'No realizado',
    desc: 'Día omitido',
    activeClass: 'border-rose-500 bg-rose-950/40 text-rose-200',
  },
];

export default function DayLogModal({
  dayNumber,
  startDate,
  initialEntry,
  onSave,
  onClear,
  onClose,
}) {
  const [status, setStatus] = useState(initialEntry?.status || 'completed');
  const [reason, setReason] = useState(initialEntry?.reason || '');
  const [reasonOther, setReasonOther] = useState(initialEntry?.reasonOther || '');
  const [notes, setNotes] = useState(initialEntry?.notes || '');
  const [pain, setPain] = useState(
    initialEntry?.pain && initialEntry.pain.length > 0 ? initialEntry.pain : ['none']
  );

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const showReasonMenu = status === 'partial' || status === 'missed';

  const togglePain = (id) => {
    if (id === 'none') {
      setPain(['none']);
      return;
    }
    setPain((prev) => {
      const filtered = prev.filter((item) => item !== 'none');
      if (filtered.includes(id)) {
        const next = filtered.filter((item) => item !== id);
        return next.length === 0 ? ['none'] : next;
      }
      return [...filtered, id];
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(dayNumber, {
      status,
      reason: showReasonMenu ? reason : '',
      reasonOther: showReasonMenu && reason === 'other' ? reasonOther.trim() : '',
      notes: notes.trim(),
      pain,
      updatedAt: new Date().toISOString(),
    });
  };

  const dateText = formatLongDate(getDayDate(startDate, dayNumber));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="safe-bottom max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-[#232830] bg-[#14171B] p-5 sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#94A0B0]">{dateText}</p>
            <h2 id="day-modal-title" className="mt-0.5 text-xl font-semibold text-[#ECEFF4]">
              Registro del Día {dayNumber}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#232830] bg-[#0C0E10] text-sm font-medium text-[#94A0B0] hover:text-[#ECEFF4]"
          >
            Cerrar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-[#ECEFF4]">
              Estado de cumplimiento
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {STATUS_CHOICES.map((choice) => {
                const selected = status === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => setStatus(choice.id)}
                    aria-pressed={selected}
                    className={`min-h-[56px] rounded-lg border p-3 text-left transition-colors ${
                      selected
                        ? choice.activeClass
                        : 'border-[#232830] bg-[#0C0E10] text-[#94A0B0] hover:border-[#3B4252] hover:text-[#ECEFF4]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{choice.title}</div>
                    <div className="mt-0.5 text-xs opacity-80">{choice.desc}</div>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {showReasonMenu && (
            <div>
              <label
                htmlFor="reason-select"
                className="mb-2 block text-sm font-medium text-[#ECEFF4]"
              >
                Motivo principal
              </label>
              <select
                id="reason-select"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-sm text-[#ECEFF4]"
              >
                <option value="">Seleccionar un motivo (opcional)</option>
                {REASON_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {reason === 'other' && (
                <input
                  type="text"
                  value={reasonOther}
                  onChange={(e) => setReasonOther(e.target.value)}
                  placeholder="Escribí brevemente qué ocurrió..."
                  maxLength={120}
                  className="mt-2 min-h-[44px] w-full rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-sm text-[#ECEFF4] placeholder:text-[#5E6A7D]"
                />
              )}
            </div>
          )}

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-[#ECEFF4]">
              Dolor o molestia articular
            </legend>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => togglePain('none')}
                aria-pressed={pain.includes('none')}
                className={`min-h-[44px] rounded-lg border px-3.5 text-sm font-medium transition-colors ${
                  pain.includes('none')
                    ? 'border-emerald-500 bg-emerald-950/40 text-emerald-200'
                    : 'border-[#232830] bg-[#0C0E10] text-[#94A0B0] hover:text-[#ECEFF4]'
                }`}
              >
                Sin molestias
              </button>
              {JOINT_OPTIONS.map((joint) => {
                const active = pain.includes(joint.id);
                return (
                  <button
                    key={joint.id}
                    type="button"
                    onClick={() => togglePain(joint.id)}
                    aria-pressed={active}
                    className={`min-h-[44px] rounded-lg border px-3.5 text-sm font-medium transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-950/40 text-amber-200'
                        : 'border-[#232830] bg-[#0C0E10] text-[#94A0B0] hover:text-[#ECEFF4]'
                    }`}
                  >
                    {joint.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="day-notes" className="mb-2 block text-sm font-medium text-[#ECEFF4]">
              Notas y sensaciones
            </label>
            <textarea
              id="day-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: me costó el empuje en las flexiones, sentí pesadas las piernas..."
              className="w-full rounded-lg border border-[#232830] bg-[#0C0E10] p-3 text-sm text-[#ECEFF4] placeholder:text-[#5E6A7D]"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
            {initialEntry ? (
              <button
                type="button"
                onClick={() => onClear(dayNumber)}
                className="min-h-[44px] rounded-lg border border-[#232830] bg-transparent px-4 text-sm font-medium text-[#94A0B0] hover:border-rose-800 hover:text-rose-300"
              >
                Limpiar día
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-emerald-500 px-5 text-sm font-semibold text-[#08130E] transition-colors hover:bg-emerald-400 active:scale-[0.99]"
            >
              Guardar registro
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
