import { buildSchedulePreview } from './schedule-algorithm.js';

describe('buildSchedulePreview', () => {
  const start = new Date('2026-12-17T09:00:00.000Z');
  const end = new Date('2026-12-17T13:00:00.000Z');

  it('schedules higher-priority work first and inserts breaks', () => {
    const result = buildSchedulePreview(
      [
        {
          id: 'low',
          title: 'Low priority',
          priority: 'LOW',
          estimatedDurationMinutes: 45,
          dueAt: null,
        },
        {
          id: 'high',
          title: 'High priority',
          priority: 'HIGH',
          estimatedDurationMinutes: 60,
          dueAt: null,
        },
      ],
      [],
      start,
      end,
      60,
      10,
    );

    expect(result.blocks.map((block) => block.type)).toEqual([
      'task',
      'break',
      'task',
    ]);
    expect(result.blocks[0].taskId).toBe('high');
    expect(result.unscheduled).toEqual([]);
  });

  it('does not overlap existing events or schedule tasks after due dates', () => {
    const busy = [
      {
        startAt: new Date('2026-12-17T09:30:00.000Z'),
        endAt: new Date('2026-12-17T10:30:00.000Z'),
      },
    ];

    const result = buildSchedulePreview(
      [
        {
          id: 'due-soon',
          title: 'Due soon',
          priority: 'HIGH',
          estimatedDurationMinutes: 60,
          dueAt: new Date('2026-12-17T09:45:00.000Z'),
        },
        {
          id: 'later',
          title: 'Later',
          priority: 'MEDIUM',
          estimatedDurationMinutes: 45,
          dueAt: null,
        },
      ],
      busy,
      start,
      end,
    );

    expect(result.unscheduled[0]).toMatchObject({
      taskId: 'due-soon',
      reason: 'The task cannot fit before its due date.',
    });
    expect(result.blocks[0].startAt).toBe('2026-12-17T10:30:00.000Z');
  });

  it('leaves tasks unassigned when the selected time window is too short', () => {
    const result = buildSchedulePreview(
      [
        {
          id: 'long-task',
          title: 'Long task',
          priority: 'MEDIUM',
          estimatedDurationMinutes: 60,
          dueAt: null,
        },
      ],
      [],
      start,
      new Date('2026-12-17T09:30:00.000Z'),
    );

    expect(result.blocks).toEqual([]);
    expect(result.unscheduled).toHaveLength(1);
  });
});
