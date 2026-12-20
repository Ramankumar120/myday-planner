import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

type AnalyticsPeriod = 'week' | 'month';

function startOfUtcDay(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string, period: AnalyticsPeriod = 'week') {
    const now = new Date();
    const dayCount = period === 'week' ? 7 : 30;
    const today = startOfUtcDay(now);
    const periodStart = new Date(today);
    periodStart.setUTCDate(periodStart.getUTCDate() - (dayCount - 1));

    const [
      totalTasks,
      completedTasks,
      pendingTasks,
      categoryGroups,
      priorityGroups,
      recentCompletions,
      focusSessions,
    ] = await Promise.all([
      this.prisma.task.count({ where: { userId } }),
      this.prisma.task.count({ where: { userId, completed: true } }),
      this.prisma.task.count({ where: { userId, completed: false } }),
      this.prisma.task.groupBy({
        by: ['category'],
        where: { userId },
        _count: { _all: true },
      }),
      this.prisma.task.groupBy({
        by: ['priority'],
        where: { userId },
        _count: { _all: true },
      }),
      this.prisma.task.findMany({
        where: {
          userId,
          completedAt: { gte: periodStart, lte: now },
        },
        select: { completedAt: true },
      }),
      this.prisma.focusSession.findMany({
        where: {
          userId,
          completedAt: { gte: periodStart, lte: now },
        },
        select: { completedAt: true, durationMinutes: true },
      }),
    ]);

    const completedByDay = new Map<string, number>();
    for (const task of recentCompletions) {
      if (task.completedAt) {
        const key = task.completedAt.toISOString().slice(0, 10);
        completedByDay.set(key, (completedByDay.get(key) ?? 0) + 1);
      }
    }

    const focusByDay = new Map<string, number>();
    for (const session of focusSessions) {
      const key = session.completedAt.toISOString().slice(0, 10);
      focusByDay.set(
        key,
        (focusByDay.get(key) ?? 0) + session.durationMinutes,
      );
    }

    const dailyTrend = Array.from({ length: dayCount }, (_, index) => {
      const date = new Date(periodStart);
      date.setUTCDate(periodStart.getUTCDate() + index);
      const key = date.toISOString().slice(0, 10);

      return {
        date: key,
        tasksCompleted: completedByDay.get(key) ?? 0,
        focusMinutes: focusByDay.get(key) ?? 0,
      };
    });

    const categoryCounts = new Map<string, number>();
    for (const group of categoryGroups) {
      categoryCounts.set(group.category, group._count._all);
    }

    const priorityCounts = new Map<string, number>();
    for (const group of priorityGroups) {
      priorityCounts.set(group.priority, group._count._all);
    }

    const totalFocusMinutes = focusSessions.reduce(
      (total, session) => total + session.durationMinutes,
      0,
    );

    return {
      period,
      summary: {
        totalTasks,
        completedTasks,
        pendingTasks,
        completionRate: totalTasks
          ? Math.round((completedTasks / totalTasks) * 100)
          : 0,
        focusSessions: focusSessions.length,
        focusMinutes: totalFocusMinutes,
      },
      byCategory: [...categoryCounts].map(([category, count]) => ({
        category,
        count,
      })),
      byPriority: [...priorityCounts].map(([priority, count]) => ({
        priority,
        count,
      })),
      dailyTrend,
    };
  }
}
