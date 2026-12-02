import { useEffect, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import type { LogbookEntry, WeekLogState } from '../types';

// Cronômetro de estudo por semana. O estado fica no navegador (localStorage),
// então sobrevive a recarregar a página ou trocar de semana. Ao concluir, o
// tempo vira uma entrada no LogBook e soma nas horas registradas da semana.

interface TimerState {
  startedAt: number | null; // epoch ms do trecho em andamento; null = parado
  accumulatedMs: number; // trechos já encerrados (pausas)
}

const EMPTY: TimerState = { startedAt: null, accumulatedMs: 0 };
const MIN_MS = 60_000;

function storageKey(week: number) {
  return `estudiar:timetrack:${week}`;
}

function loadTimer(week: number): TimerState {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = window.localStorage.getItem(storageKey(week));
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<TimerState>;
    return {
      startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : null,
      accumulatedMs: Math.max(0, Number(parsed.accumulatedMs) || 0),
    };
  } catch {
    return EMPTY;
  }
}

function saveTimer(week: number, state: TimerState) {
  if (state.startedAt === null && state.accumulatedMs === 0) {
    window.localStorage.removeItem(storageKey(week));
  } else {
    window.localStorage.setItem(storageKey(week), JSON.stringify(state));
  }
}

function totalMs(state: TimerState) {
  return state.accumulatedMs + (state.startedAt !== null ? Date.now() - state.startedAt : 0);
}

function formatDuration(ms: number) {
  const totalMin = Math.floor(ms / 60_000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`;
}

function formatClock(epoch: number) {
  return new Date(epoch).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function getTodayLocalIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface WeekTimeTrackProps {
  week: number;
  phase: number;
  weekLog: WeekLogState;
  onAddLogEntry: (entry: Omit<LogbookEntry, 'id'>) => Promise<void> | void;
  onUpdateWeekLog: (week: number, patch: Partial<WeekLogState>) => void;
}

export default function WeekTimeTrack({
  week,
  phase,
  weekLog,
  onAddLogEntry,
  onUpdateWeekLog,
}: WeekTimeTrackProps) {
  const [timer, setTimer] = useState<TimerState>(() => loadTimer(week));
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTimer(loadTimer(week));
    setFeedback(null);
  }, [week]);

  const update = (next: TimerState) => {
    saveTimer(week, next);
    setTimer(next);
  };

  const running = timer.startedAt !== null;
  const paused = !running && timer.accumulatedMs > 0;
  const idle = !running && !paused;

  const handleStart = () => {
    setFeedback(null);
    update({ startedAt: Date.now(), accumulatedMs: timer.accumulatedMs });
  };

  const handlePause = () => {
    update({ startedAt: null, accumulatedMs: totalMs(timer) });
  };

  const handleReset = () => {
    update(EMPTY);
    setFeedback('Tempo descartado; nada foi registrado.');
  };

  const handleFinish = async () => {
    const ms = totalMs(timer);
    if (ms < MIN_MS) {
      update(EMPTY);
      setFeedback('Sessão com menos de 1 minuto; nada foi registrado.');
      return;
    }
    const hours = Number((ms / 3_600_000).toFixed(2));
    const weekStr = String(week).padStart(2, '0');
    const today = getTodayLocalIsoDate();
    setSaving(true);
    try {
      await onAddLogEntry({
        date: today,
        week,
        title: `TimeTrack · Fase ${phase} · Semana ${weekStr}`,
        hours,
        notes: `Sessão de estudo cronometrada: ${formatDuration(ms)}.`,
        blockers: '',
      });
      onUpdateWeekLog(week, {
        hoursSpent: Number(((weekLog.hoursSpent ?? 0) + hours).toFixed(2)),
        lastUpdated: today,
      });
      update(EMPTY);
      setFeedback(`${formatDuration(ms)} registrados no LogBook.`);
    } finally {
      setSaving(false);
    }
  };

  const status = running
    ? `Em andamento desde ${formatClock(timer.startedAt!)}`
    : paused
      ? `Pausado · ${formatDuration(timer.accumulatedMs)} acumulados`
      : 'Nenhuma sessão ativa';

  const btn =
    'inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:pointer-events-none';

  return (
    <section
      aria-label="TimeTrack da semana"
      className="border border-slate-200 rounded-lg px-3 py-2.5 space-y-2 bg-slate-50"
    >
      <div className="flex items-center justify-between gap-4 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
          <Timer className={`w-3.5 h-3.5 ${running ? 'text-[#059669]' : ''}`} />
          TimeTrack
        </span>
        <span className="font-mono text-slate-500 tabular-nums">
          {(weekLog.hoursSpent ?? 0).toFixed(1)}h registradas
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {running ? (
          <button type="button" onClick={handlePause} className={`${btn} bg-white border border-slate-200 text-slate-700 hover:bg-slate-100`}>
            <Pause className="w-3 h-3" />
            Pausar
          </button>
        ) : (
          <button type="button" onClick={handleStart} className={`${btn} bg-white border border-slate-200 text-slate-700 hover:bg-slate-100`}>
            <Play className="w-3 h-3" />
            {paused ? 'Retomar' : 'Iniciar'}
          </button>
        )}
        <button
          type="button"
          onClick={() => void handleFinish()}
          disabled={idle || saving}
          className={`${btn} bg-emerald-50 border border-emerald-200 text-[#059669] hover:bg-emerald-100`}
        >
          <Check className="w-3 h-3" />
          {saving ? 'Salvando...' : 'Concluir'}
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={idle || saving}
          className={`${btn} text-slate-500 hover:text-red-600`}
        >
          <RotateCcw className="w-3 h-3" />
          Resetar
        </button>
      </div>

      <p className="text-[11px] text-slate-500 tabular-nums" aria-live="polite">
        {feedback ?? status}
      </p>
    </section>
  );
}
