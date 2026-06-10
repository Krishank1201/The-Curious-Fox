
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenAI } from '@google/genai';
import { AIML_MODULE_4_TOPICS } from '../constants';
import { runKMeans, runApriori, runPCA, KMeansResult, AprioriResult, PCAResult } from '../services/api';
import { User, AdaptiveQuiz } from '../types';
import KMeansVisualization from './KMeansVisualization';
import AprioriVisualization from './AprioriVisualization';
import PCAVisualization from './PCAVisualization';
import ParameterPanel from './ParameterPanel';
import CodingLab from './CodingLab';
import TopicChatbot from './TopicChatbot';
import FoxRoadmap from './Roadmap/FoxRoadmap';
import { DatasetUploadPanel } from './DatasetUploadPanel';
import AdaptiveQuizView from './Quiz/AdaptiveQuizView';
import { generateRoadmap, Roadmap, injectRevisionTopics } from '../services/roadmapEngine';
import { generateAdaptiveQuiz } from '../services/quizEngine';
import * as Icons from 'lucide-react';
import { trackEvent } from '../services/analytics';
import knowledgeStateService from '../services/knowledgeStateService';
import reviewRecommendationService from '../services/reviewRecommendationService';
import learnerStateService from '../services/learnerStateService';
import masteryValidator from '../services/masteryValidator';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { addPoints } from '../services/pointsManager';

interface TopicDetailProps {
  isDarkMode: boolean;
  user?: User;
  onUserUpdate?: (user: User) => void;
}

interface RunLog {
  id: number;
  dataset: string;
  k?: number;
  support?: number;
  confidence?: number;
  metric: number;
  time: string;
}

