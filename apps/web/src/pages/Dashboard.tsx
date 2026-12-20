import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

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
  LogOut,
  UserRound,
  Mail,
  CalendarDays,
  Bell,
  Clock3,
} from "lucide-react";

import ThreeDScene from "../components/ThreeDScene";
import AnalyticsPanel from "../components/AnalyticsPanel";
import FocusTimer from "../components/FocusTimer";
import SchedulePlanner from "../components/SchedulePlanner";
import CalendarBoard from "../components/CalendarBoard";
import AiScheduleAssistant from "../components/AiScheduleAssistant";

type Priority = "High" | "Medium" | "Low";
type ApiPriority = "HIGH" | "MEDIUM" | "LOW";
type Filter = "All" | "Pending" | "Completed";

type Task = {
  id: string;
  title: string;
  completed: boolean;
  priority: Priority;
  category: string;
  scheduledAt: string | null;
  dueAt: string | null;
  estimatedDurationMinutes: number;
  alarmEnabled: boolean;
  reminderMinutesBefore: number;
  alarmSound: string;
};

type UserProfile = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const appreciationMessages = [
  "Amazing work! One more step towards your goals! 🎉",
  "Excellent! Your consistency is your superpower! 🚀",
  "Well done! Keep that momentum going! 💜",
  "Another task completed. You are making progress! ⭐",
  "Fantastic effort! Be proud of yourself! 🏆",
];

function toApiPriority(priority: Priority): ApiPriority {
  return priority.toUpperCase() as ApiPriority;
}

function toUiPriority(priority: ApiPriority): Priority {
  return (
    priority.charAt(0) + priority.slice(1).toLowerCase()
  ) as Priority;
}

function getToken() {
  return localStorage.getItem("accessToken");
}

