import { useEffect, useRef, useState } from 'react';
import { askCoach } from '../utils/gemini.js';

const QUICK_PROMPTS = [
  'Me duelen las muñecas al hacer flexiones, ¿qué variante uso?',
  '¿Cómo evito que se cargue la zona lumbar en la plancha?',
  '¿Qué músculos trabaja el puente de glúteos y cómo lo ejecuto bien?',
];

export default function CoachDrawer({
  isOpen,
  onClose,
  onOpenSettings,
  settings,
  chatHistory,
  onAddMessages,
  onClearHistory,
  userContext,
  pendingPrompt,
  onClearPendingPrompt,
}) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const listEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && pendingPrompt) {
      setInput(pendingPrompt);
      onClearPendingPrompt();
    }
  }, [isOpen, pendingPrompt, onClearPendingPrompt]);

  useEffect(() => {
    if (!isOpen) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [isOpen, chatHistory, loading]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const sendMessage = async (textToSend) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    setErrorMsg('');
    setInput('');
    setLoading(true);

    const userMsg = { role: 'user', text: clean, ts: new Date().toISOString() };
    onAddMessages([userMsg]);

    try {
      const reply = await askCoach({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
        history: chatHistory,
        userMessage: clean,
        userContext,
      });
      onAddMessages([{ role: 'model', text: reply, ts: new Date().toISOString() }]);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo obtener respuesta del entrenador.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const hasApiKey = Boolean(settings.geminiApiKey && settings.geminiApiKey.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coach-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full flex-col border-l border-[#232830] bg-[#14171B] sm:max-w-md">
        <div className="flex items-center justify-between border-b border-[#232830] px-4 py-3 sm:px-5">
          <div>
            <h2 id="coach-title" className="text-base font-semibold text-[#ECEFF4]">
              Entrenador de guardia
            </h2>
            <p className="text-xs text-[#94A0B0]">Biomecánica, palancas y técnica</p>
          </div>
          <div className="flex items-center gap-2">
            {chatHistory.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="min-h-[44px] rounded-lg px-2.5 text-xs font-medium text-[#94A0B0] hover:text-[#ECEFF4]"
              >
                Limpiar
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-[#232830] bg-[#0C0E10] px-3 text-sm font-medium text-[#94A0B0] hover:text-[#ECEFF4]"
            >
              Cerrar
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {!hasApiKey ? (
            <div className="rounded-xl border border-[#232830] bg-[#0C0E10] p-4">
              <p className="text-sm font-medium text-[#ECEFF4]">
                Conectá tu Gemini API key para activar el entrenador en tiempo real.
              </p>
              <p className="mt-1.5 text-xs text-[#94A0B0]">
                La clave se guarda solo en el almacenamiento local de tu navegador.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="min-h-[44px] rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-[#08130E] hover:bg-emerald-400"
                >
                  Configurar API key
                </button>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-[#232830] px-3.5 text-xs font-medium text-[#94A0B0] hover:text-[#ECEFF4]"
                >
                  Obtener en Google AI Studio
                </a>
              </div>
            </div>
          ) : chatHistory.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-[#94A0B0]">
                Consultame sobre ejecución técnica o molestias articulares para adaptar la palanca al instante.
              </p>
              <div className="space-y-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="min-h-[44px] w-full rounded-lg border border-[#232830] bg-[#0C0E10] px-3.5 py-2.5 text-left text-xs text-[#ECEFF4] transition-colors hover:border-emerald-600/60"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chatHistory.map((msg, idx) => (
              <div
                key={`${msg.ts || idx}-${idx}`}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-emerald-600/20 text-[#ECEFF4] border border-emerald-700/50'
                      : 'bg-[#0C0E10] text-[#ECEFF4] border border-[#232830]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl border border-[#232830] bg-[#0C0E10] px-3.5 py-2.5 text-xs text-[#94A0B0]">
                Analizando técnica...
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-rose-800/70 bg-rose-950/40 p-3 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div ref={listEndRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="safe-bottom border-t border-[#232830] bg-[#0C0E10] p-3 sm:p-4"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!hasApiKey || loading}
              placeholder={
                hasApiKey
                  ? 'Escribí tu duda técnica o molestia...'
                  : 'Configurá tu API key en Ajustes'
              }
              className="min-h-[44px] flex-1 rounded-lg border border-[#232830] bg-[#14171B] px-3 text-sm text-[#ECEFF4] placeholder:text-[#5E6A7D] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!hasApiKey || loading || !input.trim()}
              className="min-h-[44px] rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-[#08130E] transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Enviar
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
