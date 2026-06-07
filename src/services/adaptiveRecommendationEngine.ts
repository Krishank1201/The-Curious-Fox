/**
 * Evidence-based (validated) Adaptive Recommendation Engine
 *
 * Uses existing systems:
 * - Learner State Vector (LSV) for learning preferences
 * - Knowledge State Engine (KSE) for topic mastery + forgetting/retention
 * - Mastery Validation (optional, via topic.status === 'MASTERED')
 * - Forgetting Curve + Review system for review prioritization
 *
 * Does NOT redesign those systems.
 */

import learnerStateService from './learnerStateService';
import knowledgeStateService from './knowledgeStateService';
import reviewRecommendationService from './reviewRecommendationService';
import { AIML_MODULE_4_TOPICS } from '../constants';
import { BloomLevel, KnowledgeStateEntry } from '../types';

// -------------------- Types --------------------

type Difficulty = 'Easy' | 'Medium' | 'Difficult';
type CodingLabType = 'implementation' | 'debugging' | 'optimization' | 'project';
type Priority = 'HIGH' | 'MEDIUM' | 'LOW';

type ResourceType = 'video' | 'pdf' | 'interactive' | 'exercise';

type PreferredResourceKind = 'video' | 'pdf' | 'interactive' | 'exercise';

type BloomTarget = BloomLevel[];

type ReviewAction = 'quick_review' | 'practice' | 'lab_reinforcement';

export interface RecommendedNextTopic {
  topicId: string;
  topicName: string;
  recommendationScore: number;
  reason: string;
  currentMastery: number;
  suggestedBloomLevel: BloomLevel;
}

export interface RecommendedReviewTopic {
  topicId: string;
  topicName: string;
  currentRetention: number;
  forgettingRisk: number;
  priority: Priority;
  reason: string;
}

export interface RecommendedQuiz {
  topicId: string;
  topicName: string;
  targetBloomLevel: BloomLevel;
  difficulty: Difficulty;
  numberOfQuestions: number;
  timeLimitMinutes: number;
  reason: string;
}

export interface RecommendedCodingLab {
  labType: CodingLabType;
  topics: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  timeEstimate: number;
  reason: string;
}

export interface RecommendedResource {
  type: ResourceType;
  title: string;
  url: string;
  bloomLevel: BloomLevel;
  reason: string;
}

export interface RecommendedLearningSession {
  duration: number;
  recommendedTopics: string[];
  revisionTopics: string[];
  recommendedResources: RecommendedResource[];
  expectedMasteryGain: number;
  expectedRetentionGain: number;
}

export interface AdaptiveRoadmap {
  revisionTopicIds: string[];
  highForgettingRiskTopicIds: string[];
  knowledgeGapTopicIds: string[];
  newTopicIds: string[];
}

export interface RecommendationWeights {
  masteryGap: number; // (100 - masteryScore) * w
  forgettingRisk: number; // forgettingRisk * w
  reviewRequiredBonus: number; // reviewRequired ? bonus : 0
  retentionLoss: number; // (100 - retentionScore) * w
  bloomReadiness: number; // bloomReadinessScore * w
  engagementBoost: number; // engagementBoost * w
}

export interface RecommendationConfig {
  weights: RecommendationWeights;
  minRecommendationScore: number;
  maxRecommendations: number;

  // Preference thresholds
  visualAffinityThreshold: number;
  practicalApplicationThreshold: number;
  selfLearningThreshold: number;
  lowEngagementThreshold: number;

  // Bloom readiness
  bloomMaxLevelsAboveCurrent: number; // never recommend more than this above current

  // Quiz selection
  quizConfig: {
    numberOfQuestions: number;
    timeLimitMinutes: number;
  };

  // Coding lab selection
  codingLabConfig: {
    timeEstimateMinutes: number;
  };

  // Resource selection
  resourceConfig: {
    maxResources: number;
  };

