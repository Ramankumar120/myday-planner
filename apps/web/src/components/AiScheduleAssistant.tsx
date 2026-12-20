import { useState } from "react";
import { Sparkles } from "lucide-react";

type SuggestedTask = {
  id: string;
  title: string;
  priority: string;
  estimatedDurationMinutes: number;
};

type AiPlan = {
  rationale: string;
  tasks: SuggestedTask[];
};

type AiScheduleAssistantProps = {
  onSuggest: (prompt: string) => Promise<AiPlan>;
};

export default function AiScheduleAssistant({
  onSuggest,
}: AiScheduleAssistantProps) {
  const [prompt, setPrompt] = useState("");
  const [plan, setPlan] = useState<AiPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      setPlan(await onSuggest(prompt.trim()));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to get AI suggestions.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-3xl border border-fuchsia-500/20 bg-gradient-to-br from-[#17112a] to-[#101729] p-5 sm:p-7">
      <div className="flex items-center gap-3">
        <Sparkles className="text-fuchsia-300" size={23} />
        <div>
          <h2 className="text-xl font-bold">AI schedule assistant</h2>
          <p className="mt-1 text-sm text-gray-400">
            Get a suggested order for your pending tasks.
          </p>
        </div>
      </div>

      <form onSubmit={submitRequest} className="mt-5 space-y-3">
        <label htmlFor="ai-schedule-request" className="sr-only">
          Describe what you want to plan
        </label>
        <textarea
          id="ai-schedule-request"
          required
          minLength={1}
          maxLength={1000}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="e.g. Help me prioritize study tasks before my evening workout."
          rows={3}
          className="w-full resize-y rounded-xl border border-white/10 bg-[#080b16] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-fuchsia-400"
        />
        <p className="text-xs leading-5 text-gray-500">
          If configured, submitting sends this request and your pending task details
          to the server's AI provider. It only returns suggestions; no task is changed
          without your separate confirmation.
        </p>
        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="flex items-center gap-2 rounded-xl bg-fuchsia-700 px-4 py-3 text-sm font-semibold hover:bg-fuchsia-600 disabled:opacity-50"
        >
          <Sparkles size={16} />
          {loading ? "Thinking..." : "Get suggestions"}
        </button>
      </form>

      {error && (
        <p className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-200" role="alert">
          {error}
        </p>
      )}
      {plan && (
        <div className="mt-5 rounded-2xl border border-white/10 bg-black/10 p-4">
          <h3 className="text-sm font-semibold text-fuchsia-200">
            Why this order?
          </h3>
          <p className="mt-2 text-sm leading-6 text-gray-300">{plan.rationale}</p>
          {plan.tasks.length > 0 && (
            <ol className="mt-4 space-y-2">
              {plan.tasks.map((task, index) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.04] p-3 text-sm"
                >
                  <span>{index + 1}. {task.title}</span>
                  <span className="shrink-0 text-xs text-gray-400">
                    {task.priority} · {task.estimatedDurationMinutes} min
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
