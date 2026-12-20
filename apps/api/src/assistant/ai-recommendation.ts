import { ServiceUnavailableException } from '@nestjs/common';

export type AiRecommendation = {
  orderedTaskIds: string[];
  rationale: string;
};

export function parseAiRecommendation(
  content: string,
  allowedTaskIds: Set<string>,
): AiRecommendation {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new ServiceUnavailableException(
      'AI provider returned an invalid plan',
    );
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new ServiceUnavailableException(
      'AI provider returned an invalid plan',
    );
  }

  const recommendation = parsed as Record<string, unknown>;
  const ids = recommendation.orderedTaskIds;
  const rationale = recommendation.rationale;
  if (
    !Array.isArray(ids) ||
    ids.some(
      (id) => typeof id !== 'string' || !allowedTaskIds.has(id),
    ) ||
    new Set(ids).size !== ids.length ||
    typeof rationale !== 'string' ||
    rationale.trim().length === 0 ||
    rationale.length > 4000
  ) {
    throw new ServiceUnavailableException(
      'AI provider returned an invalid plan',
    );
  }

  return {
    orderedTaskIds: ids,
    rationale: rationale.trim(),
  };
}
