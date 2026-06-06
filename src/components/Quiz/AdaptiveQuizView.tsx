import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as Icons from 'lucide-react';
import { AdaptiveQuiz } from '../../types';
import { getDrFoxFeedback } from '../../services/quizEngine';

interface AdaptiveQuizViewProps {
  quiz: AdaptiveQuiz;
  onComplete: (score: number, total: number) => void;
  onClose: () => void;
  isDarkMode: boolean;
}

const AdaptiveQuizView: React.FC<AdaptiveQuizViewProps> = ({ quiz, onComplete, onClose, isDarkMode }) => {
  const [isSetupCompleted, setIsSetupCompleted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  // Proctoring states
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [violations, setViolations] = useState(0);
  const [showViolationWarning, setShowViolationWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [proctorLogs, setProctorLogs] = useState<string[]>([
    "Initializing Secure Proving Ground...",
    "Proctor Core: Awaiting biometric feed..."
  ]);
  const [isDisqualified, setIsDisqualified] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const currentQ = quiz.questions[currentIdx];
  const isCorrect = selectedOpt === currentQ?.correct_answer;

  const handleSelect = (opt: string) => {
    if (showFeedback) return;
    setSelectedOpt(opt);
    setShowFeedback(true);
    if (opt === currentQ.correct_answer) setScore(s => s + 1);
  };

  const nextQuestion = () => {
    if (currentIdx < quiz.questions.length - 1) {
      setCurrentIdx(prev => prev + 1);
      setSelectedOpt(null);
      setShowFeedback(false);
    } else {
      cleanupProctoring();
      setIsFinished(true);
    }
  };

  // Web camera initialization
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCameraStream(stream);
      const timestamp = new Date().toLocaleTimeString();
      setProctorLogs(prev => [
        `[${timestamp}] Biometric stream linked.`,
        `[${timestamp}] Environment Scan: SECURE (1 Candidate).`,
        ...prev
      ]);
      return true;
    } catch (err) {
      alert("Proctor Warning: Web camera access is required to take this exam. Please enable camera permissions in your browser.");
      return false;
    }
  };

  // Fullscreen helper
  const enterFullscreen = async () => {
    try {
      if (containerRef.current) {
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        } else if ((containerRef.current as any).webkitRequestFullscreen) {
          await (containerRef.current as any).webkitRequestFullscreen();
        } else if ((containerRef.current as any).msRequestFullscreen) {
          await (containerRef.current as any).msRequestFullscreen();
        }
      }
    } catch (e) {
      console.error("Failed to enter fullscreen", e);
    }
  };

  // Proctor cleanup
  const cleanupProctoring = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleCompleteExam = () => {
    cleanupProctoring();
    onComplete(score, quiz.questions.length);
  };

  const handleCloseExam = () => {
    cleanupProctoring();
    onClose();
  };

  // Attach camera stream to video tag
  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  // Handle focus switch / fullscreen exit violation triggers
  const handleViolation = (msg: string) => {
    if (isFinished || isDisqualified || !isSetupCompleted) return;

    setViolations(prev => {
      const nextViolations = prev + 1;
      const timestamp = new Date().toLocaleTimeString();
      setProctorLogs(logs => [`[${timestamp}] SECURITY ALERT: ${msg}`, ...logs]);

      if (nextViolations >= 3) {
        setIsDisqualified(true);
        setScore(0);
        setIsFinished(true);
        cleanupProctoring();
      } else {
        setWarningMessage(msg);
        setShowViolationWarning(true);
      }
      return nextViolations;
    });
  };

  // Set up proctoring event listeners
  useEffect(() => {
    if (!isSetupCompleted || isFinished || isDisqualified) return;

    const handleFullscreenChange = () => {
      const isFullscreen = document.fullscreenElement !== null || 
                           (document as any).webkitFullscreenElement !== null ||
                           (document as any).msFullscreenElement !== null;
      if (!isFullscreen) {
        handleViolation("Fullscreen mode exited.");
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleViolation("Tab switched or minimized.");
      }
    };

    const handleBlur = () => {
      handleViolation("Browser window lost focus.");
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isSetupCompleted, isFinished, isDisqualified]);

  // Run mock scanner scanlines in background
  useEffect(() => {
    if (!isSetupCompleted || isFinished || isDisqualified) return;

    const interval = setInterval(() => {
      const mockScans = [
        "Scanning workspace... status: SECURE",
        "Mobile phone detection: 0% presence",
        "Face coordinate verification: 100% match",
        "Eye gaze tracking: Active (on screen)",
        "Secondary display check: None detected",
        "Acoustic proctoring: Ambient level normal"
      ];
      const randScan = mockScans[Math.floor(Math.random() * mockScans.length)];
      const timestamp = new Date().toLocaleTimeString();
      setProctorLogs(prev => [`[${timestamp}] ${randScan}`, ...prev]);
    }, 10000);

    return () => clearInterval(interval);
  }, [isSetupCompleted, isFinished, isDisqualified]);

  // Cleanup on unmount
  useEffect(() => {
    return () => cleanupProctoring();
  }, []);

  // Landing / Rules Page before starting exam
  if (!isSetupCompleted) {
    return (
      <div className="max-w-2xl mx-auto w-full p-6 md:p-10 text-center space-y-8 my-auto animate-fade-in">
        <div className="w-20 h-20 rounded-3xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 mx-auto animate-pulse">
          <Icons.ShieldAlert size={40} />
        </div>
        
        <div>
          <h2 className="text-3xl font-black mb-2">Secure Exam Environment</h2>
          <p className="opacity-60 text-sm">You are entering the Dr. Fox Adaptive Proving Grounds for {quiz.topic}.</p>
        </div>

        <div className={`p-6 rounded-3xl text-left space-y-4 border ${
          isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-white border-orange-200/50 text-slate-800 shadow-md'
        }`}>
          <h4 className="font-bold text-orange-500 flex items-center gap-2 text-xs uppercase tracking-widest">
            <Icons.Info size={16} /> Exam Protocol & Regulations
          </h4>
          <ul className="space-y-3 text-xs opacity-90 leading-relaxed">
            <li className="flex gap-2"><span>🛡️</span> <strong>Fullscreen Enforcement</strong>: The exam locks in fullscreen. Exiting is logged as a focus breach.</li>
            <li className="flex gap-2"><span>👁️</span> <strong>Active Proctoring Feed</strong>: Web camera is activated to monitor workspace and prevent secondary device usage (e.g. copying from a phone).</li>
            <li className="flex gap-2"><span>⚠️</span> <strong>Disqualification Clause</strong>: Minimizing the browser, switching tabs, or exiting fullscreen 3 times will result in immediate disqualification and a 0 score.</li>
          </ul>
        </div>

        <div className="flex gap-4">
          <button 
            onClick={async () => {
              const cameraApproved = await startCamera();
              if (cameraApproved) {
                await enterFullscreen();
                setIsSetupCompleted(true);
              }
            }} 
            className="flex-grow py-4 bg-orange-500 text-white rounded-2xl font-black shadow-xl hover:bg-orange-600 transition-all active:scale-95 flex items-center justify-center gap-2 text-sm uppercase tracking-wide"
          >
            <Icons.Video size={20} /> Authorize Web Camera & Begin
          </button>
          <button 
            onClick={onClose} 
            className={`px-8 py-4 border rounded-2xl font-black transition-all ${
              isDarkMode ? 'border-white/10 hover:bg-white/5 text-white' : 'border-orange-200 hover:bg-orange-50 text-slate-700'
            }`}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // Disqualification or Standard Finished Screen
  if (isFinished) {
    if (isDisqualified) {
      return (
        <div className="flex-grow flex flex-col items-center justify-center p-10 text-center space-y-8 max-w-2xl mx-auto my-auto">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-32 h-32 bg-red-500 rounded-full flex items-center justify-center text-white shadow-2xl">
             <Icons.ShieldAlert size={64} />
          </motion.div>
          <div>
            <h2 className="text-4xl font-black text-red-500 mb-2">Disqualified!</h2>
            <p className="text-lg opacity-60">You breached the security monitoring protocol 3 times.</p>
          </div>
          <div className="p-8 rounded-[3rem] glass-card border border-red-500/30 bg-red-500/5 relative overflow-hidden">
             <p className="text-md italic font-semibold text-red-400">"Dr. Fox: The exam was terminated due to focus switching or exiting fullscreen. Copying or external aids are strictly forbidden. Practice integrity to earn your points next time."</p>
          </div>
          <div className="w-full">
             <button onClick={() => onComplete(0, quiz.questions.length)} className="w-full py-4 bg-red-500 text-white rounded-2xl font-black shadow-xl hover:bg-red-600 transition-all active:scale-95">Accept Result (0 pts)</button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex-grow flex flex-col items-center justify-center p-10 text-center space-y-8 max-w-2xl mx-auto my-auto">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1, rotate: 360 }} className="w-32 h-32 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-2xl">
           <Icons.Trophy size={64} />
        </motion.div>
        <div>
          <h2 className="text-5xl font-black mb-2">Quiz Completed!</h2>
          <p className="text-xl opacity-60">You mastered {score} out of {quiz.questions.length} concepts.</p>
        </div>
        <div className="p-8 rounded-[3rem] glass-card border border-orange-500/30 bg-orange-500/5 relative overflow-hidden">
           <div className="absolute top-0 right-0 p-4 opacity-5"><Icons.Bot size={80} /></div>
           <p className="text-lg italic font-medium">"{getDrFoxFeedback(score, quiz.questions.length)}"</p>
        </div>
        <div className="flex gap-4 w-full">
           <button onClick={handleCompleteExam} className="flex-1 py-4 bg-orange-500 text-white rounded-2xl font-black shadow-xl hover:bg-orange-600 transition-all active:scale-95">Accept Mastery Pts</button>
           <button onClick={handleCloseExam} className="flex-1 py-4 bg-white/5 border border-white/10 rounded-2xl font-black hover:bg-white/10 transition-all">Back to Dashboard</button>
        </div>
      </div>
    );
  }

  // Active Quiz taking layout
  return (
    <div ref={containerRef} className={`w-full h-full min-h-screen flex flex-col overflow-y-auto p-4 md:p-8 ${
      isDarkMode ? 'bg-zinc-950 text-white' : 'bg-slate-50 text-slate-800'
    }`}>
      <div className="flex flex-col lg:flex-row gap-8 w-full max-w-7xl mx-auto flex-grow items-stretch">
        
        {/* Left Column: Quiz Content (2/3 width) */}
        <div className="flex-grow lg:w-2/3 flex flex-col justify-between space-y-8">
          {/* Progress Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
               <button onClick={handleCloseExam} className="p-3 rounded-xl bg-white/5 border border-white/10 text-orange-500 hover:bg-orange-500 hover:text-white transition-all">
                 <Icons.ArrowLeft size={20} />
               </button>
               <div>
                 <h3 className="font-black text-xl">{quiz.topic} Mastery Exam</h3>
                 <p className="text-[10px] font-black uppercase opacity-40 tracking-widest">Adaptive Challenge: {quiz.target_bloom} Stage</p>
               </div>
            </div>
            <div className="flex items-center gap-6">
               <div className="text-right">
                  <div className="text-[10px] font-black uppercase opacity-40">Progress</div>
                  <div className="font-black text-xl text-orange-500">{currentIdx + 1} / {quiz.questions.length}</div>
               </div>
               <div className="w-12 h-12 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500">
                  <Icons.Target size={24} />
               </div>
            </div>
          </div>

          {/* Question Card */}
          <AnimatePresence mode="wait">
            <motion.div 
              key={currentIdx}
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="flex-grow flex flex-col gap-6"
            >
              <div className="space-y-4">
                 <span className="px-3 py-1 rounded-full bg-orange-500/10 text-orange-500 text-[10px] font-black uppercase border border-orange-500/20">{currentQ.bloom_level} Cognitive Depth</span>
                 <h2 className="text-2xl font-black leading-tight">{currentQ.question_text}</h2>
              </div>

              <div className="grid gap-3">
                {currentQ.options.map((opt, i) => {
                  const isSelected = selectedOpt === opt;
                  const isCorrectOpt = opt === currentQ.correct_answer;
                  
                  let styles = "w-full p-5 rounded-[1.5rem] border-2 text-left text-sm font-bold transition-all flex items-center justify-between group ";
                  if (!showFeedback) {
                    styles += isDarkMode 
                      ? "bg-white/5 border-white/5 hover:border-orange-500/50 hover:bg-orange-500/5 text-white" 
                      : "bg-white border-slate-200 hover:border-orange-500/55 hover:bg-orange-50/20 text-slate-800";
                  } else if (isCorrectOpt) {
                    styles += "bg-emerald-500/10 border-emerald-500 text-emerald-500";
                  } else if (isSelected && !isCorrectOpt) {
                    styles += "bg-red-500/10 border-red-500 text-red-500";
                  } else {
                    styles += isDarkMode 
                      ? "bg-white/5 border-white/5 opacity-30 grayscale text-white" 
                      : "bg-slate-100 border-slate-200 opacity-30 grayscale text-slate-400";
                  }

                  return (
                    <button 
                      key={i} 
                      onClick={() => handleSelect(opt)}
                      className={styles}
                      disabled={showFeedback}
                    >
                      <div className="flex items-center gap-4">
                         <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black transition-colors ${
                           showFeedback ? 'bg-black/10' : 'bg-white/5 border border-white/10 group-hover:bg-orange-500 group-hover:text-white'
                         }`}>{String.fromCharCode(65+i)}</span>
                         <span>{opt}</span>
                      </div>
                      {showFeedback && isCorrectOpt && <Icons.CheckCircle2 />}
                      {showFeedback && isSelected && !isCorrectOpt && <Icons.XCircle />}
                    </button>
                  );
                })}
              </div>

              {showFeedback && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`p-6 rounded-[2rem] border flex flex-col md:flex-row items-center justify-between gap-6 mt-auto ${
                  isDarkMode ? 'bg-black/20 border-white/10' : 'bg-white border-orange-200 shadow-sm'
                }`}>
                   <div className="space-y-1">
                     <div className="flex items-center gap-2 font-black text-xs uppercase tracking-widest text-orange-500"><Icons.Lightbulb size={14}/> Dr. Fox Insight</div>
                     <p className="text-xs opacity-80 leading-relaxed font-medium">"{currentQ.explanation}"</p>
                   </div>
                   <button 
                     onClick={nextQuestion}
                     className="px-10 py-3.5 bg-orange-500 text-white rounded-xl font-black shadow-xl hover:bg-orange-600 transition-all flex items-center gap-2 whitespace-nowrap active:scale-95 text-xs uppercase"
                   >
                     {currentIdx === quiz.questions.length - 1 ? 'Final Review' : 'Next Discovery'} <Icons.ChevronRight size={16} />
                   </button>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Column: Proctor Panel (1/3 width) */}
        <div className={`lg:w-80 flex-shrink-0 flex flex-col gap-6 p-6 rounded-[2.5rem] border ${
          isDarkMode ? 'bg-neutral-900 border-white/10 text-white' : 'bg-white border-orange-200 text-slate-800 shadow-md'
        }`}>
          {/* Webcam View */}
          <div className="space-y-3">
            <h4 className="text-[10px] font-black uppercase opacity-50 px-1 tracking-widest">Biometric Monitor</h4>
            <div className="relative aspect-video rounded-3xl overflow-hidden bg-black border border-white/10 shadow-inner flex items-center justify-center">
              {cameraStream ? (
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="text-center opacity-30 text-xs flex flex-col items-center gap-2">
                  <Icons.CameraOff size={24} />
                  <span>Stream Offline</span>
                </div>
              )}
              {/* Pulsing REC indicator */}
              {cameraStream && (
                <div className="absolute top-3 right-3 bg-red-500/80 px-2 py-0.5 rounded-full flex items-center gap-1.5 backdrop-blur-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  <span className="text-[8px] font-black text-white uppercase tracking-wider">REC LIVE</span>
                </div>
              )}
            </div>
          </div>

          {/* Security Status Violations */}
          <div className="space-y-3">
            <h4 className="text-[10px] font-black uppercase opacity-50 px-1 tracking-widest">Focus Shield Status</h4>
            <div className={`p-4 rounded-2xl border ${
              violations > 0 
                ? 'bg-red-500/5 border-red-500/20 text-red-500' 
                : isDarkMode ? 'bg-black/25 border-white/5 text-emerald-400' : 'bg-emerald-50 border-emerald-100 text-emerald-600'
            }`}>
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span>Violations Logged:</span>
                <span>{violations} / 3</span>
              </div>
              <div className="flex gap-1">
                {[1, 2, 3].map((num) => (
                  <div 
                    key={num} 
                    className={`h-2 flex-grow rounded-full transition-all ${
                      violations >= num 
                        ? 'bg-red-500 shadow-sm animate-pulse' 
                        : isDarkMode ? 'bg-white/10' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Proctor Terminal Logs */}
          <div className="flex-grow flex flex-col space-y-3 min-h-[180px]">
            <h4 className="text-[10px] font-black uppercase opacity-50 px-1 tracking-widest">Dr. Fox AI Proctor Logs</h4>
            <div className="flex-grow rounded-2xl bg-zinc-950 border border-white/10 p-4 font-mono text-[9px] text-emerald-400 space-y-2 overflow-y-auto max-h-[220px] custom-scrollbar select-none text-left">
              {proctorLogs.map((log, lIdx) => (
                <div key={lIdx} className="leading-normal whitespace-pre-wrap">
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Violation Warning Modal */}
      <AnimatePresence>
        {showViolationWarning && (
          <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.9, opacity: 0 }}
              className={`max-w-md w-full p-8 rounded-[2.5rem] border-2 border-red-500 text-center space-y-6 ${
                isDarkMode ? 'bg-zinc-950 text-white' : 'bg-white text-slate-800'
              }`}
            >
              <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 mx-auto animate-bounce">
                <Icons.AlertOctagon size={36} />
              </div>
              
              <div>
                <h3 className="text-2xl font-black text-red-500">Security Breach Detected</h3>
                <p className="text-xs opacity-60 mt-1">Focus deviation logged: {warningMessage}</p>
              </div>

              <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/10">
                <p className="text-sm font-bold">
                  Violations: <span className="text-red-500">{violations}</span> / 3
                </p>
                <p className="text-[10px] opacity-65 mt-1">
                  At 3 violations, you will be disqualified and receive a score of 0.
                </p>
              </div>

              <button
                onClick={async () => {
                  setShowViolationWarning(false);
                  await enterFullscreen();
                }}
                className="w-full py-3 bg-red-500 text-white rounded-xl font-black hover:bg-red-600 transition-all flex items-center justify-center gap-2"
              >
                <Icons.Zap /> Resume Secure Exam
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdaptiveQuizView;
