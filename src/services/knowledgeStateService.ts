import { KnowledgeStateEntry, KnowledgeStateMap, KnowledgeEvent, BloomLevel } from '../types';
import forgettingCurveService from './forgettingCurveService';

const STORAGE_KEY = 'cf_knowledge_states_v1';

const DEFAULT_BLOOM_THRESHOLDS: Array<[number, BloomLevel]> = [
  [20, 'L1'],
  [40, 'L2'],
  [60, 'L3'],
  [75, 'L4'],
  [90, 'L5'],
  [100, 'L6'],
];

function now() {
  return Date.now();
}

function clamp(v: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, v));
}

export class KnowledgeStateService {
  private store: Record<string, KnowledgeStateMap> = {};
  private bloomThresholds = DEFAULT_BLOOM_THRESHOLDS;

  constructor() {
    this.load();
  }

  // Initialize knowledge state for a user and topic list (optionally)
  initializeKnowledgeState(userId: string, topicIds: string[] = []) {
    if (!this.store[userId]) this.store[userId] = {};
    const t = now();
    for (const topicId of topicIds) {
      if (!this.store[userId][topicId]) {
        const entry: KnowledgeStateEntry = {
          topicId,
          masteryScore: 0,
          bloomLevel: 'L1',
          confidenceScore: 0.05,
          revisionCount: 0,
          reviewRequired: false,
          forgettingRisk: 0,
          lastUpdated: t,
          lastActivityDate: t,
          retentionScore: 100,
          nextRevisionDate: t + 30 * 24 * 60 * 60 * 1000,
          revisionAttempts: 0,
          decayFactor: 0.05,
          retentionBand: 'Excellent',
        };
        this.store[userId][topicId] = entry;
      }
    }
    this.save();
  }

  getKnowledgeState(userId: string, topicId?: string) {
    const map = this.store[userId] || {};
    if (topicId) return map[topicId] || null;
    return { ...map } as KnowledgeStateMap;
  }

  // Allowed events only
  updateKnowledgeState(userId: string, event: KnowledgeEvent) {
    if (!this.store[userId]) this.store[userId] = {};
    const topicId = event.topicId;
    if (!topicId) return null;
    if (!this.store[userId][topicId]) {
      // auto-init topic
      const t = now();
      this.store[userId][topicId] = {
        topicId,
        masteryScore: 0,
        bloomLevel: 'L1',
        confidenceScore: 0.05,
        revisionCount: 0,
        reviewRequired: false,
        forgettingRisk: 0,
        lastUpdated: t,
        lastActivityDate: t,
        retentionScore: 100,
        nextRevisionDate: t + 30 * 24 * 60 * 60 * 1000,
        revisionAttempts: 0,
        decayFactor: 0.05,
        retentionBand: 'Excellent',
      };
    }

    const entry = this.store[userId][topicId];
    const eWeight = event.evidenceWeight !== undefined ? clamp(event.evidenceWeight, 0, 100) : 50;

    // Only process allowed event types
    switch (event.eventType) {
      case 'quiz_question_correct':
        this.applyMasteryChange(entry, +6 * (eWeight / 100));
        break;
      case 'quiz_question_incorrect':
        this.applyMasteryChange(entry, -3 * (1 - eWeight / 100));
        break;
      case 'quiz_completed':
        // eWeight maps to score%: scale effect
        this.applyMasteryChange(entry, +4 * (eWeight / 100));
        break;
      case 'coding_lab_completed':
        this.applyMasteryChange(entry, +10 * (eWeight / 100));
        break;
      case 'coding_test_passed':
        this.applyMasteryChange(entry, +20 * (eWeight / 100));
        break;
      default:
        // ignore other events
        return entry;
    }

    // Update activity tracking
    entry.lastActivityDate = now();
    entry.lastUpdated = now();
    
    // Recalculate forgetting curve metrics
    const updated = forgettingCurveService.updateForgettingCurve(entry);
    this.store[userId][topicId] = updated;
    
    this.save();
    return updated;
  }

  updateBloomLevel(entry: KnowledgeStateEntry) {
    const score = clamp(Math.round(entry.masteryScore));
    for (const [threshold, level] of this.bloomThresholds) {
      if (score <= threshold) {
        entry.bloomLevel = level;
        return level;
      }
    }
    entry.bloomLevel = 'L6';
    return 'L6';
  }

  calculateConfidence(entry: KnowledgeStateEntry) {
    // confidence increases with revisionCount and mastery magnitude
    const base = 0.05;
    const revFactor = Math.log10(1 + entry.revisionCount);
    const masteryFactor = entry.masteryScore / 100;
    const conf = Math.min(0.99, base + 0.35 * revFactor + 0.6 * masteryFactor);
    entry.confidenceScore = Math.round(conf * 1000) / 1000;
    return entry.confidenceScore;
  }

  getTopicMastery(userId: string, topicId: string) {
    const entry = this.getKnowledgeState(userId, topicId);
    return entry ? entry.masteryScore : null;
  }

  saveKnowledgeState(userId: string) {
    // expose explicit save for convenience
    this.save();
  }

  /**
   * Update all topics' forgetting curve metrics for a user
   * Call this when loading profile or on periodic basis
   */
  updateAllForgettingCurves(userId: string) {
    if (!this.store[userId]) return;
    const updated = forgettingCurveService.getAllTopicsWithRetention(this.store[userId]);
    this.store[userId] = updated;
    this.save();
    return updated;
  }

  /**
   * Get all topics with retention metrics calculated
   */
  getAllWithRetention(userId: string) {
    if (!this.store[userId]) return {};
    this.updateAllForgettingCurves(userId);
    return this.store[userId];
  }

  private applyMasteryChange(entry: KnowledgeStateEntry, deltaRaw: number) {
    // deltaRaw is small relative; make smaller if confidence high
    const conf = entry.confidenceScore || 0.05;
    const modifier = 1 - conf * 0.6; // higher confidence reduces change
    const delta = deltaRaw * modifier;
    entry.masteryScore = clamp(Math.round((entry.masteryScore + delta) * 100) / 100, 0, 100);
    // revision count increments when practice-type events occur
    entry.revisionCount = (entry.revisionCount || 0) + 1;
    // recalc confidence and bloom
    this.calculateConfidence(entry);
    this.updateBloomLevel(entry as KnowledgeStateEntry);
    // NOTE: reviewRequired is now managed by forgetting curve decay, not mastery score
  }

  // Persistence
  private load() {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) this.store = JSON.parse(raw);
      }
    } catch (err) {
      console.error('knowledgeStateService load error', err);
      this.store = {};
    }
  }

  private save() {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.store));
      }
    } catch (err) {
      console.error('knowledgeStateService save error', err);
    }
  }

  // For testing/dev
  resetAll() {
    this.store = {};
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
}

const singleton = new KnowledgeStateService();
export default singleton;
