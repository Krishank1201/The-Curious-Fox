import { KnowledgeStateEntry } from '../types';
import forgettingCurveService from './forgettingCurveService';

export type ReviewPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface ReviewRecommendation {
  topicId: string;
  topicName?: string;
  priority: ReviewPriority;
  priorityScore: number; // 0-1
  retentionScore: number;
  daysOverdue: number;
  daysUntilCritical: number;
  reason: string;
}

export interface RevisionMetrics {
  totalTopics: number; // total topics in the map
  atRiskCount: number; // retention < 50%
  criticalCount: number; // retention < 40%
  overdueCount: number; // nextRevisionDate < now
  averageRetention: number;
  highPriorityCount: number;
  revisionStreak?: number; // consecutive days reviewed
}

const PRIORITY_WEIGHTS = {
  forgettingRisk: 0.5, // How fast forgetting (biggest factor)
  importance: 0.2, // Mastery score importance
  vulnerability: 0.2, // Low confidence = vulnerable
  urgency: 0.1, // Days since activity
};

function now() {
  return Date.now();
}

function daysSince(timestamp: number): number {
  return (now() - timestamp) / (1000 * 60 * 60 * 24);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export class ReviewRecommendationService {
  /**
   * Calculate priority score (0-1) for a topic needing review
   * 
   * priorityScore = (0.5 × forgettingRisk)
   *               + (0.2 × importance)
   *               + (0.2 × vulnerability)
   *               + (0.1 × urgency)
   */
  calculateReviewPriority(entry: KnowledgeStateEntry): number {
    const retentionScore = entry.retentionScore || 100;
    const masteryScore = entry.masteryScore || 0;
    const confidenceScore = entry.confidenceScore || 0.5;
    const daysSinceActivity = daysSince(entry.lastActivityDate || entry.lastUpdated);

    // Forgetting risk: (100 - retention) / 100, [0-1]
    const forgettingRisk = (100 - retentionScore) / 100;

    // Importance: mastery level, [0-1]
    const importance = clamp01(masteryScore / 100);

    // Vulnerability: low confidence = high vulnerability
    const vulnerability = clamp01(1 - confidenceScore);

    // Urgency: capped at 30 days
    const urgency = clamp01(daysSinceActivity / 30);

    // Weighted score
    const priorityScore =
      forgettingRisk * PRIORITY_WEIGHTS.forgettingRisk +
      importance * PRIORITY_WEIGHTS.importance +
      vulnerability * PRIORITY_WEIGHTS.vulnerability +
      urgency * PRIORITY_WEIGHTS.urgency;

    return clamp01(priorityScore);
  }

  /**
   * Map priority score to priority level
   */
  getPriorityLevel(priorityScore: number): ReviewPriority {
    if (priorityScore >= 0.7) return 'HIGH';
    if (priorityScore >= 0.4) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Check if a topic review is overdue
   */
  isReviewDue(entry: KnowledgeStateEntry): boolean {
    const nextRevisionDate = entry.nextRevisionDate || entry.lastUpdated + 30 * 24 * 60 * 60 * 1000;
    return now() >= nextRevisionDate;
  }

  /**
   * Get all topics needing review (retention < 50%)
   */
  getTopicsNeedingReview(
    knowledgeStates: Record<string, KnowledgeStateEntry> | KnowledgeStateEntry[]
  ): KnowledgeStateEntry[] {
    const entries = Array.isArray(knowledgeStates) ? knowledgeStates : Object.values(knowledgeStates);
    return entries.filter(
      (entry) => entry.retentionScore !== undefined && entry.retentionScore < 50
    );
  }

  /**
   * Get all topics in critical state (retention < 40%)
   */
  getCriticalTopics(
    knowledgeStates: Record<string, KnowledgeStateEntry> | KnowledgeStateEntry[]
  ): KnowledgeStateEntry[] {
    const entries = Array.isArray(knowledgeStates) ? knowledgeStates : Object.values(knowledgeStates);
    return entries.filter(
      (entry) => entry.retentionScore !== undefined && entry.retentionScore < 40
    );
  }

  /**
   * Get sorted revision queue by priority
   */
  getRevisionQueue(
    knowledgeStates: Record<string, KnowledgeStateEntry> | KnowledgeStateEntry[]
  ): ReviewRecommendation[] {
    const entries = Array.isArray(knowledgeStates) ? knowledgeStates : Object.values(knowledgeStates);
    const recommendations: ReviewRecommendation[] = [];

    for (const entry of entries) {
      // Only include topics where retention might need review
      if (!entry.retentionScore || entry.retentionScore >= 75) {
        continue;
      }

      const priorityScore = this.calculateReviewPriority(entry);
      const priority = this.getPriorityLevel(priorityScore);
      const daysOverdue = this.calculateDaysOverdue(entry);
      const daysUntilCritical = this.calculateDaysUntilCritical(entry);
      const reason = this.generateReviewReason(entry, priority);

      recommendations.push({
        topicId: entry.topicId,
        priority,
        priorityScore,
        retentionScore: entry.retentionScore,
        daysOverdue,
        daysUntilCritical,
        reason,
      });
    }

    // Sort by priority (HIGH > MEDIUM > LOW), then by priority score
    recommendations.sort((a, b) => {
      const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return b.priorityScore - a.priorityScore;
    });

    return recommendations;
  }

  /**
   * Get recommended next topic to review
   */
  recommendReviewSession(
    knowledgeStates: Record<string, KnowledgeStateEntry> | KnowledgeStateEntry[]
  ): ReviewRecommendation | null {
    const queue = this.getRevisionQueue(knowledgeStates);
    return queue.length > 0 ? queue[0] : null;
  }

  /**
   * Calculate days overdue for review
   */
  private calculateDaysOverdue(entry: KnowledgeStateEntry): number {
    const nextRevisionDate = entry.nextRevisionDate || entry.lastUpdated + 30 * 24 * 60 * 60 * 1000;
    const daysOverdue = daysSince(nextRevisionDate);
    return Math.max(0, Math.round(daysOverdue * 10) / 10);
  }

  /**
   * Calculate how many days until retention becomes critical
   */
  private calculateDaysUntilCritical(entry: KnowledgeStateEntry): number {
    const retentionScore = entry.retentionScore || 100;
    if (retentionScore < 40) return 0; // Already critical

    // Estimate: retention drops 0.1-1% per day depending on decay factor
    const dailyDecayRate = (entry.decayFactor || 0.05) * (entry.masteryScore || 50) / 100;
    const retentionDropNeeded = retentionScore - 40;
    const daysRemaining = retentionDropNeeded / dailyDecayRate;

    return Math.max(0, Math.round(daysRemaining * 10) / 10);
  }

  /**
   * Generate human-readable reason for review
   */
  private generateReviewReason(entry: KnowledgeStateEntry, priority: ReviewPriority): string {
    const retention = entry.retentionScore || 100;
    const band = entry.retentionBand || 'Excellent';

    if (priority === 'HIGH') {
      if (retention < 40) {
        return `Critical: Retention at ${Math.round(retention)}%. Urgent review needed.`;
      }
      return `At Risk: Retention ${Math.round(retention)}%. Review recommended soon.`;
    }

    if (priority === 'MEDIUM') {
      return `Stable but declining: Retention ${Math.round(retention)}%. Consider reviewing.`;
    }

    return `Good retention (${band}). Optional review to strengthen mastery.`;
  }

  /**
   * Get revision metrics summary
   */
  getRevisionMetrics(knowledgeStates: Record<string, KnowledgeStateEntry> | KnowledgeStateEntry[]): RevisionMetrics {
    const entries = Array.isArray(knowledgeStates)
      ? knowledgeStates
      : Object.values(knowledgeStates);
    const atRisk = entries.filter((e) => { const r = e.retentionScore || 100; return r >= 40 && r < 50; }).length;
    const critical = entries.filter((e) => (e.retentionScore || 100) < 40).length;
    const overdue = entries.filter((e) => this.isReviewDue(e)).length;
    const avgRetention = entries.length === 0 ? 0 : forgettingCurveService.getAverageRetention(
      entries.reduce((acc, e) => { acc[e.topicId] = e; return acc; }, {} as Record<string, KnowledgeStateEntry>)
    );
    const queueMap = entries.reduce((acc, e) => { acc[e.topicId] = e; return acc; }, {} as Record<string, KnowledgeStateEntry>);
    const queue = this.getRevisionQueue(queueMap);
    const highPriorityCount = queue.filter((r) => r.priority === 'HIGH').length;

    return {
      totalTopics: entries.length,
      atRiskCount: atRisk,
      criticalCount: critical,
      overdueCount: overdue,
      averageRetention: avgRetention,
      highPriorityCount: highPriorityCount,
    };
  }

  /**
   * Mark that a student attempted revision (reset retentionScore to high)
   */
  markRevisionAttempted(entry: KnowledgeStateEntry): KnowledgeStateEntry {
    // Reset retention to high after revision
    return {
      ...entry,
      retentionScore: 95,
      reviewRequired: false,
      lastActivityDate: now(),
      revisionAttempts: (entry.revisionAttempts || 0) + 1,
    };
  }

  /**
   * Get topics overdue for review
   */
  getOverdueTopics(knowledgeStates: Record<string, KnowledgeStateEntry> | KnowledgeStateEntry[]): KnowledgeStateEntry[] {
    const entries = Array.isArray(knowledgeStates) ? knowledgeStates : Object.values(knowledgeStates);
    return entries.filter((entry) => this.isReviewDue(entry));
  }
}

const singleton = new ReviewRecommendationService();
export default singleton;