  // Session planner
  sessionDurationOptions: number[];
  preferredSessionDuration: number;

  // deterministic gain estimates
  expectedGains: {
    masteryGainBase: number;
    retentionGainBase: number;
  };
}

export const DEFAULT_CONFIG: RecommendationConfig = {
  weights: {
    masteryGap: 0.35,
    forgettingRisk: 0.25,
    reviewRequiredBonus: 20,
    retentionLoss: 0.15,
    bloomReadiness: 0.15,
    engagementBoost: 0.10,
  },
  minRecommendationScore: 0,
  maxRecommendations: 5,

  visualAffinityThreshold: 60,
  practicalApplicationThreshold: 60,
  selfLearningThreshold: 60,
  lowEngagementThreshold: 40,

  bloomMaxLevelsAboveCurrent: 2,

  quizConfig: {
    numberOfQuestions: 8,
    timeLimitMinutes: 15,
  },

  codingLabConfig: {
    timeEstimateMinutes: 30,
  },

  resourceConfig: {
    maxResources: 3,
  },

  sessionDurationOptions: [15, 30, 45, 60],
  preferredSessionDuration: 30,

  expectedGains: {
    masteryGainBase: 8,
    retentionGainBase: 12,
  },
};

// -------------------- Helpers --------------------

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function bloomToNumber(level: BloomLevel): number {
  const map: Record<BloomLevel, number> = { L1: 1, L2: 2, L3: 3, L4: 4, L5: 5, L6: 6 };
  return map[level];
}

