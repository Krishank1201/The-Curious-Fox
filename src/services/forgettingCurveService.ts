import { KnowledgeStateEntry, BloomLevel } from '../types';

/**
 * Ebbinghaus-inspired Forgetting Curve Service
 * 
 * Formula: retention = masteryScore × e^(-λt)
 * 
 * Where:
 * - retention = current knowledge retention (0-100)
 * - masteryScore = initial mastery level (0-100)
 * - λ = decay coefficient (customized per topic)
 * - t = days since last meaningful activity
 */

const DECAY_CONFIG = {
  baseDecayCoefficient: 0.05, // Per day (REDUCED from 0.15 for gentler decay)
  confidenceMultiplier: 0.10, // Stronger influence on decay
  revisionBonusBase: 0.75, // Revision bonus multiplier (stronger than bloom)
  bloomMultiplier: 0.05, // Bloom bonus multiplier (weaker than revision)
};

const BLOOM_DECAY_FACTORS: Record<BloomLevel, number> = {
  L1: 1.0, // Beginner: full decay
  L2: 0.95, // Slight reduction
  L3: 0.90, // Moderate reduction
  L4: 0.80, // Good reduction
  L5: 0.70, // Strong reduction
  L6: 0.60, // Maximum reduction (mastery = resilient)
};

const RETENTION_BANDS = {
  Excellent: { min: 90, max: 100 },
  Strong: { min: 75, max: 89 },
  Stable: { min: 60, max: 74 },
  'At Risk': { min: 40, max: 59 },
  Critical: { min: 0, max: 39 },
} as const;

type RetentionBand = keyof typeof RETENTION_BANDS;

const REVIEW_FREQUENCIES_DAYS: Record<BloomLevel, number> = {
  L1: 1,
  L2: 2,
  L3: 3,
  L4: 5,
  L5: 7,
  L6: 10,
};

function now() {
  return Date.now();
}

