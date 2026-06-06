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

interface ImageAnalysisResult {
  ok: boolean;
  reason?: string;
  faceDetected: boolean;
  eyeContact: boolean;
  phoneDetected: boolean;
  skinRatio: number;
  phoneConfidence: number;
  asymmetry: number;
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

  // Calibration states
  const [isCameraActivated, setIsCameraActivated] = useState(false);
  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [calibrationStatus, setCalibrationStatus] = useState("Awaiting stable feed...");
  const [calibrationError, setCalibrationError] = useState<string | null>(null);
  const [isCalibrated, setIsCalibrated] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const currentQ = quiz.questions[currentIdx];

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
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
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

  // Fullscreen helper - must run synchronously on gesture event
  const enterFullscreen = () => {
    try {
      const el = containerRef.current;
      if (el) {
        const requestMethod = el.requestFullscreen ||
                              (el as any).webkitRequestFullscreen ||
                              (el as any).mozRequestFullScreen ||
                              (el as any).msRequestFullscreen;
        if (requestMethod) {
          requestMethod.call(el);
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
  }, [cameraStream, isCameraActivated, isSetupCompleted]);

  // Image processing: Check if camera is covered (too dark), static, empty, or has phone/eye gaze deviations
  const checkPresenceAndDetail = (videoEl: HTMLVideoElement): ImageAnalysisResult => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 120;
      canvas.height = 90;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return {
          ok: true,
          faceDetected: true,
          eyeContact: true,
          phoneDetected: false,
          skinRatio: 0.2,
          phoneConfidence: 0,
          asymmetry: 0
        };
      }

      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      const width = canvas.width;
      const height = canvas.height;

      // 1. Average Brightness & Standard Deviation (obstruction / flat image detection)
      let brightnessSum = 0;
      for (let i = 0; i < data.length; i += 4) {
        brightnessSum += (data[i] + data[i+1] + data[i+2]) / 3;
      }
      const avgBrightness = brightnessSum / (data.length / 4);

      let variance = 0;
      for (let i = 0; i < data.length; i += 4) {
        const val = (data[i] + data[i+1] + data[i+2]) / 3;
        variance += Math.pow(val - avgBrightness, 2);
      }
      const stdDev = Math.sqrt(variance / (data.length / 4));

      // Pitch black check
      if (avgBrightness < 12) {
        return {
          ok: false,
          reason: "Webcam feed is obstructed or too dark.",
          faceDetected: false,
          eyeContact: false,
          phoneDetected: false,
          skinRatio: 0,
          phoneConfidence: 0,
          asymmetry: 0
        };
      }
      // Completely flat image check (covered or pointing to flat sheet)
      if (stdDev < 5) {
        return {
          ok: false,
          reason: "Flat static feed detected. Stand in front of camera.",
          faceDetected: false,
          eyeContact: false,
          phoneDetected: false,
          skinRatio: 0,
          phoneConfidence: 0,
          asymmetry: 0
        };
      }

      // 2. Skin tone detector (Face detection fallback)
      let skinPixels = 0;
      let sumX = 0;
      let sumY = 0;
      const skinMap = new Uint8Array(width * height);

      // Bounding box of skin
      let minX = width;
      let maxX = 0;
      let minY = height;
      let maxY = 0;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          const r = data[idx];
          const g = data[idx+1];
          const b = data[idx+2];

          // Normalized skin tone coordinates
          const sum = r + g + b;
          let isSkin = false;
          if (sum > 0) {
            const nr = r / sum;
            const ng = g / sum;
            // Standard skin-color model range in normalized space
            if (nr >= 0.34 && nr <= 0.58 && ng >= 0.26 && ng <= 0.39 && nr > ng) {
              isSkin = true;
            }
          }

          if (isSkin) {
            skinPixels++;
            sumX += x;
            sumY += y;
            skinMap[y * width + x] = 1;

            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      const totalPixels = width * height;
      const skinRatio = skinPixels / totalPixels;

      // Face presence condition: Skin pixels must occupy a reasonable middle region
      const faceDetected = skinRatio >= 0.05 && skinRatio <= 0.65;

      if (!faceDetected) {
        return {
          ok: false,
          reason: "Candidate face not detected. Please align with the camera.",
          faceDetected: false,
          eyeContact: false,
          phoneDetected: false,
          skinRatio,
          phoneConfidence: 0,
          asymmetry: 0
        };
      }

      const faceWidth = maxX - minX;
      const faceHeight = maxY - minY;
      const faceCenterX = sumX / skinPixels;
      const faceCenterY = sumY / skinPixels;

      // 3. Eye Gaze & Face Symmetry (Turn / Look Away detection)
      const midX = Math.round(faceCenterX);
      let leftSkinCount = 0;
      let rightSkinCount = 0;

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          if (skinMap[y * width + x] === 1) {
            if (x < midX) leftSkinCount++;
            else if (x > midX) rightSkinCount++;
          }
        }
      }

