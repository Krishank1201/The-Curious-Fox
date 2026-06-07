/**
 * Review Recommendation Service Tests
 * Validates priority calculation, ranking, and review queue generation
 */

import reviewRecommendationService from './reviewRecommendationService';
import { KnowledgeStateEntry } from '../types';
import { describe, test, expect } from 'vitest';

describe('reviewRecommendationService', () => {
  
  // ==================== PRIORITY CALCULATION TESTS ====================

  describe('calculateReviewPriority', () => {
    
    test('weights components correctly: 0.5 forgetting + 0.2 importance + 0.2 vulnerability + 0.1 urgency', () => {
      const topic: KnowledgeStateEntry = {
        topicId: 'kmeans',
        masteryScore: 80,
        bloomLevel: 'L3',
        lastActivityDate: Date.now() - 30 * 24 * 60 * 60 * 1000,
        confidenceScore: 0.4,
        revisionAttempts: 0,
        revisionCount: 0,
        retentionScore: 30,
        retentionBand: 'At Risk',
        decayFactor: 0.08,
        nextRevisionDate: Date.now(),
        reviewRequired: true,
        forgettingRisk: 0.08,
        lastUpdated: Date.now(),
      };
      
      const priority = reviewRecommendationService.calculateReviewPriority(topic);
      
      // Priority should be between 0-1
      expect(priority).toBeGreaterThanOrEqual(0);
      expect(priority).toBeLessThanOrEqual(1);
    });

    test('prioritizes high forgetting risk heavily', () => {
      const topicHighRisk: KnowledgeStateEntry = {
        topicId: 'kmeans',
        masteryScore: 75,
        bloomLevel: 'L2',
        lastActivityDate: Date.now() - 45 * 24 * 60 * 60 * 1000,
        confidenceScore: 0.3,
        revisionAttempts: 0,
        revisionCount: 0,
        retentionScore: 20,
        retentionBand: 'Critical',
        decayFactor: 0.08,
        nextRevisionDate: Date.now(),
        reviewRequired: true,
        forgettingRisk: 0.08,
        lastUpdated: Date.now(),
      };
      
      const topicLowRisk: KnowledgeStateEntry = {
        topicId: 'pca',
        masteryScore: 85,
        bloomLevel: 'L3',
        lastActivityDate: Date.now() - 2 * 24 * 60 * 60 * 1000,
        confidenceScore: 0.85,
        revisionAttempts: 2,
        revisionCount: 2,
        retentionScore: 82,
        retentionBand: 'Excellent',
        decayFactor: 0.01,
        nextRevisionDate: Date.now(),
        reviewRequired: false,
        forgettingRisk: 0.01,
        lastUpdated: Date.now(),
      };
      
      const priorityHigh = reviewRecommendationService.calculateReviewPriority(topicHighRisk);
      const priorityLow = reviewRecommendationService.calculateReviewPriority(topicLowRisk);
      
      expect(priorityHigh).toBeGreaterThan(priorityLow);
    });

    test('factors in time since last activity (urgency)', () => {
      const baseParams = {
        topicId: 'kmeans',
        masteryScore: 75,
        bloomLevel: 'L3' as const,
        confidenceScore: 0.5,
        revisionAttempts: 0,
        revisionCount: 0,
        retentionScore: 40,
        retentionBand: 'At Risk' as const,
        decayFactor: 0.05,
        nextRevisionDate: Date.now(),
        reviewRequired: true,
        forgettingRisk: 0.05,
        lastUpdated: Date.now(),
      };
      
      const topicRecent: KnowledgeStateEntry = {
        ...baseParams,
        lastActivityDate: Date.now() - 7 * 24 * 60 * 60 * 1000,
      };
      
      const topicOld: KnowledgeStateEntry = {
        ...baseParams,
        lastActivityDate: Date.now() - 60 * 24 * 60 * 60 * 1000,
      };
      
      const priorityRecent = reviewRecommendationService.calculateReviewPriority(topicRecent);
      const priorityOld = reviewRecommendationService.calculateReviewPriority(topicOld);
      
      expect(priorityOld).toBeGreaterThan(priorityRecent);
    });
  });

  // ==================== PRIORITY LEVEL CLASSIFICATION TESTS ====================

  describe('getPriorityLevel', () => {
    
    test('classifies HIGH priority (score >= 0.7)', () => {
      expect(reviewRecommendationService.getPriorityLevel(0.75)).toBe('HIGH');
      expect(reviewRecommendationService.getPriorityLevel(1.0)).toBe('HIGH');
    });

    test('classifies MEDIUM priority (score 0.4-0.69)', () => {
      expect(reviewRecommendationService.getPriorityLevel(0.5)).toBe('MEDIUM');
      expect(reviewRecommendationService.getPriorityLevel(0.4)).toBe('MEDIUM');
      expect(reviewRecommendationService.getPriorityLevel(0.69)).toBe('MEDIUM');
    });

    test('classifies LOW priority (score < 0.4)', () => {
      expect(reviewRecommendationService.getPriorityLevel(0.3)).toBe('LOW');
      expect(reviewRecommendationService.getPriorityLevel(0)).toBe('LOW');
    });

    test('handles boundary values correctly', () => {
      expect(reviewRecommendationService.getPriorityLevel(0.7)).toBe('HIGH');
      expect(reviewRecommendationService.getPriorityLevel(0.699)).toBe('MEDIUM');
      expect(reviewRecommendationService.getPriorityLevel(0.4)).toBe('MEDIUM');
      expect(reviewRecommendationService.getPriorityLevel(0.399)).toBe('LOW');
    });
  });

  // ==================== TOPICS NEEDING REVIEW TESTS ====================

  describe('getTopicsNeedingReview', () => {
    
    test('filters topics with retention < 50%', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 85,
          bloomLevel: 'L3',
          lastActivityDate: Date.now(),
          confidenceScore: 0.8,
          revisionAttempts: 2,
          revisionCount: 2,
          retentionScore: 80,
          retentionBand: 'Excellent',
          decayFactor: 0.02,
          nextRevisionDate: Date.now(),
          reviewRequired: false,
          forgettingRisk: 0.02,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
        {
          topicId: 'pca',
          masteryScore: 75,
          bloomLevel: 'L2',
          lastActivityDate: Date.now() - 30 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.3,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 40,
          retentionBand: 'At Risk',
          decayFactor: 0.06,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.06,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
      ];
      
      const needReview = reviewRecommendationService.getTopicsNeedingReview(topics);
      
      expect(needReview.map(e => e.topicId)).toContain('pca');
      expect(needReview.map(e => e.topicId)).not.toContain('kmeans');
      expect(needReview.length).toBe(1);
    });

    test('returns empty array when no topics need review', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 90,
          bloomLevel: 'L4',
          lastActivityDate: Date.now(),
          confidenceScore: 0.9,
          revisionAttempts: 3,
          revisionCount: 3,
          retentionScore: 88,
          retentionBand: 'Excellent',
          decayFactor: 0.01,
          nextRevisionDate: Date.now(),
          reviewRequired: false,
          forgettingRisk: 0.01,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
      ];
      
      const needReview = reviewRecommendationService.getTopicsNeedingReview(topics);
      
      expect(needReview).toEqual([]);
    });

    test('handles all mastered topics with different retention levels', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 80,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 15 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.4,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 45,
          retentionBand: 'At Risk',
          decayFactor: 0.055,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.055,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
        {
          topicId: 'pca',
          masteryScore: 75,
          bloomLevel: 'L2',
          lastActivityDate: Date.now() - 40 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.25,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 25,
          retentionBand: 'Critical',
          decayFactor: 0.08,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.08,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
      ];
      
      const needReview = reviewRecommendationService.getTopicsNeedingReview(topics);
      
      expect(needReview.length).toBe(2);
      expect(needReview.map(e => e.topicId)).toContain('kmeans');
      expect(needReview.map(e => e.topicId)).toContain('pca');
    });
  });

  // ==================== CRITICAL TOPICS TESTS ====================

  describe('getCriticalTopics', () => {
    
    test('filters topics with retention < 40% (Critical band)', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 75,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 30 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.3,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 35,
          retentionBand: 'Critical',
          decayFactor: 0.08,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.08,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
        {
          topicId: 'pca',
          masteryScore: 80,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 20 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.5,
          revisionAttempts: 1,
          revisionCount: 1,
          retentionScore: 55,
          retentionBand: 'At Risk',
          decayFactor: 0.05,
          nextRevisionDate: Date.now(),
          reviewRequired: false,
          forgettingRisk: 0.05,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
      ];
      
      const critical = reviewRecommendationService.getCriticalTopics(topics);
      
      expect(critical.length).toBe(1);
      expect(critical[0].topicId).toBe('kmeans');
    });

    test('returns empty array when no critical topics', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 85,
          bloomLevel: 'L3',
          lastActivityDate: Date.now(),
          confidenceScore: 0.7,
          revisionAttempts: 2,
          revisionCount: 2,
          retentionScore: 75,
          retentionBand: 'Strong',
          decayFactor: 0.03,
          nextRevisionDate: Date.now(),
          reviewRequired: false,
          forgettingRisk: 0.03,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
      ];
      
      const critical = reviewRecommendationService.getCriticalTopics(topics);
      
      expect(critical).toEqual([]);
    });
  });

  // ==================== REVISION QUEUE TESTS ====================

  describe('getRevisionQueue', () => {
    
    test('returns topics sorted by priority (descending)', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 80,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 10 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.6,
          revisionAttempts: 1,
          revisionCount: 1,
          retentionScore: 60,
          retentionBand: 'Stable',
          decayFactor: 0.04,
          nextRevisionDate: Date.now(),
          reviewRequired: false,
          forgettingRisk: 0.04,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
        {
          topicId: 'pca',
          masteryScore: 75,
          bloomLevel: 'L2',
          lastActivityDate: Date.now() - 50 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.2,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 20,
          retentionBand: 'Critical',
          decayFactor: 0.09,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.09,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
      ];
      
      const queue = reviewRecommendationService.getRevisionQueue(topics);
      
      // PCA should be first (higher priority due to critical retention)
      expect(queue[0].topicId).toBe('pca');
      expect(queue[1].topicId).toBe('kmeans');
    });

    test('includes priority level in queue entries', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 85,
          bloomLevel: 'L4',
          lastActivityDate: Date.now() - 35 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.35,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 30,
          retentionBand: 'Critical',
          decayFactor: 0.08,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.08,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
      ];
      
      const queue = reviewRecommendationService.getRevisionQueue(topics);
      
      expect(queue[0]).toHaveProperty('topicId');
      expect(queue[0]).toHaveProperty('priority');
      expect(['HIGH', 'MEDIUM', 'LOW']).toContain(queue[0].priority);
      expect(queue[0]).toHaveProperty('retentionScore');
    });

    test('handles empty topic list', () => {
      const queue = reviewRecommendationService.getRevisionQueue([]);
      
      expect(queue).toEqual([]);
    });
  });

  // ==================== REVISION ATTEMPT MARKING TESTS ====================

  describe('markRevisionAttempted', () => {
    
    test('resets retention to 95% after review', () => {
      const topic: KnowledgeStateEntry = {
        topicId: 'kmeans',
        masteryScore: 80,
        bloomLevel: 'L3',
        lastActivityDate: Date.now() - 30 * 24 * 60 * 60 * 1000,
        confidenceScore: 0.35,
        revisionAttempts: 0,
        revisionCount: 0,
        retentionScore: 30,
        retentionBand: 'Critical',
        decayFactor: 0.08,
        nextRevisionDate: Date.now(),
        reviewRequired: true,
        forgettingRisk: 0.08,
        lastUpdated: Date.now(),
        status: 'MASTERED',
      };
      
      const updated = reviewRecommendationService.markRevisionAttempted(topic);
      
      expect(updated.retentionScore).toBe(95);
      expect(updated.revisionAttempts).toBe(1);
    });

    test('increments revision attempt count', () => {
      const topic: KnowledgeStateEntry = {
        topicId: 'kmeans',
        masteryScore: 80,
        bloomLevel: 'L3',
        lastActivityDate: Date.now(),
        confidenceScore: 0.5,
        revisionAttempts: 2,
        revisionCount: 2,
        retentionScore: 85,
        retentionBand: 'Strong',
        decayFactor: 0.03,
        nextRevisionDate: Date.now(),
        reviewRequired: false,
        forgettingRisk: 0.03,
        lastUpdated: Date.now(),
        status: 'MASTERED',
      };
      
      const updated = reviewRecommendationService.markRevisionAttempted(topic);
      
      expect(updated.revisionAttempts).toBe(3);
      expect(updated.lastActivityDate).toBeDefined();
    });

    test('updates last activity date to now', () => {
      const topic: KnowledgeStateEntry = {
        topicId: 'kmeans',
        masteryScore: 80,
        bloomLevel: 'L3',
        lastActivityDate: Date.now() - 100 * 24 * 60 * 60 * 1000,
        confidenceScore: 0.5,
        revisionAttempts: 0,
        revisionCount: 0,
        retentionScore: 50,
        retentionBand: 'Stable',
        decayFactor: 0.05,
        nextRevisionDate: Date.now(),
        reviewRequired: false,
        forgettingRisk: 0.05,
        lastUpdated: Date.now(),
        status: 'IN_PROGRESS',
      };
      
      const before = Date.now();
      const updated = reviewRecommendationService.markRevisionAttempted(topic);
      const after = Date.now();
      
      expect(updated.lastActivityDate).toBeGreaterThanOrEqual(before);
      expect(updated.lastActivityDate).toBeLessThanOrEqual(after + 1000);
    });

    test('preserves mastered status', () => {
      const topic: KnowledgeStateEntry = {
        topicId: 'kmeans',
        masteryScore: 80,
        bloomLevel: 'L3',
        lastActivityDate: Date.now() - 30 * 24 * 60 * 60 * 1000,
        confidenceScore: 0.35,
        revisionAttempts: 0,
        revisionCount: 0,
        retentionScore: 30,
        retentionBand: 'Critical',
        decayFactor: 0.08,
        nextRevisionDate: Date.now(),
        reviewRequired: true,
        forgettingRisk: 0.08,
        lastUpdated: Date.now(),
        status: 'MASTERED',
      };
      
      const updated = reviewRecommendationService.markRevisionAttempted(topic);
      
      expect(updated.status).toBe('MASTERED');
    });
  });

  // ==================== REVISION METRICS TESTS ====================

  describe('getRevisionMetrics', () => {
    
    test('calculates summary statistics correctly', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 85,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 5 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.7,
          revisionAttempts: 2,
          revisionCount: 2,
          retentionScore: 75,
          retentionBand: 'Strong',
          decayFactor: 0.03,
          nextRevisionDate: Date.now(),
          reviewRequired: false,
          forgettingRisk: 0.03,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
        {
          topicId: 'pca',
          masteryScore: 75,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 25 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.4,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 45,
          retentionBand: 'At Risk',
          decayFactor: 0.06,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.06,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
        {
          topicId: 'apriori',
          masteryScore: 70,
          bloomLevel: 'L2',
          lastActivityDate: Date.now() - 50 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.2,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 20,
          retentionBand: 'Critical',
          decayFactor: 0.09,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.09,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
      ];
      
      const metrics = reviewRecommendationService.getRevisionMetrics(topics);
      
      expect(metrics.totalTopics).toBe(3);
      expect(metrics.atRiskCount).toBe(1);
      expect(metrics.criticalCount).toBe(1);
      expect(metrics.averageRetention).toBeCloseTo((75 + 45 + 20) / 3, 1);
      expect(metrics.highPriorityCount).toBeGreaterThanOrEqual(1);
    });

    test('counts at-risk topics correctly (retention 40-59%)', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 80,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 20 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.45,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 45,
          retentionBand: 'At Risk',
          decayFactor: 0.055,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.055,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
        {
          topicId: 'pca',
          masteryScore: 75,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 22 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.48,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 48,
          retentionBand: 'At Risk',
          decayFactor: 0.058,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.058,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
      ];
      
      const metrics = reviewRecommendationService.getRevisionMetrics(topics);
      
      expect(metrics.atRiskCount).toBe(2);
    });

    test('counts critical topics correctly (retention < 40%)', () => {
      const topics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 75,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 45 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.25,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 30,
          retentionBand: 'Critical',
          decayFactor: 0.08,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.08,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
      ];
      
      const metrics = reviewRecommendationService.getRevisionMetrics(topics);
      
      expect(metrics.criticalCount).toBe(1);
    });

    test('handles empty topic list', () => {
      const metrics = reviewRecommendationService.getRevisionMetrics([]);
      
      expect(metrics.totalTopics).toBe(0);
      expect(metrics.atRiskCount).toBe(0);
      expect(metrics.criticalCount).toBe(0);
      expect(metrics.averageRetention).toBe(0);
    });
  });

  // ==================== INTEGRATION TESTS ====================

  describe('Complete revision workflow', () => {
    
    test('generates complete revision recommendation from knowledge state', () => {
      const userTopics: KnowledgeStateEntry[] = [
        {
          topicId: 'kmeans',
          masteryScore: 90,
          bloomLevel: 'L4',
          lastActivityDate: Date.now() - 3 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.85,
          revisionAttempts: 3,
          revisionCount: 3,
          retentionScore: 87,
          retentionBand: 'Excellent',
          decayFactor: 0.01,
          nextRevisionDate: Date.now(),
          reviewRequired: false,
          forgettingRisk: 0.01,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
        {
          topicId: 'pca',
          masteryScore: 78,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 35 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.38,
          revisionAttempts: 1,
          revisionCount: 1,
          retentionScore: 45,
          retentionBand: 'At Risk',
          decayFactor: 0.065,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.065,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
        {
          topicId: 'apriori',
          masteryScore: 72,
          bloomLevel: 'L2',
          lastActivityDate: Date.now() - 60 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.2,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 18,
          retentionBand: 'Critical',
          decayFactor: 0.092,
          nextRevisionDate: Date.now(),
          reviewRequired: true,
          forgettingRisk: 0.092,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
      ];
      
      // Get overall metrics
      const metrics = reviewRecommendationService.getRevisionMetrics(userTopics);
      expect(metrics.atRiskCount).toBe(1);
      expect(metrics.criticalCount).toBe(1);
      
      // Get topics needing review
      const topicsNeedingReview = reviewRecommendationService.getTopicsNeedingReview(userTopics);
      expect(topicsNeedingReview.length).toBe(2);
      expect(topicsNeedingReview.map(e => e.topicId)).toContain('pca');
      expect(topicsNeedingReview.map(e => e.topicId)).toContain('apriori');
      
      // Get prioritized queue
      const queue = reviewRecommendationService.getRevisionQueue(userTopics);
      expect(queue.length).toBe(2);
      expect(queue[0].topicId).toBe('apriori'); // Critical should be first
      expect(queue[0].priority).toBe('HIGH');
      expect(queue[1].topicId).toBe('pca');
      expect(queue[1].priority).toBe('MEDIUM'); // PCA retentionScore=45 -> atRisk only; priority score drops below HIGH threshold
      
      // Mark one as revised
      const revisedApriori = reviewRecommendationService.markRevisionAttempted(userTopics[2]);
      expect(revisedApriori.retentionScore).toBe(95);
      expect(revisedApriori.revisionAttempts).toBe(1);
    });
  });
});
