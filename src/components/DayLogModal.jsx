import { useEffect, useState } from 'react';
import { formatLongDate } from '../utils/dates.js';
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
  {
    id: 'pending',
    title: 'Solo rutina',
    desc: 'Guardar sin marcar aún',
    activeClass: 'border-sky-500 bg-sky-950/40 text-sky-200',
  },
];

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no compatible.'));
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export default function DayLogModal({
  dateISO,
  initialEntry,
  onSave,
  onClear,
  onClose,
}) {
  const [status, setStatus] = useState(initialEntry?.status || 'completed');
  const [reason, setReason] = useState(initialEntry?.reason || '');
  const [reasonOther, setReasonOther] = useState(initialEntry?.reasonOther || '');
  const [notes, setNotes] = useState(initialEntry?.notes || '');
  const [routineText, setRoutineText] = useState(initialEntry?.routineText || '');
  const [routineImage, setRoutineImage] = useState(initialEntry?.routineImage || '');
  const [imageError, setImageError] = useState('');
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

  const handleImageFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setImageError('');
    try {
      const compressed = await compressImageFile(file);
      setRoutineImage(compressed);
    } catch (err) {
      setImageError(err?.message || 'No se pudo procesar la imagen.');
    }
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(file);
          break;
        }
      }
    }
  };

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
    onSave(dateISO, {
      status,
      reason: showReasonMenu ? reason : '',
      reasonOther: showReasonMenu && reason === 'other' ? reasonOther.trim() : '',
      notes: notes.trim(),
      pain,
      routineText: routineText.trim(),
      routineImage,
      updatedAt: new Date().toISOString(),
    });
  };

  const dateText = formatLongDate(dateISO);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-modal-title"
      onPaste={handlePaste}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="safe-bottom max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-[#232830] bg-[#14171B] p-5 sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#94A0B0]">{dateISO}</p>
            <h2 id="day-modal-title" className="mt-0.5 text-xl font-semibold text-[#ECEFF4]">
              {dateText}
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
            <div className="grid grid-cols-2 gap-2">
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

          <div className="rounded-xl border border-[#232830] bg-[#0C0E10] p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label htmlFor="day-routine" className="text-sm font-medium text-[#ECEFF4]">
                Rutina del día (Gemini Task)
              </label>
              <label className="cursor-pointer rounded-lg border border-[#232830] bg-[#14171B] px-2.5 py-1 text-xs font-medium text-[#94A0B0] hover:text-[#ECEFF4]">
                Subir imagen
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageFile(file);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <textarea
              id="day-routine"
              rows={4}
              value={routineText}
              onChange={(e) => setRoutineText(e.target.value)}
              placeholder="Pegá acá la rutina que te envió Gemini Task (ejercicios, series, vueltas). También podés pegar la imagen directo con Ctrl+V."
              className="w-full rounded-lg border border-[#232830] bg-[#14171B] p-3 text-sm text-[#ECEFF4] placeholder:text-[#5E6A7D]"
            />
            {imageError && <p className="mt-1.5 text-xs text-rose-400">{imageError}</p>}
            {routineImage && (
              <div className="mt-3 space-y-2">
                <img
                  src={routineImage}
                  alt={`Rutina del ${dateText}`}
                  className="max-h-64 w-full rounded-lg border border-[#232830] object-contain bg-[#14171B]"
                />
                <button
                  type="button"
                  onClick={() => setRoutineImage('')}
                  className="rounded-lg border border-[#232830] px-3 py-1.5 text-xs font-medium text-[#94A0B0] hover:border-rose-800 hover:text-rose-300"
                >
                  Quitar imagen
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
            {initialEntry ? (
              <button
                type="button"
                onClick={() => onClear(dateISO)}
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