function parseDate(value?: string | null): Date | null {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function isSameDay(first: Date, second: Date) {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

function playReminderSound(context: AudioContext | null, sound: string) {
  if (!context || sound === "none" || context.state !== "running") return;

  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  const frequency =
    sound === "bell" ? 880 : sound === "chime" ? 660 : 440;

  oscillator.type = sound === "bell" ? "triangle" : "sine";
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.45);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
}

async function apiRequest(
  endpoint: string,
  options: RequestInit = {}
) {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Please login again.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (response.status === 401) {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    window.location.href = "/login";
    throw new Error("Please login again.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || "Something went wrong. Please try again."
    );
  }

  return data;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const reminderAudioContext = useRef<AudioContext | null>(null);
  const [currentTime] = useState(() => new Date());

  const [tasks, setTasks] = useState<Task[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [filter, setFilter] = useState<Filter>("All");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [category, setCategory] = useState("Study");

  // DatePicker ke liye Date | null state
  const [scheduledAt, setScheduledAt] = useState<Date | null>(null);
  const [dueAt, setDueAt] = useState<Date | null>(null);
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(25);

  const [alarmEnabled, setAlarmEnabled] = useState(false);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState(10);
  const [alarmSound, setAlarmSound] = useState("gentle");

  function showAppMessage(text: string) {
    setMessage(text);

    window.setTimeout(() => {
      setMessage((current) => (current === text ? "" : current));
    }, 3500);
  }

  function handleLogout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [taskData, profileData] = await Promise.all([
          apiRequest("/tasks"),
          apiRequest("/auth/profile"),
        ]);

        const formattedTasks: Task[] = taskData.map((task: any) => ({
          id: task.id,
          title: task.title,
          completed: task.completed,
          priority: toUiPriority(task.priority),
          category: task.category || "Other",
          scheduledAt: task.scheduledAt || null,
          dueAt: task.dueAt || null,
          estimatedDurationMinutes: task.estimatedDurationMinutes ?? 25,
          alarmEnabled: task.alarmEnabled ?? false,
          reminderMinutesBefore: task.reminderMinutesBefore ?? 10,
          alarmSound: task.alarmSound || "gentle",
        }));

        setTasks(formattedTasks);
        setProfile(profileData.user);
      } catch (error) {
        showAppMessage(
          error instanceof Error
            ? error.message
            : "Unable to load dashboard."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  useEffect(() => {
    if (
      typeof Notification === "undefined" ||
      Notification.permission !== "granted"
    ) {
      return;
    }

    const checkReminders = () => {
      const now = Date.now();
      for (const task of tasks) {
        if (!task.alarmEnabled || task.completed || !task.scheduledAt) continue;

        const scheduledTime = new Date(task.scheduledAt).getTime();
        const reminderTime =
          scheduledTime - task.reminderMinutesBefore * 60_000;
        if (now < reminderTime) continue;

        const notificationKey = [
          "myday-reminder",
          task.id,
          task.scheduledAt,
          task.reminderMinutesBefore,
        ].join(":");
        if (localStorage.getItem(notificationKey)) continue;

        try {
          new Notification(
            scheduledTime < now ? `Overdue: ${task.title}` : task.title,
            {
              body:
                scheduledTime < now
                  ? "This task is overdue."
                  : `Starts in ${task.reminderMinutesBefore} minutes.`,
              tag: notificationKey,
              icon: "/favicon.svg",
              silent: true,
            },
          );
          localStorage.setItem(notificationKey, "sent");
          playReminderSound(reminderAudioContext.current, task.alarmSound);
        } catch (error) {
          console.error("Unable to display task reminder notification.", error);
        }
      }
    };

    checkReminders();
    const intervalId = window.setInterval(checkReminders, 15_000);
    return () => window.clearInterval(intervalId);
  }, [tasks]);

  const completed = tasks.filter((task) => task.completed).length;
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

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setPriority("Medium");
    setCategory("Study");
    setScheduledAt(null);
    setDueAt(null);
    setEstimatedDurationMinutes(25);
    setAlarmEnabled(false);
    setReminderMinutesBefore(10);
    setAlarmSound("gentle");
  }

  function openAddForm() {
    resetForm();
    setShowForm(true);
  }

  function openEditForm(task: Task) {
    setEditingId(task.id);
    setTitle(task.title);
    setPriority(task.priority);
    setCategory(task.category);
    setScheduledAt(parseDate(task.scheduledAt));
    setDueAt(parseDate(task.dueAt));
    setEstimatedDurationMinutes(task.estimatedDurationMinutes);
    setAlarmEnabled(task.alarmEnabled);
    setReminderMinutesBefore(task.reminderMinutesBefore);
    setAlarmSound(task.alarmSound);
    setShowForm(true);
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim()) {
      showAppMessage("Please enter a task title.");
      return;
    }

    if (scheduledAt && dueAt && dueAt < scheduledAt) {
      showAppMessage("Due date cannot be earlier than scheduled date.");
      return;
    }

    if (alarmEnabled && !scheduledAt) {
      showAppMessage("Set a scheduled start time before enabling reminders.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        title: title.trim(),
        priority: toApiPriority(priority),
        category,
        estimatedDurationMinutes,
        scheduledAt: scheduledAt?.toISOString() ?? null,
        dueAt: dueAt?.toISOString() ?? null,
        alarmEnabled,
        reminderMinutesBefore,
        alarmSound,
      };

      if (editingId) {
        const updatedTask = await apiRequest(`/tasks/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        setTasks((previous) =>
          previous.map((task) =>
            task.id === editingId
              ? {
                  ...task,
                  title: updatedTask.title,
                  priority: toUiPriority(updatedTask.priority),
                  category: updatedTask.category || category,
                  estimatedDurationMinutes:
                    updatedTask.estimatedDurationMinutes ??
                    estimatedDurationMinutes,
                  scheduledAt: updatedTask.scheduledAt || null,
                  dueAt: updatedTask.dueAt || null,
                  alarmEnabled: updatedTask.alarmEnabled ?? alarmEnabled,
                  reminderMinutesBefore:
                    updatedTask.reminderMinutesBefore ??
                    reminderMinutesBefore,
                  alarmSound: updatedTask.alarmSound || alarmSound,
                }
              : task
          )
        );

        showAppMessage("Task updated successfully! ✨");
        setAnalyticsRefreshKey((current) => current + 1);
      } else {
        const newTask = await apiRequest("/tasks", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setTasks((previous) => [
          ...previous,
          {
            id: newTask.id,
            title: newTask.title,
            completed: newTask.completed,
            priority: toUiPriority(newTask.priority),
            category: newTask.category || category,
            estimatedDurationMinutes:
              newTask.estimatedDurationMinutes ?? estimatedDurationMinutes,
            scheduledAt: newTask.scheduledAt || null,
            dueAt: newTask.dueAt || null,
            alarmEnabled: newTask.alarmEnabled ?? alarmEnabled,
            reminderMinutesBefore:
              newTask.reminderMinutesBefore ?? reminderMinutesBefore,
            alarmSound: newTask.alarmSound || alarmSound,
          },
        ]);

        showAppMessage("New task added successfully! 🎯");
        setAnalyticsRefreshKey((current) => current + 1);
      }

      setShowForm(false);
      resetForm();
    } catch (error) {
      showAppMessage(
        error instanceof Error ? error.message : "Unable to save task."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleTask(id: string) {
    const selectedTask = tasks.find((task) => task.id === id);
    if (!selectedTask) return;

    const willComplete = !selectedTask.completed;

    try {
      await apiRequest(`/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: willComplete }),
      });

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
      setAnalyticsRefreshKey((current) => current + 1);
    } catch (error) {
      showAppMessage(
        error instanceof Error ? error.message : "Unable to update task."
      );
    }
  }

  async function deleteTask(id: string) {
    try {
      await apiRequest(`/tasks/${id}`, {
        method: "DELETE",
      });

      setTasks((previous) =>
        previous.filter((task) => task.id !== id)
      );

      showAppMessage("Task deleted.");
      setAnalyticsRefreshKey((current) => current + 1);
    } catch (error) {
      showAppMessage(
        error instanceof Error ? error.message : "Unable to delete task."
      );
    }
  }

  const firstName = profile?.name?.trim().split(/\s+/)[0] || "there";

  const initials =
    profile?.name
      ?.trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const joinedDate = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  // Schedule time ke liye minimum selectable time
  const scheduleMinTime =
    scheduledAt && isSameDay(scheduledAt, currentTime)
      ? currentTime
      : new Date(currentTime.getFullYear(), currentTime.getMonth(), currentTime.getDate());

  const scheduleMaxTime = new Date(currentTime);
  scheduleMaxTime.setHours(23, 59, 0, 0);

  // Due time schedule se pehle select nahi ho sakta
  const dueMinTime = dueAt
    ? scheduledAt && isSameDay(dueAt, scheduledAt)
      ? scheduledAt
      : isSameDay(dueAt, currentTime)
        ? currentTime
        : new Date(currentTime.getFullYear(), currentTime.getMonth(), currentTime.getDate())
    : new Date(currentTime.getFullYear(), currentTime.getMonth(), currentTime.getDate());

  const dueMaxTime = new Date(currentTime);
  dueMaxTime.setHours(23, 59, 0, 0);

  return (
    <div className="min-h-screen bg-[#080b16] text-white">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0c1020] px-5 py-5 md:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">
              MyDay<span className="text-violet-400">.</span>
            </h1>
            <p className="mt-1 text-xs text-gray-400">
              Plan smarter. Live better.
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setShowProfile(true)}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2 transition hover:border-violet-500/40 sm:px-3"
              title="View profile"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 text-sm font-bold">
                {initials}
              </div>

              <div className="hidden text-left sm:block">
                <p className="max-w-32 truncate text-sm font-semibold">
                  {profile?.name || "Loading..."}
                </p>
                <p className="text-xs text-gray-400">My Profile</p>
              </div>
            </button>

            <button
              onClick={openAddForm}
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-3 text-sm font-semibold transition hover:bg-violet-500 sm:px-4"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">Add Task</span>
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/20"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 p-5 md:p-8">
        {/* Welcome */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-violet-300">
              YOUR PERSONAL WORKSPACE
            </p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Welcome back, {firstName}! 👋
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              Let's make today productive.
            </p>
          </div>

          {profile && (
            <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Profile connected
            </div>
          )}
        </section>

        {/* Notification message */}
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

        {/* Hero section */}
        <section className="grid items-center gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950 to-[#101729] p-7 sm:p-9">
            <p className="text-sm tracking-widest text-violet-300">
              YOUR DAILY POTENTIAL
            </p>

            <h2 className="mt-5 text-3xl font-bold sm:text-4xl">
              Make today count.
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-400">
              Stay focused, complete your priorities and make progress every
              single day.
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

          <div className="overflow-hidden rounded-3xl border border-cyan-500/20 bg-[#101729]">
            <ThreeDScene />
          </div>
        </section>

        {/* Statistics */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Tasks", value: tasks.length, icon: ListTodo },
            { label: "Completed", value: completed, icon: CheckCircle2 },
            { label: "Pending", value: pending, icon: Circle },
            { label: "Daily Progress", value: `${progress}%`, icon: Trophy },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
              >
                <Icon className="mb-4 text-violet-400" size={23} />
                <p className="text-sm text-gray-400">{stat.label}</p>
                <h3 className="mt-2 text-2xl font-bold">{stat.value}</h3>
              </div>
            );
          })}
        </section>

        <AnalyticsPanel refreshKey={analyticsRefreshKey} />

        <div className="grid gap-5 lg:grid-cols-2">
          <FocusTimer
            tasks={tasks
              .filter((task) => !task.completed)
              .map(({ id, title }) => ({ id, title }))}
            onComplete={async (session) => {
              await apiRequest("/focus-sessions", {
                method: "POST",
                body: JSON.stringify(session),
              });
              setAnalyticsRefreshKey((current) => current + 1);
            }}
          />

          <SchedulePlanner
            onPreview={(range) =>
              apiRequest("/schedule/preview", {
                method: "POST",
                body: JSON.stringify(range),
              })
            }
            onApply={async (assignments) => {
              await apiRequest("/schedule/apply", {
                method: "POST",
                body: JSON.stringify({ assignments }),
              });

              const scheduledByTask = new Map(
                assignments.map((assignment) => [
                  assignment.taskId,
                  assignment.scheduledAt,
                ]),
              );
              setTasks((previous) =>
                previous.map((task) => {
                  const newScheduledAt = scheduledByTask.get(task.id);
                  return newScheduledAt
                    ? { ...task, scheduledAt: newScheduledAt }
                    : task;
                }),
              );
              setAnalyticsRefreshKey((current) => current + 1);
              showAppMessage("Schedule applied. You can edit tasks any time.");
            }}
          />
        </div>

        <CalendarBoard
          tasks={tasks}
          onReschedule={async (taskId, newScheduledAt) => {
            const updatedTask = await apiRequest(`/tasks/${taskId}`, {
              method: "PATCH",
              body: JSON.stringify({ scheduledAt: newScheduledAt }),
            });
            setTasks((previous) =>
              previous.map((task) =>
                task.id === taskId
                  ? {
                      ...task,
                      scheduledAt: updatedTask.scheduledAt,
                    }
                  : task,
              ),
            );
            showAppMessage("Task rescheduled successfully.");
          }}
        />

        <AiScheduleAssistant
          onSuggest={(prompt) =>
            apiRequest("/assistant/preview", {
              method: "POST",
              body: JSON.stringify({ prompt }),
            })
          }
        />

        {/* Tasks section */}
        <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">Today's Tasks</h2>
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
            {(["All", "Pending", "Completed"] as Filter[]).map((item) => (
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
            ))}
          </div>

          {/* Task list */}
          <div className="space-y-3">
            {loading && (
              <p className="py-10 text-center text-sm text-gray-400">
                Loading your dashboard...
              </p>
            )}

            {!loading && filteredTasks.length === 0 && (
              <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center">
                <CheckCircle2
                  className="mx-auto mb-3 text-violet-400"
                  size={35}
                />

                <p className="font-semibold">No tasks found</p>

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
                      task.completed ? "Mark as pending" : "Complete task"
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
                      {task.category} · {task.estimatedDurationMinutes} min
                    </p>

                    {(task.scheduledAt ||
                      task.dueAt ||
                      task.alarmEnabled) && (
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400">
                        {task.scheduledAt && (
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={13} />
                            {new Date(task.scheduledAt).toLocaleString(
                              "en-IN"
                            )}
                          </span>
                        )}

                        {task.dueAt && (
                          <span className="inline-flex items-center gap-1">
                            <Clock3 size={13} />
                            Due{" "}
                            {new Date(task.dueAt).toLocaleString("en-IN")}
                          </span>
                        )}

                        {task.alarmEnabled && (
                          <span className="inline-flex items-center gap-1 text-violet-300">
                            <Bell size={13} />
                            Reminder {task.reminderMinutesBefore} min before
                          </span>
                        )}
                      </div>
                    )}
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

      {/* Add/Edit Task Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg rounded-3xl border border-violet-500/20 bg-[#111729] p-6 shadow-2xl sm:p-8">
            <div className="mb-7 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">
                  {editingId ? "Edit Task" : "Create New Task"}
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
              {/* Title */}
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

              {/* Priority */}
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

              {/* Category */}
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

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Estimated duration
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={5}
                    max={480}
                    step={5}
                    required
                    value={estimatedDurationMinutes}
                    onChange={(event) =>
                      setEstimatedDurationMinutes(Number(event.target.value))
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#080b16] px-4 py-3 text-sm outline-none focus:border-violet-500"
                  />
                  <span className="text-sm text-gray-400">minutes</span>
                </div>
              </div>

              {/* Scheduled Date & Time */}
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Scheduled Date & Time
                </label>

                <div className="relative">
                  <DatePicker
                    selected={scheduledAt}
                    onChange={(date: Date | null) => {
                      setScheduledAt(date);

                      if (date && dueAt && dueAt < date) {
                        setDueAt(null);
                      }
                    }}
                    showTimeSelect
                    timeIntervals={5}
                    timeCaption="Time"
                    dateFormat="dd MMM yyyy, h:mm aa"
                    placeholderText="Select schedule date and time"
                    minDate={editingId ? undefined : currentTime}
                    minTime={scheduleMinTime}
                    maxTime={scheduleMaxTime}
                    isClearable
                    autoComplete="off"
                    className="w-full rounded-xl border border-white/10 bg-[#080b16] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500"
                    calendarClassName="myday-calendar"
                    popperPlacement="bottom-start"
                  />

                  <CalendarDays
                    size={18}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-400"
                  />
                </div>

                <p className="mt-2 text-xs text-gray-500">
                  Calendar open karne ke liye field par click karo.
                </p>
              </div>

              {/* Due Date & Time */}
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Due Date & Time
                </label>

                <div className="relative">
                  <DatePicker
                    selected={dueAt}
                    onChange={(date: Date | null) => setDueAt(date)}
                    showTimeSelect
                    timeIntervals={5}
                    timeCaption="Time"
                    dateFormat="dd MMM yyyy, h:mm aa"
                    placeholderText="Select due date and time"
                    minDate={scheduledAt || currentTime}
                    minTime={dueMinTime}
                    maxTime={dueMaxTime}
                    isClearable
                    autoComplete="off"
                    className="w-full rounded-xl border border-white/10 bg-[#080b16] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500"
                    calendarClassName="myday-calendar"
                    popperPlacement="bottom-start"
                  />

                  <Clock3
                    size={18}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-400"
                  />
                </div>

                <p className="mt-2 text-xs text-gray-500">
                  Due date scheduled date se pehle nahi ho sakti.
                </p>
              </div>

              {/* Reminder settings */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-medium text-gray-200">
                    <Bell size={17} className="text-violet-400" />
                    Enable Task Reminder
                  </span>

                  <input
                    type="checkbox"
                    checked={alarmEnabled}
                    onChange={async (event) => {
                      const enabled = event.target.checked;
                      if (enabled && typeof Notification !== "undefined") {
                        if (
                          !reminderAudioContext.current &&
                          typeof AudioContext !== "undefined"
                        ) {
                          const audioContext = new AudioContext();
                          try {
                            await audioContext.resume();
                            reminderAudioContext.current = audioContext;
                          } catch (error) {
                            console.error(
                              "Unable to initialize reminder sound.",
                              error,
                            );
                            void audioContext.close();
                          }
                        }
                        const permission =
                          await Notification.requestPermission();
                        if (permission !== "granted") {
                          showAppMessage(
                            "Browser notifications are blocked. You can still save this reminder.",
                          );
                        }
                      } else if (enabled) {
                        showAppMessage(
                          "This browser does not support notifications.",
                        );
                      }
                      setAlarmEnabled(enabled);
                    }}
                    className="h-5 w-5 accent-violet-500"
                  />
                </label>

                {alarmEnabled && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-xs text-gray-400">
                        Remind me before
                      </label>

                      <select
                        value={reminderMinutesBefore}
                        onChange={(event) =>
                          setReminderMinutesBefore(
                            Number(event.target.value)
                          )
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#080b16] px-3 py-3 text-sm outline-none focus:border-violet-500"
                      >
                        <option value={5}>5 minutes</option>
                        <option value={10}>10 minutes</option>
                        <option value={15}>15 minutes</option>
                        <option value={30}>30 minutes</option>
                        <option value={60}>1 hour</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs text-gray-400">
                        Reminder sound
                      </label>

                      <select
                        value={alarmSound}
                        onChange={(event) => setAlarmSound(event.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#080b16] px-3 py-3 text-sm outline-none focus:border-violet-500"
                      >
                        <option value="gentle">Gentle</option>
                        <option value="chime">Chime</option>
                        <option value="bell">Bell</option>
                        <option value="none">No sound</option>
                      </select>
                    </div>
                  </div>
                )}

                <p className="mt-3 text-xs text-gray-500">
                  Browser reminders run while this dashboard is open. They are
                  not delivered when the browser is closed.
                </p>
              </div>

              {/* Buttons */}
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
                  disabled={saving}
                  className="flex-1 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Task"
                      : "Save Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {showProfile && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-violet-500/20 bg-[#111729] p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">My Profile</h2>

              <button
                onClick={() => setShowProfile(false)}
                aria-label="Close profile"
                className="rounded-xl bg-white/5 p-2 text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-7 flex flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 text-2xl font-bold">
                {initials}
              </div>

              <h3 className="mt-4 text-xl font-bold">
                {profile?.name || "Loading profile..."}
              </h3>

              <p className="mt-1 text-sm text-gray-400">
                MyDay Planner Member
              </p>
            </div>

            {profile ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <UserRound
                    className="mt-1 text-violet-400"
                    size={19}
                  />

                  <div className="min-w-0">
                    <p className="text-xs text-gray-400">Full Name</p>
                    <p className="mt-1 break-words text-sm font-medium">
                      {profile.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <Mail className="mt-1 text-violet-400" size={19} />

                  <div className="min-w-0">
                    <p className="text-xs text-gray-400">Email Address</p>
                    <p className="mt-1 break-all text-sm font-medium">
                      {profile.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <CalendarDays
                    className="mt-1 text-violet-400"
                    size={19}
                  />

                  <div>
                    <p className="text-xs text-gray-400">Member Since</p>
                    <p className="mt-1 text-sm font-medium">{joinedDate}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs text-gray-400">User ID</p>
                  <p className="mt-1 break-all font-mono text-xs text-gray-300">
                    {profile.id}
                  </p>
                </div>
              </div>
            ) : (
              <p className="py-5 text-center text-sm text-gray-400">
                Unable to load profile information.
              </p>
            )}

            <button
              onClick={() => setShowProfile(false)}
              className="mt-6 w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold hover:bg-violet-500"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}