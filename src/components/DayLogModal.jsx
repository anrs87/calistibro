import { useEffect, useState } from 'react';
import { formatLongDate } from '../utils/dates.js';
import {
  compressInfographic,
  deleteInfographic,
  getInfographic,
  saveInfographic,
} from '../utils/mediaDb.js';
import {
  JOINT_OPTIONS,
  REASON_OPTIONS,
  validateAndParseRoutineJSON,
} from '../utils/storage.js';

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

export default function DayLogModal({
  dateISO,
  initialEntry,
  onSave,
  onImportRoutine,
  onMediaChange,
  onClear,
  onClose,
}) {
  const [status, setStatus] = useState(initialEntry?.status || 'completed');
  const [reason, setReason] = useState(initialEntry?.reason || '');
  const [reasonOther, setReasonOther] = useState(initialEntry?.reasonOther || '');
  const [notes, setNotes] = useState(initialEntry?.notes || '');
  const [routine, setRoutine] = useState(initialEntry?.routine || null);
  const [routineText, setRoutineText] = useState(initialEntry?.routineText || '');
  const [pain, setPain] = useState(
    initialEntry?.pain && initialEntry.pain.length > 0 ? initialEntry.pain : ['none']
  );

  // Importador JSON
  const [importerOpen, setImporterOpen] = useState(!initialEntry?.routine);
  const [jsonInput, setJsonInput] = useState('');
  const [useJsonDate, setUseJsonDate] = useState(true);
  const [jsonError, setJsonError] = useState('');
  const [expandedExercise, setExpandedExercise] = useState(0);

  // Infografía en IndexedDB
  const [infographic, setInfographic] = useState(null);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setStatus(initialEntry?.status || 'completed');
    setReason(initialEntry?.reason || '');
    setReasonOther(initialEntry?.reasonOther || '');
    setNotes(initialEntry?.notes || '');
    setRoutine(initialEntry?.routine || null);
    setRoutineText(initialEntry?.routineText || '');
    setPain(initialEntry?.pain && initialEntry.pain.length > 0 ? initialEntry.pain : ['none']);
    setImporterOpen(!initialEntry?.routine);
    setJsonError('');
    setExpandedExercise(0);
  }, [dateISO, initialEntry]);

  useEffect(() => {
    let active = true;
    getInfographic(dateISO).then((record) => {
      if (active) setInfographic(record);
    });
    return () => {
      active = false;
    };
  }, [dateISO]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, onClose]);

  const showReasonMenu = status === 'partial' || status === 'missed';

  const handleImageFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setMediaBusy(true);
    setMediaError('');
    try {
      const compressed = await compressInfographic(file);
      await saveInfographic(dateISO, compressed);
      setInfographic(compressed);
      onMediaChange?.();
    } catch (err) {
      setMediaError(err?.message || 'No se pudo guardar la infografía.');
    } finally {
      setMediaBusy(false);
    }
  };

  const handleDeleteInfographic = async () => {
    setMediaError('');
    try {
      await deleteInfographic(dateISO);
      setInfographic(null);
      setLightboxOpen(false);
      onMediaChange?.();
    } catch (err) {
      setMediaError(err?.message || 'No se pudo borrar la infografía.');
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

  const handleLoadRoutine = () => {
    setJsonError('');
    try {
      const parsed = validateAndParseRoutineJSON(jsonInput);
      const targetDate = useJsonDate && parsed.fecha ? parsed.fecha : dateISO;
      setRoutine(parsed);
      setExpandedExercise(0);
      setJsonInput('');
      setImporterOpen(false);
      onImportRoutine?.(targetDate, parsed);
    } catch (err) {
      setJsonError(err?.message || 'JSON inválido.');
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
      routine,
      routineText: routineText.trim(),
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
      <div className="safe-bottom max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-[#232830] bg-[#14171B] p-5 sm:max-w-2xl sm:rounded-2xl sm:p-6">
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
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-sm font-medium text-[#94A0B0] hover:text-[#ECEFF4]"
          >
            Cerrar
          </button>
        </div>

        {/* Barra de acciones rápidas: Importar JSON + Subir infografía */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setImporterOpen((v) => !v)}
            className="min-h-[40px] rounded-lg border border-sky-700/60 bg-sky-950/30 px-3.5 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-950/60"
          >
            {importerOpen ? 'Ocultar importador JSON' : 'Importar rutina (JSON)'}
          </button>

          <label className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-[#232830] bg-[#0C0E10] px-3.5 text-xs font-semibold text-[#ECEFF4] transition-colors hover:border-[#374151]">
            {mediaBusy
              ? 'Procesando...'
              : infographic
              ? 'Reemplazar infografía'
              : 'Subir infografía del día'}
            <input
              type="file"
              accept="image/*"
              disabled={mediaBusy}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageFile(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {mediaError && <p className="mt-2 text-xs text-rose-400">{mediaError}</p>}

        {/* Importador JSON */}
        {importerOpen && (
          <div className="mt-4 rounded-xl border border-[#232830] bg-[#0C0E10] p-3.5">
            <label htmlFor="json-routine-input" className="block text-xs font-semibold text-[#ECEFF4]">
              Pegar JSON de la rutina diaria
            </label>
            <textarea
              id="json-routine-input"
              rows={5}
              value={jsonInput}
              onChange={(e) => {
                setJsonInput(e.target.value);
                if (jsonError) setJsonError('');
              }}
              placeholder='{"fecha":"2026-12-13","dia":7,"titulo":"...","estructura":"...","ejercicios":[...],"dato_anatomico":"..."}'
              className="mt-2 w-full rounded-lg border border-[#232830] bg-[#14171B] p-2.5 font-mono text-xs text-[#ECEFF4] placeholder:text-[#5E6A7D]"
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-[#94A0B0]">
                <input
                  type="checkbox"
                  checked={useJsonDate}
                  onChange={(e) => setUseJsonDate(e.target.checked)}
                  className="rounded border-[#3B4252] bg-[#14171B]"
                />
                Vincular a la fecha del JSON (si incluye fecha)
              </label>

              <button
                type="button"
                onClick={handleLoadRoutine}
                className="min-h-[38px] rounded-lg bg-sky-500 px-4 text-xs font-semibold text-[#06131A] transition-colors hover:bg-sky-400"
              >
                Cargar rutina
              </button>
            </div>

            {jsonError && (
              <p role="alert" className="mt-2 rounded-lg border border-rose-800/60 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                {jsonError}
              </p>
            )}
          </div>
        )}

        {/* Infografía guardada en IndexedDB */}
        {infographic && (
          <div className="mt-4 rounded-xl border border-[#232830] bg-[#0C0E10] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#94A0B0]">
                Infografía del día {infographic.sizeKB ? `(${infographic.sizeKB} KB)` : ''}
              </span>
              <button
                type="button"
                onClick={handleDeleteInfographic}
                className="text-xs font-medium text-[#94A0B0] hover:text-rose-300"
              >
                Borrar imagen
              </button>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group relative block w-full overflow-hidden rounded-lg border border-[#232830] bg-[#14171B]"
            >
              <img
                src={infographic.dataUrl}
                alt={`Infografía del ${dateText}`}
                className="max-h-56 w-full object-contain transition-transform group-hover:scale-[1.01]"
              />
              <span className="absolute bottom-2 right-2 rounded bg-black/75 px-2 py-1 text-[11px] font-medium text-[#ECEFF4]">
                Tocar para ampliar
              </span>
            </button>
          </div>
        )}

        {/* Vista escaneable de la rutina importada */}
        {routine && (
          <section aria-label="Rutina del día" className="mt-4 rounded-xl border border-[#232830] bg-[#0C0E10] p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {routine.dia && (
                    <span className="font-mono-num rounded border border-emerald-700/60 bg-emerald-950/40 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                      Día {routine.dia}
                    </span>
                  )}
                  <h3 className="text-base font-semibold text-[#ECEFF4]">{routine.titulo}</h3>
                </div>
                {routine.estructura && (
                  <p className="mt-1 text-xs font-medium text-[#94A0B0]">{routine.estructura}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setRoutine(null)}
                className="text-xs text-[#94A0B0] hover:text-rose-300"
              >
                Quitar rutina
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {routine.ejercicios.map((ej, idx) => {
                const isOpen = expandedExercise === idx;
                return (
                  <div
                    key={`${ej.nombre}-${idx}`}
                    className="overflow-hidden rounded-lg border border-[#232830] bg-[#14171B]"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedExercise(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#ECEFF4]">
                          {idx + 1}. {ej.nombre}
                        </p>
                        {ej.repeticiones && (
                          <p className="text-xs font-medium text-emerald-400">{ej.repeticiones}</p>
                        )}
                      </div>
                      <span className="text-xs text-[#94A0B0]">{isOpen ? '−' : '+'}</span>
                    </button>

                    {isOpen && (
                      <div className="space-y-2 border-t border-[#232830] px-3.5 py-3 text-xs text-[#C6CFD9]">
                        {ej.fase_inicial && (
                          <p>
                            <span className="font-semibold text-[#ECEFF4]">Fase inicial: </span>
                            {ej.fase_inicial}
                          </p>
                        )}
                        {ej.fase_final && (
                          <p>
                            <span className="font-semibold text-[#ECEFF4]">Fase final: </span>
                            {ej.fase_final}
                          </p>
                        )}
                        {ej.biomecanica && (
                          <p>
                            <span className="font-semibold text-[#ECEFF4]">Biomecánica: </span>
                            {ej.biomecanica}
                          </p>
                        )}
                        {(ej.variante_inicial || ej.variante_avanzada) && (
                          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                            {ej.variante_inicial && (
                              <div className="rounded border border-[#232830] bg-[#0C0E10] p-2">
                                <span className="block text-[11px] font-semibold text-sky-300">
                                  Variante inicial
                                </span>
                                <span>{ej.variante_inicial}</span>
                              </div>
                            )}
                            {ej.variante_avanzada && (
                              <div className="rounded border border-[#232830] bg-[#0C0E10] p-2">
                                <span className="block text-[11px] font-semibold text-amber-300">
                                  Variante avanzada
                                </span>
                                <span>{ej.variante_avanzada}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {routine.dato_anatomico && (
              <div className="mt-3 rounded-lg border border-emerald-800/50 bg-emerald-950/25 p-3 text-xs text-emerald-100">
                <span className="font-semibold text-emerald-300">Dato anatómico: </span>
                {routine.dato_anatomico}
              </div>
            )}
          </section>
        )}

        {/* Formulario de registro diario */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-5 border-t border-[#232830] pt-5">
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

      {/* Modal pantalla completa para la infografía */}
      {lightboxOpen && infographic && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Vista ampliada de infografía"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="fixed right-4 top-4 z-10 min-h-[44px] rounded-lg border border-[#374151] bg-[#14171B] px-4 text-sm font-semibold text-[#ECEFF4]"
          >
            Cerrar
          </button>
          <img
            src={infographic.dataUrl}
            alt={`Infografía ampliada del ${dateText}`}
            className="max-h-[92dvh] max-w-full rounded-lg object-contain"
          />
        </div>
      )}
    </div>
  );
}
