import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ApplyScheduleDto } from './dto/apply-schedule.dto.js';
import { SchedulePreviewDto } from './dto/schedule-preview.dto.js';
import { buildSchedulePreview } from './schedule-algorithm.js';

@Injectable()
export class SchedulerService {
  constructor(private readonly prisma: PrismaService) {}

  async preview(userId: string, data: SchedulePreviewDto) {
    const availableFrom = new Date(data.availableFrom);
    const availableUntil = new Date(data.availableUntil);

    if (availableUntil <= availableFrom) {
      throw new BadRequestException(
        'availableUntil must be after availableFrom',
      );
    }

    const [candidates, scheduledTasks] = await Promise.all([
      this.prisma.task.findMany({
        where: { userId, completed: false, scheduledAt: null },
        select: {
          id: true,
          title: true,
          priority: true,
          estimatedDurationMinutes: true,
          dueAt: true,
        },
      }),
      this.prisma.task.findMany({
        where: {
          userId,
          completed: false,
          scheduledAt: { not: null },
        },
        select: {
          scheduledAt: true,
          estimatedDurationMinutes: true,
        },
      }),
    ]);

    const existingBusy = scheduledTasks.flatMap((task) => {
      if (!task.scheduledAt) return [];
      return [
        {
          startAt: task.scheduledAt,
          endAt: new Date(
            task.scheduledAt.getTime() +
              task.estimatedDurationMinutes * 60_000,
          ),
        },
      ];
    });

    return buildSchedulePreview(
      candidates,
      existingBusy,
      availableFrom,
      availableUntil,
      data.breakEveryMinutes,
      data.breakDurationMinutes,
    );
  }

  async apply(userId: string, data: ApplyScheduleDto) {
    const taskIds = data.assignments.map((assignment) => assignment.taskId);
    if (new Set(taskIds).size !== taskIds.length) {
      throw new BadRequestException('Each task can only be scheduled once');
    }

    return this.prisma.$transaction(async (transaction) => {
      const tasks = await transaction.task.findMany({
        where: {
          userId,
          id: { in: taskIds },
          completed: false,
          scheduledAt: null,
        },
        select: {
          id: true,
          scheduledAt: true,
          dueAt: true,
          estimatedDurationMinutes: true,
        },
      });

      if (tasks.length !== taskIds.length) {
        throw new ConflictException(
          'One or more tasks are no longer available to schedule',
        );
      }

      const existingTasks = await transaction.task.findMany({
        where: {
          userId,
          completed: false,
          scheduledAt: { not: null },
        },
        select: {
          id: true,
          scheduledAt: true,
          dueAt: true,
          estimatedDurationMinutes: true,
        },
      });

      const assignments = new Map(
        data.assignments.map((assignment) => [
          assignment.taskId,
          new Date(assignment.scheduledAt),
        ]),
      );
      const intervals = [
        ...existingTasks.flatMap((task) =>
          task.scheduledAt
            ? [
                {
                  taskId: task.id,
                  startAt: task.scheduledAt,
                  endAt: new Date(
                    task.scheduledAt.getTime() +
                      task.estimatedDurationMinutes * 60_000,
                  ),
                },
              ]
            : [],
        ),
        ...tasks.map((task) => {
          const startAt = assignments.get(task.id);
          if (!startAt) {
            throw new BadRequestException('A task schedule is missing');
          }
          const endAt = new Date(
            startAt.getTime() + task.estimatedDurationMinutes * 60_000,
          );
          if (task.dueAt && endAt > task.dueAt) {
            throw new BadRequestException(
              'A task cannot be scheduled after its due date',
            );
          }
          return { taskId: task.id, startAt, endAt };
        }),
      ].sort((first, second) => first.startAt.getTime() - second.startAt.getTime());

      for (let index = 1; index < intervals.length; index += 1) {
        if (intervals[index].startAt < intervals[index - 1].endAt) {
          throw new BadRequestException(
            'The schedule overlaps an existing task or another task',
          );
        }
      }

      for (const [taskId, scheduledAt] of assignments) {
        const result = await transaction.task.updateMany({
          where: { id: taskId, userId, completed: false, scheduledAt: null },
          data: { scheduledAt },
        });
        if (result.count !== 1) {
          throw new ConflictException(
            'A task changed while applying the schedule',
          );
        }
      }

      return transaction.task.findMany({
        where: { userId, id: { in: taskIds } },
      });
    });
  }
}
