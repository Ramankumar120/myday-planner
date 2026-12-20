import { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

type AnalyticsPeriod = "week" | "month";

type AnalyticsData = {
  period: AnalyticsPeriod;
  summary: {
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    completionRate: number;
    focusSessions: number;
    focusMinutes: number;
  };
  byCategory: { category: string; count: number }[];
  byPriority: { priority: string; count: number }[];
  dailyTrend: {
    date: string;
    tasksCompleted: number;
    focusMinutes: number;
  }[];
};

type AnalyticsPanelProps = {
  refreshKey: number;
};

function errorMessage(value: unknown) {
  if (value instanceof Error) return value.message;
  return "Unable to load productivity analytics.";
}

export default function AnalyticsPanel({ refreshKey }: AnalyticsPanelProps) {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<AnalyticsPeriod>("week");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const controller = new AbortController();

    async function loadAnalytics() {
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/analytics?period=${period}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          },
        );

        if (response.status === 401) {
          localStorage.removeItem("accessToken");
          localStorage.removeItem("user");
          navigate("/login", { replace: true });
          return;
        }

        const result = await response.json();
        if (!response.ok) {
          throw new Error(
            typeof result?.message === "string"
              ? result.message
              : "Unable to load productivity analytics.",
          );
        }

        setData(result as AnalyticsData);
      } catch (loadError) {
        if (!controller.signal.aborted) setError(errorMessage(loadError));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadAnalytics();
    return () => controller.abort();
  }, [period, refreshKey, navigate]);

  const maxFocus = Math.max(
    1,
    ...(data?.dailyTrend.map((day) => day.focusMinutes) ?? []),
  );

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BarChart3 className="text-violet-400" size={23} />
          <div>
            <h2 className="text-xl font-bold">Productivity analytics</h2>
            <p className="mt-1 text-sm text-gray-400">
              Calculated from your saved tasks and focus sessions.
            </p>
          </div>
        </div>
        <select
          value={period}
          onChange={(event) => setPeriod(event.target.value as AnalyticsPeriod)}
          aria-label="Analytics period"
          className="rounded-xl border border-white/10 bg-[#080b16] px-3 py-2 text-sm text-white"
        >
          <option value="week">Last 7 days</option>
          <option value="month">Last 30 days</option>
        </select>
      </div>

      {loading && (
        <p className="py-8 text-center text-sm text-gray-400" role="status">
          Loading analytics...
        </p>
      )}
      {!loading && error && (
        <p className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300" role="alert">
          {error}
        </p>
      )}
      {!loading && data && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Completed", data.summary.completedTasks],
              ["Pending", data.summary.pendingTasks],
              ["Completion rate", `${data.summary.completionRate}%`],
              ["Focus time", `${data.summary.focusMinutes} min`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-[#101729] p-4">
                <p className="text-xs text-gray-400">{label}</p>
                <p className="mt-2 text-xl font-semibold">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <h3 className="mb-3 text-sm font-semibold text-gray-300">
              Focus minutes by day
            </h3>
            <div className="grid grid-flow-col grid-rows-1 gap-2 overflow-x-auto">
              {data.dailyTrend.map((day) => (
                <div key={day.date} className="min-w-10 text-center">
                  <div className="flex h-24 items-end justify-center">
                    <div
                      className="w-5 rounded-t bg-gradient-to-t from-violet-700 to-cyan-400"
                      style={{
                        height: `${Math.max(4, (day.focusMinutes / maxFocus) * 100)}%`,
                      }}
                      title={`${day.focusMinutes} focus minutes`}
                    />
                  </div>
                  <p className="mt-2 text-[10px] text-gray-500">
                    {new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
                      undefined,
                      { weekday: "short", timeZone: "UTC" },
                    )}
                  </p>
                  <p className="text-[10px] text-gray-400">{day.tasksCompleted} tasks</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="mb-3 text-sm font-semibold text-gray-300">By category</h3>
              {data.byCategory.length === 0 ? (
                <p className="text-sm text-gray-500">No task data yet.</p>
              ) : (
                <ul className="space-y-2">
                  {data.byCategory.map((item) => (
                    <li key={item.category} className="flex justify-between text-sm text-gray-400">
                      <span>{item.category}</span><span>{item.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="mb-3 text-sm font-semibold text-gray-300">By priority</h3>
              {data.byPriority.length === 0 ? (
                <p className="text-sm text-gray-500">No task data yet.</p>
              ) : (
                <ul className="space-y-2">
                  {data.byPriority.map((item) => (
                    <li key={item.priority} className="flex justify-between text-sm text-gray-400">
                      <span>{item.priority}</span><span>{item.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
