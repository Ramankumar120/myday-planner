import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { AnalyticsService } from './analytics.service.js';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let prisma: {
    task: {
      count: ReturnType<typeof vi.fn>;
      groupBy: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
    };
    focusSession: { findMany: ReturnType<typeof vi.fn> };
  };

  beforeEach(async () => {
    prisma = {
      task: {
        count: vi.fn(),
        groupBy: vi.fn(),
        findMany: vi.fn(),
      },
      focusSession: { findMany: vi.fn() },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  it('returns actual counts and a full empty trend for users with no data', async () => {
    prisma.task.count.mockResolvedValue(0);
    prisma.task.groupBy.mockResolvedValue([]);
    prisma.task.findMany.mockResolvedValue([]);
    prisma.focusSession.findMany.mockResolvedValue([]);

    const result = await service.getSummary('user-1', 'week');

    expect(result.summary).toEqual({
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      completionRate: 0,
      focusSessions: 0,
      focusMinutes: 0,
    });
    expect(result.dailyTrend).toHaveLength(7);
    expect(result.dailyTrend.every((day) => day.tasksCompleted === 0)).toBe(true);
    expect(prisma.task.count).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    });
  });
});
