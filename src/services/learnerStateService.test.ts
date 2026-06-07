import { describe, it, expect, beforeEach } from 'vitest';
import learnerStateService from './learnerStateService';

describe('LearnerStateService basic behavior', () => {
  beforeEach(() => {
    learnerStateService.resetAll();
  });

  it('initializes learner with defaults', () => {
    const s = learnerStateService.initLearner('test-user');
    expect(s.userId).toBe('test-user');
    expect(Object.keys(s.dimensions).length).toBe(8);
    const v = s.dimensions['ConceptualUnderstanding'];
    expect(v.value).toBeGreaterThanOrEqual(0);
    expect(v.value).toBeLessThanOrEqual(100);
  });

  it('processes quiz correct event and increases evidence count', () => {
    learnerStateService.initLearner('u1');
    const before = learnerStateService.getState('u1')!;
    const prevCount = before.dimensions['ConceptualUnderstanding'].evidenceCount;
    learnerStateService.recordEvent('u1', { eventType: 'quiz_question_correct', timestamp: Date.now(), evidenceWeight: 80 });
    const after = learnerStateService.getState('u1')!;
    expect(after.dimensions['ConceptualUnderstanding'].evidenceCount).toBe(prevCount + 1);
  });

  it('honors silverman prior on init', () => {
    learnerStateService.resetAll();
    const prior = { ConceptualUnderstanding: 80, VisualAffinity: 70 } as Record<string, number>;
    const s = learnerStateService.initLearner('u2', prior as any);
    expect(s.dimensions['ConceptualUnderstanding'].value).toBe(80);
    expect(s.dimensions['ConceptualUnderstanding'].evidenceCount).toBe(1);
  });
});
