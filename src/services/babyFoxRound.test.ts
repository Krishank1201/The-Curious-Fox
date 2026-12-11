import { describe, expect, it } from 'vitest';
import {
  advanceBabyFoxRound,
  BabyFoxRoundState,
  buildExplainGapsPrompt,
  buildRetryWeakAreasPrompt,
  formatBabyFoxRoundHistory,
  getInitialBabyFoxState,
} from './babyFoxRound';
import { Message } from './chatApi';

const mkMsg = (role: 'user' | 'assistant', content: string): Message => ({
  id: `${role}-${Math.random()}`,
  role,
  content,
  created_at: new Date().toISOString(),
});

describe('babyFoxRound', () => {
  it('triggers Round 1 summary ONLY after the user answers Baby Fox 5th question', () => {
    let state: BabyFoxRoundState = { answeredCount: 0, awaitingAnswer: false };

    // Turn 1: User starts topic ("Teach me K-Means") -> Baby Fox asks Q1
    let step = advanceBabyFoxRound(state);
    state = step.nextState;
    expect(state.answeredCount).toBe(0);
    expect(state.awaitingAnswer).toBe(true);
    expect(step.shouldTriggerSummary).toBe(false);

    // Turns 2..5: User answers Q1..Q4 -> Baby Fox asks Q2..Q5 (NO summary yet on Q5!)
    for (let q = 1; q <= 4; q++) {
      step = advanceBabyFoxRound(state);
      state = step.nextState;
      expect(state.answeredCount).toBe(q);
      expect(step.shouldTriggerSummary).toBe(false);
    }

    // Turn 6: User submits reply to Q5 -> NOW 5 complete exchanges -> summary triggers!
    step = advanceBabyFoxRound(state);
    expect(step.nextState.answeredCount).toBe(5);
    expect(step.shouldTriggerSummary).toBe(true);
    expect(step.roundNumber).toBe(1);
  });

  it('excludes trailing next-round assistant prompt when formatting round history', () => {
    const messages: Message[] = [
      mkMsg('user', 'Teach me K-Means'),
      mkMsg('assistant', 'Q1'),
      mkMsg('user', 'A1'),
      mkMsg('assistant', 'Q2'),
      mkMsg('user', 'A2'),
      mkMsg('assistant', 'Q3'),
      mkMsg('user', 'A3'),
      mkMsg('assistant', 'Q4'),
      mkMsg('user', 'A4'),
      mkMsg('assistant', 'Q5'),
      mkMsg('user', 'A5'),
      mkMsg('assistant', 'Q6'),
    ];

    const history = formatBabyFoxRoundHistory(messages, 5);
    expect(history).toEqual([
      'Baby Fox: Q1',
      'Student: A1',
      'Baby Fox: Q2',
      'Student: A2',
      'Baby Fox: Q3',
      'Student: A3',
      'Baby Fox: Q4',
      'Student: A4',
      'Baby Fox: Q5',
      'Student: A5',
    ]);
  });

  it('reconstructs initial round state when reloading a Baby Fox chat', () => {
    const messages: Message[] = [
      mkMsg('user', 'Teach me K-Means'),
      mkMsg('assistant', 'Q1'),
      mkMsg('user', 'A1'),
      mkMsg('assistant', 'Q2'),
    ];

    expect(getInitialBabyFoxState(messages, 'baby_fox')).toEqual({
      answeredCount: 1,
      awaitingAnswer: true,
    });
    expect(getInitialBabyFoxState(messages, 'dr_fox')).toEqual({
      answeredCount: 0,
      awaitingAnswer: false,
    });
  });

  it('builds structured prompts for Explain My Gaps and Retry Weak Areas', () => {
    const explain = buildExplainGapsPrompt(1, ['Convergence criteria'], ['Inertia vs Silhouette']);
    expect(explain).toContain('Baby Fox Round 1');
    expect(explain).toContain('- Convergence criteria');
    expect(explain).toContain('- Inertia vs Silhouette');

    const retry = buildRetryWeakAreasPrompt(2, ['Convergence criteria'], ['Inertia vs Silhouette']);
    expect(retry).toContain('Round 2');
    expect(retry).toContain('- Convergence criteria');
    expect(retry).toContain('- Inertia vs Silhouette');
  });
});