function numberToBloom(n: number): BloomLevel {
  const levels: BloomLevel[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'];
  return levels[Math.max(0, Math.min(levels.length - 1, n - 1))];
}

function bloomDifficulty(level: BloomLevel): Difficulty {
  if (level === 'L1' || level === 'L2') return 'Easy';
  if (level === 'L3' || level === 'L4') return 'Medium';
  return 'Difficult';
}

function getTopicName(topicId: string) {
  return AIML_MODULE_4_TOPICS.find(t => t.id === topicId)?.name ?? topicId;
}

function getSuggestedBloomTargets(current: BloomLevel, maxAbove: number): BloomTarget {
  const curN = bloomToNumber(current);
  const minN = curN; // do not recommend below current
  const maxN = Math.min(6, curN + maxAbove);
  const out: BloomLevel[] = [];
  for (let n = minN; n <= maxN; n++) out.push(numberToBloom(n));
  return out;
}

function selectPreferredKindFromLSV(lsv: any): PreferredResourceKind {
  const visual = (lsv?.VisualAffinity?.value ?? lsv?.VisualAffinity ?? 0) >= 60;
  const practical = (lsv?.PracticalApplication?.value ?? lsv?.PracticalApplication ?? 0) >= 60;
  const self = (lsv?.SelfLearningAbility?.value ?? lsv?.SelfLearningAbility ?? 0) >= 60;

  if (visual) return 'video';
  if (practical) return 'interactive';
  if (self) return 'pdf';
  return 'exercise';
}

function estimateEngagementBoost(lsv: any, lowEngagementThreshold: number): number {
  const engagement = (lsv?.Engagement?.value ?? lsv?.Engagement ?? 50) as number;
  // engagementBoost should be 0..1 scaled later by weight
  return engagement < lowEngagementThreshold ? 0.2 : 1.0;
}

// -------------------- Engine --------------------

class AdaptiveRecommendationEngine {
  private config: RecommendationConfig;

  constructor(config?: Partial<RecommendationConfig>) {
    this.config = {
      ...DEFAULT_CONFIG,
      ...config,
      weights: {
        ...DEFAULT_CONFIG.weights,
        ...(config?.weights ?? {}),
      },
      quizConfig: {
        ...DEFAULT_CONFIG.quizConfig,
        ...(config?.quizConfig ?? {}),
      },
      codingLabConfig: {
        ...DEFAULT_CONFIG.codingLabConfig,
        ...(config?.codingLabConfig ?? {}),
      },
      resourceConfig: {
        ...DEFAULT_CONFIG.resourceConfig,
        ...(config?.resourceConfig ?? {}),
      },
      expectedGains: {
        ...DEFAULT_CONFIG.expectedGains,
        ...(config?.expectedGains ?? {}),
      },
    };
  }

  /**
   * Internal helper required by spec.
   */
  private getAllKnowledgeEntries(userId: string): KnowledgeStateEntry[] {
    const map = knowledgeStateService.getKnowledgeState(userId) || {};
    return Object.values(map as Record<string, KnowledgeStateEntry>);
  }

  /**
   * Composite payload suitable for profile page integration.
   */
  getPersonalizedRecommendations(userId: string): {
    recommendedNextTopic?: RecommendedNextTopic;
    recommendedReviewTopic?: RecommendedReviewTopic;
    recommendedQuiz?: RecommendedQuiz;
    recommendedCodingLab?: RecommendedCodingLab;
    recommendedResource?: RecommendedResource;
    recommendedLearningSession?: RecommendedLearningSession;
    generatedAt: number;
  } {
    const lsv = learnerStateService.getState(userId);
    const entries = knowledgeStateService.getKnowledgeState(userId);
    const kseMap = (entries ?? {}) as Record<string, KnowledgeStateEntry>;

    const next = this.recommendNextTopic(userId, kseMap, lsv);
    const review = this.recommendReviewTopic(userId, kseMap);
    const quiz = this.recommendQuiz(userId, kseMap, lsv, next);
    const lab = this.recommendCodingLab(userId, kseMap, lsv, next);
    const resource = this.recommendResource(userId, kseMap, lsv, next);
    const session = this.recommendLearningSession(userId, kseMap, lsv, next, review, resource);

    return {
      recommendedNextTopic: next,
      recommendedReviewTopic: review,
      recommendedQuiz: quiz,
      recommendedCodingLab: lab,
      recommendedResource: resource,
      recommendedLearningSession: session,
      generatedAt: Date.now(),
    };
  }

  // -------------------- Required recommendation outputs --------------------

  recommendNextTopic(
    userId: string,
    kseMap: Record<string, KnowledgeStateEntry>,
    lsv: any
  ): RecommendedNextTopic | undefined {
    // Prefer not-yet-mastered
    const candidates = AIML_MODULE_4_TOPICS.map(topic => {
      const entry = kseMap[topic.id];
      const score = this.calculateRecommendationScore(entry, lsv);
      const status = entry?.status;
      return { topic, entry, score, status };
    })
      .filter(x => (x.score ?? 0) >= this.config.minRecommendationScore)
      .filter(x => x.status !== 'MASTERED')
      .sort((a, b) => b.score - a.score)
      .slice(0, this.config.maxRecommendations);

    if (!candidates.length) return undefined;

    const best = candidates[0];
    const currentBloom = (best.entry?.bloomLevel ?? 'L1') as BloomLevel;
    const bloomTargets = getSuggestedBloomTargets(currentBloom, this.config.bloomMaxLevelsAboveCurrent);

    // Choose the highest readiness in allowed window
    const suggestedBloomLevel = this.pickBestBloomTarget(best.entry, bloomTargets);

    return {
      topicId: best.topic.id,
      topicName: best.topic.name,
      recommendationScore: best.score,
      reason: this.buildNextReason(best.entry),
      currentMastery: best.entry?.masteryScore ?? 0,
      suggestedBloomLevel,
    };
  }

  recommendReviewTopic(
    userId: string,
    kseMap: Record<string, KnowledgeStateEntry>
  ): RecommendedReviewTopic | undefined {
    const all = Object.values(kseMap);
    const reviewQueue = reviewRecommendationService.getTopicsNeedingReview(kseMap);

    if (!reviewQueue.length) return undefined;

    const sorted = [...reviewQueue]
      .filter(e => e.reviewRequired || (e.retentionScore ?? 100) < 50)
      .sort((a, b) => (b.forgettingRisk ?? 0) - (a.forgettingRisk ?? 0));

    const top = sorted[0];
    const priority: Priority = (top.forgettingRisk ?? 0) >= 0.6 ? 'HIGH' : (top.forgettingRisk ?? 0) >= 0.35 ? 'MEDIUM' : 'LOW';

    return {
      topicId: top.topicId,
      topicName: getTopicName(top.topicId),
      currentRetention: top.retentionScore ?? 0,
      forgettingRisk: top.forgettingRisk ?? 0,
      priority,
      reason: `Retention is ${Math.round(top.retentionScore ?? 0)}%. Review reduces forgetting risk (${(top.forgettingRisk ?? 0).toFixed(2)}).`,
    };
  }

  recommendQuiz(
    userId: string,
    kseMap: Record<string, KnowledgeStateEntry>,
    lsv: any,
    nextTopic?: RecommendedNextTopic
  ): RecommendedQuiz | undefined {
    if (!nextTopic) return undefined;
    const entry = kseMap[nextTopic.topicId];
    if (!entry) return undefined;

    // A “quiz” recommendation is best when mastery is not perfect and bloom readiness indicates progression.
    if (entry.masteryScore >= 85 && entry.status === 'MASTERED') return undefined;

    const currentBloom = (entry.bloomLevel ?? 'L1') as BloomLevel;
    const bloomTargets = getSuggestedBloomTargets(currentBloom, this.config.bloomMaxLevelsAboveCurrent);
    const targetBloomLevel = this.pickBestBloomTarget(entry, bloomTargets);

    return {
      topicId: entry.topicId,
      topicName: getTopicName(entry.topicId),
      targetBloomLevel,
      difficulty: bloomDifficulty(targetBloomLevel),
      numberOfQuestions: this.config.quizConfig.numberOfQuestions,
      timeLimitMinutes: this.config.quizConfig.timeLimitMinutes,
      reason: 'Quiz validates evidence of learning before progression.',
    };
  }

  recommendCodingLab(
    userId: string,
    kseMap: Record<string, KnowledgeStateEntry>,
    lsv: any,
    nextTopic?: RecommendedNextTopic
  ): RecommendedCodingLab | undefined {
    if (!nextTopic) return undefined;
    const entry = kseMap[nextTopic.topicId];
    if (!entry) return undefined;

    const practical = (lsv?.PracticalApplication?.value ?? lsv?.PracticalApplication ?? 0) >= this.config.practicalApplicationThreshold;
    if (!practical) return undefined;

    const labType: CodingLabType = entry.bloomLevel === 'L4' || entry.bloomLevel === 'L5' ? 'optimization' : 'implementation';
    const difficulty: 'Beginner' | 'Intermediate' | 'Advanced' = entry.bloomLevel === 'L5' || entry.bloomLevel === 'L6' ? 'Advanced' : entry.bloomLevel === 'L4' ? 'Advanced' : 'Intermediate';

    return {
      labType,
      topics: [entry.topicId],
      difficulty,
      timeEstimate: this.config.codingLabConfig.timeEstimateMinutes,
      reason: 'Practical application reinforces validated learning and improves evidence quality.',
    };
  }

  recommendResource(
    userId: string,
    kseMap: Record<string, KnowledgeStateEntry>,
    lsv: any,
    nextTopic?: RecommendedNextTopic
  ): RecommendedResource | undefined {
    if (!nextTopic) return undefined;
    const entry = kseMap[nextTopic.topicId];
    if (!entry) return undefined;

    const topic = AIML_MODULE_4_TOPICS.find(t => t.id === entry.topicId);
    if (!topic) return undefined;

    const preferred = selectPreferredKindFromLSV(lsv);
    const bloomLevel = nextTopic.suggestedBloomLevel;

    if (preferred === 'video' && topic.videos?.length) {
      const pick = topic.videos[0];
      return {
        type: 'video',
        title: pick.title,
        url: pick.url,
        bloomLevel,
        reason: 'High visual affinity: video reinforcement.',
      };
    }

    if (preferred === 'pdf' && topic.materials?.length) {
      const pdfs = topic.materials.filter(m => m.type === 'pdf');
      if (pdfs.length) {
        const pick = pdfs[0];
        return {
          type: 'pdf',
          title: pick.title,
          url: pick.url,
          bloomLevel,
          reason: 'Self-learning: PDF study material.',
        };
      }
    }

    if (preferred === 'interactive' && topic.labVideoUrl) {
      return {
        type: 'interactive',
        title: `${topic.name} Lab Video`,
        url: topic.labVideoUrl,
        bloomLevel,
        reason: 'Practical application: guided interactive reinforcement.',
      };
    }

    return {
      type: 'exercise',
      title: `${topic.name} Practice Set`,
      url: '#',
      bloomLevel,
      reason: 'Default fallback: practice exercises to validate learning.',
    };
  }

  /**
   * Learning Session Planner required by spec.
   */
  recommendLearningSession(
    userId: string,
    kseMap: Record<string, KnowledgeStateEntry>,
    lsv: any,
    nextTopic?: RecommendedNextTopic,
    reviewTopic?: RecommendedReviewTopic,
    resource?: RecommendedResource
  ): RecommendedLearningSession | undefined {
    const duration = this.pickSessionDuration(lsv);

    const recommendedTopics: string[] = [];
    if (nextTopic) recommendedTopics.push(nextTopic.topicId);

    const revisionTopics: string[] = [];
    if (reviewTopic) revisionTopics.push(reviewTopic.topicId);

    if (!recommendedTopics.length && !revisionTopics.length) return undefined;

    const { expectedMasteryGain, expectedRetentionGain } = this.estimateGains(kseMap, recommendedTopics, revisionTopics);

    return {
      duration,
      recommendedTopics,
      revisionTopics,
      recommendedResources: resource ? [resource] : [],
      expectedMasteryGain,
      expectedRetentionGain,
    };
  }

  // -------------------- Roadmap helper --------------------

  generateAdaptiveRoadmap(userId: string): AdaptiveRoadmap {
    const entries = this.getAllKnowledgeEntries(userId);

    const revision = entries
      .filter(e => e.reviewRequired)
      .sort((a, b) => (b.retentionScore ?? 100) - (a.retentionScore ?? 100))
      .map(e => e.topicId);

    const highForgetting = entries
      .filter(e => !e.reviewRequired)
      .sort((a, b) => (b.forgettingRisk ?? 0) - (a.forgettingRisk ?? 0))
      .map(e => e.topicId);

    const knowledgeGaps = entries
      .filter(e => !e.reviewRequired && (e.masteryScore ?? 0) < 60)
      .sort((a, b) => (b.masteryScore ?? 0) - (a.masteryScore ?? 0))
      .map(e => e.topicId);

    const known = new Set([...revision, ...highForgetting, ...knowledgeGaps]);
    const newTopics = AIML_MODULE_4_TOPICS.map(t => t.id).filter(id => !known.has(id));

    return {
      revisionTopicIds: revision,
      highForgettingRiskTopicIds: highForgetting,
      knowledgeGapTopicIds: knowledgeGaps,
      newTopicIds: newTopics,
    };

  }

  // -------------------- Scoring + readiness --------------------

  private calculateRecommendationScore(entry: KnowledgeStateEntry | undefined, lsv: any): number {
    const masteryScore = entry?.masteryScore ?? 0;
    const forgettingRisk = entry?.forgettingRisk ?? 0;
    const reviewRequired = entry?.reviewRequired ?? false;
    const retentionScore = entry?.retentionScore ?? 0;

    const bloomReadinessScore = this.calculateBloomReadinessScore(entry);

    const engagementBoost = estimateEngagementBoost(lsv, this.config.lowEngagementThreshold);

    const w = this.config.weights;

    return (
      (100 - masteryScore) * w.masteryGap +
      forgettingRisk * w.forgettingRisk +
      (reviewRequired ? w.reviewRequiredBonus : 0) +
      (100 - retentionScore) * w.retentionLoss +
      bloomReadinessScore * w.bloomReadiness +
      engagementBoost * w.engagementBoost
    );
  }

  private calculateBloomReadinessScore(entry?: KnowledgeStateEntry): number {
    if (!entry) return 50;

    // Deterministic readiness: higher mastery + adequate retention implies readiness
    const masteryPart = clamp01((entry.masteryScore - 40) / 60) * 100;
    const retentionPart = clamp01((entry.retentionScore - 50) / 50) * 50;

    return Math.max(0, Math.min(100, masteryPart * 0.7 + retentionPart * 0.3));
  }

  private pickBestBloomTarget(entry: KnowledgeStateEntry | undefined, candidates: BloomTarget): BloomLevel {
    if (!entry) return candidates[0];

    // choose candidate that maximizes (readiness - distance)
    const curN = bloomToNumber(entry.bloomLevel);
    let best = candidates[0];
    let bestScore = -Infinity;

    for (const c of candidates) {
      const cN = bloomToNumber(c);
      const distance = cN - curN;
      const readiness = this.calculateBloomReadinessScore(entry);
      const score = readiness - distance * 15;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }

    return best;
  }

  private buildNextReason(entry?: KnowledgeStateEntry): string {
    if (!entry) return 'Start a new topic and validate learning evidence.';
    const parts: string[] = [];
    if (entry.masteryScore < 50) parts.push(`Mastery gap (${Math.round(entry.masteryScore)}%).`);
    if ((entry.retentionScore ?? 100) < 50) parts.push(`Retention at risk (${Math.round(entry.retentionScore)}%).`);
    if (entry.reviewRequired) parts.push('Review is required for this topic category.');
    parts.push(`Suggested bloom stays within +${this.config.bloomMaxLevelsAboveCurrent} levels.`);
    return parts.join(' ');
  }

  private pickSessionDuration(lsv: any): number {
    const engagement = (lsv?.Engagement?.value ?? lsv?.Engagement ?? 50) as number;
    const low = engagement < this.config.lowEngagementThreshold;
    return low ? this.config.sessionDurationOptions[0] : this.config.preferredSessionDuration;
  }

  private estimateGains(
    kseMap: Record<string, KnowledgeStateEntry>,
    recommendedTopicIds: string[],
    revisionTopicIds: string[]
  ): { expectedMasteryGain: number; expectedRetentionGain: number } {
    const masteryGainBase = this.config.expectedGains.masteryGainBase;
    const retentionGainBase = this.config.expectedGains.retentionGainBase;

    const masteryAvgGap = recommendedTopicIds.length
      ? recommendedTopicIds.reduce((acc, id) => acc + (100 - (kseMap[id]?.masteryScore ?? 0)), 0) / recommendedTopicIds.length
      : 0;

    const retentionLoss = revisionTopicIds.length
      ? revisionTopicIds.reduce((acc, id) => acc + (100 - (kseMap[id]?.retentionScore ?? 100)), 0) / revisionTopicIds.length
      : 0;

    const expectedMasteryGain = Math.round(masteryGainBase * (0.5 + masteryAvgGap / 200));
    const expectedRetentionGain = Math.round(retentionGainBase * (0.5 + retentionLoss / 200));

    return { expectedMasteryGain, expectedRetentionGain };
  }
}

const singleton = new AdaptiveRecommendationEngine();
export default singleton;
export { AdaptiveRecommendationEngine };

