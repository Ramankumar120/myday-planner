
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import {
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Target,
  Pencil,
  X,
  Trophy,
  ListTodo,
} from "lucide-react";

import ThreeDScene from "../components/ThreeDScene";

type Priority = "High" | "Medium" | "Low";
type Filter = "All" | "Pending" | "Completed";

type Task = {
  id: number;
  title: string;
  completed: boolean;
  priority: Priority;
  category: string;
};

const STORAGE_KEY = "myday-planner-tasks";

const initialTasks: Task[] = [
  {
    id: 1,
    title: "Java DSA Practice",
    completed: false,
    priority: "High",
    category: "Study",
  },
  {
    id: 2,
    title: "React Development",
    completed: false,
    priority: "Medium",
    category: "Coding",
  },
  {
    id: 3,
    title: "College Assignment",
    completed: false,
    priority: "High",
    category: "College",
  },
];

const appreciationMessages = [
  "Amazing work! One more step towards your goals! 🎉",
  "Excellent! Your consistency is your superpower! 🚀",
  "Well done! Keep that momentum going! 💜",
  "Another task completed. You are making progress! ⭐",
  "Fantastic effort! Be proud of yourself! 🏆",
];

function getInitialTasks(): Task[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Could not load saved tasks:", error);
  }

  return initialTasks;
}

