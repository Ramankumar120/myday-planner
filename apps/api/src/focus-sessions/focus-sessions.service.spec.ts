import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FocusSessionsService } from './focus-sessions.service.js';

describe('FocusSessionsService', () => {
  let service: FocusSessionsService;
  let prisma: {
    task: { findFirst: ReturnType<typeof vi.fn> };
    focusSession: {
      upsert: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    prisma = {
      task: { findFirst: vi.fn() },
      focusSession: { upsert: vi.fn(), findMany: vi.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FocusSessionsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<FocusSessionsService>(FocusSessionsService);
  });

  it('records a completed session with a stable client id', async () => {
    const session = {
      id: '84c26795-5047-4a2d-b976-e97cf3f52926',
      userId: 'user-1',
    };
    prisma.focusSession.upsert.mockResolvedValue(session);

    await expect(
      service.record('user-1', {
        id: session.id,
        durationMinutes: 25,
      }),
    ).resolves.toBe(session);
    expect(prisma.focusSession.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: session.id },
        create: expect.objectContaining({
          userId: 'user-1',
          durationMinutes: 25,
        }),
      }),
    );
  });

  it('rejects associations to another user task', async () => {
    prisma.task.findFirst.mockResolvedValue(null);

    await expect(
      service.record('user-1', {
        id: '84c26795-5047-4a2d-b976-e97cf3f52926',
        durationMinutes: 25,
        taskId: 'task-2',
      }),
    ).rejects.toThrow('Task not found');
    expect(prisma.focusSession.upsert).not.toHaveBeenCalled();
  });

  it('does not disclose or reuse another user session id', async () => {
    prisma.focusSession.upsert.mockResolvedValue({
      id: '84c26795-5047-4a2d-b976-e97cf3f52926',
      userId: 'user-2',
    });

    await expect(
      service.record('user-1', {
        id: '84c26795-5047-4a2d-b976-e97cf3f52926',
        durationMinutes: 25,
      }),
    ).rejects.toThrow('Focus session ID is already in use');
  });
});
