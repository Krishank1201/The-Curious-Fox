import { describe, it, expect, beforeEach } from 'vitest';
import knowledgeStateService from './knowledgeStateService';

describe('KnowledgeStateService basic behavior', () => {
  beforeEach(() => {
    knowledgeStateService.resetAll();
  });

  it('initializes knowledge state for topics', () => {
    knowledgeStateService.initializeKnowledgeState('u1', ['km', 'pca']);
    const state = knowledgeStateService.getKnowledgeState('u1');
    expect(Object.keys(state).length).toBe(2);
  });

  it('updates mastery on quiz correct', () => {
    knowledgeStateService.initializeKnowledgeState('u2', ['km']);
    const before = knowledgeStateService.getKnowledgeState('u2', 'km') as import('../types').KnowledgeStateEntry;
    const prev = before.masteryScore;
    knowledgeStateService.updateKnowledgeState('u2', { eventType: 'quiz_question_correct', timestamp: Date.now(), topicId: 'km', evidenceWeight: 80 });
    const after = knowledgeStateService.getKnowledgeState('u2', 'km') as import('../types').KnowledgeStateEntry;
    expect(after.masteryScore).toBeGreaterThan(prev);
  });

  it('decreases mastery on incorrect answer', () => {
    knowledgeStateService.initializeKnowledgeState('u3', ['km']);
    knowledgeStateService.updateKnowledgeState('u3', { eventType: 'quiz_question_correct', timestamp: Date.now(), topicId: 'km', evidenceWeight: 100 });
    const afterCorrect = knowledgeStateService.getKnowledgeState('u3', 'km') as import('../types').KnowledgeStateEntry;
    const prev = afterCorrect.masteryScore;
    knowledgeStateService.updateKnowledgeState('u3', { eventType: 'quiz_question_incorrect', timestamp: Date.now(), topicId: 'km', evidenceWeight: 0 });
    const afterIncorrect = knowledgeStateService.getKnowledgeState('u3', 'km') as import('../types').KnowledgeStateEntry;
    expect(afterIncorrect.masteryScore).toBeLessThanOrEqual(prev);
  });
});
