import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import StaticFlow from './StaticFlow';
import Results from './Results';
import { AssessmentResult } from '../../types';

interface AssessmentFlowProps {
  onComplete: (result: AssessmentResult) => void;
  isDarkMode: boolean;
}

const AssessmentFlow: React.FC<AssessmentFlowProps> = ({ onComplete, isDarkMode }) => {
  const navigate = useNavigate();
  const [path, setPath] = useState<'static' | 'results'>('static');
  const [result, setResult] = useState<AssessmentResult | null>(null);

  const handleComplete = (res: AssessmentResult) => {
    setResult(res);
    setPath('results');
    onComplete(res);
  };

  return (
    <div className="max-w-6xl mx-auto min-h-[calc(100vh-12rem)]">
      <AnimatePresence mode="wait">
        {path === 'static' && (
          <StaticFlow 
            key="static"
            onBack={() => navigate('/')} 
            onComplete={handleComplete} 
            isDarkMode={isDarkMode} 
          />
        )}

        {path === 'results' && result && (
          <Results 
            key="results"
            result={result} 
            isDarkMode={isDarkMode} 
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default AssessmentFlow;
