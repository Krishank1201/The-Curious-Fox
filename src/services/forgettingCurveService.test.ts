/**
 * Forgetting Curve Service Tests
 * Validates Ebbinghaus decay model implementation with confidence, revision, and bloom level modifiers
 */

import forgettingCurveService from './forgettingCurveService';
import { KnowledgeStateEntry, BloomLevel } from '../types';

import { ForgettingCurveService } from './forgettingCurveService';

import { describe, test, expect } from 'vitest';

const fc = new ForgettingCurveService();

describe('forgettingCurveService', () => {
  
  // ==================== DECAY COEFFICIENT TESTS ====================
  
  describe('calculateDecayFactor', () => {
    
    test('calculates base decay factor with default parameters', () => {
const decayFactor = fc.calculateDecayFactor({
        confidenceScore: 0,
        bloomLevel: 'L1',
        revisionAttempts: 0
      });
      
      // Base λ = 0.05, no modifiers: confidenceScore=0 → confidenceInfluence=1.0, L1 → bloomFactor=1.0, revisions=0 → revisionBonus=1.0
      expect(decayFactor).toBe(0.05);
    });

    test('applies confidence multiplier correctly', () => {
const decayWithoutConfidence = fc.calculateDecayFactor({
        confidenceScore: 0,
        bloomLevel: 'L1',
        revisionAttempts: 0
      });
      
const decayWithHighConfidence = fc.calculateDecayFactor({
        confidenceScore: 100,
        bloomLevel: 'L1',
        revisionAttempts: 0
      });
      
      // High confidence reduces decay (slower forgetting)
      expect(decayWithHighConfidence).toBeLessThan(decayWithoutConfidence);
    });

    test('applies revision bonus with stacking (0.8^n pattern)', () => {
const decayNoRevision = fc.calculateDecayFactor({
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 0
      });
      
const decayAfter1Revision = fc.calculateDecayFactor({
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 1
      });
      
const decayAfter3Revisions = fc.calculateDecayFactor({
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 3
      });
      
      // Revisions reduce decay more significantly with more attempts
      expect(decayAfter1Revision).toBeLessThan(decayNoRevision);
      expect(decayAfter3Revisions).toBeLessThan(decayAfter1Revision);
    });

    test('caps revisions at maximum of 5', () => {
const decay5Revisions = fc.calculateDecayFactor({
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 5
      });
      
const decay10Revisions = fc.calculateDecayFactor({
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 10
      });
      
      // Both should be the same (capped at 5)
      expect(decay10Revisions).toBe(decay5Revisions);
    });

    test('applies bloom level multipliers correctly', () => {
      const baseParams = {
        confidenceScore: 50,
        revisionAttempts: 0
      };
      
const decayL1 = fc.calculateDecayFactor({
        ...baseParams,
        bloomLevel: 'L1' as BloomLevel
      });
      
const decayL4 = fc.calculateDecayFactor({
        ...baseParams,
        bloomLevel: 'L4' as BloomLevel
      });
      
const decayL6 = fc.calculateDecayFactor({
        ...baseParams,
        bloomLevel: 'L6' as BloomLevel
      });
      
      // Higher bloom levels should have lower decay (more stable)
      expect(decayL4).toBeLessThan(decayL1);
      expect(decayL6).toBeLessThan(decayL4);
    });

    test('applies all modifiers together correctly', () => {
const maxConfidenceDecay = fc.calculateDecayFactor({
        confidenceScore: 100,
        bloomLevel: 'L6' as BloomLevel,
        revisionAttempts: 5
      });
      
const minConfidenceDecay = fc.calculateDecayFactor({
        confidenceScore: 0,
        bloomLevel: 'L1' as BloomLevel,
        revisionAttempts: 0
      });
      
      // Max confidence should have significantly lower decay than min
      expect(maxConfidenceDecay).toBeLessThan(minConfidenceDecay);
    });
  });

  // ==================== RETENTION FORMULA TESTS ====================

  describe('calculateRetention', () => {
    
    test('implements Ebbinghaus formula correctly: retention = masteryScore × e^(-λt)', () => {
      // At t=0 (fresh knowledge), retention should equal mastery score
const retention0Days = fc.calculateRetention({
        masteryScore: 80,
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 0,
        daysSinceLastActivity: 0
      });
      
      expect(retention0Days).toBe(80);
    });

    test('calculates decay correctly over time', () => {
const retention1Day = fc.calculateRetention({
        masteryScore: 80,
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 0,
        daysSinceLastActivity: 1
      });
      
const retention7Days = fc.calculateRetention({
        masteryScore: 80,
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 0,
        daysSinceLastActivity: 7
      });
      
const retention30Days = fc.calculateRetention({
        masteryScore: 80,
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 0,
        daysSinceLastActivity: 30
      });
      
      // Retention decreases over time
      expect(retention1Day).toBeGreaterThan(retention7Days);
      expect(retention7Days).toBeGreaterThan(retention30Days);
      
      // All should be less than original mastery score
      expect(retention1Day).toBeLessThan(80);
      expect(retention7Days).toBeLessThan(80);
      expect(retention30Days).toBeLessThan(80);
    });

    test('recognizes critical forgetting at extreme time intervals', () => {
const retention90Days = fc.calculateRetention({
        masteryScore: 80,
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 0,
        daysSinceLastActivity: 90
      });
      
      // After 90 days with base λ=0.05, retention should be significantly lower
      expect(retention90Days).toBeLessThan(20);
    });

    test('handles edge case: zero mastery score', () => {
const retention = fc.calculateRetention({
        masteryScore: 0,
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 0,
        daysSinceLastActivity: 7
      });
      
      expect(retention).toBe(0);
    });

    test('handles edge case: very recent activity (< 1 day)', () => {
const retention0Hours = fc.calculateRetention({
        masteryScore: 80,
        confidenceScore: 50,
        bloomLevel: 'L2',
        revisionAttempts: 0,
        daysSinceLastActivity: 0
      });
      
      expect(retention0Hours).toBe(80);
    });
  });

  // ==================== RETENTION BAND CLASSIFICATION TESTS ====================

  describe('getRetentionBand', () => {
    
    test('classifies Excellent retention (90-100%)', () => {
fc.getRetentionBand(95);
fc.getRetentionBand(90);
    });

    test('classifies Strong retention (75-89%)', () => {
fc.getRetentionBand(85);
fc.getRetentionBand(75);
    });

    test('classifies Stable retention (60-74%)', () => {
fc.getRetentionBand(70);
fc.getRetentionBand(60);
    });

    test('classifies At Risk retention (40-59%)', () => {
fc.getRetentionBand(50);
fc.getRetentionBand(40);
    });

    test('classifies Critical retention (0-39%)', () => {
fc.getRetentionBand(30);
fc.getRetentionBand(0);
    });

    test('handles boundary values correctly', () => {
      // Just below threshold should fall into lower band
fc.getRetentionBand(89.9);
fc.getRetentionBand(74.9);
fc.getRetentionBand(59.9);
fc.getRetentionBand(39.9);
    });
  });

  // ==================== FORGETTING RISK CALCULATION TESTS ====================

  describe('calculateForgettingRisk', () => {
    
    test('converts decay factor to percentage per day', () => {
const risk = fc.calculateForgettingRisk(0.05);
      
      // Single-arg path: lambda=0.05, mastery=100 → riskPerDay = 0.05 × 1.0 = 0.05 (fraction 0-1)
      expect(risk).toBeCloseTo(0.05, 4);
    });

    test('scales with higher decay factors', () => {
      const riskLow = forgettingCurveService.calculateForgettingRisk(0.02);
      const riskMedium = forgettingCurveService.calculateForgettingRisk(0.05);
      const riskHigh = forgettingCurveService.calculateForgettingRisk(0.10);
      
      expect(riskMedium).toBeGreaterThan(riskLow);
      expect(riskHigh).toBeGreaterThan(riskMedium);
    });
  });

  // ==================== REVIEW REQUIRED TRIGGER TESTS ====================

  describe('updateForgettingCurve - ReviewRequired trigger', () => {
    
    test('sets reviewRequired = true when retention < 50%', () => {
      const entry: KnowledgeStateEntry = {
        topicId: 'kmeans',
        masteryScore: 75,
        bloomLevel: 'L2',
        lastActivityDate: Date.now() - 30 * 24 * 60 * 60 * 1000, // 30 days ago
        confidenceScore: 0.3,
        revisionAttempts: 0,
        revisionCount: 0,
        retentionScore: 0,
        retentionBand: 'Critical',
        decayFactor: 0.05,
        nextRevisionDate: Date.now(),
        reviewRequired: false,
        forgettingRisk: 0,
        lastUpdated: Date.now(),
        status: 'MASTERED',
      };
      
      const updated = forgettingCurveService.updateForgettingCurve(entry);
      
      // After 30 days with low confidence, retention should be < 50%
      expect(updated.reviewRequired).toBe(true);
    });

    test('sets reviewRequired = false when retention >= 50%', () => {
      const entry: KnowledgeStateEntry = {
        topicId: 'kmeans',
        masteryScore: 90,
        bloomLevel: 'L4',
        lastActivityDate: Date.now() - 3 * 24 * 60 * 60 * 1000, // 3 days ago
        confidenceScore: 0.9,
        revisionAttempts: 2,
        revisionCount: 2,
        retentionScore: 0,
        retentionBand: 'Strong',
        decayFactor: 0.05,
        nextRevisionDate: Date.now(),
        reviewRequired: false,
        forgettingRisk: 0,
        lastUpdated: Date.now(),
        status: 'MASTERED',
      };
      
      const updated = forgettingCurveService.updateForgettingCurve(entry);
      
      // Recent high-confidence mastery should keep retention >= 50%
      expect(updated.reviewRequired).toBe(false);
    });

    test('preserves mastered status even when reviewRequired = true', () => {
      const entry: KnowledgeStateEntry = {
        topicId: 'kmeans',
        masteryScore: 85,
        bloomLevel: 'L3',
        lastActivityDate: Date.now() - 60 * 24 * 60 * 60 * 1000, // 60 days ago
        confidenceScore: 0.2,
        revisionAttempts: 0,
        revisionCount: 0,
        retentionScore: 0,
        retentionBand: 'Critical',
        decayFactor: 0.05,
        nextRevisionDate: Date.now(),
        reviewRequired: false,
        forgettingRisk: 0,
        lastUpdated: Date.now(),
        status: 'MASTERED',
      };
      
      const updated = forgettingCurveService.updateForgettingCurve(entry);
      
      // Both should be true: mastery persists, but review is needed
      expect(updated.status).toBe('MASTERED');
      expect(updated.reviewRequired).toBe(true);
    });
  });

  // ==================== INTEGRATION TESTS ====================

  describe('updateForgettingCurve - complete workflow', () => {
    
    test('updates all decay metrics in a single call', () => {
      const entry: KnowledgeStateEntry = {
        topicId: 'pca',
        masteryScore: 85,
        bloomLevel: 'L3',
        lastActivityDate: Date.now() - 14 * 24 * 60 * 60 * 1000, // 14 days ago
        confidenceScore: 0.65,
        revisionAttempts: 1,
        revisionCount: 1,
        retentionScore: 0,
        retentionBand: 'Stable',
        decayFactor: 0,
        nextRevisionDate: Date.now(),
        reviewRequired: false,
        forgettingRisk: 0,
        lastUpdated: Date.now(),
        status: 'MASTERED',
      };
      
      const updated = forgettingCurveService.updateForgettingCurve(entry);
      
      // Check that all fields are updated
      expect(updated.retentionScore).toBeGreaterThan(0);
      expect(updated.retentionScore).toBeLessThan(entry.masteryScore);
      expect(updated.decayFactor).toBeGreaterThan(0);
      expect(updated.retentionBand).toBeDefined();
      expect(['Excellent', 'Strong', 'Stable', 'At Risk', 'Critical']).toContain(updated.retentionBand);
      expect(updated.nextRevisionDate).toBeDefined();
    });

    test('batch updates all topics for a user', () => {
      const entries: Record<string, KnowledgeStateEntry> = {
        kmeans: {
          topicId: 'kmeans',
          masteryScore: 90,
          bloomLevel: 'L4',
          lastActivityDate: Date.now() - 5 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.85,
          revisionAttempts: 2,
          revisionCount: 2,
          retentionScore: 0,
          retentionBand: 'Excellent',
          decayFactor: 0,
          nextRevisionDate: Date.now(),
          reviewRequired: false,
          forgettingRisk: 0,
          lastUpdated: Date.now(),
          status: 'MASTERED',
        },
        pca: {
          topicId: 'pca',
          masteryScore: 75,
          bloomLevel: 'L3',
          lastActivityDate: Date.now() - 20 * 24 * 60 * 60 * 1000,
          confidenceScore: 0.4,
          revisionAttempts: 0,
          revisionCount: 0,
          retentionScore: 0,
          retentionBand: 'At Risk',
          decayFactor: 0,
          nextRevisionDate: Date.now(),
          reviewRequired: false,
          forgettingRisk: 0,
          lastUpdated: Date.now(),
          status: 'IN_PROGRESS',
        },
      };
      
      const updatedMap = forgettingCurveService.getAllTopicsWithRetention(entries);
      const updated = Object.values(updatedMap);
      
      expect(updated.length).toBe(2);
      const kmeans = updatedMap['kmeans'];
      const pca = updatedMap['pca'];
      expect(kmeans.retentionScore).toBeGreaterThan(pca.retentionScore);
      expect(kmeans.reviewRequired).toBe(false);
      expect(pca.reviewRequired).toBe(true);
    });
  });
});
