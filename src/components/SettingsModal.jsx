import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_MODELS, fetchAvailableModels } from '../utils/gemini.js';
import { exportStateAsJSON, parseImportedJSON } from '../utils/storage.js';

export default function SettingsModal({
  state,
  user,
  syncStatus,
  syncError,
  onSignInGoogle,
  onSignOutGoogle,
  onUpdateSettings,
  onImportState,
  onResetAll,
  onClose,
}) {
  const [startDate, setStartDate] = useState(state.settings.startDate);
  const [reminderTime, setReminderTime] = useState(state.settings.reminderTime || '08:00');
  const [geminiApiKey, setGeminiApiKey] = useState(state.settings.geminiApiKey || '');
  const [geminiModel, setGeminiModel] = useState(
    state.settings.geminiModel || 'gemini-3.8-flash'
  );
  const [availableModels, setAvailableModels] = useState(DEFAULT_MODELS);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelsFeedback, setModelsFeedback] = useState({ type: '', text: '' });
  const [showKey, setShowKey] = useState(false);
  const [importFeedback, setImportFeedback] = useState({ type: '', text: '' });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const modelOptions = useMemo(() => {
    if (availableModels.some((m) => m.id === geminiModel)) return availableModels;
    return [{ id: geminiModel, label: geminiModel }, ...availableModels];
  }, [availableModels, geminiModel]);

  const handleRefreshModels = async () => {
    setLoadingModels(true);
    setModelsFeedback({ type: '', text: '' });
    try {
      const list = await fetchAvailableModels(geminiApiKey);
      setAvailableModels(list);
      if (!list.some((m) => m.id === geminiModel) && list[0]) {
        setGeminiModel(list[0].id);
      }
      setModelsFeedback({
        type: 'ok',
        text: `Lista actualizada (${list.length} modelos disponibles).`,
      });
    } catch (err) {
      setModelsFeedback({
        type: 'err',
        text: err.message || 'No se pudo actualizar la lista de modelos.',
      });
    } finally {
      setLoadingModels(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await onSignInGoogle();
    } catch (err) {
      setAuthError(err?.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateSettings({
      startDate,
      reminderTime,
      geminiApiKey: geminiApiKey.trim(),
      geminiModel,
    });
    onClose();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      const imported = parseImportedJSON(content);
      onImportState(imported);
      setStartDate(imported.settings.startDate);
      setReminderTime(imported.settings.reminderTime);
      setGeminiApiKey(imported.settings.geminiApiKey);
      setGeminiModel(imported.settings.geminiModel);
      setImportFeedback({ type: 'ok', text: 'Respaldo importado correctamente.' });
    } catch (err) {
      setImportFeedback({
        type: 'err',
        text: err.message || 'No se pudo importar el archivo JSON.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="safe-bottom max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-[#232830] bg-[#14171B] p-5 sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="text-xl font-semibold text-[#ECEFF4]">
            Ajustes y respaldo
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-sm font-medium text-[#94A0B0] hover:text-[#ECEFF4]"
          >
            Cerrar
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-[#232830] bg-[#0C0E10] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#ECEFF4]">
                Sincronización en la nube (Google)
              </p>
              <p className="mt-0.5 text-xs text-[#94A0B0]">
                {user
                  ? `Conectado como ${user.email || 'tu cuenta'} (${
                      syncStatus === 'syncing'
                        ? 'sincronizando...'
                        : syncStatus === 'error'
                        ? 'error de sincronización'
                        : 'sincronizado'
                    })`
                  : 'Mantené días, notas, chat y API key sincronizados entre PC y celular.'}
              </p>
            </div>
            {user ? (
              <button
                type="button"
                onClick={onSignOutGoogle}
                className="min-h-[44px] shrink-0 rounded-lg border border-[#232830] bg-[#14171B] px-3.5 text-xs font-medium text-[#94A0B0] hover:text-[#ECEFF4]"
              >
                Cerrar sesión
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authLoading}
                className="min-h-[44px] shrink-0 rounded-lg bg-emerald-500 px-4 text-xs font-semibold text-[#08130E] hover:bg-emerald-400 disabled:opacity-60"
              >
                {authLoading ? 'Conectando...' : 'Conectar con Google'}
              </button>
            )}
          </div>
          {(authError || syncError) && (
            <p className="mt-2 text-xs text-rose-400">{authError || syncError}</p>
          )}
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="start-date-input"
                className="mb-1.5 block text-sm font-medium text-[#ECEFF4]"
              >
                Día 1 del programa
              </label>
              <input
                id="start-date-input"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="min-h-[44px] w-full rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-sm text-[#ECEFF4]"
              />
            </div>

            <div>
              <label
                htmlFor="reminder-time-input"
                className="mb-1.5 block text-sm font-medium text-[#ECEFF4]"
              >
                Hora del recordatorio
              </label>
              <input
                id="reminder-time-input"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-sm text-[#ECEFF4]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="gemini-key-input"
              className="mb-1.5 block text-sm font-medium text-[#ECEFF4]"
            >
              Gemini API key (local)
            </label>
            <div className="flex gap-2">
              <input
                id="gemini-key-input"
                type={showKey ? 'text' : 'password'}
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIza..."
                autoComplete="off"
                className="min-h-[44px] flex-1 rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-sm text-[#ECEFF4] placeholder:text-[#5E6A7D]"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="min-h-[44px] rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-xs font-medium text-[#94A0B0] hover:text-[#ECEFF4]"
              >
                {showKey ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="gemini-model-select"
              className="mb-1.5 block text-sm font-medium text-[#ECEFF4]"
            >
              Modelo del entrenador
            </label>
            <div className="flex gap-2">
              <select
                id="gemini-model-select"
                value={geminiModel}
                onChange={(e) => setGeminiModel(e.target.value)}
                className="min-h-[44px] flex-1 rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-sm text-[#ECEFF4]"
              >
                {modelOptions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleRefreshModels}
                disabled={loadingModels}
                className="min-h-[44px] shrink-0 rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-xs font-medium text-[#94A0B0] hover:border-[#3B4252] hover:text-[#ECEFF4] disabled:opacity-60"
              >
                {loadingModels ? 'Cargando...' : 'Actualizar lista'}
              </button>
            </div>
            {modelsFeedback.text && (
              <p
                className={`mt-1.5 text-xs ${
                  modelsFeedback.type === 'ok' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {modelsFeedback.text}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-[#08130E] transition-colors hover:bg-emerald-400"
          >
            Guardar ajustes
          </button>
        </form>

        <div className="mt-6 border-t border-[#232830] pt-5">
          <p className="text-sm font-medium text-[#ECEFF4]">Copia de seguridad (JSON)</p>
          <p className="mt-1 text-xs text-[#94A0B0]">
            Exportá tus 30 días y notas para pasarlos entre PC y celular o guardar respaldo.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportStateAsJSON(state)}
              className="min-h-[44px] rounded-lg border border-[#232830] bg-[#0C0E10] px-4 text-sm font-medium text-[#ECEFF4] hover:border-[#3B4252]"
            >
              Exportar JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] rounded-lg border border-[#232830] bg-[#0C0E10] px-4 text-sm font-medium text-[#ECEFF4] hover:border-[#3B4252]"
            >
              Importar JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {importFeedback.text && (
            <p
              className={`mt-2 text-xs ${
                importFeedback.type === 'ok' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {importFeedback.text}
            </p>
          )}
        </div>

        <div className="mt-6 border-t border-[#232830] pt-5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] rounded-lg border border-[#232830] px-4 text-xs font-medium text-[#94A0B0] hover:border-rose-800 hover:text-rose-300"
            >
              Reiniciar todo el progreso
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-rose-300">¿Seguro? Se borrarán todos los registros.</span>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  onClose();
                }}
                className="min-h-[44px] rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Confirmar borrado
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-lg border border-[#232830] px-3 text-xs text-[#94A0B0]"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