export default function Dashboard() {
  const [tasks, setTasks] = useState<Task[]>(getInitialTasks);

  const [filter, setFilter] = useState<Filter>("All");
  const [message, setMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [category, setCategory] = useState("Study");

  // Save tasks whenever they change.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
      console.error("Could not save tasks:", error);
      setMessage("Unable to save tasks in this browser.");
    }
  }, [tasks]);

  const completed = tasks.filter(
    (task) => task.completed
  ).length;

  const pending = tasks.length - completed;

  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  const filteredTasks = useMemo(() => {
    if (filter === "Pending") {
      return tasks.filter((task) => !task.completed);
    }

    if (filter === "Completed") {
      return tasks.filter((task) => task.completed);
    }

    return tasks;
  }, [tasks, filter]);

  function showAppMessage(text: string) {
    setMessage(text);

    window.setTimeout(() => {
      setMessage((current) => current === text ? "" : current);
    }, 3500);
  }

  function openAddForm() {
    setEditingId(null);
    setTitle("");
    setPriority("Medium");
    setCategory("Study");
    setShowForm(true);
  }

  function openEditForm(task: Task) {
    setEditingId(task.id);
    setTitle(task.title);
    setPriority(task.priority);
    setCategory(task.category);
    setShowForm(true);
  }

  function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim()) return;

    if (editingId !== null) {
      setTasks((previous) =>
        previous.map((task) =>
          task.id === editingId
            ? {
                ...task,
                title: title.trim(),
                priority,
                category,
              }
            : task
        )
      );

      showAppMessage("Task updated successfully! ✨");
    } else {
      const newTask: Task = {
        id: Date.now(),
        title: title.trim(),
        completed: false,
        priority,
        category,
      };

      setTasks((previous) => [...previous, newTask]);

      showAppMessage("New task added successfully! 🎯");
    }

    setShowForm(false);
    setEditingId(null);
    setTitle("");
  }

  function toggleTask(id: number) {
    const selectedTask = tasks.find(
      (task) => task.id === id
    );

    if (!selectedTask) return;

    const willComplete = !selectedTask.completed;

    setTasks((previous) =>
      previous.map((task) =>
        task.id === id
          ? { ...task, completed: willComplete }
          : task
      )
    );

    if (willComplete) {
      const randomIndex = Math.floor(
        Math.random() * appreciationMessages.length
      );

      showAppMessage(appreciationMessages[randomIndex]);
    } else {
      showAppMessage("Task moved back to pending. You can do it!");
    }
  }

  function deleteTask(id: number) {
    setTasks((previous) =>
      previous.filter((task) => task.id !== id)
    );

    showAppMessage("Task deleted.");
  }

  return (
    <div className="min-h-screen bg-[#080b16] text-white">

      {/* Header */}
      <header className="border-b border-white/10 bg-[#0c1020] px-5 py-5 md:px-10">

        <div className="mx-auto flex max-w-7xl items-center justify-between">

          <div>
            <h1 className="text-2xl font-bold">
              MyDay<span className="text-violet-400">.</span>
            </h1>

            <p className="mt-1 text-xs text-gray-400">
              Plan smarter. Live better.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold transition hover:bg-violet-500"
          >
            <Plus size={18} />
            Add Task
          </button>

        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 p-5 md:p-8">

        {/* Appreciation Message */}
        {message && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 text-sm text-violet-200"
          >
            <span>{message}</span>

            <button
              onClick={() => setMessage("")}
              aria-label="Close message"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Hero */}
        <section className="grid items-center gap-5 lg:grid-cols-2">

          <div className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950 to-[#101729] p-7 sm:p-9">

            <p className="text-sm tracking-widest text-violet-300">
              YOUR DAILY POTENTIAL
            </p>

            <h2 className="mt-5 text-3xl font-bold sm:text-4xl">
              Make today count.
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-400">
              Stay focused, complete your priorities
              and make progress every single day.
            </p>

            <div className="mt-7 flex items-center gap-3">
              <Target className="text-violet-400" size={23} />

              <span className="text-sm">
                {completed} of {tasks.length} tasks completed
              </span>
            </div>

            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-400 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="mt-2 text-right text-xs text-violet-300">
              {progress}% completed
            </p>

          </div>

          {/* Three.js */}
          <div className="overflow-hidden rounded-3xl border border-cyan-500/20 bg-[#101729]">
            <ThreeDScene />
          </div>

        </section>

        {/* Statistics */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">

          {[
            {
              label: "Total Tasks",
              value: tasks.length,
              icon: ListTodo,
            },
            {
              label: "Completed",
              value: completed,
              icon: CheckCircle2,
            },
            {
              label: "Pending",
              value: pending,
              icon: Circle,
            },
            {
              label: "Daily Progress",
              value: `${progress}%`,
              icon: Trophy,
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
              >
                <Icon
                  className="mb-4 text-violet-400"
                  size={23}
                />

                <p className="text-sm text-gray-400">
                  {stat.label}
                </p>

                <h3 className="mt-2 text-2xl font-bold">
                  {stat.value}
                </h3>
              </div>
            );
          })}

        </section>

        {/* Task Manager */}
        <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

            <div>
              <h2 className="text-xl font-bold">
                Today's Tasks
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                Manage your daily activities.
              </p>
            </div>

            <button
              onClick={openAddForm}
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold hover:bg-violet-500"
            >
              <Plus size={17} />
              New Task
            </button>

          </div>

          {/* Filters */}
          <div className="mb-6 flex flex-wrap gap-2">

            {(["All", "Pending", "Completed"] as Filter[]).map(
              (item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                    filter === item
                      ? "bg-violet-600 text-white"
                      : "border border-white/10 bg-white/[0.03] text-gray-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item}
                  <span className="ml-2 opacity-70">
                    {item === "All"
                      ? tasks.length
                      : item === "Pending"
                      ? pending
                      : completed}
                  </span>
                </button>
              )
            )}

          </div>

          {/* Task List */}
          <div className="space-y-3">

            {filteredTasks.length === 0 && (
              <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center">

                <CheckCircle2
                  className="mx-auto mb-3 text-violet-400"
                  size={35}
                />

                <p className="font-semibold">
                  No tasks found
                </p>

                <p className="mt-2 text-sm text-gray-400">
                  {filter === "Completed"
                    ? "Complete a task to see it here."
                    : filter === "Pending"
                    ? "All your tasks are completed!"
                    : "Add your first task to get started."}
                </p>

              </div>
            )}

            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#101729] p-4 transition hover:border-violet-500/30"
              >

                <div className="flex min-w-0 flex-1 items-center gap-3">

                  <button
                    onClick={() => toggleTask(task.id)}
                    aria-label={
                      task.completed
                        ? "Mark as pending"
                        : "Complete task"
                    }
                    className="shrink-0"
                  >
                    {task.completed ? (
                      <CheckCircle2
                        className="text-emerald-400"
                        size={23}
                      />
                    ) : (
                      <Circle
                        className="text-violet-400 hover:text-cyan-400"
                        size={23}
                      />
                    )}
                  </button>

                  <div className="min-w-0">

                    <h3
                      className={`break-words font-semibold ${
                        task.completed
                          ? "text-gray-500 line-through"
                          : "text-white"
                      }`}
                    >
                      {task.title}
                    </h3>

                    <p className="mt-2 text-xs text-gray-400">
                      {task.category}
                    </p>

                  </div>

                </div>

                <div className="flex items-center gap-2">

                  <span
                    className={`rounded-full px-3 py-1 text-xs ${
                      task.priority === "High"
                        ? "bg-red-500/10 text-red-400"
                        : task.priority === "Medium"
                        ? "bg-yellow-500/10 text-yellow-400"
                        : "bg-blue-500/10 text-blue-400"
                    }`}
                  >
                    {task.priority}
                  </span>

                  <button
                    onClick={() => openEditForm(task)}
                    aria-label="Edit task"
                    className="rounded-lg p-2 text-gray-400 hover:bg-violet-500/10 hover:text-violet-400"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    onClick={() => deleteTask(task.id)}
                    aria-label="Delete task"
                    className="rounded-lg p-2 text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 size={17} />
                  </button>

                </div>

              </div>
            ))}

          </div>

        </section>

      </main>

      {/* Add / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">

          <div className="my-auto w-full max-w-lg rounded-3xl border border-violet-500/20 bg-[#111729] p-6 shadow-2xl sm:p-8">

            <div className="mb-7 flex items-center justify-between">

              <div>
                <h2 className="text-2xl font-bold">
                  {editingId !== null
                    ? "Edit Task"
                    : "Create New Task"}
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  Organize your day, one task at a time.
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                aria-label="Close form"
                className="rounded-xl bg-white/5 p-2 text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>

            </div>

            <form onSubmit={saveTask} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Task Title
                </label>

                <input
                  required
                  autoFocus
                  maxLength={120}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Java DSA Practice"
                  className="w-full rounded-xl border border-white/10 bg-[#080b16] px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Priority
                </label>

                <select
                  value={priority}
                  onChange={(event) =>
                    setPriority(event.target.value as Priority)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#080b16] px-4 py-3 text-sm outline-none focus:border-violet-500"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Category
                </label>

                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#080b16] px-4 py-3 text-sm outline-none focus:border-violet-500"
                >
                  <option value="Study">Study</option>
                  <option value="Coding">Coding</option>
                  <option value="College">College</option>
                  <option value="Personal">Personal</option>
                  <option value="Health">Health</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="flex gap-3 pt-3">

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-300 hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold hover:bg-violet-500"
                >
                  {editingId !== null
                    ? "Update Task"
                    : "Save Task"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}
