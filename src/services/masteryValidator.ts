import knowledgeStateService from './knowledgeStateService';
import learnerStateService from './learnerStateService';
import { KnowledgeEvent } from '../types';

export interface MasteryResult {
  passed: boolean;
  masteryScore: number; // 0-100
  bloomLevel: string;
  pointsEligible: boolean;
  recommendations: string[];
  validationConfidence: number; // 0-1
}

export type MasteryConfig = {
  quizThresholds?: Record<string, number>;
  hintThreshold?: number;
  weights?: { quiz: number; knowledge: number; coding: number; attempts: number; hints: number };
};

const DEFAULT_CONFIG: MasteryConfig = {
  quizThresholds: {
    L1: 60,
    L2: 65,
    L3: 70,
    L4: 75,
    L5: 80,
    L6: 85,
  },
  hintThreshold: 2,
  weights: { quiz: 0.5, knowledge: 0.3, coding: 0.15, attempts: 0.05, hints: 0.0 },
};

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function normalize(v: number) {
  return Math.max(0, Math.min(100, v));
}

// Helper: derive event aggregates from learnerStateService events
function gatherEvidence(userId: string, topicId: string) {
  const events = learnerStateService.getEvents().filter(e => e.topicId === topicId);
  const agg: any = { quizCorrect: 0, quizIncorrect: 0, quizAttempts: 0, quizScorePct: null, codingPasses: 0, codingLabs: 0, hintsUsed: 0, attempts: 0 };

  // compute quizScorePct if quiz_completed events exist
  const quizCompleted = events.filter(e => e.eventType === 'quiz_completed');
  if (quizCompleted.length > 0) {
    // use last quiz_completed metadata if present
    const last = quizCompleted[quizCompleted.length - 1];
    const meta = last.metadata || {};
    if (typeof meta.score === 'number' && typeof meta.total === 'number' && meta.total > 0) {
      agg.quizScorePct = Math.round((meta.score / meta.total) * 100);
    } else if (typeof last.evidenceWeight === 'number') {
      agg.quizScorePct = last.evidenceWeight;
    }
  }

  for (const ev of events) {
    if (ev.eventType === 'quiz_question_correct') { agg.quizCorrect++; agg.quizAttempts++; }
    if (ev.eventType === 'quiz_question_incorrect') { agg.quizIncorrect++; agg.quizAttempts++; }
    if (ev.eventType === 'coding_test_passed') { agg.codingPasses++; }
    if (ev.eventType === 'coding_lab_completed') { agg.codingLabs++; }
    if (ev.eventType === 'hint_used' || (ev.metadata && ev.metadata.hint === true)) { agg.hintsUsed++; }
    if (ev.eventType === 'attempt') { agg.attempts++; }
  }

  return agg;
}

export class MasteryValidator {
  private config: MasteryConfig;

  constructor(config?: MasteryConfig) {
    this.config = { ...DEFAULT_CONFIG, ...(config || {}) };
  }

  validate(userId: string, topicId: string): MasteryResult {
    // gather knowledge and learner evidence
    const ksRaw = knowledgeStateService.getKnowledgeState(userId, topicId);
    const ks = (ksRaw && typeof (ksRaw as any).masteryScore === 'number' ? ksRaw : null) as import('../types').KnowledgeStateEntry | null;
    const evidence = gatherEvidence(userId, topicId);

    const bloom = ks?.bloomLevel || 'L1';
    const thresholds = this.config.quizThresholds || DEFAULT_CONFIG.quizThresholds!;
    const requiredQuiz = thresholds[bloom as keyof typeof thresholds] || 60;

    const quizScore = evidence.quizScorePct !== null ? evidence.quizScorePct : (evidence.quizAttempts > 0 ? Math.round((evidence.quizCorrect / evidence.quizAttempts) * 100) : 0);

    const codingPerf = Math.min(100, (evidence.codingPasses * 100));

    const attemptsPenalty = Math.min(1, evidence.attempts / 10);

    const hintPenalty = Math.min(1, evidence.hintsUsed / Math.max(1, this.config.hintThreshold || 2));

    // mastery score formula
    const w = this.config.weights!;
    const knowledgeScore = ks ? ks.masteryScore : 0;
    const masteryScore = normalize(
      Math.round(
        ( (quizScore * w.quiz) + (knowledgeScore * w.knowledge) + (codingPerf * w.coding) - (attemptsPenalty * 100 * w.attempts) - (hintPenalty * 100 * (w.hints || 0)) )
      )
    );

    // decision logic per bloom
    let passed = false;
    let reasons: string[] = [];

    // check quiz threshold
    if (quizScore >= requiredQuiz) {
      passed = true;
    } else {
      reasons.push(`Quiz score ${quizScore}% below required ${requiredQuiz}% for ${bloom}`);
      passed = false;
    }

    // additional checks per bloom
    if (passed && bloom === 'L3') {
      if (evidence.codingLabs < 1) { passed = false; reasons.push('Coding practice required for Apply (L3)'); }
    }
    if (passed && bloom === 'L4') {
      // scenario requirement: look for scenario_completed
      const scenarios = learnerStateService.getEvents().filter(e => e.topicId === topicId && e.eventType === 'scenario_completed');
      if (scenarios.length === 0) { passed = false; reasons.push('Scenario questions required for Analyze (L4)'); }
    }
    if (passed && bloom === 'L5') {
      if (evidence.hintsUsed > (this.config.hintThreshold || 2)) { passed = false; reasons.push('Low hint usage required for Evaluate (L5)'); }
    }
    if (passed && bloom === 'L6') {
      if (evidence.codingPasses < 1) { passed = false; reasons.push('Coding test required for Create (L6)'); }
    }

    // validation confidence: function of evidence quantity and knowledge confidence
    const evidenceCount = (evidence.quizAttempts || 0) + (evidence.codingLabs || 0) + (evidence.codingPasses || 0);
    const evidenceConfidence = clamp01(evidenceCount / 10);
    const knowledgeConfidence = ks ? (ks.confidenceScore || 0) : 0;
    const validationConfidence = Math.round(clamp01(0.4 * evidenceConfidence + 0.6 * knowledgeConfidence) * 1000) / 1000;

    // apply outcomes
    if (passed) {
      // mark topic mastered
      if (ks) {
        ks.status = 'MASTERED';
        ks.validationConfidence = validationConfidence;
        // bump knowledge confidence
        ks.confidenceScore = Math.min(0.99, ks.confidenceScore + 0.05);
        knowledgeStateService.updateBloomLevel(ks as any);
        knowledgeStateService.saveKnowledgeState(userId);
      }
    } else {
      if (ks) {
        ks.status = ks.status || 'IN_PROGRESS';
        ks.validationConfidence = validationConfidence;
        knowledgeStateService.saveKnowledgeState(userId);
      }
    }

    const result: MasteryResult = {
      passed,
      masteryScore,
      bloomLevel: bloom,
      pointsEligible: passed,
      recommendations: passed ? [] : reasons.concat(['Recommend targeted revision and practice.']),
      validationConfidence,
    };

    return result;
  }
}

const singleton = new MasteryValidator();
export default singleton;
