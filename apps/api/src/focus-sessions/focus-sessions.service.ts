import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateFocusSessionDto } from './dto/create-focus-session.dto.js';

@Injectable()
export class FocusSessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async record(userId: string, data: CreateFocusSessionDto) {
    if (data.taskId) {
      const task = await this.prisma.task.findFirst({
        where: { id: data.taskId, userId },
        select: { id: true },
      });

      if (!task) {
        throw new NotFoundException('Task not found');
      }
    }

    const completedAt = new Date();
    const session = await this.prisma.focusSession.upsert({
      where: { id: data.id },
      update: {},
      create: {
        id: data.id,
        userId,
        taskId: data.taskId,
        durationMinutes: data.durationMinutes,
        startedAt: new Date(
          completedAt.getTime() - data.durationMinutes * 60_000,
        ),
        completedAt,
      },
    });

    if (session.userId !== userId) {
      throw new ConflictException('Focus session ID is already in use');
    }

    return session;
  }

  findRecent(userId: string) {
    return this.prisma.focusSession.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: 50,
      include: {
        task: {
          select: { id: true, title: true },
        },
      },
    });
  }
}
