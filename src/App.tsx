import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { User, AssessmentResult } from './types';
import Navbar from './components/Navbar';
import AuthForm from './components/AuthForm';
import Home from './components/Home';
import SubjectView from './components/SubjectView';
import ModuleView from './components/ModuleView';
import TopicDetail from './components/TopicDetail';
import QuizPlatform from './components/QuizPlatform';
import DailyRun from './components/DailyRun/DailyRun';
import FoxDens from './components/FoxDens/FoxDens';
import FoxPods from './components/FoxPods/FoxPods';
import RewardsPage from './components/RewardsPage';
import AssessmentFlow from './components/Assessment/AssessmentFlow';
import LearnerProfile from './components/LearnerProfile';
import UnifiedDashboard from './layouts/UnifiedDashboard';
import { AnimatePresence } from 'framer-motion';
import { initializeUserPoints, getStoredUser } from './services/pointsManager';
import learnerStateService from './services/learnerStateService';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Initialize Auth from local storage
  useEffect(() => {
    const savedUser = getStoredUser();
    if (savedUser) {
      const userWithPoints = initializeUserPoints(savedUser);
      setUser(userWithPoints);
      // Initialize LSV for existing user (use assessment as prior if present)
      try {
        const prior: Record<string, number> | undefined = userWithPoints.assessmentResult ? (() => {
          const scores = userWithPoints.assessmentResult!.scores || {};
          const map = (k: string) => (scores[k as any] ?? 0);
          // map -5..5 to 0..100
          const scale = (v: number) => Math.round(((v + 5) / 10) * 100);
          return {
            ConceptualUnderstanding: scale(map('understanding')),
            PracticalApplication: scale(map('processing')),
            VisualAffinity: scale(map('perception')),
            SelfLearningAbility: 50,
            LearningPace: scale(map('processing')),
            Engagement: 50,
            MetacognitiveAccuracy: 50,
            Proactivity: 50,
          } as Record<string, number>;
        })() : undefined;
        learnerStateService.initLearner(userWithPoints.usn || userWithPoints.email, prior);
      } catch (e) {
        console.error('LSV init error', e);
      }
    }
  }, []);

  const handleLogin = (userData: User) => {
    const userWithPoints = initializeUserPoints(userData);
    setUser(userWithPoints);
    localStorage.setItem('curious_fox_user', JSON.stringify(userWithPoints));
    try { learnerStateService.initLearner(userWithPoints.usn || userWithPoints.email); } catch (e) { }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('curious_fox_user');
    localStorage.removeItem('curious_fox_token');
  };

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  const handleAssessmentComplete = (result: AssessmentResult) => {
    if (user) {
      const updatedUser = { ...user, assessmentResult: result };
      setUser(updatedUser);
      localStorage.setItem('curious_fox_user', JSON.stringify(updatedUser));
      try {
        // Re-init learner with assessment as prior (one-time)
        const scores = result.scores || {};
        const scale = (v: number) => Math.round(((v + 5) / 10) * 100);
        const prior = {
          ConceptualUnderstanding: scale(scores['understanding'] ?? 0),
          PracticalApplication: scale(scores['processing'] ?? 0),
          VisualAffinity: scale(scores['perception'] ?? 0),
          SelfLearningAbility: 50,
          LearningPace: scale(scores['processing'] ?? 0),
          Engagement: 50,
          MetacognitiveAccuracy: 50,
          Proactivity: 50,
        } as Record<string, number>;
        learnerStateService.initLearner(updatedUser.usn || updatedUser.email, prior);
      } catch (e) { console.error('LSV init on assessment error', e); }
    }
  };

  return (
    <Router>
      <UnifiedDashboard 
        user={user} 
        onLogout={handleLogout} 
        isDarkMode={isDarkMode} 
        toggleTheme={toggleTheme}
      >
        <AnimatePresence mode="wait">
          <Routes>
            <Route
              path="/auth"
              element={user ? <Navigate to="/" /> : <AuthForm onAuthSuccess={handleLogin} isDarkMode={isDarkMode} />}
            />
            <Route
              path="/"
              element={user ? <Home isDarkMode={isDarkMode} user={user} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/assessment"
              element={user ? <AssessmentFlow onComplete={handleAssessmentComplete} isDarkMode={isDarkMode} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/subject/:subjectId"
              element={user ? <SubjectView isDarkMode={isDarkMode} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/subject/:subjectId/module/:moduleId"
              element={user ? <ModuleView isDarkMode={isDarkMode} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/topic/:topicId"
              element={user ? <TopicDetail isDarkMode={isDarkMode} user={user} onUserUpdate={setUser} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/quiz"
              element={user ? <QuizPlatform isDarkMode={isDarkMode} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/daily-run"
              element={user ? <DailyRun isDarkMode={isDarkMode} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/dens"
              element={user ? <FoxDens isDarkMode={isDarkMode} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/pods"
              element={user ? <FoxPods isDarkMode={isDarkMode} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/rewards"
              element={user ? <RewardsPage user={user} isDarkMode={isDarkMode} /> : <Navigate to="/auth" />}
            />
            <Route
              path="/profile"
              element={user ? <LearnerProfile userId={user.usn || user.email} isDarkMode={isDarkMode} /> : <Navigate to="/auth" />}
            />
          </Routes>
        </AnimatePresence>
      </UnifiedDashboard>
    </Router>
  );
};

export default App;