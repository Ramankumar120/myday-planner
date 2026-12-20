export type SchedulePriority = 'LOW' | 'MEDIUM' | 'HIGH';

export type ScheduleCandidate = {
  id: string;
  title: string;
  priority: SchedulePriority;
  estimatedDurationMinutes: number;
  dueAt: Date | null;
};

export type BusyInterval = {
  startAt: Date;
  endAt: Date;
};

export type ScheduleBlock = {
  type: 'task' | 'break';
  taskId?: string;
  title: string;
  startAt: string;
  endAt: string;
};

export type UnscheduledTask = {
  taskId: string;
  title: string;
  reason: string;
};

const priorityWeight: Record<SchedulePriority, number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

function findFreeInterval(
  from: Date,
  durationMs: number,
  availableUntil: Date,
  busy: BusyInterval[],
): BusyInterval | null {
  let startAt = new Date(from);
  const sortedBusy = [...busy].sort(
    (first, second) => first.startAt.getTime() - second.startAt.getTime(),
  );

  for (const interval of sortedBusy) {
    const endAt = new Date(startAt.getTime() + durationMs);
    if (endAt <= interval.startAt || startAt >= interval.endAt) {
      continue;
    }
    startAt = new Date(interval.endAt);
  }

  const endAt = new Date(startAt.getTime() + durationMs);
  if (endAt > availableUntil) {
    return null;
  }

  return { startAt, endAt };
}

export function buildSchedulePreview(
  candidates: ScheduleCandidate[],
  existingBusy: BusyInterval[],
  availableFrom: Date,
  availableUntil: Date,
  breakEveryMinutes = 90,
  breakDurationMinutes = 10,
) {
  const orderedCandidates = [...candidates].sort((first, second) => {
    if (first.dueAt && second.dueAt) {
      const dueDifference = first.dueAt.getTime() - second.dueAt.getTime();
      if (dueDifference !== 0) return dueDifference;
    } else if (first.dueAt) {
      return -1;
    } else if (second.dueAt) {
      return 1;
    }

    const priorityDifference =
      priorityWeight[first.priority] - priorityWeight[second.priority];
    return priorityDifference || first.id.localeCompare(second.id);
  });

  const busy = [...existingBusy];
  const blocks: ScheduleBlock[] = [];
  const unscheduled: UnscheduledTask[] = [];
  let cursor = new Date(availableFrom);
  let focusSinceBreak = 0;

  for (const task of orderedCandidates) {
    if (focusSinceBreak >= breakEveryMinutes && blocks.length > 0) {
      const breakInterval = findFreeInterval(
        cursor,
        breakDurationMinutes * 60_000,
        availableUntil,
        busy,
      );
      if (breakInterval) {
        blocks.push({
          type: 'break',
          title: 'Break',
          startAt: breakInterval.startAt.toISOString(),
          endAt: breakInterval.endAt.toISOString(),
        });
        busy.push(breakInterval);
        cursor = breakInterval.endAt;
      }
      focusSinceBreak = 0;
    }

    const interval = findFreeInterval(
      cursor,
      task.estimatedDurationMinutes * 60_000,
      availableUntil,
      busy,
    );

    if (!interval) {
      unscheduled.push({
        taskId: task.id,
        title: task.title,
        reason: 'Not enough available time in the selected window.',
      });
      continue;
    }

    if (task.dueAt && interval.endAt > task.dueAt) {
      unscheduled.push({
        taskId: task.id,
        title: task.title,
        reason: 'The task cannot fit before its due date.',
      });
      continue;
    }

    blocks.push({
      type: 'task',
      taskId: task.id,
      title: task.title,
      startAt: interval.startAt.toISOString(),
      endAt: interval.endAt.toISOString(),
    });
    busy.push(interval);
    cursor = interval.endAt;
    focusSinceBreak += task.estimatedDurationMinutes;
  }

  return { blocks, unscheduled };
}
