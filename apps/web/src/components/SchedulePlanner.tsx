import type { FormEvent } from "react";
import { useState } from "react";
import { CalendarClock, Sparkles } from "lucide-react";

export type ScheduleBlock = {
  type: "task" | "break";
  taskId?: string;
  title: string;
  startAt: string;
  endAt: string;
};

export type ScheduleAssignment = {
  taskId: string;
  scheduledAt: string;
};

type SchedulePreview = {
  blocks: ScheduleBlock[];
  unscheduled: { taskId: string; title: string; reason: string }[];
};

type SchedulePlannerProps = {
  onPreview: (range: {
    availableFrom: string;
    availableUntil: string;
    breakEveryMinutes: number;
    breakDurationMinutes: number;
  }) => Promise<SchedulePreview>;
  onApply: (assignments: ScheduleAssignment[]) => Promise<void>;
};

function toLocalInputValue(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function SchedulePlanner({
  onPreview,
  onApply,
}: SchedulePlannerProps) {
  const [startAt, setStartAt] = useState(() => {
    const start = new Date();
    start.setMinutes(Math.ceil(start.getMinutes() / 5) * 5, 0, 0);
    return toLocalInputValue(start);
  });
  const [endAt, setEndAt] = useState(() => {
    const end = new Date();
    end.setMinutes(Math.ceil(end.getMinutes() / 5) * 5, 0, 0);
    end.setHours(end.getHours() + 8);
    return toLocalInputValue(end);
  });
  const [preview, setPreview] = useState<SchedulePreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");

  async function buildPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await onPreview({
        availableFrom: new Date(startAt).toISOString(),
        availableUntil: new Date(endAt).toISOString(),
        breakEveryMinutes: 90,
        breakDurationMinutes: 10,
      });
      setPreview(result);
    } catch (previewError) {
      setError(
        previewError instanceof Error
          ? previewError.message
          : "Unable to generate schedule preview.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function applyPlan() {
    if (!preview) return;
    const assignments = preview.blocks.flatMap((block) =>
      block.type === "task" && block.taskId
        ? [{ taskId: block.taskId, scheduledAt: block.startAt }]
        : [],
    );
    if (assignments.length === 0) return;

    setApplying(true);
    setError("");
    try {
      await onApply(assignments);
      setPreview(null);
    } catch (applyError) {
      setError(
        applyError instanceof Error
          ? applyError.message
          : "Unable to apply this schedule.",
      );
    } finally {
      setApplying(false);
    }
  }

  return (
    <section className="rounded-3xl border border-violet-500/20 bg-[#101729] p-5 sm:p-7">
      <div className="flex items-center gap-3">
        <CalendarClock className="text-violet-400" size={23} />
        <div>
          <h2 className="text-xl font-bold">Smart schedule preview</h2>
          <p className="mt-1 text-sm text-gray-400">
            Preview a priority- and deadline-aware plan. Nothing changes until you apply it.
          </p>
        </div>
      </div>

      <form onSubmit={buildPlan} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
        <label className="text-xs text-gray-400">
          Available from
          <input
            type="datetime-local"
            required
            value={startAt}
            onChange={(event) => setStartAt(event.target.value)}
            className="mt-1 w-full rounded-xl border border-white/10 bg-[#080b16] px-3 py-3 text-sm text-white"
          />
        </label>
        <label className="text-xs text-gray-400">
          Available until
          <input
            type="datetime-local"
            required
            value={endAt}
            onChange={(event) => setEndAt(event.target.value)}
            className="mt-1 w-full rounded-xl border border-white/10 bg-[#080b16] px-3 py-3 text-sm text-white"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50"
        >
          <Sparkles size={16} />
          {loading ? "Planning..." : "Preview plan"}
        </button>
      </form>

      {error && (
        <p className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300" role="alert">
          {error}
        </p>
      )}

      {preview && (
        <div className="mt-6">
          {preview.blocks.length === 0 ? (
            <p className="text-sm text-gray-400">No tasks fit in this time window.</p>
          ) : (
            <ol className="space-y-2">
              {preview.blocks.map((block, index) => (
                <li
                  key={`${block.type}-${block.taskId ?? index}`}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                    block.type === "break"
                      ? "border-cyan-500/20 bg-cyan-500/5"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <span className="text-sm font-medium">{block.title}</span>
                  <span className="text-xs text-gray-400">
                    {formatTime(block.startAt)} – {formatTime(block.endAt)}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {preview.unscheduled.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
              <h3 className="text-sm font-semibold text-amber-200">Could not fit</h3>
              <ul className="mt-2 space-y-1 text-xs text-gray-400">
                {preview.unscheduled.map((task) => (
                  <li key={task.taskId}>{task.title}: {task.reason}</li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            onClick={applyPlan}
            disabled={
              applying ||
              !preview.blocks.some((block) => block.type === "task")
            }
            className="mt-4 rounded-xl border border-violet-400/30 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-violet-200 hover:bg-violet-500/20 disabled:opacity-50"
          >
            {applying ? "Applying..." : "Apply this schedule"}
          </button>
        </div>
      )}
    </section>
  );
}
