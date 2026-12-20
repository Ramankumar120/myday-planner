import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

type FocusTask = {
  id: string;
  title: string;
};

type FocusSessionInput = {
  id: string;
  durationMinutes: number;
  taskId?: string;
};

type FocusTimerProps = {
  tasks: FocusTask[];
  onComplete: (session: FocusSessionInput) => Promise<void>;
};

type TimerStatus = "idle" | "running" | "paused" | "saving" | "finished";

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export default function FocusTimer({ tasks, onComplete }: FocusTimerProps) {
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [status, setStatus] = useState<TimerStatus>("idle");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [deadline, setDeadline] = useState<number | null>(null);
  const [error, setError] = useState("");
  const sessionId = useRef<string | null>(null);
  const saving = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const durationMinutesRef = useRef(durationMinutes);
  const selectedTaskIdRef = useRef(selectedTaskId);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    durationMinutesRef.current = durationMinutes;
    selectedTaskIdRef.current = selectedTaskId;
  }, [durationMinutes, selectedTaskId]);

  const saveSession = useCallback(async () => {
    if (!sessionId.current || saving.current) return;

    saving.current = true;
    setStatus("saving");
    setError("");

    try {
      await onCompleteRef.current({
        id: sessionId.current,
        durationMinutes: durationMinutesRef.current,
        ...(selectedTaskIdRef.current
          ? { taskId: selectedTaskIdRef.current }
          : {}),
      });
      setDeadline(null);
      setStatus("finished");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save focus session.",
      );
      setStatus("paused");
    } finally {
      saving.current = false;
    }
  }, []);

  useEffect(() => {
    if (status !== "running" || deadline === null) return;

    const updateTime = () => {
      const secondsLeft = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000),
      );
      setRemainingSeconds(secondsLeft);
      if (secondsLeft === 0) void saveSession();
    };

    updateTime();
    const intervalId = window.setInterval(updateTime, 250);
    return () => window.clearInterval(intervalId);
  }, [status, deadline, saveSession]);

  function startOrResume() {
    setError("");
    if (status === "paused" && remainingSeconds === 0) {
      void saveSession();
      return;
    }
    if (status === "paused" && sessionId.current) {
      setDeadline(Date.now() + remainingSeconds * 1000);
      setStatus("running");
      return;
    }

    sessionId.current = crypto.randomUUID();
    const initialSeconds = durationMinutes * 60;
    setRemainingSeconds(initialSeconds);
    setDeadline(Date.now() + initialSeconds * 1000);
    setStatus("running");
  }

  function pause() {
    if (deadline !== null) {
      setRemainingSeconds(
        Math.max(0, Math.ceil((deadline - Date.now()) / 1000)),
      );
    }
    setDeadline(null);
    setStatus("paused");
  }

  function reset() {
    setDeadline(null);
    sessionId.current = null;
    setRemainingSeconds(durationMinutes * 60);
    setStatus("idle");
    setError("");
  }

  function changeDuration(value: number) {
    setDurationMinutes(value);
    setRemainingSeconds(value * 60);
  }

  return (
    <section className="rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-[#101729] to-[#11102b] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm tracking-widest text-cyan-300">FOCUS MODE</p>
          <h2 className="mt-2 text-xl font-bold">Pomodoro timer</h2>
          <p className="mt-2 text-sm text-gray-400">
            Completed sessions are saved to your account.
          </p>
        </div>
        <label className="text-sm text-gray-400">
          Focus length
          <select
            value={durationMinutes}
            disabled={status === "running" || status === "paused" || status === "saving"}
            onChange={(event) => changeDuration(Number(event.target.value))}
            className="ml-2 rounded-lg border border-white/10 bg-[#080b16] px-3 py-2 text-white disabled:opacity-50"
          >
            {[15, 25, 30, 45, 50, 60].map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} min
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
        <label className="block text-sm text-gray-400">
          Associate with a task
          <select
            value={selectedTaskId}
            disabled={status === "running" || status === "paused" || status === "saving"}
            onChange={(event) => setSelectedTaskId(event.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#080b16] px-4 py-3 text-white disabled:opacity-50"
          >
            <option value="">No task selected</option>
            {tasks.filter((task) => task.id).map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center justify-between gap-5">
          <p
            aria-live="polite"
            className="min-w-32 text-center font-mono text-4xl font-semibold tabular-nums text-cyan-200"
          >
            {formatTime(remainingSeconds)}
          </p>
          <div className="flex gap-2">
            {status === "running" ? (
              <button
                type="button"
                onClick={pause}
                className="rounded-xl border border-white/10 p-3 text-gray-200 hover:bg-white/10"
                aria-label="Pause focus timer"
              >
                <Pause size={18} />
              </button>
            ) : (
              <button
                type="button"
                onClick={startOrResume}
                disabled={status === "saving"}
                className="rounded-xl bg-cyan-600 p-3 text-white hover:bg-cyan-500 disabled:opacity-50"
                aria-label={status === "paused" ? "Resume focus timer" : "Start focus timer"}
              >
                <Play size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={reset}
              disabled={status === "saving"}
              className="rounded-xl border border-white/10 p-3 text-gray-200 hover:bg-white/10 disabled:opacity-50"
              aria-label="Reset focus timer"
            >
              <RotateCcw size={18} />
            </button>
          </div>
        </div>
      </div>

      <p className="mt-4 text-sm text-gray-400" role="status">
        {status === "running" && "Stay focused. You can pause any time."}
        {status === "paused" && remainingSeconds === 0 && "Session finished. Save it to your history."}
        {status === "paused" && remainingSeconds > 0 && "Timer paused."}
        {status === "saving" && "Saving completed session..."}
        {status === "finished" && "Focus session saved. Great work!"}
        {error && <span className="text-red-300">{error}</span>}
      </p>
    </section>
  );
}