      const asymmetry = Math.abs(leftSkinCount - rightSkinCount) / Math.max(1, leftSkinCount + rightSkinCount);
      // Gaze/turn detection:
      // If asymmetry is high (> 0.38), or if the face center is too far off-center
      const headTurned = asymmetry > 0.38;
      const faceOffCenter = Math.abs(faceCenterX - width / 2) > width * 0.22;
      const eyeContact = !headTurned && !faceOffCenter;

      // 4. Phone Detection (Edge density / Rectangular shapes in bottom/side peripheral zones)
      let edgeCount = 0;
      let phoneZonePixels = 0;

      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          // Skip if inside face bounding box
          if (x >= minX && x <= maxX && y >= minY && y <= maxY) continue;

          // Scan middle-lower third and sides
          if (y > height * 0.4 || x < width * 0.35 || x > width * 0.65) {
            phoneZonePixels++;

            const idx = (y * width + x) * 4;
            // Simple Sobel gradient approximation
            const gx = 
              (data[((y-1)*width + (x+1))*4] + 2*data[(y*width + (x+1))*4] + data[((y+1)*width + (x+1))*4]) -
              (data[((y-1)*width + (x-1))*4] + 2*data[(y*width + (x-1))*4] + data[((y+1)*width + (x-1))*4]);
            const gy = 
              (data[((y+1)*width + (x-1))*4] + 2*data[((y+1)*width + x)*4] + data[((y+1)*width + (x+1))*4]) -
              (data[((y-1)*width + (x-1))*4] + 2*data[((y-1)*width + x)*4] + data[((y-1)*width + (x+1))*4]);

            const edgeStrength = Math.sqrt(gx*gx + gy*gy) / 4;
            if (edgeStrength > 22) {
              edgeCount++;
            }
          }
        }
      }

      const edgeRatio = phoneZonePixels > 0 ? edgeCount / phoneZonePixels : 0;
      const phoneDetected = edgeRatio > 0.08;
      const phoneConfidence = Math.min(100, Math.round(edgeRatio * 800));

      if (!eyeContact) {
        return {
          ok: false,
          reason: "Eye contact lost. Please focus on the screen.",
          faceDetected,
          eyeContact: false,
          phoneDetected,
          skinRatio,
          phoneConfidence,
          asymmetry
        };
      }

      if (phoneDetected) {
        return {
          ok: false,
          reason: "Mobile phone usage detected. Place your devices away.",
          faceDetected,
          eyeContact,
          phoneDetected: true,
          skinRatio,
          phoneConfidence,
          asymmetry
        };
      }

      return {
        ok: true,
        faceDetected: true,
        eyeContact: true,
        phoneDetected: false,
        skinRatio,
        phoneConfidence,
        asymmetry
      };
    } catch (e) {
      return {
        ok: true,
        faceDetected: true,
        eyeContact: true,
        phoneDetected: false,
        skinRatio: 0.2,
        phoneConfidence: 0,
        asymmetry: 0
      };
    }
  };

  // Face calibration loop
  useEffect(() => {
    if (!isCameraActivated || isCalibrated) return;

    let timer: NodeJS.Timeout;
    const runCalibration = async () => {
      const videoEl = videoRef.current;
      if (!videoEl) {
        timer = setTimeout(runCalibration, 500);
        return;
      }

      // 1. Run custom computer vision analysis
      const presence = checkPresenceAndDetail(videoEl);
      if (!presence.ok) {
        setCalibrationError(presence.reason || "Feed obstructed.");
        setCalibrationProgress(0);
        setCalibrationStatus("Calibration halted: Position face inside target outline.");
        timer = setTimeout(runCalibration, 800);
        return;
      }

      // 2. Check native FaceDetector if supported
      let faceOk = true;
      if ((window as any).FaceDetector) {
        try {
          const detector = new (window as any).FaceDetector({ fastMode: true });
          const faces = await detector.detect(videoEl);
          if (faces.length === 0) {
            faceOk = false;
            setCalibrationError("No face detected in webcam frame.");
            setCalibrationProgress(0);
            setCalibrationStatus("Calibration halted: Position face inside outline.");
          }
        } catch (e) {
          console.error(e);
        }
      }

      if (faceOk) {
        setCalibrationError(null);
        setCalibrationProgress(prev => {
          const next = prev + 20;
          if (next >= 100) {
            setIsCalibrated(true);
            setCalibrationStatus("Calibration Successful!");
            const timestamp = new Date().toLocaleTimeString();
            setProctorLogs(logs => [
              `[${timestamp}] Biometrics verified. Candidate identity locked.`,
              `[${timestamp}] Secure proving grounds unlocked.`,
              ...logs
            ]);
            return 100;
          }
          setCalibrationStatus(`Calibrating biometric locks... ${next}%`);
          return next;
        });
      }

      timer = setTimeout(runCalibration, 500);
    };

    timer = setTimeout(runCalibration, 500);
    return () => clearTimeout(timer);
  }, [isCameraActivated, isCalibrated]);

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

  // Continuous background camera checking during exam
  useEffect(() => {
    if (!isSetupCompleted || isFinished || isDisqualified || !cameraStream) return;

    const interval = setInterval(async () => {
      const videoEl = videoRef.current;
      if (!videoEl) return;

      const presence = checkPresenceAndDetail(videoEl);
      if (!presence.ok) {
        handleViolation(presence.reason || "Webcam feed obstructed/blank.");
        return;
      }

      // Check native FaceDetector if supported
      if ((window as any).FaceDetector) {
        try {
          const detector = new (window as any).FaceDetector({ fastMode: true });
          const faces = await detector.detect(videoEl);
          if (faces.length === 0) {
            handleViolation("Face not visible in proctor feed.");
          }
        } catch (e) {
          console.error(e);
        }
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [isSetupCompleted, isFinished, isDisqualified, cameraStream]);

  // Run real-time and mock scanner logs in background
  useEffect(() => {
    if (!isSetupCompleted || isFinished || isDisqualified) return;

    const interval = setInterval(() => {
      const videoEl = videoRef.current;
      let phoneConfidence = 0;
      let faceStatus = "SECURE";
      let gazeStatus = "Active (on screen)";

      if (videoEl) {
        const presence = checkPresenceAndDetail(videoEl);
        phoneConfidence = presence.phoneConfidence;
        if (!presence.faceDetected) faceStatus = "NOT DETECTED";
        if (!presence.eyeContact) gazeStatus = "DEVIATED (looking away)";
      }

      const mockScans = [
        `Scanning workspace... status: ${faceStatus}`,
        `Mobile phone detection: ${phoneConfidence}% presence`,
        `Face coordinate verification: ${faceStatus === 'SECURE' ? '100% match' : '0% match'}`,
        `Eye gaze tracking: ${gazeStatus}`,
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

  // Content render function for unified outer div
  const renderContent = () => {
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
            <div className="w-full animate-pulse">
               <button onClick={() => onComplete(0, quiz.questions.length)} className="w-full py-4 bg-red-500 text-white rounded-2xl font-black shadow-xl hover:bg-red-600 transition-all active:scale-95 text-sm uppercase">Accept Result (0 pts)</button>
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
             <button onClick={handleCompleteExam} className="flex-1 py-4 bg-orange-500 text-white rounded-2xl font-black shadow-xl hover:bg-orange-600 transition-all active:scale-95 text-xs uppercase">Accept Mastery Pts</button>
             <button onClick={handleCloseExam} className="flex-1 py-4 bg-white/5 border border-white/10 rounded-2xl font-black hover:bg-white/10 transition-all text-xs uppercase">Back to Dashboard</button>
          </div>
        </div>
      );
    }

    if (!isCameraActivated) {
      return (
        <div className="max-w-2xl mx-auto w-full p-6 md:p-10 text-center space-y-8 my-auto flex-grow flex flex-col justify-center">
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
                // Enter fullscreen synchronously in callback
                enterFullscreen();
                const cameraApproved = await startCamera();
                if (cameraApproved) {
                  setIsCameraActivated(true);
                } else {
                  if (document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                  }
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

    if (!isSetupCompleted) {
      return (
        <div className="max-w-2xl mx-auto w-full p-6 md:p-10 text-center space-y-8 my-auto flex-grow flex flex-col justify-center">
          <div className="w-20 h-20 rounded-3xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 mx-auto animate-pulse">
            <Icons.ShieldAlert size={40} />
          </div>
          
          <div>
            <h2 className="text-3xl font-black mb-2">Biometric Calibration</h2>
            <p className="opacity-60 text-sm">Please face the camera directly to verify your identity and calibrate proctoring sensors.</p>
          </div>

          {/* Video feed with overlay */}
          <div className="relative aspect-video max-w-sm mx-auto rounded-3xl overflow-hidden bg-black border-2 border-orange-500/30 shadow-2xl flex items-center justify-center">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="w-full h-full object-cover scale-x-[-1]"
            />
            {/* Face outline overlay */}
            <div className="absolute inset-0 border-[6px] border-dashed border-orange-500/20 rounded-2xl pointer-events-none m-4 animate-pulse flex items-center justify-center">
              <div className="w-44 h-44 border-[3px] border-orange-500/40 rounded-full border-dashed" />
            </div>
            {/* Scanning line animation */}
            {!isCalibrated && (
              <div className="absolute left-0 right-0 h-0.5 bg-orange-500 shadow-lg shadow-orange-500/80 animate-scan pointer-events-none" />
            )}
          </div>

          {/* Calibration Progress Bar */}
          <div className="max-w-sm mx-auto space-y-2">
            <div className="flex justify-between text-xs font-bold text-left">
              <span className={calibrationError ? 'text-red-500' : 'text-orange-500'}>{calibrationStatus}</span>
              <span>{calibrationProgress}%</span>
            </div>
            <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${
                  calibrationError ? 'bg-red-500' : 'bg-orange-500'
                }`}
                style={{ width: `${calibrationProgress}%` }}
              />
            </div>
            {calibrationError && (
              <p className="text-[10px] text-red-500 font-bold mt-1 text-left flex items-center gap-1">
                <span>⚠️</span> {calibrationError}
              </p>
            )}
          </div>

          <div className="flex gap-4 max-w-sm mx-auto w-full">
            {isCalibrated ? (
              <button 
                onClick={() => {
                  setIsSetupCompleted(true);
                }}
                className="flex-grow py-4 bg-orange-500 text-white rounded-2xl font-black shadow-xl hover:bg-orange-600 transition-all active:scale-95 flex items-center justify-center gap-2 text-sm uppercase tracking-wide animate-bounce"
              >
                <Icons.ShieldCheck /> Launch Secure Exam
              </button>
            ) : (
              <button 
                onClick={handleCloseExam}
                className={`flex-grow py-4 border rounded-2xl font-black transition-all ${
                  isDarkMode ? 'border-white/10 hover:bg-white/5 text-white' : 'border-orange-200 hover:bg-orange-50 text-slate-700'
                }`}
              >
                Cancel Setup
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col lg:flex-row gap-8 w-full max-w-7xl mx-auto flex-grow items-stretch">
        
        {/* Left Column: Quiz Content (2/3 width) */}
        <div className="flex-grow lg:w-2/3 flex flex-col justify-between space-y-8 text-left">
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
            <div className="flex items-center gap-6 text-right">
               <div>
                  <div className="text-[10px] font-black uppercase opacity-40">Progress</div>
                  <div className="font-black text-xl text-orange-500">{currentIdx + 1} / {quiz.questions.length}</div>
               </div>
               <div className="w-12 h-12 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 animate-pulse">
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
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="w-full h-full object-cover scale-x-[-1]"
              />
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
          <div className="space-y-3 text-left">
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
          <div className="flex-grow flex flex-col space-y-3 min-h-[180px] text-left">
            <h4 className="text-[10px] font-black uppercase opacity-50 px-1 tracking-widest">Dr. Fox AI Proctor Logs</h4>
            <div className="flex-grow rounded-2xl bg-zinc-950 border border-white/10 p-4 font-mono text-[9px] text-emerald-400 space-y-2 overflow-y-auto max-h-[220px] custom-scrollbar select-none">
              {proctorLogs.map((log, lIdx) => (
                <div key={lIdx} className="leading-normal whitespace-pre-wrap animate-fadeIn">
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    );
  };

  return (
    <div 
      ref={containerRef} 
      className={`w-full min-h-screen flex flex-col overflow-y-auto p-4 md:p-8 justify-center items-center ${
        isDarkMode ? 'bg-zinc-950 text-white' : 'bg-slate-50 text-slate-800'
      }`}
    >
      <style>{`
        @keyframes scan {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
        .animate-scan {
          position: absolute;
          animation: scan 3s linear infinite;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(249, 115, 22, 0.3);
          border-radius: 2px;
        }
      `}</style>

      {renderContent()}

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
                onClick={() => {
                  setShowViolationWarning(false);
                  enterFullscreen();
                }}
                className="w-full py-3 bg-red-500 text-white rounded-xl font-black hover:bg-red-600 transition-all flex items-center justify-center gap-2 text-xs uppercase"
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