function daysSince(timestamp: number): number {
  return (now() - timestamp) / (1000 * 60 * 60 * 24);
}

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export class ForgettingCurveService {
  /**
   * Calculate decay coefficient (λ) with modifiers
   * 
   * λ = baseDecay × confidenceInfluence × revisionBonus × bloomFactor
   */
  calculateDecayFactor(
    params: {
      bloomLevel: BloomLevel;
      confidenceScore: number;
      revisionAttempts: number;
      masteryScore?: number;
    }
  ): number {
    const { bloomLevel, confidenceScore, revisionAttempts } = params;
    const conf = clamp01(confidenceScore);
    
    // Confidence has strong influence: high confidence slows decay significantly
    const confidenceInfluence = 1 - (conf * DECAY_CONFIG.confidenceMultiplier);
    
    // Revision bonus: each revision reduces decay
    // min(5, revisionCount) caps at 5 for diminishing returns
    const revisionsForCalc = Math.min(revisionAttempts, 5);
    const revisionBonus = Math.pow(DECAY_CONFIG.revisionBonusBase, revisionsForCalc);
    
    // Bloom factor: deeper learning slows decay, but not as much as revision
    const bloomFactor = BLOOM_DECAY_FACTORS[bloomLevel];
    
    // Combine all factors
    const lambda = DECAY_CONFIG.baseDecayCoefficient 
      * confidenceInfluence 
      * revisionBonus 
      * bloomFactor;
    
    return lambda;
  }

  /**
   * Calculate current retention using Ebbinghaus formula
   * retention = masteryScore × e^(-λt)
   */
  calculateRetention(
    paramsOrMastery: number | {
      masteryScore: number;
      daysSinceLastActivity: number;
      confidenceScore: number;
      bloomLevel: BloomLevel;
      revisionAttempts?: number;
    },
    daysSinceActivity?: number,
    confidenceScore?: number,
    bloomLevel?: BloomLevel
  ): number {
    let mastery: number;
    let days: number;
    let conf: number;
    let bloom: BloomLevel;
    let revAttempts = 0;

    if (typeof paramsOrMastery === 'object') {
      mastery = paramsOrMastery.masteryScore;
      days = paramsOrMastery.daysSinceLastActivity;
      conf = paramsOrMastery.confidenceScore;
      bloom = paramsOrMastery.bloomLevel;
      revAttempts = paramsOrMastery.revisionAttempts ?? 0;
    } else {
      mastery = paramsOrMastery;
      days = daysSinceActivity ?? 0;
      conf = confidenceScore ?? 0.5;
      bloom = bloomLevel ?? 'L1';
    }

    const lambda = this.calculateDecayFactor({ bloomLevel: bloom, confidenceScore: conf, revisionAttempts: revAttempts });
    const exponent = -lambda * Math.max(0, days);
    const retention = mastery * Math.exp(exponent);
    return clamp(retention, 0, 100);
  }

  /**
   * Calculate forgetting risk (0-1)
   * How fast knowledge is being forgotten per day
   * Accepts either (masteryScore, confidenceScore, bloomLevel, revisionCount) or a single decayFactor number.
   */
  calculateForgettingRisk(
    masteryScoreOrDecay: number,
    confidenceScore?: number,
    bloomLevel?: BloomLevel,
    revisionCount?: number
  ): number {
    let lambda: number;
    let mastery: number;

    if (confidenceScore === undefined) {
      // Called with single decayFactor argument (test compatibility)
      lambda = masteryScoreOrDecay;
      mastery = 100;
    } else {
      mastery = masteryScoreOrDecay;
      lambda = this.calculateDecayFactor({
        bloomLevel: bloomLevel ?? 'L1',
        confidenceScore: confidenceScore,
        revisionAttempts: revisionCount ?? 0,
      });
    }

    const riskPerDay = lambda * (mastery / 100);
    return clamp01(riskPerDay);
  }

  /**
   * Determine retention band based on retention score
   */
  getRetentionBand(retentionScore: number): RetentionBand {
    if (retentionScore >= 90) return 'Excellent';
    if (retentionScore >= 75) return 'Strong';
    if (retentionScore >= 60) return 'Stable';
    if (retentionScore >= 40) return 'At Risk';
    return 'Critical';
  }

  /**
   * Calculate recommended next revision date
   */
  calculateNextRevisionDate(
    retentionScore: number,
    masteryScore: number,
    bloomLevel: BloomLevel
  ): number {
    const baseFrequency = REVIEW_FREQUENCIES_DAYS[bloomLevel];
    
    // If retention is low, suggest review sooner
    let adjustedDays = baseFrequency;
    if (retentionScore < 40) {
      adjustedDays = 0.5; // Review today
    } else if (retentionScore < 60) {
      adjustedDays = Math.ceil(baseFrequency * 0.5);
    } else if (retentionScore < 75) {
      adjustedDays = Math.ceil(baseFrequency * 0.75);
    }
    
    return now() + adjustedDays * 24 * 60 * 60 * 1000;
  }

  /**
   * Update forgetting curve metrics for a single topic
   */
  updateForgettingCurve(entry: KnowledgeStateEntry): KnowledgeStateEntry {
    const daysSinceActivity = daysSince(entry.lastActivityDate || entry.lastUpdated);
    
    // Calculate current retention
    const retentionScore = this.calculateRetention(
      entry.masteryScore,
      daysSinceActivity,
      entry.confidenceScore,
      entry.bloomLevel
    );
    
    // Calculate forgetting risk
    const forgettingRisk = this.calculateForgettingRisk(
      entry.masteryScore,
      entry.confidenceScore,
      entry.bloomLevel,
      entry.revisionCount
    );
    
    // Calculate decay factor for this topic
    const decayFactor = this.calculateDecayFactor({
      bloomLevel: entry.bloomLevel,
      confidenceScore: entry.confidenceScore,
      revisionAttempts: entry.revisionCount,
    });
    
    // Determine retention band
    const retentionBand = this.getRetentionBand(retentionScore);
    
    // Calculate next revision date
    const nextRevisionDate = this.calculateNextRevisionDate(
      retentionScore,
      entry.masteryScore,
      entry.bloomLevel
    );
    
    // Set reviewRequired only if retention drops below 50%
    // BUT preserve MASTERED status (don't downgrade to REVIEW_REQUIRED)
    const reviewRequired = retentionScore < 50;
    
    // Return updated entry
    return {
      ...entry,
      retentionScore: Math.round(retentionScore * 100) / 100,
      forgettingRisk: Math.round(forgettingRisk * 10000) / 10000,
      decayFactor,
      retentionBand,
      nextRevisionDate,
      reviewRequired,
      lastUpdated: now(),
    };
  }

  /**
   * Get all topics with retention metrics calculated for a user
   * (Called from knowledgeStateService)
   */
  getAllTopicsWithRetention(
    knowledgeStates: Record<string, KnowledgeStateEntry>
  ): Record<string, KnowledgeStateEntry> {
    const updated: Record<string, KnowledgeStateEntry> = {};
    for (const topicId in knowledgeStates) {
      const entry = knowledgeStates[topicId];
      updated[topicId] = this.updateForgettingCurve(entry);
    }
    return updated;
  }

  /**
   * Calculate average retention across all topics
   */
  getAverageRetention(knowledgeStates: Record<string, KnowledgeStateEntry>): number {
    const entries = Object.values(knowledgeStates);
    if (entries.length === 0) return 100;
    const sum = entries.reduce((acc, e) => acc + (e.retentionScore || 100), 0);
    return Math.round((sum / entries.length) * 100) / 100;
  }

  /**
   * Count topics in each retention band
   */
  getRetentionBandCounts(knowledgeStates: Record<string, KnowledgeStateEntry>) {
    const counts: Record<RetentionBand, number> = {
      Excellent: 0,
      Strong: 0,
      Stable: 0,
      'At Risk': 0,
      Critical: 0,
    };
    
    for (const entry of Object.values(knowledgeStates)) {
      const band = entry.retentionBand || 'Excellent';
      counts[band]++;
    }
    
    return counts;
  }

  /**
   * For testing: reset all forgetting curve data
   */
  resetForgettingCurve(entry: KnowledgeStateEntry): KnowledgeStateEntry {
    return {
      ...entry,
      retentionScore: 100,
      forgettingRisk: 0,
      decayFactor: this.calculateDecayFactor({ bloomLevel: entry.bloomLevel, confidenceScore: entry.confidenceScore, revisionAttempts: 0 }),
      retentionBand: 'Excellent',
      nextRevisionDate: now() + 30 * 24 * 60 * 60 * 1000, // 30 days
      reviewRequired: false,
      lastActivityDate: now(),
    };
  }
}

const singleton = new ForgettingCurveService();
export default singleton;
