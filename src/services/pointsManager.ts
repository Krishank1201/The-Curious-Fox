import { User, PointEntry, PrizeTier } from '../types';
import { PRIZE_TIERS, POINTS_VALUES } from '../constants';

const STORAGE_KEY = 'curious_fox_user';

/**
 * Get current user from localStorage
 */
export function getStoredUser(): User | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.error('Error reading user from storage:', error);
    return null;
  }
}

/**
 * Save user to localStorage
 */
export function saveUser(user: User): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } catch (error) {
    console.error('Error saving user to storage:', error);
  }
}

/**
 * Determine prize tier based on total points
 */
export function calculatePrizeTier(totalPoints: number): PrizeTier {
  const tier = PRIZE_TIERS.find(t => totalPoints >= t.minPoints && totalPoints <= t.maxPoints);
  return tier?.tier as PrizeTier || 'None';
}

/**
 * Get prize tier details
 */
export function getPrizeTierDetails(tier: PrizeTier) {
  return PRIZE_TIERS.find(t => t.tier === tier);
}

/**
 * Get next prize tier milestone
 */
export function getNextPrizeMilestone(currentPoints: number) {
  const nextTier = PRIZE_TIERS.find(t => currentPoints < t.minPoints);
  if (!nextTier) return null;
  return {
    tier: nextTier.tier,
    pointsNeeded: nextTier.minPoints - currentPoints,
    minPoints: nextTier.minPoints
  };
}

/**
 * Add points to user account
 */
export function addPoints(
  user: User,
  activity: PointEntry['activity'],
  points: number,
  topicId?: string,
  description?: string
): { user: User; pointsAdded: PointEntry } {
  
  // Create point entry
  const pointEntry: PointEntry = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    activity,
    points,
    topicId,
    timestamp: Date.now(),
    description: description || getDefaultDescription(activity, points, topicId)
  };

  // Update user
  const updatedUser = { ...user };
  updatedUser.totalPoints += points;
  updatedUser.pointHistory.push(pointEntry);
  
  // Update topic points
  if (topicId) {
    updatedUser.pointsByTopic[topicId] = (updatedUser.pointsByTopic[topicId] || 0) + points;
  }

  // Update prize tier
  updatedUser.currentPrizeTier = calculatePrizeTier(updatedUser.totalPoints);
  updatedUser.lastUpdated = Date.now();

  // Save to storage
  saveUser(updatedUser);

  return { user: updatedUser, pointsAdded: pointEntry };
}

/**
 * Get default description for point activity
 */
function getDefaultDescription(activity: PointEntry['activity'], points: number, topicId?: string): string {
  const topicName = topicId ? ` in ${topicId}` : '';
  
  switch (activity) {
    case 'coding_learn':
      return `Completed a learning step${topicName}`;
    case 'coding_practice':
      return `Completed a practice${topicName}`;
    case 'coding_test':
      return `Passed a test${topicName}`;
    case 'quiz':
      return `Completed a quiz${topicName}`;
    case 'topic_mastery':
      return `Achieved mastery${topicName}`;
    case 'material_download':
      return `Downloaded study material${topicName}`;
    case 'sandbox':
      return `Ran algorithm in sandbox${topicName}`;
    default:
      return `Earned ${points} points`;
  }
}

/**
 * Initialize user with default points
 */
export function initializeUserPoints(user: User): User {
  if (!user.totalPoints && user.totalPoints !== 0) {
    const initializedUser: User = {
      ...user,
      totalPoints: 0,
      pointsByTopic: {},
      pointHistory: [],
      currentPrizeTier: 'None',
      lastUpdated: Date.now()
    };
    return initializedUser;
  }
  return user;
}

/**
 * Reset all points (admin only)
 */
export function resetUserPoints(user: User): User {
  const updatedUser: User = {
    ...user,
    totalPoints: 0,
    pointsByTopic: {},
    pointHistory: [],
    currentPrizeTier: 'None',
    lastUpdated: Date.now()
  };
  saveUser(updatedUser);
  return updatedUser;
}

/**
 * Get points summary for a user
 */
export function getPointsSummary(user: User) {
  const topicsSorted = Object.entries(user.pointsByTopic).sort(([, a], [, b]) => b - a);
  const recentPoints = user.pointHistory.slice(-5).reverse();
  
  return {
    totalPoints: user.totalPoints,
    currentTier: user.currentPrizeTier,
    nextMilestone: getNextPrizeMilestone(user.totalPoints),
    topPoints: topicsSorted.slice(0, 3),
    recentActivity: recentPoints
  };
}
