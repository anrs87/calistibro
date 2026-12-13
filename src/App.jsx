import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AnalyticsPanel from './components/AnalyticsPanel.jsx';
import CalendarGrid from './components/CalendarGrid.jsx';
import CoachDrawer from './components/CoachDrawer.jsx';
import DayLogModal from './components/DayLogModal.jsx';
import Header from './components/Header.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import { computeAnalytics } from './utils/analytics.js';
import { formatLongDate, getMonthKey, getTodayISO } from './utils/dates.js';
import { listInfographicDates } from './utils/mediaDb.js';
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
  const [todayISO, setTodayISO] = useState(() => getTodayISO());
  const [activeMonth, setActiveMonth] = useState(() => getMonthKey(getTodayISO()));
  const [selectedDate, setSelectedDate] = useState(null);
  const [coachOpen, setCoachOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingCoachPrompt, setPendingCoachPrompt] = useState('');
  const [toast, setToast] = useState('');
  const [updateReg, setUpdateReg] = useState(null);
  const [mediaDates, setMediaDates] = useState(() => new Set());
  const stateRef = useRef(state);

  const refreshMediaDates = useCallback(() => {
    listInfographicDates().then((dates) => setMediaDates(dates));
  }, []);

  useEffect(() => {
    refreshMediaDates();
  }, [refreshMediaDates]);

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

  // Sincroniza la fecha actual al volver a la app o cambiar de día/mes
  useEffect(() => {
    const syncToday = () => {
      const nextToday = getTodayISO();
      setTodayISO((prevToday) => {
        if (nextToday !== prevToday) {
          const prevMonth = getMonthKey(prevToday);
          const nextMonth = getMonthKey(nextToday);
          setActiveMonth((curr) => (curr === prevMonth ? nextMonth : curr));
        }
        return nextToday;
      });
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncToday();
    };

    window.addEventListener('focus', syncToday);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', syncToday);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const analytics = useMemo(
    () => computeAnalytics(state.entries, activeMonth, todayISO),
    [state.entries, activeMonth, todayISO]
  );

  // Permite abrir directo el registro desde un link de recordatorio (?log=today)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('log') === 'today') {
      setActiveMonth(getMonthKey(todayISO));
      setSelectedDate(todayISO);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [todayISO]);

  const handleSaveDay = (dateISO, entry) => {
    commitState((prev) => ({
      ...prev,
      entries: {
        ...prev.entries,
        [dateISO]: entry,
      },
    }));
    setSelectedDate(null);
    showToast(`${formatLongDate(dateISO)} guardado.`);
  };

  const handleImportRoutine = (targetDateISO, routine) => {
    commitState((prev) => {
      const existing = prev.entries[targetDateISO] || {};
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [targetDateISO]: {
            status: existing.status || 'pending',
            reason: existing.reason || '',
            reasonOther: existing.reasonOther || '',
            notes: existing.notes || '',
            pain: Array.isArray(existing.pain) && existing.pain.length > 0 ? existing.pain : ['none'],
            routineText: existing.routineText || '',
            ...existing,
            routine,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
    setActiveMonth(getMonthKey(targetDateISO));
    setSelectedDate(targetDateISO);
    showToast(`Rutina cargada en ${formatLongDate(targetDateISO)}.`);
  };

  const handleClearDay = (dateISO) => {
    commitState((prev) => {
      const nextEntries = { ...prev.entries };
      delete nextEntries[dateISO];
      return { ...prev, entries: nextEntries };
    });
    setSelectedDate(null);
    showToast(`Registro de ${formatLongDate(dateISO)} limpiado.`);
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

  const userContext = `Fecha actual: ${todayISO}. Mes visto: ${activeMonth}. Completados en el mes: ${analytics.completedCount}/${analytics.totalDaysInMonth}, Parciales: ${analytics.partialCount}, Racha global: ${analytics.streak} días.`;

  useEffect(() => {
    const handleSwUpdate = (e) => {
      if (e.detail?.registration) {
        setUpdateReg(e.detail.registration);
      }
    };
    window.addEventListener('calistibro:sw-update', handleSwUpdate);
    return () => window.removeEventListener('calistibro:sw-update', handleSwUpdate);
  }, []);

  const handleApplyUpdate = () => {
    if (updateReg?.waiting) {
      updateReg.waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-dvh bg-[#0C0E10] text-[#ECEFF4]">
      {updateReg && (
        <div className="border-b border-emerald-700/60 bg-emerald-950/60 px-4 py-2.5 text-sm text-emerald-100">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <span>Nueva versión disponible</span>
            <button
              type="button"
              onClick={handleApplyUpdate}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#08130E] hover:bg-emerald-400"
            >
              Actualizar
            </button>
          </div>
        </div>
      )}
      <Header
        analytics={analytics}
        todayISO={todayISO}
        activeMonth={activeMonth}
        settings={state.settings}
        user={user}
        syncStatus={syncStatus}
        onOpenTodayLog={(dateISO) => {
          setActiveMonth(getMonthKey(dateISO));
          setSelectedDate(dateISO);
        }}
        onOpenCoach={() => setCoachOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto max-w-4xl px-4 pb-24 sm:px-6 sm:pb-16">
        <CalendarGrid
          entries={state.entries}
          mediaDates={mediaDates}
          activeMonth={activeMonth}
          todayISO={todayISO}
          availableMonths={analytics.availableMonths}
          onChangeMonth={setActiveMonth}
          onSelectDate={(dateISO) => setSelectedDate(dateISO)}
        />

        <AnalyticsPanel
          analytics={analytics}
          onAskCoachAboutAlert={handleAskCoachAboutAlert}
          onSelectDate={(dateISO) => setSelectedDate(dateISO)}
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

      {selectedDate !== null && (
        <DayLogModal
          dateISO={selectedDate}
          initialEntry={state.entries[selectedDate] || null}
          onSave={handleSaveDay}
          onImportRoutine={handleImportRoutine}
          onMediaChange={refreshMediaDates}
          onClear={handleClearDay}
          onClose={() => setSelectedDate(null)}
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
