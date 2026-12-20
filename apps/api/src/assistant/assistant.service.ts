import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AiRecommendation,
  parseAiRecommendation,
} from './ai-recommendation.js';

type ProviderResponse = {
  choices?: {
    message?: { content?: unknown };
  }[];
};

@Injectable()
export class AssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async preview(userId: string, prompt: string) {
    const baseUrl = this.config.get<string>('AI_BASE_URL')?.trim();
    const model = this.config.get<string>('AI_MODEL')?.trim();
    const apiKey = this.config.get<string>('AI_API_KEY')?.trim();
    if (!baseUrl || !model || !apiKey) {
      throw new ServiceUnavailableException(
        'AI scheduling is not configured on the server',
      );
    }

    let providerUrl: URL;
    try {
      providerUrl = new URL(baseUrl);
    } catch {
      throw new ServiceUnavailableException(
        'AI provider configuration is invalid',
      );
    }
    if (
      providerUrl.protocol !== 'https:' &&
      !['localhost', '127.0.0.1'].includes(providerUrl.hostname)
    ) {
      throw new ServiceUnavailableException(
        'AI provider must use HTTPS',
      );
    }

    const tasks = await this.prisma.task.findMany({
      where: { userId, completed: false },
      select: {
        id: true,
        title: true,
        priority: true,
        estimatedDurationMinutes: true,
        dueAt: true,
      },
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }],
    });

    if (tasks.length === 0) {
      return {
        orderedTaskIds: [],
        rationale: 'There are no pending tasks to plan.',
        tasks: [],
      };
    }

    const response = await fetch(
      `${baseUrl.replace(/\/+$/, '')}/chat/completions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are a scheduling assistant. Return JSON with exactly orderedTaskIds (an ordered subset of supplied task IDs) and rationale. Never create, rename, delete, or reschedule tasks. Respect priority, due dates, and estimated durations. Do not invent IDs.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                request: prompt,
                tasks,
              }),
            },
          ],
        }),
      },
    );

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'AI provider request failed',
      );
    }

    const providerResult = (await response.json()) as ProviderResponse;
    const content = providerResult.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      throw new ServiceUnavailableException(
        'AI provider returned an invalid plan',
      );
    }

    const recommendation: AiRecommendation = parseAiRecommendation(
      content,
      new Set(tasks.map((task) => task.id)),
    );
    const taskById = new Map(tasks.map((task) => [task.id, task]));

    return {
      ...recommendation,
      tasks: recommendation.orderedTaskIds.map((id) => taskById.get(id)),
    };
  }
}
