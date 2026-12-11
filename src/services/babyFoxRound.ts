import { Message } from '../services/chatApi';

export const BABY_FOX_SUMMARY_INTERVAL = 5;

export interface BabyFoxRoundState {
  answeredCount: number;
  awaitingAnswer: boolean;
}

/**
 * Derive initial round state when loading an existing chat or resetting for a new chat/mode.
 */
export function getInitialBabyFoxState(
  messages: Message[],
  mode: 'dr_fox' | 'baby_fox'
): BabyFoxRoundState {
  if (mode !== 'baby_fox' || messages.length === 0) {
    return { answeredCount: 0, awaitingAnswer: false };
  }

  let awaitingAnswer = false;
  let answeredCount = 0;

  for (const msg of messages) {
    if (msg.role === 'user') {
      if (awaitingAnswer) {
        answeredCount += 1;
        awaitingAnswer = false;
      }
    } else if (msg.role === 'assistant') {
      awaitingAnswer = true;
    }
  }

  return { answeredCount, awaitingAnswer };
}

/**
 * Advance the Baby Fox round tracker after a successful user->assistant turn in Baby Fox mode.
 *
 * - Turn 1 (user initiates topic, no prior Baby Fox question): `answeredCount` remains 0; `awaitingAnswer` becomes true (Q1 asked).
 * - Turns 2..5 (user answers Q1..Q4): `answeredCount` becomes 1..4; Q2..Q5 are asked; summary does NOT fire yet.
 * - Turn 6 (user submits answer to Q5): `answeredCount` becomes 5; `shouldTriggerSummary` is true!
 */
export function advanceBabyFoxRound(
  prevState: BabyFoxRoundState,
  interval: number = BABY_FOX_SUMMARY_INTERVAL
): { nextState: BabyFoxRoundState; shouldTriggerSummary: boolean; roundNumber: number } {
  const answeredCount = prevState.awaitingAnswer
    ? prevState.answeredCount + 1
    : prevState.answeredCount;

  const shouldTriggerSummary =
    prevState.awaitingAnswer && answeredCount > 0 && answeredCount % interval === 0;

  return {
    nextState: {
      answeredCount,
      awaitingAnswer: true,
    },
    shouldTriggerSummary,
    roundNumber: Math.floor(answeredCount / interval),
  };
}

/**
 * Format the latest completed Q&A round (Q1..Q5 + A1..A5) for `/rag/baby-fox-summary`,
 * excluding any trailing next-round Baby Fox question generated on the same turn.
 */
export function formatBabyFoxRoundHistory(
  messages: Message[],
  interval: number = BABY_FOX_SUMMARY_INTERVAL
): string[] {
  const withoutTrailingPrompt =
    messages.length > 0 && messages[messages.length - 1].role === 'assistant'
      ? messages.slice(0, -1)
      : messages;

  return withoutTrailingPrompt
    .slice(-interval * 2)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Baby Fox'}: ${m.content}`);
}

/**
 * Build a structured Dr. Fox prompt from the Baby Fox round's "To Improve" and "Misconceptions" lists.
 */
export function buildExplainGapsPrompt(
  roundNumber: number,
  improvements: string[],
  misconceptions: string[]
): string {
  const sections: string[] = [
    `I just finished Baby Fox Round ${roundNumber}. Please explain the concepts I need to work on as a clear study guide with LaTeX formulas and concrete examples:`,
  ];

  if (improvements.length > 0) {
    sections.push(`**To Improve:**\n${improvements.map((item) => `- ${item}`).join('\n')}`);
  }
  if (misconceptions.length > 0) {
    sections.push(`**Misconceptions to Clarify:**\n${misconceptions.map((item) => `- ${item}`).join('\n')}`);
  }
  if (improvements.length === 0 && misconceptions.length === 0) {
    sections.push('Please give me a deeper follow-up recap with formulas and edge-case examples for the topics from this round.');
  }

  return sections.join('\n\n');
}

/**
 * Build a Round N+1 starter prompt instructing Baby Fox to probe the user's weak areas and misconceptions.
 */
export function buildRetryWeakAreasPrompt(
  nextRoundNumber: number,
  improvements: string[],
  misconceptions: string[]
): string {
  const weakPoints = [...improvements, ...misconceptions].filter(Boolean);
  if (weakPoints.length === 0) {
    return `Let's start Round ${nextRoundNumber}! Ask me harder edge-case questions about what we just covered.`;
  }

  return (
    `Let's start Round ${nextRoundNumber}! Please test me specifically on these weak areas and misconceptions I missed earlier:\n` +
    weakPoints.map((item) => `- ${item}`).join('\n')
  );
}
