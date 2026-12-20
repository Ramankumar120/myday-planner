
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

type TaskDate = string | null;

type CreateTaskData = {
  title: string;
  category?: string;
  description?: string;
  priority?: TaskPriority;
  scheduledAt?: TaskDate;
  dueAt?: TaskDate;
  estimatedDurationMinutes?: number;
  alarmEnabled?: boolean;
  reminderMinutesBefore?: number;
  alarmSound?: string;
};

type UpdateTaskData = {
  title?: string;
  category?: string;
  description?: string | null;
  priority?: TaskPriority;
  completed?: boolean;
  scheduledAt?: TaskDate;
  dueAt?: TaskDate;
  estimatedDurationMinutes?: number;
  alarmEnabled?: boolean;
  reminderMinutesBefore?: number;
  alarmSound?: string;
};

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  // Convert date strings into valid JavaScript Dates
  private convertDate(value: TaskDate): Date | null {
    if (value === undefined || value === null) {
      return null;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Invalid date format');
    }

    return date;
  }

  private validateTaskDates(
    scheduledAt: Date | null | undefined,
    dueAt: Date | null | undefined,
  ) {
    if (scheduledAt && dueAt && dueAt < scheduledAt) {
      throw new BadRequestException(
        'Due date cannot be earlier than scheduled date',
      );
    }
  }

  private async validateNoScheduleConflict(
    userId: string,
    taskId: string | undefined,
    scheduledAt: Date,
    durationMinutes: number,
  ) {
    const scheduledEnd = new Date(
      scheduledAt.getTime() + durationMinutes * 60_000,
    );
    const scheduledTasks = await this.prisma.task.findMany({
      where: {
        userId,
        completed: false,
        scheduledAt: { not: null },
        ...(taskId ? { id: { not: taskId } } : {}),
      },
      select: {
        id: true,
        scheduledAt: true,
        estimatedDurationMinutes: true,
      },
    });

    const conflict = scheduledTasks.some((task) => {
      if (!task.scheduledAt) return false;
      const taskEnd = new Date(
        task.scheduledAt.getTime() +
          task.estimatedDurationMinutes * 60_000,
      );
      return scheduledAt < taskEnd && scheduledEnd > task.scheduledAt;
    });

    if (conflict) {
      throw new ConflictException(
        'This task overlaps another scheduled task',
      );
    }
  }

  async create(userId: string, data: CreateTaskData) {
    const scheduledAt =
      data.scheduledAt === undefined
        ? undefined
        : this.convertDate(data.scheduledAt);
    const dueAt =
      data.dueAt === undefined ? undefined : this.convertDate(data.dueAt);
    this.validateTaskDates(scheduledAt, dueAt);
    if (data.alarmEnabled && !scheduledAt) {
      throw new BadRequestException(
        'A scheduled start is required to enable task reminders',
      );
    }
    if (scheduledAt) {
      await this.validateNoScheduleConflict(
        userId,
        undefined,
        scheduledAt,
        data.estimatedDurationMinutes ?? 25,
      );
    }

    return this.prisma.task.create({
      data: {
        title: data.title.trim(),
        category: data.category,
        description: data.description,
        priority: data.priority,
        scheduledAt,
        dueAt,
        estimatedDurationMinutes: data.estimatedDurationMinutes,
        alarmEnabled: data.alarmEnabled,
        reminderMinutesBefore: data.reminderMinutesBefore,
        alarmSound: data.alarmSound,
        userId,
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.task.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(
    userId: string,
    taskId: string,
    data: UpdateTaskData,
  ) {
    const currentTask = await this.prisma.task.findFirst({
      where: { id: taskId, userId },
      select: {
        scheduledAt: true,
        dueAt: true,
        estimatedDurationMinutes: true,
        completed: true,
        alarmEnabled: true,
      },
    });

    if (!currentTask) {
      throw new NotFoundException('Task not found');
    }

    const scheduledAt =
      data.scheduledAt === undefined
        ? currentTask.scheduledAt
        : this.convertDate(data.scheduledAt);
    const dueAt =
      data.dueAt === undefined ? currentTask.dueAt : this.convertDate(data.dueAt);
    this.validateTaskDates(scheduledAt, dueAt);
    const alarmEnabled = data.alarmEnabled ?? currentTask.alarmEnabled;
    if (alarmEnabled && !scheduledAt) {
      throw new BadRequestException(
        'A scheduled start is required to enable task reminders',
      );
    }
    const estimatedDurationMinutes =
      data.estimatedDurationMinutes ??
      currentTask.estimatedDurationMinutes;
    if (
      scheduledAt &&
      data.completed !== true &&
      (data.scheduledAt !== undefined ||
        data.estimatedDurationMinutes !== undefined ||
        data.completed === false)
    ) {
      await this.validateNoScheduleConflict(
        userId,
        taskId,
        scheduledAt,
        estimatedDurationMinutes,
      );
    }

    const result = await this.prisma.task.updateMany({
      where: {
        id: taskId,
        userId,
      },
      data: {
        title: data.title?.trim(),
        category: data.category,
        description: data.description,
        priority: data.priority,
        scheduledAt:
          data.scheduledAt === undefined
            ? undefined
            : scheduledAt,
        dueAt: data.dueAt === undefined ? undefined : dueAt,
        estimatedDurationMinutes: data.estimatedDurationMinutes,
        alarmEnabled: data.alarmEnabled,
        reminderMinutesBefore: data.reminderMinutesBefore,
        alarmSound: data.alarmSound,

        ...(data.completed === true
          ? { completed: true, completedAt: new Date() }
          : data.completed === false
            ? { completed: false, completedAt: null }
            : {}),
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Task not found');
    }

    return this.prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
      },
    });
  }

  async remove(userId: string, taskId: string) {
    const result = await this.prisma.task.deleteMany({
      where: {
        id: taskId,
        userId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Task not found');
    }

    return {
      message: 'Task deleted successfully',
    };
  }
}
