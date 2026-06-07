import { describe, it, expect, beforeEach } from 'vitest';
import masteryValidator from './masteryValidator';
import knowledgeStateService from './knowledgeStateService';
import learnerStateService from './learnerStateService';

describe('MasteryValidator', () => {
  beforeEach(() => {
    knowledgeStateService.resetAll();
    learnerStateService.resetAll();
  });

  it('passes L1 when quiz >= threshold', () => {
    knowledgeStateService.initializeKnowledgeState('u1', ['km']);
    // simulate quiz_completed metadata
    learnerStateService.recordEvent('u1', { eventType: 'quiz_completed', timestamp: Date.now(), topicId: 'km', evidenceWeight: 80, metadata: { score: 8, total: 10 } });
    const res = masteryValidator.validate('u1', 'km');
    expect(res.passed).toBeTruthy();
    expect(res.masteryScore).toBeGreaterThanOrEqual(0);
  });

  it('fails L3 if coding practice not present', () => {
    // set bloom level to L3
    knowledgeStateService.initializeKnowledgeState('u2', ['km']);
    const ks = knowledgeStateService.getKnowledgeState('u2', 'km')!;
    ks.bloomLevel = 'L3';
    learnerStateService.recordEvent('u2', { eventType: 'quiz_completed', timestamp: Date.now(), topicId: 'km', evidenceWeight: 80, metadata: { score: 7, total: 10 } });
    const res = masteryValidator.validate('u2', 'km');
    expect(res.passed).toBeFalsy();
    expect(res.recommendations.length).toBeGreaterThan(0);
  });

  it('requires coding_test_passed for L6', () => {
    knowledgeStateService.initializeKnowledgeState('u3', ['km']);
    const ks = knowledgeStateService.getKnowledgeState('u3', 'km')!;
    ks.bloomLevel = 'L6';
    learnerStateService.recordEvent('u3', { eventType: 'quiz_completed', timestamp: Date.now(), topicId: 'km', evidenceWeight: 90, metadata: { score: 9, total: 10 } });
    let res = masteryValidator.validate('u3', 'km');
    expect(res.passed).toBeFalsy();
    // now add coding test pass
    learnerStateService.recordEvent('u3', { eventType: 'coding_test_passed', timestamp: Date.now(), topicId: 'km', evidenceWeight: 100 });
    res = masteryValidator.validate('u3', 'km');
    expect(res.passed).toBeTruthy();
  });
});
