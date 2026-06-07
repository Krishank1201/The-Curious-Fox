import { LearnerStateVector, LearnerEvent, LsvDimension, LsvMetric, EvidenceMappingEntry } from '../types';

const STORAGE_STATE_KEY = 'cf_learner_states_v1';
const STORAGE_EVENTS_KEY = 'cf_learner_events_v1';

const DEFAULT_DIMENSIONS: LsvDimension[] = [
  'ConceptualUnderstanding',
  'PracticalApplication',
  'VisualAffinity',
  'SelfLearningAbility',
  'LearningPace',
  'Engagement',
  'MetacognitiveAccuracy',
  'Proactivity',
];

function now() {
  return Date.now();
}

function clamped(v: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

// Default evidence mapping (configurable)
const DEFAULT_EVIDENCE_MAPPING: EvidenceMappingEntry[] = [
  { eventType: 'quiz_question_correct', impacts: [{ dimension: 'ConceptualUnderstanding', weight: 0.8 }] },
  { eventType: 'quiz_question_incorrect', impacts: [{ dimension: 'ConceptualUnderstanding', weight: -0.6 }] },
  { eventType: 'quiz_completed', impacts: [{ dimension: 'Engagement', weight: 0.4 }, { dimension: 'LearningPace', weight: 0.2 }] },
  { eventType: 'coding_test_passed', impacts: [{ dimension: 'PracticalApplication', weight: 0.9 }, { dimension: 'SelfLearningAbility', weight: 0.3 }] },
  { eventType: 'coding_started', impacts: [{ dimension: 'Proactivity', weight: 0.4 }] },
  { eventType: 'coding_completed', impacts: [{ dimension: 'PracticalApplication', weight: 0.6 }, { dimension: 'Engagement', weight: 0.3 }] },
  { eventType: 'video_completed', impacts: [{ dimension: 'VisualAffinity', weight: 0.7 }, { dimension: 'Engagement', weight: 0.2 }] },
  { eventType: 'video_rewatched', impacts: [{ dimension: 'VisualAffinity', weight: 0.5 }] },
  { eventType: 'pdf_opened', impacts: [{ dimension: 'SelfLearningAbility', weight: 0.2 }] },
  { eventType: 'topic_revisited', impacts: [{ dimension: 'Engagement', weight: 0.5 }, { dimension: 'MetacognitiveAccuracy', weight: 0.2 }] },
  { eventType: 'accurate_self_prediction', impacts: [{ dimension: 'MetacognitiveAccuracy', weight: 0.9 }] },
  { eventType: 'optional_practice', impacts: [{ dimension: 'Proactivity', weight: 0.8 }] },
];

export class LearnerStateService {
  private states: Record<string, LearnerStateVector> = {};
  private events: LearnerEvent[] = [];
  private evidenceMap: Record<string, EvidenceMappingEntry> = {};

  constructor() {
    this.load();
    for (const e of DEFAULT_EVIDENCE_MAPPING) this.evidenceMap[e.eventType] = e;
  }

  // Initialize a learner state optionally with Silverman assessment data
  initLearner(userId: string, silvermanPrior?: Record<string, number>) {
    if (!this.states[userId]) {
      const dims: Record<LsvDimension, LsvMetric> = {} as any;
      const t = now();
      for (const d of DEFAULT_DIMENSIONS) {
        const start = silvermanPrior && silvermanPrior[d] !== undefined ? clamped(silvermanPrior[d]) : 50;
        const initConfidence = silvermanPrior && silvermanPrior[d] !== undefined ? 0.35 : 0.15; // prior gives modest confidence
        dims[d] = { value: start, confidence: clamp01(initConfidence), evidenceCount: silvermanPrior && silvermanPrior[d] !== undefined ? 1 : 0, lastUpdated: t };
      }
      this.states[userId] = { userId, dimensions: dims, initializedWithSilverman: !!silvermanPrior, createdAt: t, lastUpdated: t };
      this.save();
    }
    return this.states[userId];
  }

  getState(userId: string) {
    return this.states[userId] || null;
  }

  // Record a learner event and update LSV accordingly
  recordEvent(userId: string, event: LearnerEvent) {
    const t = event.timestamp || now();
    const e: LearnerEvent = { ...event, timestamp: t };
    this.events.push(e);
    this.saveEvents();

    if (!this.states[userId]) this.initLearner(userId);
    const state = this.states[userId];

    const mapping = this.evidenceMap[event.eventType];
    const evidenceWeight = event.evidenceWeight !== undefined ? clamped(event.evidenceWeight) : 50;

    if (mapping) {
      for (const impact of mapping.impacts) {
        this.applyEvidenceToDimension(state, impact.dimension, impact.weight, evidenceWeight);
      }
    }

    state.lastUpdated = now();
    this.save();
    return state;
  }

  // Apply evidence with confidence-driven update rules
  private applyEvidenceToDimension(state: LearnerStateVector, dimension: LsvDimension, weight: number, evidenceWeight: number) {
    const metric = state.dimensions[dimension];
    const current = metric.value; // 0-100
    const conf = metric.confidence; // 0-1

    // Map evidenceWeight (0-100) into a target direction: center 50 means neutral
    const centered = evidenceWeight - 50; // -50..50

    // Desired effect magnitude (signed) based on mapping weight
    const effect = weight * centered; // range approx -50..50

    // Compute a target value shift (signed)
    const rawTarget = current + effect; // naive target

    // alpha controls how fast value moves; more confident => slower updates
    const baseAlpha = 0.25; // base learning rate
    const alpha = baseAlpha * (1 - conf); // scale by (1 - confidence)

    const delta = (rawTarget - current) * alpha;
    const newValue = clamped(current + delta);

    // Update confidence: gains with evidence but diminishing returns
    const k = 8; // evidence count softening constant
    const prevCount = metric.evidenceCount || 0;
    const newCount = prevCount + 1;
    const confGain = 0.12; // base confidence increment factor
    const confDelta = (1 - conf) * (newCount / (newCount + k)) * confGain;
    const newConf = clamp01(conf + confDelta);

    // Slight confidence decay anchored by lastUpdated (not implemented per-event for perf; periodic job could decay)

    metric.value = Math.round(newValue * 100) / 100;
    metric.confidence = Math.round(newConf * 1000) / 1000;
    metric.evidenceCount = newCount;
    metric.lastUpdated = now();
  }

  // Allow configuration of evidence mapping
  setEvidenceMapping(entries: EvidenceMappingEntry[]) {
    this.evidenceMap = {};
    for (const e of entries) this.evidenceMap[e.eventType] = e;
    this.save();
  }

  // Persistence (localStorage)
  private load() {
    try {
      const hasLocal = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
      if (hasLocal) {
        const raw = localStorage.getItem(STORAGE_STATE_KEY);
        if (raw) this.states = JSON.parse(raw);
        const ev = localStorage.getItem(STORAGE_EVENTS_KEY);
        if (ev) this.events = JSON.parse(ev);
      }
    } catch (err) {
      console.error('learnerStateService load error', err);
      this.states = {};
      this.events = [];
    }
  }

  private save() {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(this.states));
      }
    } catch (err) {
      console.error('learnerStateService save error', err);
    }
  }

  private saveEvents() {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(this.events));
      }
    } catch (err) {
      console.error('learnerStateService save events error', err);
    }
  }

  // Expose raw events (read-only copy)
  getEvents() {
    return [...this.events];
  }

  // Reset local state (dev/testing)
  resetAll() {
    this.states = {} as any;
    this.events = [];
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_STATE_KEY);
      localStorage.removeItem(STORAGE_EVENTS_KEY);
    }
  }
}

const singleton = new LearnerStateService();
export default singleton;
