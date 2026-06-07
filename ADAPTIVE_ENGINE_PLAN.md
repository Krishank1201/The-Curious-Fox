# Adaptive Recommendation Engine - Implementation Plan

## 1. ARCHITECTURE AUDIT

### Current System Overview

#### A. Learner State Engine (LSV)
**File**: `src/services/learnerStateService.ts`
- **Purpose**: Tracks 8 dimensions of learning style
- **Dimensions**: ConceptualUnderstanding, PracticalApplication, VisualAffinity, SelfLearningAbility, LearningPace, Engagement, MetacognitiveAccuracy, Proactivity
- **Data Structure**: LearnerStateVector (0-100 scores per dimension)
- **Access**: Singleton pattern, localStorage persistence
- **Key Methods**: 
  - `getState(userId)`: Get LSV for user
  - `recordEvent(event)`: Process learning events
  - `updateDimension()`: Adjust scores based on evidence

#### B. Knowledge State Engine (KSE)
**File**: `src/services/knowledgeStateService.ts`
- **Purpose**: Tracks what student knows about each topic
- **Fields Per Topic**:
  - masteryScore (0-100): Demonstrated learning level
  - bloomLevel (L1-L6): Cognitive complexity achieved
  - confidenceScore (0-100): Reliability of knowledge
  - retentionScore (0-100): Current memory retention
  - reviewRequired (boolean): Attention needed (retention < 50%)
  - forgettingRisk (0-1): Daily decay speed
  - revisionAttempts: Number of practice cycles
  - validationConfidence (0-1): Mastery validator confidence
- **Access**: userid-keyed storage, localStorage persistence
- **Key Methods**:
  - `getKnowledgeStates(userId)`: Get all topic states
  - `updateKnowledgeState()`: Update topic mastery

#### C. Mastery Validator
**File**: `src/services/masteryValidator.ts`
- **Purpose**: Determines if student has achieved mastery
- **Validation Logic**: 
  - Quiz score threshold by Bloom level
  - Considers quiz performance, knowledge state, coding labs, attempts
  - Returns: passed (boolean), masteryScore, bloomLevel, validationConfidence
- **Thresholds**:
  - L1: 60%, L2: 65%, L3: 70%, L4: 75%, L5: 80%, L6: 85%
- **Key Methods**:
  - `validateMastery(userId, topicId, quizScore)`: Check mastery
  - `gatherEvidence(userId, topicId)`: Aggregate evidence

#### D. Forgetting Curve + Review Recommendation
**Files**: 
- `src/services/forgettingCurveService.ts`
- `src/services/reviewRecommendationService.ts`
- **Purpose**: Decay tracking, revision queue generation
- **Key Metrics**:
  - Decay coefficient (λ = 0.05 base, modified by confidence/revision/bloom)
  - Retention bands: Excellent (90-100%), Strong (75-89%), Stable (60-74%), At Risk (40-59%), Critical (0-39%)
  - Review priority score: 0.5×forgetting + 0.2×importance + 0.2×vulnerability + 0.1×urgency
- **Key Methods**:
  - `calculateRetention()`: Ebbinghaus formula
  - `calculateReviewPriority()`: Priority ranking
  - `getTopicsNeedingReview()`: Filter retention < 50%

#### E. Evidence-Based Points Engine
**File**: `src/services/pointsManager.ts`
- **Purpose**: Award points based on activities
- **Activity Types**: coding_learn, coding_practice, coding_test, quiz, topic_mastery, material_download, sandbox
- **Access**: User object, localStorage-backed
- **Key Methods**:
  - `addPoints(user, activity, points, topicId, description)`: Award points

### Data Flow Architecture

```
User Learning Activity
        ↓
Analytics/trackEvent
        ↓
       ├→ LearnerStateService (update LSV dimensions)
       ├→ KnowledgeStateService (update mastery/retention)
       ├→ MasteryValidator (check mastery thresholds)
       ├→ ForgettingCurveService (update decay metrics)
       ├→ ReviewRecommendationService (prioritize reviews)
       └→ PointsManager (award points)
        ↓
[Available for Recommendations]
```

