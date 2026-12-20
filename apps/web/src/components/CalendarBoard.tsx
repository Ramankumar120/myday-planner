import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type CalendarTask = {
  id: string;
  title: string;
  completed: boolean;
  scheduledAt: string | null;
};

type CalendarBoardProps = {
  tasks: CalendarTask[];
  onReschedule: (taskId: string, scheduledAt: string) => Promise<void>;
};

type CalendarView = "month" | "week" | "day";

function localDayKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function taskDayKey(value: string) {
  return localDayKey(new Date(value));
}

export default function CalendarBoard({
  tasks,
  onReschedule,
}: CalendarBoardProps) {
  const [month, setMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [view, setView] = useState<CalendarView>("month");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const days = useMemo(() => {
    let firstDisplayedDay: Date;
    let dayCount: number;
    if (view === "month") {
      const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
      const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
      firstDisplayedDay = new Date(
        month.getFullYear(),
        month.getMonth(),
        1 - mondayOffset,
      );
      dayCount = 42;
    } else if (view === "week") {
      const mondayOffset = (selectedDay.getDay() + 6) % 7;
      firstDisplayedDay = new Date(
        selectedDay.getFullYear(),
        selectedDay.getMonth(),
        selectedDay.getDate() - mondayOffset,
      );
      dayCount = 7;
    } else {
      firstDisplayedDay = new Date(
        selectedDay.getFullYear(),
        selectedDay.getMonth(),
        selectedDay.getDate(),
      );
      dayCount = 1;
    }

    return Array.from({ length: dayCount }, (_, index) => {
      const day = new Date(firstDisplayedDay);
      day.setDate(firstDisplayedDay.getDate() + index);
      return day;
    });
  }, [month, selectedDay, view]);

  const tasksByDay = useMemo(() => {
    const grouped = new Map<string, CalendarTask[]>();
    for (const task of tasks) {
      if (!task.scheduledAt) continue;
      const key = taskDayKey(task.scheduledAt);
      grouped.set(key, [...(grouped.get(key) ?? []), task]);
    }
    return grouped;
  }, [tasks]);

  const selectedTask = tasks.find((task) => task.id === selectedTaskId);

  async function moveTask(taskId: string, targetDay: Date) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task || task.completed) return;

    const target = new Date(targetDay);
    if (task.scheduledAt) {
      const originalTime = new Date(task.scheduledAt);
      target.setHours(
        originalTime.getHours(),
        originalTime.getMinutes(),
        0,
        0,
      );
    } else {
      target.setHours(9, 0, 0, 0);
    }

    setError("");
    try {
      await onReschedule(taskId, target.toISOString());
      setSelectedTaskId(null);
    } catch (moveError) {
      setError(
        moveError instanceof Error
          ? moveError.message
          : "Unable to reschedule task.",
      );
    }
  }

  function changeRange(offset: number) {
    if (view === "month") {
      setMonth((current) =>
        new Date(current.getFullYear(), current.getMonth() + offset, 1),
      );
      return;
    }

    const next = new Date(selectedDay);
    next.setDate(selectedDay.getDate() + offset * (view === "week" ? 7 : 1));
    setSelectedDay(next);
    setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Task calendar</h2>
          <p className="mt-1 text-sm text-gray-400">
            Move a task to another day by dragging it or selecting a destination.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => changeRange(-1)}
            className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/10"
            aria-label={`Previous ${view}`}
          >
            <ChevronLeft size={18} />
          </button>
          <p className="min-w-32 text-center font-medium">
            {view === "day"
              ? selectedDay.toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })
              : view === "week"
                ? `${days[0]?.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${days[6]?.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
                : month.toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric",
                  })}
          </p>
          <button
            type="button"
            onClick={() => changeRange(1)}
            className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/10"
            aria-label={`Next ${view}`}
          >
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            onClick={() => {
              const today = new Date();
              setSelectedDay(today);
              setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
            }}
            className="rounded-lg border border-white/10 px-2 py-2 text-xs text-gray-300 hover:bg-white/10"
          >
            Today
          </button>
        </div>
      </div>

      <div className="mb-4 flex gap-2" role="group" aria-label="Calendar view">
        {(["day", "week", "month"] as CalendarView[]).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setView(option)}
            aria-pressed={view === option}
            className={`rounded-lg px-3 py-2 text-xs capitalize ${
              view === option
                ? "bg-violet-600 text-white"
                : "border border-white/10 text-gray-400 hover:bg-white/10"
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {selectedTask && (
        <p className="mb-3 text-xs text-cyan-200" role="status">
          Selected: {selectedTask.title}. Choose a day below.
        </p>
      )}
      {error && (
        <p className="mb-3 rounded-lg bg-red-500/10 p-3 text-sm text-red-300" role="alert">
          {error}
        </p>
      )}

      <div className={`grid gap-1 ${view === "day" ? "grid-cols-1" : "grid-cols-7"}`}>
        {(view === "day"
          ? [
              selectedDay.toLocaleDateString(undefined, {
                weekday: "short",
              }),
            ]
          : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        ).map((weekday) => (
          <p
            key={weekday}
            className="px-1 py-2 text-center text-[10px] font-semibold uppercase tracking-wide text-gray-500 sm:text-xs"
          >
            {weekday}
          </p>
        ))}
        {days.map((day) => {
          const dateKey = localDayKey(day);
          const dayTasks = tasksByDay.get(dateKey) ?? [];
          const isCurrentMonth = day.getMonth() === month.getMonth();

          return (
            <div
              key={dateKey}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const taskId = event.dataTransfer.getData("text/plain");
                if (taskId) void moveTask(taskId, day);
              }}
              className={`min-h-24 rounded-lg border p-1.5 sm:min-h-28 sm:p-2 ${
                isCurrentMonth
                  ? "border-white/10 bg-[#101729]"
                  : "border-white/5 bg-black/10 text-gray-600"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedDay(day);
                  setMonth(new Date(day.getFullYear(), day.getMonth(), 1));
                }}
                className="mb-1 rounded px-1 text-xs hover:bg-white/10"
                aria-label={`Select ${day.toLocaleDateString()}`}
              >
                {view === "day"
                  ? day.toLocaleDateString(undefined, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })
                  : day.getDate()}
              </button>
              <div className="space-y-1">
                {dayTasks.slice(0, 3).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    draggable={!task.completed}
                    disabled={task.completed}
                    onDragStart={(event) =>
                      event.dataTransfer.setData("text/plain", task.id)
                    }
                    onClick={() =>
                      setSelectedTaskId((current) =>
                        current === task.id ? null : task.id,
                      )
                    }
                    aria-pressed={selectedTaskId === task.id}
                    className={`block w-full truncate rounded px-1.5 py-1 text-left text-[10px] sm:text-xs ${
                      task.completed
                        ? "bg-emerald-500/10 text-emerald-300 line-through"
                        : selectedTaskId === task.id
                          ? "bg-cyan-500/20 text-cyan-100"
                          : "bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
                    }`}
                    title={task.title}
                  >
                    {task.title}
                  </button>
                ))}
                {dayTasks.length > 3 && (
                  <p className="px-1 text-[10px] text-gray-500">
                    +{dayTasks.length - 3} more
                  </p>
                )}
              </div>
              {selectedTaskId && (
                <button
                  type="button"
                  onClick={() => void moveTask(selectedTaskId, day)}
                  className="mt-1 w-full rounded bg-cyan-500/10 px-1 py-1 text-[9px] text-cyan-200 hover:bg-cyan-500/20 sm:text-[10px]"
                  aria-label={`Move selected task to ${day.toLocaleDateString()}`}
                >
                  Move here
                </button>
              )}
            </div>
          );
        })}
      </div>
      {tasks.every((task) => !task.scheduledAt) && (
        <p className="mt-4 text-center text-sm text-gray-500">
          Schedule a task to see it on your calendar.
        </p>
      )}
    </section>
  );
}
