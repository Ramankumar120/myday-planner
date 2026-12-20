import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('TasksService', () => {
  let service: TasksService;
  let prisma: {
    task: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      deleteMany: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    prisma = {
      task: {
        create: vi.fn(),
        findMany: vi.fn(),
        updateMany: vi.fn(),
        findFirst: vi.fn(),
        deleteMany: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects invalid dates before writing a task', async () => {
    await expect(
      service.create('user-1', {
        title: 'Focus',
        scheduledAt: 'not-a-date',
      }),
    ).rejects.toThrow('Invalid date format');

    expect(prisma.task.create).not.toHaveBeenCalled();
  });

  it('requires a scheduled start when reminders are enabled', async () => {
    await expect(
      service.create('user-1', {
        title: 'Remind me',
        alarmEnabled: true,
      }),
    ).rejects.toThrow('A scheduled start is required to enable task reminders');

    expect(prisma.task.create).not.toHaveBeenCalled();
  });

  it('rejects a due date before the scheduled start', async () => {
    await expect(
      service.create('user-1', {
        title: 'Focus',
        scheduledAt: '2026-12-17T10:00:00.000Z',
        dueAt: '2026-12-17T09:00:00.000Z',
      }),
    ).rejects.toThrow('Due date cannot be earlier than scheduled date');

    expect(prisma.task.create).not.toHaveBeenCalled();
  });

  it('rejects newly scheduled tasks that overlap another task', async () => {
    prisma.task.findMany.mockResolvedValue([
      {
        id: 'existing',
        scheduledAt: new Date('2026-12-17T10:00:00.000Z'),
        estimatedDurationMinutes: 45,
      },
    ]);

    await expect(
      service.create('user-1', {
        title: 'Conflicting task',
        scheduledAt: '2026-12-17T10:30:00.000Z',
        estimatedDurationMinutes: 30,
      }),
    ).rejects.toThrow('This task overlaps another scheduled task');

    expect(prisma.task.create).not.toHaveBeenCalled();
  });

  it('does not update tasks owned by another user', async () => {
    prisma.task.findFirst.mockResolvedValue(null);

    await expect(
      service.update('user-1', 'task-1', { completed: true }),
    ).rejects.toThrow('Task not found');

    expect(prisma.task.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'task-1', userId: 'user-1' },
      }),
    );
    expect(prisma.task.updateMany).not.toHaveBeenCalled();
  });
});