### Integration Points for Recommendations

1. **LSV Data** → Learning preference matching
2. **KSE Data** → Knowledge gap identification
3. **Mastery Validator** → Topic readiness assessment
4. **Review Queue** → Revision prioritization
5. **Points History** → Engagement tracking
6. **Assessment Result** → Profile-based personalization

---

## 2. ADAPTIVE RECOMMENDATION ENGINE SPECIFICATION

### Service Structure

```typescript
adaptiveRecommendationEngine.ts
├── Configuration (weights, thresholds)
├── Core Recommendation Methods:
│   ├── recommendNextTopic(userId)
│   ├── recommendRevision(userId)
│   ├── recommendQuiz(userId)
│   ├── recommendCodingLab(userId)
│   ├── recommendResources(userId)
│   ├── recommendLearningSession(userId, durationMinutes?)
│   └── getPersonalizedRecommendations(userId)
├── Scoring Engines:
│   ├── scoreKnowledgeGap()
│   ├── scoreForgettingRisk()
│   ├── scoreLearningPreferenceMatch()
│   ├── scoreBloomReadiness()
│   └── scoreEngagementOpportunity()
└── Helper Methods:
    ├── calculateRecommendationScore()
    ├── filterByLearningPreference()
    └── rankByPriority()
```

### Recommendation Score Formula

```
RecommendationScore = (
  0.30 × KnowledgeGapScore +
  0.25 × ForgettingRiskScore +
  0.20 × LearningPreferenceMatchScore +
  0.15 × BloomReadinessScore +
  0.10 × EngagementOpportunityScore
)

Range: 0-100
Weights: Configurable via RecommendationConfig
```

### Output Types

```typescript
interface TopicRecommendation {
  topicId: string;
  topicName: string;
  recommendationScore: number;
  reason: string;
  suggestedBloomLevel: BloomLevel;
  estimatedDifficulty: 'Easy' | 'Medium' | 'Hard';
  preferredResourceType: 'video' | 'pdf' | 'coding_lab' | 'quiz' | 'practice';
  timeEstimate: number; // minutes
}

interface RevisionRecommendation {
  topicId: string;
  topicName: string;
  currentRetention: number;
  priorityLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  daysOverdue: number;
  suggestedAction: 'quick_review' | 'practice' | 'lab_reinforcement';
  timeEstimate: number;
}

interface QuizRecommendation {
  topicId: string;
  targetBloomLevel: BloomLevel;
  difficulty: 'Easy' | 'Medium' | 'Difficult';
  numberOfQuestions: number;
  timeLimit: number;
  reason: string;
}

interface CodingLabRecommendation {
  labType: 'implementation' | 'debugging' | 'optimization' | 'project';
  topics: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  timeEstimate: number;
  reason: string;
}

interface ResourceRecommendation {
  type: 'video' | 'pdf' | 'interactive' | 'exercise';
  title: string;
  url: string;
  duration?: number;
  bloomLevel: BloomLevel;
  reason: string;
}

interface LearningSessionRecommendation {
  sessionId: string;
  duration: number; // minutes
  activities: Array<{
    type: 'revision' | 'new_learning' | 'quiz' | 'coding' | 'practice';
    topicId: string;
    duration: number;
  }>;
  expectedOutcomes: {
    masteryGain: number;
    retentionGain: number;
    pointsEligible: number;
  };
  rationale: string;
}

interface PersonalizedRecommendations {
  nextTopic?: TopicRecommendation;
  revisionTopic?: RevisionRecommendation;
  suggestedQuiz?: QuizRecommendation;
  suggestedCodingLab?: CodingLabRecommendation;
  resourceSuggestions: ResourceRecommendation[];
  recommendedSession?: LearningSessionRecommendation;
}
```

---

## 3. SCORING ENGINES DETAIL

### A. Knowledge Gap Scoring (0.30 weight)

