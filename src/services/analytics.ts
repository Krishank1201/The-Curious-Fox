import learnerStateService from './learnerStateService';
import knowledgeStateService from './knowledgeStateService';
import { LearnerEvent } from '../types';

function getCurrentUserId() {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('curious_fox_user') : null;
    if (!raw) return 'anonymous';
    const u = JSON.parse(raw);
    return u?.usn || u?.email || 'anonymous';
  } catch (err) {
    return 'anonymous';
  }
}

export function trackEvent(event: LearnerEvent, userId?: string) {
  const uid = userId || getCurrentUserId();
  try {
    learnerStateService.recordEvent(uid, event);
  } catch (err) {
    console.error('trackEvent(LearnerState) error', err);
  }

  // Forward to Knowledge State Service only for allowed events
  try {
    const allowed = [
      'quiz_question_correct',
      'quiz_question_incorrect',
      'quiz_completed',
      'coding_lab_completed',
      'coding_test_passed',
    ];
    if (allowed.includes(event.eventType) && event.topicId) {
      knowledgeStateService.updateKnowledgeState(uid, { eventType: event.eventType, timestamp: event.timestamp || Date.now(), topicId: event.topicId, evidenceWeight: event.evidenceWeight, metadata: event.metadata });
    }
  } catch (err) {
    console.error('trackEvent(KnowledgeState) error', err);
  }
}

export default { trackEvent };
