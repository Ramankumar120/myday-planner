import {
  parseAiRecommendation,
} from './ai-recommendation.js';

describe('parseAiRecommendation', () => {
  const validIds = new Set(['task-1', 'task-2']);

  it('accepts a rationale and unique task IDs owned by the request', () => {
    expect(
      parseAiRecommendation(
        JSON.stringify({
          orderedTaskIds: ['task-2', 'task-1'],
          rationale: 'The earlier deadline comes first.',
        }),
        validIds,
      ),
    ).toEqual({
      orderedTaskIds: ['task-2', 'task-1'],
      rationale: 'The earlier deadline comes first.',
    });
  });

  it('rejects invented or duplicate task IDs', () => {
    expect(() =>
      parseAiRecommendation(
        JSON.stringify({
          orderedTaskIds: ['task-1', 'other-user-task'],
          rationale: 'Plan',
        }),
        validIds,
      ),
    ).toThrow('AI provider returned an invalid plan');

    expect(() =>
      parseAiRecommendation(
        JSON.stringify({
          orderedTaskIds: ['task-1', 'task-1'],
          rationale: 'Plan',
        }),
        validIds,
      ),
    ).toThrow('AI provider returned an invalid plan');
  });
});