```
KnowledgeGapScore = (
  0.50 × (100 - masteryScore) +           // Mastery gap
  0.30 × (bloomLevel_target - bloomLevel) +  // Bloom progression gap
  0.20 × topicBlockingScore              // Dependency blocking
)
```

**Prioritization**:
- Low mastery (masteryScore < 50): HIGH gap
- Medium mastery (50-75): MEDIUM gap
- High mastery (> 75): LOW gap
- BUT: Blocking topics get boosted regardless

### B. Forgetting Risk Scoring (0.25 weight)

```
ForgettingRiskScore = (
  0.50 × forgettingRisk +                 // Decay speed
  0.30 × (100 - retentionScore) +         // Current loss
  0.20 × daysOverdue                      // Review overdue
)
```

**Thresholds**:
- Critical band (retention < 40%): Score 80-100
- At Risk (40-59%): Score 60-79
- Stable (60-74%): Score 40-59
- Strong (75-89%): Score 20-39
- Excellent (90-100%): Score 0-19

### C. Learning Preference Match (0.20 weight)

**LSV Dimension Mapping**:
- High VisualAffinity (> 70) → Video/diagram content +30
- High PracticalApplication (> 70) → Labs/simulations +25
- High SelfLearningAbility (> 70) → Independent exercises +20
- High ConceptualUnderstanding (> 70) → Theory-heavy +25
- Low Engagement (< 40) → Shorter sessions +15
- Low LearningPace (< 40) → More scaffolding +20

**Score Calculation**:
```
PreferenceScore = sum of matched recommendations
Range: 0-100
```

### D. Bloom Readiness (0.15 weight)

**Logic**:
- Current level: L2
- Recommend: L2-L3 (current or one level up)
- Avoid: L4+ if not ready
- Accelerate: L3+ if showing mastery + engagement

**Score**:
```
BloomReadinessScore = (
  IF masteryScore > 80 AND retentionScore > 75 AND engagement > 60: 
    +20 (ready for next level)
  ELSE IF bloomLevel >= targetBloomLevel - 1:
    +60 (ready for same level)
  ELSE:
    +30 (need prerequisite)
)
```

### E. Engagement Opportunity (0.10 weight)

**Factors**:
- Days since last learning activity
- Streak (consecutive days learning)
- Session pattern (morning/afternoon/evening)
- Recent point gains

**Score**:
```
EngagementScore = (
  0.40 × daysSinceActivity +              // Overdue engagement
  0.30 × streakBonus +                    // Momentum building
  0.30 × sessionOptimization              // Timing preference
)
```

---

## 4. LEARNING SESSION PLANNER

### Session Generation Logic

```typescript
recommendLearningSession(userId, durationMinutes = 30) {
  // 1. Get user's current state
  const lsv = learnerStateService.getState(userId);
  const kse = knowledgeStateService.getKnowledgeStates(userId);
  
  // 2. Identify needs
  const atRiskTopics = reviewRecommendationService.getTopicsNeedingReview(kse);
  const learningGaps = identifyKnowledgeGaps(kse);
  
  // 3. Allocate time by priority
  const timeAllocation = allocateSessionTime(
    durationMinutes,
    lsv,
    atRiskTopics,
    learningGaps
  );
  
  // 4. Build activity sequence
  const activities = buildActivitySequence(
    timeAllocation,
    lsv,
    preferences
  );
  
  // 5. Calculate expected outcomes
  const outcomes = predictSessionOutcomes(activities, kse);
  
  return LearningSessionRecommendation;
}
```

### Time Allocation Strategy (30-min session example)

| Scenario | Revision | New Learning | Quiz | Coding | Rest |
|----------|----------|--------------|------|--------|------|
| **High Risk** | 15m | 10m | 5m | - | - |
| **Balanced** | 5m | 15m | 5m | 5m | - |
| **New Topics** | - | 20m | 5m | 5m | - |
| **Deep Dive** | - | 15m | - | 15m | - |

---

## 5. INTEGRATION POINTS

