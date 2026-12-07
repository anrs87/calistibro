import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AnalyticsPanel from './components/AnalyticsPanel.jsx';
import CalendarGrid from './components/CalendarGrid.jsx';
import CoachDrawer from './components/CoachDrawer.jsx';
import DayLogModal from './components/DayLogModal.jsx';
import Header from './components/Header.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import { computeAnalytics } from './utils/analytics.js';
import {
  saveUserDoc,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  subscribeUserDoc,
} from './utils/firebase.js';
import { createInitialState, loadState, normalizeState, saveState } from './utils/storage.js';

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('local');
  const [syncError, setSyncError] = useState('');
  const [selectedDay, setSelectedDay] = useState(null);
  const [coachOpen, setCoachOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingCoachPrompt, setPendingCoachPrompt] = useState('');
  const [toast, setToast] = useState('');
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
    saveState(state);
  }, [state]);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Autenticación Firebase
  useEffect(() => {
    const unsub = subscribeAuth((nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setSyncStatus('local');
        setSyncError('');
      }
    });
    return () => unsub();
  }, []);

  // Suscripción en tiempo real a Firestore cuando hay sesión iniciada
  useEffect(() => {
    if (!user) return undefined;
    setSyncStatus('syncing');
    setSyncError('');

    const unsub = subscribeUserDoc(
      user.uid,
      async (remoteData) => {
        if (remoteData) {
          const normalized = normalizeState(remoteData);
          setState(normalized);
          setSyncStatus('synced');
        } else {
          try {
            await saveUserDoc(user.uid, stateRef.current);
            setSyncStatus('synced');
          } catch (err) {
            setSyncStatus('error');
            setSyncError(err?.message || 'No se pudo inicializar la nube.');
          }
        }
      },
      (err) => {
        setSyncStatus('error');
        setSyncError(err?.message || 'Error al sincronizar con Firestore.');
      }
    );

    return () => unsub();
  }, [user]);

  const commitState = useCallback(
    (updater) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (user) {
          setSyncStatus('syncing');
          saveUserDoc(user.uid, next)
            .then(() => {
              setSyncStatus('synced');
              setSyncError('');
            })
            .catch((err) => {
              setSyncStatus('error');
              setSyncError(err?.message || 'No se pudo guardar en la nube.');
            });
        }
        return next;
      });
    },
    [user]
  );

  const analytics = useMemo(
    () => computeAnalytics(state.days, state.settings.startDate),
    [state.days, state.settings.startDate]
  );

  // Permite abrir directo el registro desde un link de recordatorio (?log=today)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('log') === 'today') {
      const target = analytics.rawCurrentDay < 1 ? 1 : Math.min(30, analytics.rawCurrentDay);
      setSelectedDay(target);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [analytics.rawCurrentDay]);

  const handleSaveDay = (dayNumber, entry) => {
    commitState((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [String(dayNumber)]: entry,
      },
    }));
    setSelectedDay(null);
    showToast(`Día ${dayNumber} guardado.`);
  };

  const handleClearDay = (dayNumber) => {
    commitState((prev) => {
      const nextDays = { ...prev.days };
      delete nextDays[String(dayNumber)];
      return { ...prev, days: nextDays };
    });
    setSelectedDay(null);
    showToast(`Registro del Día ${dayNumber} limpiado.`);
  };

  const handleUpdateSettings = (nextSettings) => {
    commitState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...nextSettings,
      },
    }));
    showToast('Ajustes guardados.');
  };

  const handleAddMessages = useCallback(
    (newMessages) => {
      commitState((prev) => ({
        ...prev,
        chatHistory: [...prev.chatHistory, ...newMessages].slice(-60),
      }));
    },
    [commitState]
  );

  const handleClearHistory = () => {
    commitState((prev) => ({ ...prev, chatHistory: [] }));
  };

  const handleImportState = (imported) => {
    commitState(imported);
    showToast('Datos importados.');
  };

  const handleResetAll = () => {
    commitState(createInitialState());
    showToast('Progreso reiniciado.');
  };

  const handleAskCoachAboutAlert = (prompt) => {
    setPendingCoachPrompt(prompt);
    setCoachOpen(true);
  };

  const handleSignOutGoogle = async () => {
    await signOutUser();
    showToast('Sesión cerrada.');
  };

  const userContext = `Día actual: ${
    analytics.rawCurrentDay < 1 ? 'previo al inicio' : `${analytics.currentDay} de 30`
  }. Completados: ${analytics.completedCount}, Parciales: ${analytics.partialCount}, Racha: ${
    analytics.streak
  } días.`;

  return (
    <div className="min-h-dvh bg-[#0C0E10] text-[#ECEFF4]">
      <Header
        analytics={analytics}
        settings={state.settings}
        user={user}
        syncStatus={syncStatus}
        onOpenTodayLog={(day) => setSelectedDay(day)}
        onOpenCoach={() => setCoachOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto max-w-4xl px-4 pb-24 sm:px-6 sm:pb-16">
        <CalendarGrid
          days={state.days}
          startDate={state.settings.startDate}
          rawCurrentDay={analytics.rawCurrentDay}
          onSelectDay={(day) => setSelectedDay(day)}
        />

        <AnalyticsPanel
          analytics={analytics}
          onAskCoachAboutAlert={handleAskCoachAboutAlert}
        />
      </main>

      <button
        type="button"
        onClick={() => setCoachOpen(true)}
        className="safe-bottom-float fixed right-4 z-40 min-h-[44px] rounded-full border border-emerald-500/40 bg-[#14171B] px-4 text-sm font-semibold text-emerald-300 shadow-lg transition-colors hover:border-emerald-400 hover:bg-[#1B1F25] sm:right-6"
      >
        Entrenador de guardia
      </button>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-emerald-700/60 bg-[#14171B] px-4 py-2.5 text-sm font-medium text-emerald-200 shadow-lg sm:bottom-6"
        >
          {toast}
        </div>
      )}

      {selectedDay !== null && (
        <DayLogModal
          dayNumber={selectedDay}
          startDate={state.settings.startDate}
          initialEntry={state.days[String(selectedDay)] || null}
          onSave={handleSaveDay}
          onClear={handleClearDay}
          onClose={() => setSelectedDay(null)}
        />
      )}

      <CoachDrawer
        isOpen={coachOpen}
        onClose={() => setCoachOpen(false)}
        onOpenSettings={() => {
          setCoachOpen(false);
          setSettingsOpen(true);
        }}
        settings={state.settings}
        chatHistory={state.chatHistory}
        onAddMessages={handleAddMessages}
        onClearHistory={handleClearHistory}
        userContext={userContext}
        pendingPrompt={pendingCoachPrompt}
        onClearPendingPrompt={() => setPendingCoachPrompt('')}
      />

      {settingsOpen && (
        <SettingsModal
          state={state}
          user={user}
          syncStatus={syncStatus}
          syncError={syncError}
          onSignInGoogle={signInWithGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onUpdateSettings={handleUpdateSettings}
          onImportState={handleImportState}
          onResetAll={handleResetAll}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
