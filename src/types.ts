
export interface User {
  firstName: string;
  lastName: string;
  usn: string;
  email: string;
  isLoggedIn: boolean;
  assessmentResult?: AssessmentResult;
  totalPoints: number;
  pointsByTopic: Record<string, number>;
  pointHistory: PointEntry[];
  currentPrizeTier: PrizeTier;
  lastUpdated: number;
}

export interface PointEntry {
  id: string;
  activity: 'coding_learn' | 'coding_practice' | 'coding_test' | 'quiz' | 'topic_mastery' | 'material_download' | 'sandbox';
  points: number;
  topicId?: string;
  timestamp: number;
  description: string;
}

export type PrizeTier = 'None' | 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond';

export type Dimension = 'processing' | 'perception' | 'input' | 'understanding';

export interface AssessmentResult {
  id: string;
  type: 'static' | 'ai';
  scores: Record<Dimension, number>; // -5 to +5
  profileCode: string;               // e.g., "ASVS"
  profileLabel: string;
  profileDescription: string;
  recommendations: string[];
  contextInsights: string[];
  timestamp: number;
}

export type BloomLevel = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6';

export interface AdaptiveQuizQuestion {
  id: string;
  question_text: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  bloom_level: BloomLevel;
  learning_style_tags: string[]; // e.g. ["Visual", "Sequential"]
  difficulty?: 'Easy' | 'Medium' | 'Difficult';
}

export interface AdaptiveQuiz {
  quiz_id: string;
  topic: string;
  target_bloom: BloomLevel;
  questions: AdaptiveQuizQuestion[];
  dr_fox_intro: string;
}

export interface QuizAttempt {
  score: number;
  total: number;
  bloom_achieved: BloomLevel;
  timestamp: number;
  topic: string;
}

export interface Question {
  id: string;
  dimension: Dimension;
  text: string;
  options: {
    A: string;  // Pole 1 (Active/Sensing/Visual/Sequential)
    B: string;  // Pole 2 (Reflective/Intuitive/Verbal/Global)
    C: string;  // Neutral
  };
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}

export interface Subject {
  id: string;
  name: string;
  credits: number;
  icon: string;
  modules: Module[];
}

export interface Module {
  id: string;
  name: string;
  order: number;
  topics?: Topic[];
}

export interface VideoItem {
  id: string;
  level: 'Beginner' | 'Intermediate' | 'Expert';
  title: string;
  url: string;
  duration: string;
}

export interface Topic {
  id: string;
  name: string;
  overview: string;
  materials: StudyMaterial[];
  videoUrl: string;
  labVideoUrl: string;
  videos?: VideoItem[];
  quiz: QuizQuestion[];
  questionBank?: QuestionBank;
}

export interface QuestionBank {
  mcqs: QuizQuestion[];
  fillBlanks: Array<{ id: string; question: string; answer: string; difficulty?: 'Easy' | 'Medium' | 'Difficult' }>;
  matchFollowing: Array<{ id: string; term: string; definition: string; answer: string; difficulty?: 'Easy' | 'Medium' | 'Difficult' }>;
  trueFalse: Array<{ id: string; question: string; answer: boolean; explanation: string; difficulty?: 'Easy' | 'Medium' | 'Difficult' }>;
  shortAnswers: Array<{ id: string; question: string; answer: string; difficulty?: 'Easy' | 'Medium' | 'Difficult' }>;
  longAnswers: Array<{ id: string; question: string; answer: string; difficulty?: 'Easy' | 'Medium' | 'Difficult' }>;
  numerical: Array<{ id: string; question: string; solution: string; difficulty?: 'Easy' | 'Medium' | 'Difficult' }>;
  scenarios: Array<{ id: string; title: string; context: string; tasks: string[]; solution: string; difficulty?: 'Easy' | 'Medium' | 'Difficult' }>;
}

export interface StudyMaterial {
  id: string;
  title: string;
  type: 'pdf' | 'ppt' | 'doc';
  isDownloaded: boolean;
  url: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  solution: string;
  difficulty?: 'Easy' | 'Medium' | 'Difficult';
}

// Coding Lab Interfaces
export type LabMode = 'learn' | 'practice' | 'test';
export type PracticeType = 'dependent' | 'independent';

// Learner State Vector (LSV) types
export type LsvDimension =
  | 'ConceptualUnderstanding'
  | 'PracticalApplication'
  | 'VisualAffinity'
  | 'SelfLearningAbility'
  | 'LearningPace'
  | 'Engagement'
  | 'MetacognitiveAccuracy'
  | 'Proactivity';

export interface LsvMetric {
  value: number; // 0-100
  confidence: number; // 0-1
  evidenceCount: number;
  lastUpdated: number; // epoch ms
}

export interface LearnerStateVector {
  userId: string;
  dimensions: Record<LsvDimension, LsvMetric>;
  initializedWithSilverman?: boolean;
  createdAt: number;
  lastUpdated: number;
}

export interface LearnerEvent {
  eventType: string;
  timestamp: number;
  topicId?: string;
  evidenceWeight?: number; // 0-100 suggested magnitude
  metadata?: Record<string, any>;
}

export interface EvidenceMappingEntry {
  eventType: string;
  impacts: Array<{
    dimension: LsvDimension;
    weight: number; // -1.0 .. 1.0 multiplier
  }>;
}

// Knowledge State types
export interface KnowledgeStateEntry {
  topicId: string;
  masteryScore: number; // 0-100, initial learning level
  bloomLevel: BloomLevel; // L1-L6, learning stage
  confidenceScore: number; // 0-1, reliability of knowledge
  revisionCount: number; // total practice/revision attempts
  reviewRequired: boolean; // true if retention < 50%
  forgettingRisk: number; // 0-1, daily forgetting speed
  lastUpdated: number; // timestamp of last state change
  lastActivityDate: number; // timestamp of last quiz/practice/test
  retentionScore: number; // 0-100, current memory retention
  nextRevisionDate: number; // timestamp when review recommended
  revisionAttempts: number; // how many times reviewed/revisited
  decayFactor: number; // individual decay coefficient (λ)
  retentionBand?: 'Excellent' | 'Strong' | 'Stable' | 'At Risk' | 'Critical'; // visual band
  status?: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'MASTERED' | 'FAILED_VALIDATION';
  validationConfidence?: number; // 0-1
}

export interface KnowledgeStateMap {
  [topicId: string]: KnowledgeStateEntry;
}

export interface KnowledgeEvent {
  eventType: string;
  timestamp: number;
  topicId: string;
  evidenceWeight?: number; // 0-100
  metadata?: Record<string, any>;
}