### A. Update Profile Page Components
- Add "Personalized Recommendations" section
- Show Next Topic, Revision Topic, Session Recommendation

### B. Update Roadmap Generation
- Replace static ordering with adaptiveRecommendationEngine
- Use recommendNextTopic() for sequencing
- Filter by user preferences

### C. Add Recommendation Cards/Panels
- TopicDetail: "Recommended Next Steps"
- LearnerProfile: "Your Personalized Learning Path"
- Dashboard: "Quick Actions" based on recommendations

### D. Track Recommendation Acceptance
- When user acts on recommendation: log in analytics
- Calculate recommendation accuracy over time
- Improve weights based on user behavior

---

## 6. FILES TO CREATE/MODIFY

### Create (1 new):
1. **src/services/adaptiveRecommendationEngine.ts** (500+ lines)
   - Main service with all recommendation methods
   - Scoring engines
   - Session planner
   - Singleton export

### Create (1 test):
2. **src/services/adaptiveRecommendationEngine.test.ts** (400+ lines)
   - Scoring engine tests
   - Recommendation prioritization tests
   - Session planning tests
   - Edge case handling

### Modify (4 existing):
1. **src/components/LearnerProfile.tsx**
   - Import adaptiveRecommendationEngine
   - Add "Personalized Recommendations" section

2. **src/services/roadmapEngine.ts**
   - Add adaptive selection logic to generateRoadmap()
   - Use adaptiveRecommendationEngine.recommendNextTopic()

3. **src/components/TopicDetail.tsx** (already updated for revisions)
   - Add "Recommended Next Steps" panel

4. **src/components/QuizPlatform.tsx**
   - Fix data structure errors
   - Improve trackEvent calls

---

## 7. ERROR FIXES - QuizPlatform.tsx

### Current Errors:

1. **Line 11**: `AIML_MODULE_4_TOPICS.flatMap(t => t.quiz)`
   - Issue: t.quiz might be empty array or undefined
   - Fix: Handle empty quiz arrays, use questionBank if available

2. **Line 47**: `question.correctAnswer` used as index check
   - Should verify this is actually a number

3. **Lines 22-27**: trackEvent structure outdated
   - Should include proper event metadata

### Fixes Required:
- Validate quiz data before rendering
- Add fallback to questionBank.mcqs if t.quiz empty
- Improve error handling
- Fix trackEvent metadata structure

---

## 8. TEST COVERAGE PLAN

### Test Categories (30+ tests):

**A. Scoring Engines (10 tests)**
- Knowledge gap calculation with different mastery levels
- Forgetting risk scoring across retention bands
- Learning preference matching with different LSV profiles
- Bloom level readiness assessment
- Engagement opportunity scoring

**B. Recommendation Prioritization (8 tests)**
- Top topic recommendation ranking
- Revision topic prioritization
- Topic blocking dependency detection
- Profile-based filtering

**C. Session Planning (7 tests)**
- Session generation with different durations
- Time allocation across activity types
- Expected outcome prediction
- Activity sequencing by difficulty

**D. Edge Cases (5 tests)**
- New user with no knowledge state
- User with all topics mastered
- User with high forgetting risk on all topics
- Low engagement users
- Visual vs. practical learners

---

## 9. IMPLEMENTATION SEQUENCE

1. ✅ Fix QuizPlatform.tsx errors
2. ⏳ Create adaptiveRecommendationEngine.ts
3. ⏳ Create comprehensive tests
4. ⏳ Update LearnerProfile.tsx with recommendations
5. ⏳ Update roadmapEngine.ts with adaptive logic
6. ⏳ Add recommendation tracking to analytics
7. ⏳ Validate against all integration points

---

## 10. SUCCESS CRITERIA

✓ Engine generates recommendations for every user state  
✓ Recommendations adapt to LSV profile  
✓ Forgetting risk properly prioritized  
✓ Session planner creates realistic learning paths  
✓ All existing systems remain unchanged  
✓ Test coverage > 90%  
✓ Scoring formulas are configurable  
✓ Performance: recommendation generation < 100ms  