const TopicDetail: React.FC<TopicDetailProps> = ({ isDarkMode, user, onUserUpdate }) => {
  const { topicId } = useParams<{ topicId: string }>();
  const navigate = useNavigate();
  const topic = AIML_MODULE_4_TOPICS.find(t => t.id === topicId);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'materials' | 'video' | 'lab' | 'questions' | 'adaptive-quiz'>('overview');
  const [labSubTab, setLabSubTab] = useState<'visual' | 'coding'>('visual');
  const [activeQuestionSection, setActiveQuestionSection] = useState<string>('mcqs');
  const [downloadedIds, setDownloadedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeCodingAlgo, setActiveCodingAlgo] = useState<'kmeans' | 'apriori' | 'pca' | null>(null);
  const [activeRoadmap, setActiveRoadmap] = useState<Roadmap | null>(null);
  const [activeAdaptiveQuiz, setActiveAdaptiveQuiz] = useState<AdaptiveQuiz | null>(null);
  const [masteryPoints, setMasteryPoints] = useState(0);

  // Question Bank States
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Difficult'>('All');
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<string, boolean>>({});
  const [fbAnswers, setFbAnswers] = useState<Record<string, string>>({});
  const [fbChecked, setFbChecked] = useState<Record<string, boolean>>({});
  const [writtenAnswers, setWrittenAnswers] = useState<Record<string, string>>({});
  const [writtenChecked, setWrittenChecked] = useState<Record<string, boolean>>({});

  // Matching Game States
  const [shuffledTerms, setShuffledTerms] = useState<Array<{ id: string; term: string }>>([]);
  const [shuffledDefs, setShuffledDefs] = useState<Array<{ id: string; definition: string; term: string }>>([]);
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({}); // term -> definition
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);
  const [selectedDef, setSelectedDef] = useState<string | null>(null);
  const [incorrectPairs, setIncorrectPairs] = useState<Set<string>>(new Set());

  // Reset states when topicId changes
  useEffect(() => {
    setMcqAnswers({});
    setTfAnswers({});
    setFbAnswers({});
    setFbChecked({});
    setWrittenAnswers({});
    setWrittenChecked({});
    setSelectedDifficulty('All');
    setMatchedPairs({});
    setSelectedTerm(null);
    setSelectedDef(null);
    setIncorrectPairs(new Set());
    setCustomKMeansData(null);
    setCustomPCAData(null);
    setCustomAprioriData(null);
    setPcaDataset('synthetic');
  }, [topicId]);

  // Handle Matching Game Shuffling
  useEffect(() => {
    if (activeTab === 'questions' && activeQuestionSection === 'matchFollowing' && topic?.questionBank?.matchFollowing) {
      const list = topic.questionBank.matchFollowing.filter((item: any) => {
        if (selectedDifficulty === 'All') return true;
        return item.difficulty === selectedDifficulty;
      });
      const terms = list.map(item => ({ id: item.id, term: item.term }));
      const defs = list.map(item => ({ id: item.id, definition: item.definition, term: item.term }));
      
      const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);
      setShuffledTerms(shuffle(terms));
      setShuffledDefs(shuffle(defs));
      setMatchedPairs({});
      setSelectedTerm(null);
      setSelectedDef(null);
      setIncorrectPairs(new Set());
    }
  }, [activeQuestionSection, activeTab, selectedDifficulty, topicId, topic]);

  const handleTermClick = (term: string) => {
    if (matchedPairs[term]) return;
    setSelectedTerm(selectedTerm === term ? null : term);
  };

  const handleDefClick = (defObj: { term: string; definition: string }) => {
    if (!selectedTerm) return;
    const isAlreadyMatched = Object.values(matchedPairs).includes(defObj.definition);
    if (isAlreadyMatched) return;

    if (selectedTerm === defObj.term) {
      setMatchedPairs(prev => ({ ...prev, [selectedTerm]: defObj.definition }));
      setSelectedTerm(null);
      setSelectedDef(null);
    } else {
      const pairKey = `${selectedTerm}|||${defObj.definition}`;
      setIncorrectPairs(prev => {
        const next = new Set(prev);
        next.add(pairKey);
        return next;
      });
      setSelectedTerm(null);
      setSelectedDef(null);
      setTimeout(() => {
        setIncorrectPairs(prev => {
          const next = new Set(prev);
          next.delete(pairKey);
          return next;
        });
      }, 1000);
    }
  };

  // Lab States
  const [kmeansParams, setKmeansParams] = useState({ dataset: 'blobs', k: 3, maxiter: 100 });
  const [kmeansResults, setKmeansResults] = useState<KMeansResult | null>(null);
  const [aprioriParams, setAprioriParams] = useState({ dataset: 'grocery', support: 0.1, confidence: 0.6 });
  const [aprioriResults, setAprioriResults] = useState<AprioriResult | null>(null);
  const [pcaResults, setPcaResults] = useState<PCAResult | null>(null);
  
  const [customKMeansData, setCustomKMeansData] = useState<number[][] | null>(null);
  const [customPCAData, setCustomPCAData] = useState<number[][] | null>(null);
  const [customAprioriData, setCustomAprioriData] = useState<string[][] | null>(null);
  const [pcaDataset, setPcaDataset] = useState<'synthetic' | 'custom'>('synthetic');

  const [isLoading, setIsLoading] = useState(false);
  const [drFoxAnalysis, setDrFoxAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [runHistory, setRunHistory] = useState<RunLog[]>([]);

  if (!topic) return <div className="p-20 text-center font-black text-orange-500">Topic not found</div>;

  const handleStartRoadmap = () => {
    const savedUser = localStorage.getItem('curious_fox_user');
    const user = savedUser ? JSON.parse(savedUser) : null;
    if (user?.assessmentResult) {
      const savedRoadmap = localStorage.getItem(`curious_fox_roadmap_${topic.id}`);
      if (savedRoadmap) {
        setActiveRoadmap(JSON.parse(savedRoadmap));
      } else {
        let roadmap = generateRoadmap(topic.id as any, user.assessmentResult);
        
        // Inject revision topics if user has topics needing review
        const userId = user.id || 'default_user';
        const knowledgeStates = knowledgeStateService.getKnowledgeState(userId) as Record<string, import('../types').KnowledgeStateEntry>;
        const reviewEntries = reviewRecommendationService.getTopicsNeedingReview(knowledgeStates ?? {});
        const topicsNeedingReview = reviewEntries.map(e => e.topicId);
        
        if (topicsNeedingReview.length > 0) {
          roadmap = injectRevisionTopics(roadmap, topicsNeedingReview);
        }
        
        setActiveRoadmap(roadmap);
        localStorage.setItem(`curious_fox_roadmap_${topic.id}`, JSON.stringify(roadmap));
      }
    } else {
      alert("Dr. Fox: I need your learning profile first! Head back to the dashboard to complete the assessment.");
      navigate('/assessment');
    }
  };

  const handleStartAdaptiveQuiz = () => {
    const savedUser = localStorage.getItem('curious_fox_user');
    const user = savedUser ? JSON.parse(savedUser) : null;
    if (user?.assessmentResult) {
      const quiz = generateAdaptiveQuiz(topic.id, user.assessmentResult, 'L3');
      setActiveAdaptiveQuiz(quiz);
    } else {
      alert("Dr. Fox: I need your learning profile first!");
      navigate('/assessment');
    }
  };

  const analyzeWithDrFox = async (
    results: any,
    type: 'kmeans' | 'apriori' | 'pca',
    datasetName: string,
    params: any
  ) => {
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      let prompt = "";
      
      if (type === 'kmeans') {
        const datasetDesc = datasetName === 'custom' 
          ? 'your uploaded custom dataset' 
          : datasetName === 'iris' 
            ? 'the Iris flower dataset (measuring sepal/petal dimensions)' 
            : 'a synthetic blobs dataset (Gaussian point distributions)';

        prompt = `You are Dr. Fox 🦊, a friendly, brilliant, and encouraging AI tutor.
Interpret these K-Means clustering results:
- Dataset: ${datasetDesc}
- Parameter K (number of clusters): ${params.k}
- Max Iterations: ${params.maxiter}
- Inertia (Within-Cluster Sum of Squares): ${results.metrics.inertia.toFixed(2)} (lower means tighter clusters)
- Silhouette Score: ${results.metrics.silhouette_score.toFixed(3)} (ranges from -1 to 1; >0.5 means solid clustering, ~0 means overlapping, <0 means misclustered)

Write a 3-paragraph educational analysis:
1. Explain how the dataset clustered under K=${params.k} and evaluate if K=${params.k} is a good fit based on the Silhouette Score and Inertia.
2. Relate the findings specifically to the dataset category (${datasetDesc})—discussing what these groups would represent conceptually.
3. Suggest concrete next steps or parameter modifications (like increasing/decreasing K, checking for outliers, or normalizing scaling) to get better clusters. Do not write generic statements; talk about the dataset and parameters specifically. Keep the tone insightful.`;
      } else if (type === 'apriori') {
        const datasetDesc = datasetName === 'custom'
          ? 'your custom transactional dataset'
          : datasetName === 'grocery'
            ? 'supermarket grocery transactions'
            : datasetName === 'ecommerce'
              ? 'online e-commerce shopping carts'
              : 'bookstore reading purchase lists';

        const topItems = results.vizdata.items?.slice(0, 3).map((it: any) => `${it.emoji || ''} ${it.name} (${it.count} sales)`).join(', ') || 'various items';

        prompt = `You are Dr. Fox 🦊, an enthusiastic AI retail and market-basket analyst.
Interpret these Apriori association rule mining results:
- Dataset: ${datasetDesc}
- Parameters: Min Support = ${params.support} (${params.support * 100}% threshold), Min Confidence = ${params.confidence} (${params.confidence * 100}% threshold)
- Transactions Count: ${results.transactionsCount}
- Top Frequent Items: ${topItems}
- Rules Mined: ${results.metrics.nrules} rules
- Maximum Lift: ${results.metrics.maxlift.toFixed(2)} (Lift > 1 indicates strong positive association, meaning items are bought together much more than random chance)

Write a 3-paragraph educational analysis:
1. Discuss the rule quality and association strength based on Rules Mined and Maximum Lift. Explain what Lift means for these rules.
2. Relate the findings directly to the dataset context (${datasetDesc})—for example, if grocery, mention item relationships (like bread/milk/butter) and how retail managers use this for product placement.
3. Recommend how the student should adjust the Support or Confidence parameters next to either find more niche rules (lower thresholds) or filter for only high-certainty rules (higher thresholds). Use emojis!`;
      } else {
        const datasetDesc = datasetName === 'custom'
          ? 'your uploaded custom multi-dimensional dataset'
          : 'a 3D point cloud dataset rotated along a principal axis';

        prompt = `You are Dr. Fox 🦊, a math-loving data scientist tutor.
Interpret these Principal Component Analysis (PCA) results:
- Dataset: ${datasetDesc}
- PC1 Explained Variance: ${(results.explained_variance[0]*100).toFixed(1)}% (variance captured by the first component)
- PC2 Explained Variance: ${(results.explained_variance[1]*100).toFixed(1)}%
- Cumulative Variance (PC1 + PC2): ${(results.cumulative_variance[1]*100).toFixed(1)}% (aiming for >90% for high-fidelity projection)

Write a 3-paragraph educational analysis:
1. Discuss why dimensionality reduction was successful or unsuccessful here based on the Explained Variance metrics.
2. Conceptually explain what PC1 and PC2 represent for this dataset (${datasetDesc}) and how projecting 3D/high-dimensional data onto 2D helps us visualize the underlying structure.
3. Guide the student on how to interpret the PCA component loadings and what it suggests about the correlation between original features. Keep it clear and encouraging!`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });
      setDrFoxAnalysis(response.text ?? "");
    } catch (err) {
      setDrFoxAnalysis("Dr. Fox: AI analysis encountered a minor glitch. Your metrics look promising—try adjusting parameters to refine the discovery!");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRunLab = async () => {
    setIsLoading(true);
    setDrFoxAnalysis(null);
    try {
      if (topic.id === 'kmeans') {
        const data = await runKMeans(
          kmeansParams,
          kmeansParams.dataset === 'custom' ? customKMeansData || undefined : undefined
        );
        setKmeansResults(data);
        setRunHistory(prev => [{
          id: prev.length + 1,
          dataset: kmeansParams.dataset,
          k: kmeansParams.k,
          metric: data.metrics.silhouette_score,
          time: new Date().toLocaleTimeString()
        }, ...prev]);
        await analyzeWithDrFox(data, 'kmeans', kmeansParams.dataset, kmeansParams);
      } else if (topic.id === 'apriori') {
        const data = await runApriori(
          aprioriParams,
          aprioriParams.dataset === 'custom' ? customAprioriData || undefined : undefined
        );
        setAprioriResults(data);
        setRunHistory(prev => [{
          id: prev.length + 1,
          dataset: aprioriParams.dataset,
          support: aprioriParams.support,
          confidence: aprioriParams.confidence,
          metric: data.metrics.nrules,
          time: new Date().toLocaleTimeString()
        }, ...prev]);
        await analyzeWithDrFox(data, 'apriori', aprioriParams.dataset, aprioriParams);
      } else if (topic.id === 'pca') {
        const data = await runPCA(
          { dataset: pcaDataset },
          pcaDataset === 'custom' ? customPCAData || undefined : undefined
        );
        setPcaResults(data);
        setRunHistory(prev => [{
          id: prev.length + 1,
          dataset: pcaDataset === 'custom' ? 'Custom Dataset' : '3D Point Cloud',
          metric: data.explained_variance[0],
          time: new Date().toLocaleTimeString()
        }, ...prev]);
        await analyzeWithDrFox(data, 'pca', pcaDataset, {});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'lab' && !kmeansResults && !aprioriResults && !pcaResults && labSubTab === 'visual') {
      handleRunLab();
    }
  }, [activeTab, labSubTab]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Icons.Info },
    { id: 'materials', label: 'Study Materials', icon: Icons.FileText },
    { id: 'video', label: 'Recommended Videos', icon: Icons.Youtube },
    { id: 'lab', label: 'Practical Lab', icon: Icons.FlaskConical },
    { id: 'questions', label: 'Question Bank', icon: Icons.HelpCircle },
    { id: 'adaptive-quiz', label: 'Dr. Fox Quiz', icon: Icons.BrainCircuit },
  ] as const;

  const toggleDownload = (id: string) => {
    const next = new Set(downloadedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setDownloadedIds(next);
  };

  const renderQuestionBank = () => {
    const bank = topic.questionBank;
    if (!bank) return <div className="text-center opacity-50 py-12">No detailed questions available for this topic.</div>;
    
    const activeList = (bank[activeQuestionSection as keyof typeof bank] || []) as any[];
    const totalCount = activeList.length;
    const easyCount = activeList.filter((q: any) => q.difficulty === 'Easy').length;
    const mediumCount = activeList.filter((q: any) => q.difficulty === 'Medium').length;
    const difficultCount = activeList.filter((q: any) => q.difficulty === 'Difficult').length;

    const filteredQuestions = activeList.filter((q: any) => {
      if (selectedDifficulty === 'All') return true;
      return q.difficulty === selectedDifficulty;
    });

    const getDiffBadgeColor = (diff: string) => {
      switch (diff) {
        case 'Easy': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
        case 'Medium': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
        case 'Difficult': return 'text-red-500 bg-red-500/10 border-red-500/20';
        default: return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
      }
    };

    const renderSectionContent = () => {
      if (filteredQuestions.length === 0) {
        return (
          <div className="text-center py-20 opacity-45 italic bg-white/5 rounded-3xl border border-white/5">
            No {selectedDifficulty !== 'All' ? selectedDifficulty : ''} questions found in this category for {topic.name}.
          </div>
        );
      }

      if (activeQuestionSection === 'mcqs') {
        return filteredQuestions.map((q, idx) => {
          const selectedOpt = mcqAnswers[q.id];
          const hasAnswered = selectedOpt !== undefined;
          const isCorrect = hasAnswered && selectedOpt === q.correctAnswer;

          return (
            <div key={q.id} className={`p-6 rounded-2xl glass-card space-y-4 mb-4 ${isDarkMode ? 'border border-white/5' : 'border border-orange-500/10 bg-white/45'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase opacity-40">Multiple Choice Question</span>
                {q.difficulty && (
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border ${getDiffBadgeColor(q.difficulty)}`}>
                    {q.difficulty}
                  </span>
                )}
              </div>
              <h4 className="font-bold text-lg">{q.question}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {q.options.map((opt: string, i: number) => {
                  const isSelected = selectedOpt === i;
                  const isThisCorrect = i === q.correctAnswer;
                  let optClass = "";
                  let icon = null;

                  if (hasAnswered) {
                    if (isSelected) {
                      if (isCorrect) {
                        optClass = isDarkMode 
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold" 
                          : "bg-emerald-50 border-emerald-500 text-emerald-700 font-bold";
                        icon = <Icons.Check className="text-emerald-500" size={16} />;
                      } else {
                        optClass = isDarkMode 
                          ? "bg-rose-500/20 border-rose-500 text-rose-300 font-bold" 
                          : "bg-rose-50 border-rose-500 text-rose-700 font-bold";
                        icon = <Icons.X className="text-rose-500" size={16} />;
                      }
                    } else if (isThisCorrect) {
                      optClass = isDarkMode 
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" 
                        : "bg-emerald-50/50 border-emerald-200 text-emerald-600";
                    } else {
                      optClass = "opacity-40 cursor-not-allowed";
                    }
                  } else {
                    optClass = isDarkMode 
                      ? "bg-white/5 hover:bg-orange-500/10 border-white/5 hover:border-orange-500/30 text-white cursor-pointer" 
                      : "bg-orange-50/50 hover:bg-orange-500/5 border-orange-200/50 hover:border-orange-500/30 text-slate-800 cursor-pointer";
                  }

                  return (
                    <button
                      key={i}
                      disabled={hasAnswered}
                      onClick={() => setMcqAnswers(prev => ({ ...prev, [q.id]: i }))}
                      className={`p-4 rounded-xl text-sm border flex items-center justify-between text-left transition-all duration-200 ${optClass}`}
                    >
                      <span>{String.fromCharCode(65 + i)}. {opt}</span>
                      {icon}
                    </button>
                  );
                })}
              </div>

              {hasAnswered && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className={`p-4 rounded-xl text-sm space-y-2 border ${
                    isCorrect 
                      ? (isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800') 
                      : (isDarkMode ? 'bg-orange-500/10 border-orange-500/20 text-orange-300' : 'bg-orange-50 border-orange-200 text-orange-800')
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    <Icons.Lightbulb size={16} />
                    <span>{isCorrect ? 'Correct!' : 'Explanation'}</span>
                  </div>
                  <p className="opacity-90 leading-relaxed">{q.solution}</p>
                </motion.div>
              )}

              {hasAnswered && (
                <div className="flex justify-end pt-1">
                  <button 
                    onClick={() => setMcqAnswers(prev => {
                      const copy = { ...prev };
                      delete copy[q.id];
                      return copy;
                    })}
                    className="text-[10px] text-orange-500 hover:text-orange-600 font-bold uppercase tracking-wider flex items-center gap-1"
                  >
                    <Icons.RotateCcw size={12} /> Try Again
                  </button>
                </div>
              )}
            </div>
          );
        });
      }

      if (activeQuestionSection === 'trueFalse') {
        return filteredQuestions.map((q, idx) => {
          const selectedTf = tfAnswers[q.id];
          const hasAnswered = selectedTf !== undefined;
          const isCorrect = hasAnswered && selectedTf === q.answer;

          return (
            <div key={q.id} className={`p-6 rounded-2xl glass-card space-y-4 mb-4 ${isDarkMode ? 'border border-white/5' : 'border border-orange-500/10 bg-white/45'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase opacity-40">True / False</span>
                {q.difficulty && (
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border ${getDiffBadgeColor(q.difficulty)}`}>
                    {q.difficulty}
                  </span>
                )}
              </div>
              <h4 className="font-bold text-lg">{q.question}</h4>
              
              <div className="flex gap-4">
                {[true, false].map((val) => {
                  const label = val ? 'True' : 'False';
                  const isSelected = selectedTf === val;
                  const isThisCorrect = val === q.answer;
                  let btnClass = "";
                  
                  if (hasAnswered) {
                    if (isSelected) {
                      btnClass = isCorrect 
                        ? (isDarkMode ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold" : "bg-emerald-50 border-emerald-500 text-emerald-700 font-bold")
                        : (isDarkMode ? "bg-rose-500/20 border-rose-500 text-rose-300 font-bold" : "bg-rose-50 border-rose-500 text-rose-700 font-bold");
                    } else if (isThisCorrect) {
                      btnClass = isDarkMode ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-emerald-50/50 border-emerald-200 text-emerald-600";
                    } else {
                      btnClass = "opacity-40 cursor-not-allowed";
                    }
                  } else {
                    btnClass = isDarkMode 
                      ? "bg-white/5 hover:bg-orange-500/10 border-white/5 hover:border-orange-500/30 text-white cursor-pointer" 
                      : "bg-orange-50/50 hover:bg-orange-500/5 border-orange-200/50 hover:border-orange-500/30 text-slate-800 cursor-pointer";
                  }
                  
                  return (
                    <button
                      key={label}
                      disabled={hasAnswered}
                      onClick={() => setTfAnswers(prev => ({ ...prev, [q.id]: val }))}
                      className={`px-6 py-3 rounded-xl border text-sm font-bold flex-1 transition-all duration-200 ${btnClass}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {hasAnswered && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className={`p-4 rounded-xl text-sm border ${
                    isCorrect 
                      ? (isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800') 
                      : (isDarkMode ? 'bg-orange-500/10 border-orange-500/20 text-orange-300' : 'bg-orange-50 border-orange-200 text-orange-800')
                  }`}
                >
                  <div className="font-bold flex items-center gap-2">
                    <Icons.Lightbulb size={16} />
                    <span>{isCorrect ? 'Correct!' : 'Explanation'}</span>
                  </div>
                  <p className="opacity-90 leading-relaxed">{q.explanation}</p>
                </motion.div>
              )}

              {hasAnswered && (
                <div className="flex justify-end pt-1">
                  <button 
                    onClick={() => setTfAnswers(prev => {
                      const copy = { ...prev };
                      delete copy[q.id];
                      return copy;
                    })}
                    className="text-[10px] text-orange-500 hover:text-orange-600 font-bold uppercase tracking-wider flex items-center gap-1"
                  >
                    <Icons.RotateCcw size={12} /> Try Again
                  </button>
                </div>
              )}
            </div>
          );
        });
      }

      if (activeQuestionSection === 'fillBlanks') {
        return filteredQuestions.map((q, idx) => {
          const typedVal = fbAnswers[q.id] || "";
          const isChecked = fbChecked[q.id];
          const isCorrect = isChecked && typedVal.trim().toLowerCase() === q.answer.trim().toLowerCase();

          return (
            <div key={q.id} className={`p-6 rounded-2xl glass-card space-y-4 mb-4 ${isDarkMode ? 'border border-white/5' : 'border border-orange-500/10 bg-white/45'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase opacity-40">Fill in the Blanks</span>
                {q.difficulty && (
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border ${getDiffBadgeColor(q.difficulty)}`}>
                    {q.difficulty}
                  </span>
                )}
              </div>
              <h4 className="font-bold text-lg">{q.question}</h4>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  disabled={isChecked}
                  value={typedVal}
                  onChange={(e) => setFbAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Type answer here..."
                  className={`p-3 rounded-xl border text-sm flex-grow outline-none transition-all ${
                    isChecked
                      ? isCorrect
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                        : 'bg-rose-500/10 border-rose-500 text-rose-400'
                      : isDarkMode
                        ? 'bg-white/5 border-white/10 text-white focus:border-orange-500'
                        : 'bg-white border-orange-200 text-slate-800 focus:border-orange-500'
                  }`}
                />
                <div className="flex gap-2">
                  {!isChecked ? (
                    <>
                      <button
                        onClick={() => setFbChecked(prev => ({ ...prev, [q.id]: true }))}
                        disabled={!typedVal.trim()}
                        className="px-5 py-3 bg-orange-500 text-white text-xs font-bold rounded-xl hover:bg-orange-600 transition-all disabled:opacity-40"
                      >
                        Check
                      </button>
                      <button
                        onClick={() => {
                          setFbAnswers(prev => ({ ...prev, [q.id]: q.answer }));
                          setFbChecked(prev => ({ ...prev, [q.id]: true }));
                        }}
                        className={`px-4 py-3 border text-xs font-bold rounded-xl transition-all ${
                          isDarkMode 
                            ? 'border-white/10 hover:bg-white/5 text-orange-500' 
                            : 'border-orange-200 hover:bg-orange-50 text-orange-600'
                        }`}
                      >
                        Reveal
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => {
                        setFbChecked(prev => ({ ...prev, [q.id]: false }));
                        setFbAnswers(prev => ({ ...prev, [q.id]: "" }));
                      }}
                      className={`px-4 py-3 border text-xs font-bold rounded-xl transition-all ${
                        isDarkMode ? 'border-white/10 hover:bg-white/5 text-orange-400' : 'border-orange-200 hover:bg-orange-50 text-orange-500'
                      }`}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {isChecked && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className={`p-4 rounded-xl text-sm border ${
                    isCorrect 
                      ? (isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800') 
                      : (isDarkMode ? 'bg-rose-500/10 border-rose-500/20 text-rose-300' : 'bg-rose-50 border-rose-500 text-rose-800')
                  }`}
                >
                  <div className="font-bold flex items-center gap-2">
                    {isCorrect ? <Icons.Check size={16} className="text-emerald-500" /> : <Icons.X size={16} className="text-rose-500" />}
                    <span>{isCorrect ? 'Correct! Well done.' : `Not quite. The correct answer is: "${q.answer}"`}</span>
                  </div>
                </motion.div>
              )}
            </div>
          );
        });
      }

      if (activeQuestionSection === 'matchFollowing') {
        return (
          <div className={`p-6 rounded-2xl glass-card border ${isDarkMode ? 'border-white/5 bg-white/5' : 'border-orange-500/10 bg-white/45'} space-y-4`}>
            <div className="flex items-center gap-2 mb-4">
              <Icons.GitCompare size={20} className="text-orange-500" />
              <div>
                <h3 className="font-bold text-lg">Interactive Matching Board</h3>
                <p className="text-xs opacity-60">Click a Term on the left, then click its matching Definition on the right!</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Left Column: Terms */}
              <div className="space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider opacity-50 text-center mb-2">Terms</h4>
                {shuffledTerms.map(t => {
                  const isMatched = matchedPairs[t.term] !== undefined;
                  const isSelected = selectedTerm === t.term;
                  const isIncorrect = [...incorrectPairs].some(p => p.startsWith(`${t.term}|||`));
                  
                  let cardClass = "";
                  if (isMatched) {
                    cardClass = isDarkMode ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 opacity-60 cursor-not-allowed" : "bg-emerald-50 border-emerald-200 text-emerald-700 opacity-60 cursor-not-allowed";
                  } else if (isSelected) {
                    cardClass = "border-orange-500 bg-orange-500/10 text-orange-500 shadow-md scale-[1.02] cursor-pointer animate-pulse";
                  } else if (isIncorrect) {
                    cardClass = "border-rose-500 bg-rose-500/10 text-rose-500 animate-bounce cursor-pointer";
                  } else {
                    cardClass = isDarkMode 
                      ? "bg-white/5 hover:bg-orange-500/5 border-white/10 hover:border-orange-500/30 text-white cursor-pointer"
                      : "bg-white hover:bg-orange-50 border-orange-200/50 hover:border-orange-500/30 text-slate-800 cursor-pointer";
                  }

                  return (
                    <div
                      key={t.id}
                      onClick={() => handleTermClick(t.term)}
                      className={`p-4 rounded-xl border text-sm font-bold transition-all text-center ${cardClass}`}
                    >
                      {t.term}
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Definitions */}
              <div className="col-span-2 space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider opacity-50 text-center mb-2">Definitions</h4>
                {shuffledDefs.map(d => {
                  const isMatched = Object.values(matchedPairs).includes(d.definition);
                  const isIncorrect = [...incorrectPairs].some(p => p.endsWith(`|||${d.definition}`));
                  const matchedTerm = Object.keys(matchedPairs).find(k => matchedPairs[k] === d.definition);

                  let cardClass = "";
                  if (isMatched) {
                    cardClass = isDarkMode ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 opacity-60 cursor-not-allowed" : "bg-emerald-50 border-emerald-200 text-emerald-700 opacity-60 cursor-not-allowed";
                  } else if (isIncorrect) {
                    cardClass = "border-rose-500 bg-rose-500/10 text-rose-500 animate-bounce cursor-pointer";
                  } else {
                    cardClass = isDarkMode 
                      ? "bg-white/5 hover:bg-orange-500/5 border-white/10 hover:border-orange-500/30 text-white cursor-pointer"
                      : "bg-white hover:bg-orange-50 border-orange-200/50 hover:border-orange-500/30 text-slate-800 cursor-pointer";
                  }

                  return (
                    <div
                      key={d.id}
                      onClick={() => handleDefClick(d)}
                      className={`p-4 rounded-xl border text-sm transition-all ${cardClass}`}
                    >
                      {isMatched && (
                        <span className="inline-block px-2 py-0.5 rounded bg-emerald-500 text-white text-[9px] font-black uppercase mr-2">
                          Matched: {matchedTerm}
                        </span>
                      )}
                      {d.definition}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-orange-500/5 border border-orange-500/10 mt-6">
              <div className="text-sm font-bold text-orange-500">
                Progress: {Object.keys(matchedPairs).length} / {shuffledTerms.length} matched
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setMatchedPairs({});
                    setSelectedTerm(null);
                    setIncorrectPairs(new Set());
                    const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);
                    setShuffledTerms(shuffle(shuffledTerms));
                    setShuffledDefs(shuffle(shuffledDefs));
                  }}
                  className={`px-4 py-2 border rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
                    isDarkMode ? 'border-white/10 hover:bg-white/5 text-white' : 'border-orange-200 hover:bg-orange-50 text-slate-700'
                  }`}
                >
                  <Icons.RefreshCw size={12} /> Reset Board
                </button>
                <button
                  onClick={() => {
                    const list = bank.matchFollowing.filter((item: any) => {
                      if (selectedDifficulty === 'All') return true;
                      return item.difficulty === selectedDifficulty;
                    });
                    const allMatches: Record<string, string> = {};
                    list.forEach(item => {
                      allMatches[item.term] = item.definition;
                    });
                    setMatchedPairs(allMatches);
                    setSelectedTerm(null);
                  }}
                  className="px-4 py-2 bg-orange-500 text-white rounded-xl text-xs font-bold hover:bg-orange-600 transition-all"
                >
                  Reveal All
                </button>
              </div>
            </div>
          </div>
        );
      }

      // Short Answers, Long Answers, Numerical, Scenarios
      return filteredQuestions.map((q, idx) => {
        const typedText = writtenAnswers[q.id] || "";
        const isRevealed = writtenChecked[q.id];

        const sectionHeaders = {
          shortAnswers: 'Short Answer Question',
          longAnswers: 'Long Answer Question',
          numerical: 'Numerical Question',
          scenarios: 'Scenario Case Study'
        };

        const headerTitle = sectionHeaders[activeQuestionSection as keyof typeof sectionHeaders] || 'Practice Question';

        return (
          <div key={q.id} className={`p-6 rounded-2xl glass-card space-y-4 mb-4 ${isDarkMode ? 'border border-white/5' : 'border border-orange-500/10 bg-white/45'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase opacity-40">{headerTitle}</span>
              {q.difficulty && (
                <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border ${getDiffBadgeColor(q.difficulty)}`}>
                  {q.difficulty}
                </span>
              )}
            </div>
            
            <h4 className="font-bold text-lg">{q.question || q.title}</h4>
            {q.context && <p className="text-sm opacity-80 leading-relaxed italic border-l-2 border-orange-500 pl-3">{q.context}</p>}

            <div className="space-y-3">
              {!isRevealed ? (
                <>
                  <textarea
                    value={typedText}
                    onChange={(e) => setWrittenAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Draft your answer here to compare with the solution key..."
                    rows={3}
                    className={`w-full p-4 rounded-xl border text-sm outline-none resize-none transition-all ${
                      isDarkMode
                        ? 'bg-white/5 border-white/10 text-white focus:border-orange-500'
                        : 'bg-white border-orange-200 text-slate-800 focus:border-orange-500'
                    }`}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setWrittenChecked(prev => ({ ...prev, [q.id]: true }))}
                      className="px-5 py-2.5 bg-orange-500 text-white text-xs font-bold rounded-xl hover:bg-orange-600 transition-all"
                    >
                      Compare Answer
                    </button>
                    <button
                      onClick={() => setWrittenChecked(prev => ({ ...prev, [q.id]: true }))}
                      className={`px-4 py-2.5 border text-xs font-bold rounded-xl transition-all ${
                        isDarkMode ? 'border-white/10 hover:bg-white/5 text-orange-500' : 'border-orange-200 hover:bg-orange-50 text-orange-600'
                      }`}
                    >
                      Reveal Key
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  {typedText.trim() && (
                    <div className={`p-4 rounded-xl text-sm border ${
                      isDarkMode ? 'bg-white/5 border-white/10 text-white/80' : 'bg-slate-50 border border-slate-200 text-slate-700'
                    }`}>
                      <span className="text-[10px] font-black uppercase opacity-40 block mb-2">Your Drafted Answer</span>
                      <p className="whitespace-pre-line">{typedText}</p>
                    </div>
                  )}
                  
                  <div className={`p-4 rounded-xl text-sm border ${
                    isDarkMode ? 'bg-orange-500/10 border-orange-500/20 text-white' : 'bg-orange-50 border border-orange-200/50 text-slate-800'
                  }`}>
                    <span className="font-black text-[10px] uppercase opacity-40 block mb-2">Dr. Fox Solution Key</span>
                    
                    {activeQuestionSection === 'longAnswers' ? (
                      <div className="space-y-3">
                        {q.answer.split('\n').map((line: string, idx: number) => {
                          const cleanLine = line.replace(/^-\s*/, '').replaceAll('**', '');
                          
                          return (
                            <div key={idx} className="flex items-start gap-2 pl-1">
                              <div className="mt-1.5 flex-shrink-0 w-3 h-3 rounded-full bg-orange-500 flex items-center justify-center text-white text-[8px] font-black">
                                ✓
                              </div>
                              <span className="leading-relaxed">{cleanLine}</span>
                            </div>
                          );
                        })}
                      </div>
                    ) : activeQuestionSection === 'scenarios' ? (
                      <div className="space-y-4">
                        <p className="leading-relaxed font-medium">{q.solution}</p>
                        <div className="border-t border-orange-500/10 pt-3 mt-2">
                          <span className="text-[9px] font-black uppercase opacity-40 block mb-2">Verify Your Solution Tasks</span>
                          <div className="space-y-2">
                            {q.tasks.map((task: string, tIdx: number) => (
                              <label key={tIdx} className="flex items-center gap-2 text-xs cursor-pointer select-none">
                                <input type="checkbox" className="accent-orange-500 rounded border-orange-300" />
                                <span className="opacity-80">{task}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="leading-relaxed whitespace-pre-line">{q.answer || q.solution}</p>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-[10px] font-bold opacity-60">Evaluate your logic against the solution key.</span>
                    <button
                      onClick={() => {
                        setWrittenChecked(prev => ({ ...prev, [q.id]: false }));
                        setWrittenAnswers(prev => ({ ...prev, [q.id]: "" }));
                      }}
                      className={`px-3 py-1.5 border text-xs font-bold rounded-lg transition-all ${
                        isDarkMode ? 'border-white/10 hover:bg-white/5 text-white' : 'border-orange-200 hover:bg-orange-50 text-slate-700'
                      }`}
                    >
                      Reset & Retry
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      });
    };

    const questionSections = [
      { id: 'mcqs', label: "MCQ's", icon: Icons.ListTodo },
      { id: 'fillBlanks', label: "Fill in Blanks", icon: Icons.Type },
      { id: 'matchFollowing', label: "Match Items", icon: Icons.GitCompare },
      { id: 'trueFalse', label: "True/False", icon: Icons.ToggleLeft },
      { id: 'shortAnswers', label: "Short Answers", icon: Icons.AlignLeft },
      { id: 'longAnswers', label: "Long Answers", icon: Icons.Text },
      { id: 'numerical', label: "Numerical", icon: Icons.Calculator },
      { id: 'scenarios', label: "Scenarios", icon: Icons.Briefcase },
    ];

    return (
      <div className="space-y-6">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 pb-4 border-b border-white/10">
          {questionSections.map(section => (
            <button
              key={section.id}
              onClick={() => {
                setActiveQuestionSection(section.id);
                setExpandedId(null);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeQuestionSection === section.id 
                  ? 'bg-orange-500 text-white shadow-lg' 
                  : 'bg-white/5 hover:bg-white/10 text-orange-500'
              }`}
            >
              <section.icon size={14} />
              {section.label}
            </button>
          ))}
        </div>

        {/* Difficulty Selector Panel */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold opacity-60">Filter Level:</span>
            {([
              { id: 'All', label: `All (${totalCount})` },
              { id: 'Easy', label: `Easy (${easyCount})` },
              { id: 'Medium', label: `Medium (${mediumCount})` },
              { id: 'Difficult', label: `Difficult (${difficultCount})` }
            ] as const).map(diff => (
              <button
                key={diff.id}
                onClick={() => setSelectedDifficulty(diff.id)}
                className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all border ${
                  selectedDifficulty === diff.id
                    ? 'bg-orange-500/20 border-orange-500 text-orange-500 shadow-sm'
                    : isDarkMode
                      ? 'bg-white/5 hover:bg-white/10 border-white/10 text-white/60 hover:text-white'
                      : 'bg-orange-50/30 hover:bg-orange-500/5 border-orange-200 text-slate-600 hover:text-orange-500'
                }`}
              >
                {diff.label}
              </button>
            ))}
          </div>
        </div>

        {/* Question Area */}
        <AnimatePresence mode="wait">
          <motion.div key={activeQuestionSection + "_" + selectedDifficulty} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            {renderSectionContent()}
          </motion.div>
        </AnimatePresence>
      </div>
    );
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'Beginner': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'Intermediate': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
      case 'Expert': return 'text-red-500 bg-red-500/10 border-red-500/20';
      default: return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
    }
  };

  return (
    <div className="space-y-8">
      {/* Conditional Rendering of Chatbot */}
      {(topic.id === 'kmeans' || topic.id === 'pca' || topic.id === 'apriori') && (
        <TopicChatbot topicName={topic.name} isDarkMode={isDarkMode} />
      )}

      <AnimatePresence>
        {activeCodingAlgo && (
          <CodingLab 
            algorithm={activeCodingAlgo} 
            isDarkMode={isDarkMode} 
            onClose={() => setActiveCodingAlgo(null)}
            user={user}
            onUserUpdate={onUserUpdate}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeRoadmap && (
          <FoxRoadmap 
            initialRoadmap={activeRoadmap} 
            topicId={topic.id}
            isDarkMode={isDarkMode} 
            user={user}
            onUserUpdate={onUserUpdate}
            onRoadmapUpdate={(updatedRoadmap) => {
              setActiveRoadmap(updatedRoadmap);
              localStorage.setItem(`curious_fox_roadmap_${topic.id}`, JSON.stringify(updatedRoadmap));
            }}
            onClose={() => setActiveRoadmap(null)} 
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeAdaptiveQuiz && (
          <div className="fixed inset-0 z-[75] bg-black/95 flex flex-col items-center justify-center p-4">
             <AdaptiveQuizView 
                quiz={activeAdaptiveQuiz} 
                onClose={() => setActiveAdaptiveQuiz(null)}
                isDarkMode={isDarkMode}
                onComplete={(score, total) => {
                  const masteryPointsEarned = score * 20;
                  setMasteryPoints(prev => prev + masteryPointsEarned);

                  const getUserId = (): string => {
                    const u = user || (localStorage.getItem('curious_fox_user') ? JSON.parse(localStorage.getItem('curious_fox_user') as string) : null);
                    return (u as any)?.id || (u as any)?.usn || (u as any)?.email || 'default_user';
                  };

                  const userId = getUserId();
                  const quizCompletedEvidenceWeight = Math.round((score / total) * 100);

                  // Route adaptive quiz evidence into LearnerStateService
                  learnerStateService.recordEvent(userId, {
                    eventType: 'quiz_completed',
                    timestamp: Date.now(),
                    topicId: topicId || topic.id,
                    evidenceWeight: quizCompletedEvidenceWeight,
                    metadata: {
                      score,
                      total,
                      percentage: quizCompletedEvidenceWeight,
                      completionTime: Date.now()
                    }
                  });

                  // Invoke MasteryValidator; it updates KnowledgeState via the existing KnowledgeStateService calls
                  if (topicId) {
                    masteryValidator.validate(userId, topicId);
                  }

                  // Keep retention/forgetting curves and review scheduling in sync
                  knowledgeStateService.updateAllForgettingCurves(userId);

                  // Add to global user points
                  if (user) {
                    const { user: updatedUser } = addPoints(
                      user,
                      'quiz',
                      masteryPointsEarned,
                      topicId,
                      `Quiz completed: ${score}/${total} correct`
                    );
                    if (onUserUpdate) onUserUpdate(updatedUser);
                  }

                  setActiveAdaptiveQuiz(null);
                  setActiveTab('overview');
                }}
             />
          </div>
        )}
      </AnimatePresence>

      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-bold text-orange-500 hover:gap-3 transition-all" >
        <Icons.ArrowLeft size={18} /> Back to Module
      </button>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-72 flex-shrink-0">
          <div className="sticky top-24 space-y-2">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-6 py-4 rounded-2xl font-bold transition-all ${
                  activeTab === tab.id ? 'bg-orange-500 text-white shadow-lg' : 'hover:bg-orange-500/10 text-orange-500/70 border border-transparent'
                }`}
              >
                <tab.icon size={20} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-grow min-h-[600px]">
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-8 md:p-12 rounded-[2.5rem] glass-card border border-white/10">
              {activeTab === 'overview' && (
                <div className="space-y-12">
                  <div className="flex flex-col md:flex-row items-start justify-between gap-8">
                    <div className="space-y-6">
                      <h2 className="text-4xl font-black">{topic.name}</h2>
                      <div className="h-1 w-20 bg-orange-500 rounded-full"></div>
                      <p className="text-xl leading-relaxed opacity-80 max-w-2xl">{topic.overview}</p>
                      
                      <div className="flex gap-4">
                         <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center gap-3">
                            <Icons.Award className="text-orange-500" size={24}/>
                            <div>
                               <div className="text-[10px] font-black uppercase opacity-40">Topic Mastery</div>
                               <div className="font-black text-orange-500">{masteryPoints} Pts</div>
                            </div>
                         </div>
                      </div>
                    </div>
                    
                    <div className="p-8 rounded-[3rem] glass-card border-2 border-orange-500/20 bg-orange-500/5 min-w-[300px]">
                       <div className="flex items-center gap-3 mb-4 text-orange-500">
                         <Icons.Compass size={24} />
                         <h4 className="font-black uppercase text-xs tracking-widest">Personalized Roadmap</h4>
                       </div>
                       <p className="text-xs opacity-60 mb-6 font-medium leading-relaxed">Let Dr. Fox curate a path through {topic.name} specifically mapped to your learning style and goals.</p>
                       <button 
                         onClick={handleStartRoadmap}
                         className="w-full py-4 bg-orange-500 text-white rounded-2xl font-black shadow-xl hover:bg-orange-600 active:scale-95 transition-all flex items-center justify-center gap-2"
                       >
                         <Icons.Map /> Curate My Path
                       </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'materials' && (
                <div className="space-y-8">
                  <h2 className="text-3xl font-black flex items-center gap-3"><Icons.FileText className="text-orange-500" /> Curated Resources</h2>
                  <div className="grid gap-4">
                    {topic.materials && topic.materials.length > 0 ? (
                      topic.materials.map(mat => (
                        <div key={mat.id} className={`p-6 rounded-2xl glass-card flex items-center justify-between group transition-colors ${isDarkMode ? 'border-white/5 bg-white/5 hover:bg-white/10' : 'border-orange-500/10 bg-white/50 hover:bg-orange-50/30'}`}>
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${mat.type === 'pdf' ? 'bg-red-500/10 text-red-500' : 'bg-orange-500/10 text-orange-500'}`}>
                              {mat.type === 'pdf' ? <Icons.FileText /> : <Icons.Presentation />}
                            </div>
                            <div>
                              <h4 className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{mat.title}</h4>
                              <span className="text-[10px] uppercase font-black opacity-40">{mat.type} DOCUMENT</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <a href={mat.url} target="_blank" rel="noopener noreferrer" onClick={() => {
                              try { trackEvent({ eventType: 'pdf_opened', timestamp: Date.now(), topicId: topic.id, evidenceWeight: 40, metadata: { materialId: mat.id } }); } catch (e) {}
                            }} className={`p-3 rounded-xl transition-all border ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/10 text-orange-500' : 'bg-orange-50 hover:bg-orange-100 border-orange-200 text-orange-600'}`}><Icons.Eye size={18} /></a>
                            <button onClick={() => toggleDownload(mat.id)} className={`p-3 rounded-xl transition-all border ${downloadedIds.has(mat.id) ? 'bg-green-500/20 text-green-500 border-green-500/30' : isDarkMode ? 'bg-orange-500/10 text-orange-500 hover:bg-orange-500 hover:text-white border-white/10' : 'bg-orange-100 text-orange-600 hover:bg-orange-500 hover:text-white border-orange-200'}`}>
                              {downloadedIds.has(mat.id) ? <Icons.Check size={18} /> : <Icons.Download size={18} />}
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-12 opacity-40 font-bold italic">No study materials listed for this topic yet.</div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'video' && (
                <div className="space-y-8">
                  <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-black flex items-center gap-3"><Icons.PlayCircle className="text-orange-500" /> Recommended Videos</h2>
                    <div className="px-4 py-2 rounded-xl bg-orange-500/10 text-orange-500 text-[10px] font-black uppercase tracking-widest border border-orange-500/20">
                      Engineering Lectures
                    </div>
                  </div>
                  <div className="grid gap-4">
                    {topic.videos ? (
                      <div className="overflow-hidden rounded-3xl border border-white/10 bg-black/20">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-white/5 text-[10px] uppercase font-black tracking-widest opacity-40">
                              <th className="px-6 py-4">Level</th>
                              <th className="px-6 py-4">Video Lesson</th>
                              <th className="px-6 py-4">Duration</th>
                              <th className="px-6 py-4 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {topic.videos.map(vid => (
                              <tr key={vid.id} className="group hover:bg-white/5 transition-all">
                                <td className="px-6 py-4"><span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${getLevelColor(vid.level)}`}>{vid.level}</span></td>
                                <td className="px-6 py-4 font-bold text-sm">{vid.title}</td>
                                <td className="px-6 py-4 text-xs font-bold opacity-50">{vid.duration}</td>
                                <td className="px-6 py-4 text-center">
                                  <a href={vid.url} target="_blank" rel="noopener noreferrer" onClick={() => {
                                    try { trackEvent({ eventType: 'video_started', timestamp: Date.now(), topicId: topic.id, evidenceWeight: 50, metadata: { videoId: vid.id } }); } catch (e) {}
                                  }} className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-orange-500/10 text-orange-500 hover:bg-orange-500 hover:text-white transition-all"><Icons.ExternalLink size={14} /></a>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : <div className="aspect-video w-full rounded-[2rem] overflow-hidden bg-black shadow-2xl"><iframe className="w-full h-full" src={topic.videoUrl} title="Video player" allowFullScreen></iframe></div>}
                  </div>
                </div>
              )}

              {activeTab === 'lab' && (
                <div className="space-y-8">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-3xl font-black">Practical Lab</h2>
                      <p className="text-sm opacity-50 font-bold uppercase tracking-widest mt-1">Experimental Sandbox</p>
                    </div>
                    
                    <div className="flex p-1 bg-white/5 rounded-2xl border border-white/10">
                      <button 
                        onClick={() => setLabSubTab('visual')}
                        className={`px-6 py-2 rounded-xl text-xs font-black uppercase transition-all flex items-center gap-2 ${labSubTab === 'visual' ? 'bg-orange-500 text-white' : 'opacity-40 hover:opacity-100'}`}
                      >
                        <Icons.Box size={14} /> Sandbox
                      </button>
                      <button 
                        onClick={() => setLabSubTab('coding')}
                        className={`px-6 py-2 rounded-xl text-xs font-black uppercase transition-all flex items-center gap-2 ${labSubTab === 'coding' ? 'bg-orange-500 text-white' : 'opacity-40 hover:opacity-100'}`}
                      >
                        <Icons.Terminal size={14} /> Coding Lab
                      </button>
                    </div>
                  </div>

                  {labSubTab === 'visual' ? (
                    <div className="space-y-12">
                      {topic.id === 'kmeans' ? (
                        <div className="space-y-8">
                          <ParameterPanel 
                            params={kmeansParams} 
                            setParams={setKmeansParams} 
                            onRun={handleRunLab} 
                            isLoading={isLoading || (kmeansParams.dataset === 'custom' && !customKMeansData)} 
                            isDarkMode={isDarkMode}
                          />
                          {kmeansParams.dataset === 'custom' && (
                            <DatasetUploadPanel
                              topicId="kmeans"
                              onDataLoaded={(data) => {
                                setCustomKMeansData(data);
                                runKMeans(kmeansParams, data).then(res => {
                                  setKmeansResults(res);
                                  setRunHistory(prev => [{
                                    id: prev.length + 1,
                                    dataset: 'Custom CSV/JSON',
                                    k: kmeansParams.k,
                                    metric: res.metrics.silhouette_score,
                                    time: new Date().toLocaleTimeString()
                                  }, ...prev]);
                                  analyzeWithDrFox(res, 'kmeans');
                                });
                              }}
                              isDarkMode={isDarkMode}
                            />
                          )}
                          <div className="h-[500px] w-full bg-black/20 rounded-[2.5rem] border border-white/10 relative overflow-hidden shadow-inner">
                            <KMeansVisualization vizData={kmeansResults?.vizdata} metrics={kmeansResults?.metrics} isDarkMode={isDarkMode} />
                          </div>
                        </div>
                      ) : topic.id === 'apriori' ? (
                        <AprioriVisualization 
                          data={aprioriResults} 
                          isLoading={isLoading} 
                          currentParams={aprioriParams}
                          onParamsChange={(p) => {
                            setAprioriParams(p);
                            if (p.dataset === 'custom' && !customAprioriData) return;
                            handleRunLab();
                          }}
                          customData={customAprioriData}
                          setCustomData={setCustomAprioriData}
                          isDarkMode={isDarkMode}
                        />
                      ) : topic.id === 'pca' ? (
                        <div className="space-y-8">
                          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-3xl bg-orange-500/5 border border-orange-500/10">
                            <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase opacity-50 px-1">Dataset Type</label>
                              <select 
                                value={pcaDataset}
                                onChange={(e) => {
                                  const val = e.target.value as 'synthetic' | 'custom';
                                  setPcaDataset(val);
                                  if (val === 'synthetic') {
                                    runPCA({ dataset: 'synthetic' }).then(res => {
                                      setPcaResults(res);
                                      setRunHistory(prev => [{
                                        id: prev.length + 1,
                                        dataset: '3D Point Cloud',
                                        metric: res.explained_variance[0],
                                        time: new Date().toLocaleTimeString()
                                      }, ...prev]);
                                      analyzeWithDrFox(res, 'pca');
                                    });
                                  }
                                }}
                                className={`w-full rounded-xl px-4 py-2 outline-none focus:border-orange-500 text-sm font-bold border transition-colors ${
                                  isDarkMode 
                                    ? 'bg-neutral-900 border-white/10 text-white' 
                                    : 'bg-white border-orange-200 text-slate-900'
                                }`}
                              >
                                <option value="synthetic" className={isDarkMode ? 'bg-neutral-900 text-white' : 'bg-white text-slate-900'}>Synthetic 3D Cloud</option>
                                <option value="custom" className={isDarkMode ? 'bg-neutral-900 text-white' : 'bg-white text-slate-900'}>Custom Dataset (CSV/JSON)</option>
                              </select>
                            </div>
                            {pcaDataset === 'custom' && (
                              <div className="flex items-end">
                                <button 
                                  onClick={handleRunLab}
                                  disabled={isLoading || !customPCAData}
                                  className="w-full py-2 px-6 bg-orange-500 text-white rounded-xl font-black shadow-lg hover:bg-orange-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-xs uppercase"
                                >
                                  {isLoading ? <Icons.Loader className="animate-spin" size={14} /> : <Icons.Zap size={14} />}
                                  Run PCA
                                </button>
                              </div>
                            )}
                          </div>

                          {pcaDataset === 'custom' && (
                            <DatasetUploadPanel
                              topicId="pca"
                              onDataLoaded={(data) => {
                                setCustomPCAData(data);
                                runPCA({ dataset: 'custom' }, data).then(res => {
                                  setPcaResults(res);
                                  setRunHistory(prev => [{
                                    id: prev.length + 1,
                                    dataset: 'Custom CSV/JSON',
                                    metric: res.explained_variance[0],
                                    time: new Date().toLocaleTimeString()
                                  }, ...prev]);
                                  analyzeWithDrFox(res, 'pca');
                                });
                              }}
                              isDarkMode={isDarkMode}
                            />
                          )}

                          <PCAVisualization 
                            data={pcaResults} 
                            isLoading={isLoading} 
                            isDarkMode={isDarkMode}
                          />
                        </div>
                      ) : (
                        <div className="p-20 text-center glass-card rounded-[2rem] border border-white/10">
                          <Icons.Construction className="mx-auto text-orange-500/20 mb-4 w-12 h-12" />
                          <p className="opacity-40 font-bold">The Visual Sandbox for {topic.name} is under construction.</p>
                        </div>
                      )}

                      <div className="grid md:grid-cols-2 gap-8">
                        <div className="p-8 rounded-[2.5rem] glass-card border border-orange-500/20 bg-orange-500/5 flex flex-col h-full min-h-[350px]">
                          <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center text-white shadow-lg"><Icons.Bot /></div>
                              <div><h4 className={`font-black text-sm uppercase tracking-widest ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Dr. Fox Analysis</h4><span className="text-[10px] opacity-40 font-bold">Neural Insight Protocol</span></div>
                            </div>
                            {isAnalyzing && <Icons.Loader className="animate-spin text-orange-500" />}
                          </div>
                          <div className="flex-grow text-sm opacity-80 leading-relaxed italic overflow-y-auto custom-scrollbar pr-2">
                            {drFoxAnalysis ? <p className={`whitespace-pre-line ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{drFoxAnalysis}</p> : <div className="h-full flex flex-col items-center justify-center opacity-30 text-center"><Icons.Sparkles className="mb-2"/><p>Run the sandbox to engage <br/>Dr. Fox's analytical cores.</p></div>}
                          </div>
                        </div>

                        <div className={`p-8 rounded-[2.5rem] glass-card flex flex-col h-full min-h-[350px] ${isDarkMode ? 'border border-white/10' : 'border border-orange-500/10 bg-white/45'}`}>
                          <h4 className={`font-black text-sm uppercase tracking-widest mb-6 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                            <Icons.TrendingUp className="text-orange-500"/> 
                            {topic.id === 'kmeans' ? 'Silhouette Score Trend' : topic.id === 'pca' ? 'Primary PC Variance' : 'Pattern Mining Volume'}
                          </h4>
                          <div className="flex-grow">
                            {runHistory.length > 1 ? (
                              <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={[...runHistory].reverse()}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                  <XAxis dataKey="id" hide />
                                  <YAxis hide />
                                  <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '12px', fontSize: '10px' }} />
                                  <Line type="monotone" dataKey="metric" stroke="#FF7E06" strokeWidth={3} dot={{ fill: '#FF7E06', r: 4 }} activeDot={{ r: 6 }} />
                                </LineChart>
                              </ResponsiveContainer>
                            ) : <div className="h-full flex items-center justify-center opacity-30 text-xs font-bold uppercase">Awaiting multiple runs...</div>}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="p-12 rounded-[3rem] glass-card border border-white/10 bg-orange-500/5 text-center">
                        <Icons.Code size={48} className="text-orange-500 mx-auto mb-6" />
                        <h3 className="text-3xl font-black mb-4">Neural Code Interpreter</h3>
                        <p className="max-w-xl mx-auto opacity-60 mb-10">
                          Step out of the visual interface and into the IDE. Master the implementation logic for {topic.name} using our AI-guided Python coding environment.
                        </p>
                        <button 
                          onClick={() => setActiveCodingAlgo(topic.id as any)}
                          className="px-12 py-4 bg-orange-500 text-white rounded-[2rem] font-black shadow-xl shadow-orange-500/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 mx-auto"
                        >
                          <Icons.Play size={20} /> Open Coding Lab
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'questions' && (
                <div className="space-y-8">
                  <h2 className="text-3xl font-black flex items-center gap-3"><Icons.HelpCircle className="text-orange-500" /> Mastery Exam Prep</h2>
                  {renderQuestionBank()}
                </div>
              )}

              {activeTab === 'adaptive-quiz' && (
                <div className="space-y-8 text-center py-20">
                  <Icons.BrainCircuit size={64} className="text-orange-500 mx-auto mb-6 animate-pulse" />
                  <h2 className="text-4xl font-black mb-4">The Adaptive Proving Ground</h2>
                  <p className="max-w-xl mx-auto opacity-60 text-lg mb-10">
                    Dr. Fox will tailor a sequence of questions designed to test your actual cognitive depth on {topic.name}. Performance here directly impacts your global mastery rank.
                  </p>
                  <button 
                    onClick={handleStartAdaptiveQuiz}
                    className="px-16 py-5 bg-orange-500 text-white rounded-[2rem] font-black shadow-2xl hover:bg-orange-600 transition-all flex items-center gap-3 mx-auto active:scale-95"
                  >
                    <Icons.Zap /> Begin Evaluation
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default TopicDetail;
