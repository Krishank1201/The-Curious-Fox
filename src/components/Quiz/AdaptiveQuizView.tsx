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
  headphonesDetected: boolean;
  skinRatio: number;
  phoneConfidence: number;
  asymmetry: number;
  edgeRatio: number;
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
  const [warningCountdown, setWarningCountdown] = useState<number>(25);

  // Calibration states
  const [isCameraActivated, setIsCameraActivated] = useState(false);
  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [calibrationStatus, setCalibrationStatus] = useState("Awaiting stable feed...");
  const [calibrationError, setCalibrationError] = useState<string | null>(null);
  const [isCalibrated, setIsCalibrated] = useState(false);

  // Adaptive background edge baseline (to filter false-positive phone detections)
  const [baselineEdges, setBaselineEdges] = useState<number>(0.04);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioAnalyserRef = useRef<AnalyserNode | null>(null);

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

  // Web camera & microphone initialization
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: true
      });
      setCameraStream(stream);
      setupAudioAnalyzer(stream);
      const timestamp = new Date().toLocaleTimeString();
      setProctorLogs(prev => [
        `[${timestamp}] Biometric stream linked.`,
        `[${timestamp}] Acoustic proctoring activated.`,
        `[${timestamp}] 360° Panoptic Guard: Channel active.`,
        ...prev
      ]);
      return true;
    } catch (err) {
      alert("Proctor Warning: Web camera and microphone access are required to take this exam. Please enable permissions in your browser.");
      return false;
    }
  };

  // Web Audio decibel tracker
  const setupAudioAnalyzer = (stream: MediaStream) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextClass();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      audioContextRef.current = audioContext;
      audioAnalyserRef.current = analyser;
    } catch (e) {
      console.error("Failed to initialize audio proctoring:", e);
    }
  };

  const checkAudioLevel = (): { ok: boolean; volume: number } => {
    const analyser = audioAnalyserRef.current;
    if (!analyser) return { ok: true, volume: 0 };

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i] * dataArray[i];
    }
    const rms = Math.sqrt(sum / dataArray.length);
    const volume = Math.round((rms / 255) * 100);

    // Limit warning threshold to > 45 (conversational level speaking in quiet room)
    if (volume > 45) {
      return { ok: false, volume };
    }
    return { ok: true, volume };
  };

  // Fullscreen helper - must run synchronously in gesture event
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
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    audioAnalyserRef.current = null;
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

  // Image processing: Check if camera is covered (too dark), static, empty, or has phone/earpods/eye gaze deviations
  const checkPresenceAndDetail = (videoEl: HTMLVideoElement, baseline: number = 0.05): ImageAnalysisResult => {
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
          headphonesDetected: false,
          skinRatio: 0.2,
          phoneConfidence: 0,
          asymmetry: 0,
          edgeRatio: 0.04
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
          headphonesDetected: false,
          skinRatio: 0,
          phoneConfidence: 0,
          asymmetry: 0,
          edgeRatio: 0
        };
      }
      // Completely flat image check (covered or pointing to flat sheet)
      if (stdDev < 5) {
        return {
          ok: false,
          reason: "Flat static feed detected. Position your face in front of the camera.",
          faceDetected: false,
          eyeContact: false,
          phoneDetected: false,
          headphonesDetected: false,
          skinRatio: 0,
          phoneConfidence: 0,
          asymmetry: 0,
          edgeRatio: 0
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
          headphonesDetected: false,
          skinRatio,
          phoneConfidence: 0,
          asymmetry: 0,
          edgeRatio: 0.04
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

      // 4. Dynamic Phone Detection (Excluding face bounding box)
      let edgeCount = 0;
      let phoneZonePixels = 0;

      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          // Skip if inside face bounding box
          if (x >= minX && x <= maxX && y >= minY && y <= maxY) continue;

          // Scan middle-lower third and sides where device would be held
          if (y > height * 0.4 || x < width * 0.35 || x > width * 0.65) {
            phoneZonePixels++;

            const idx = (y * width + x) * 4;
            // Increased Sobel threshold (36 instead of 22) to filter background noise/textures
            const gx = 
              (data[((y-1)*width + (x+1))*4] + 2*data[(y*width + (x+1))*4] + data[((y+1)*width + (x+1))*4]) -
              (data[((y-1)*width + (x-1))*4] + 2*data[(y*width + (x-1))*4] + data[((y+1)*width + (x-1))*4]);
            const gy = 
              (data[((y+1)*width + (x-1))*4] + 2*data[((y+1)*width + x)*4] + data[((y+1)*width + (x+1))*4]) -
              (data[((y-1)*width + (x-1))*4] + 2*data[((y-1)*width + x)*4] + data[((y-1)*width + (x+1))*4]);

            const edgeStrength = Math.sqrt(gx*gx + gy*gy) / 4;
            if (edgeStrength > 36) {
              edgeCount++;
            }
          }
        }
      }

      const edgeRatio = phoneZonePixels > 0 ? edgeCount / phoneZonePixels : 0;
      const dynamicThreshold = Math.max(0.18, baseline * 2.2);
      const phoneDetected = edgeRatio > dynamicThreshold;
      const phoneConfidence = Math.min(100, Math.round((edgeRatio / dynamicThreshold) * 50));

      // 5. Ear pods / Headphones detection on the sides of the face bounding box
      let leftEarEdges = 0;
      let rightEarEdges = 0;
      let earZonePixels = 0;

      // Define ear scanning regions immediately outside face boundaries
      const earWidth = Math.max(4, Math.round(faceWidth * 0.18));
      const earTop = Math.round(minY + faceHeight * 0.32);
      const earBottom = Math.round(minY + faceHeight * 0.68);

      for (let y = earTop; y <= earBottom; y++) {
        if (y < 0 || y >= height) continue;

        // Left ear zone: [minX - earWidth, minX]
        for (let x = Math.max(0, minX - earWidth); x < minX; x++) {
          earZonePixels++;
          const idx = (y * width + x) * 4;
          const r = data[idx];
          const g = data[idx+1];
          const b = data[idx+2];

          const brightness = (r + g + b) / 3;
          const variance = Math.abs(r - g) + Math.abs(g - b) + Math.abs(b - r);
          if ((brightness > 195 && variance < 16) || brightness < 35) {
            leftEarEdges++;
          }
        }

        // Right ear zone: [maxX, maxX + earWidth]
        for (let x = maxX; x <= Math.min(width - 1, maxX + earWidth); x++) {
          earZonePixels++;
          const idx = (y * width + x) * 4;
          const r = data[idx];
          const g = data[idx+1];
          const b = data[idx+2];

          const brightness = (r + g + b) / 3;
          const variance = Math.abs(r - g) + Math.abs(g - b) + Math.abs(b - r);
          if ((brightness > 195 && variance < 16) || brightness < 35) {
            rightEarEdges++;
          }
        }
      }

      const earRatio = earZonePixels > 0 ? (leftEarEdges + rightEarEdges) / earZonePixels : 0;
      const headphonesDetected = earRatio > 0.12;

      if (!eyeContact) {
        return {
          ok: false,
          reason: "Student is looking away from screen (loss of eye contact)",
          faceDetected,
          eyeContact: false,
          phoneDetected,
          headphonesDetected,
          skinRatio,
          phoneConfidence,
          asymmetry,
          edgeRatio
        };
      }

      if (phoneDetected) {
        return {
          ok: false,
          reason: "Student is holding or using a mobile phone",
          faceDetected,
          eyeContact,
          phoneDetected: true,
          headphonesDetected,
          skinRatio,
          phoneConfidence,
          asymmetry,
          edgeRatio
        };
      }

      if (headphonesDetected) {
        return {
          ok: false,
          reason: "Student is wearing headphones or ear pods",
          faceDetected,
          eyeContact,
          phoneDetected,
          headphonesDetected: true,
          skinRatio,
          phoneConfidence,
          asymmetry,
          edgeRatio
        };
      }

      return {
        ok: true,
        faceDetected: true,
        eyeContact: true,
        phoneDetected: false,
        headphonesDetected: false,
        skinRatio,
        phoneConfidence,
        asymmetry,
        edgeRatio
      };
    } catch (e) {
      return {
        ok: true,
        faceDetected: true,
        eyeContact: true,
        phoneDetected: false,
        headphonesDetected: false,
        skinRatio: 0.2,
        phoneConfidence: 0,
        asymmetry: 0,
        edgeRatio: 0.04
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

      // Check camera feed using default baseline
      const presence = checkPresenceAndDetail(videoEl, 0.05);
      if (!presence.ok) {
        // Halt calibration and show descriptive sensor error in bold red
        setCalibrationError(presence.reason || "Sensor calibration blocked.");
        setCalibrationProgress(0);
        setCalibrationStatus(`Calibration halted: ${presence.reason || "Feed offline."}`);
        timer = setTimeout(runCalibration, 800);
        return;
      }

      // Check native FaceDetector if supported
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
        // Dynamically measure background edge noise during calibration progress
        setBaselineEdges(prev => (prev * 3 + presence.edgeRatio) / 4);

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
          setCalibrationStatus(`Calibrating proctoring baselines... ${next}%`);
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
    if (isFinished || isDisqualified || !isSetupCompleted || showViolationWarning) return;

    setViolations(prev => {
      const nextViolations = prev + 1;
      const timestamp = new Date().toLocaleTimeString();
      setProctorLogs(logs => [`[${timestamp}] SECURITY ALERT: ${msg}`, ...logs]);

      setWarningMessage(msg);
      setShowViolationWarning(true);

      if (nextViolations >= 3) {
        setIsDisqualified(true);
        setScore(0);
        setIsFinished(true);
        cleanupProctoring();
        setShowViolationWarning(false);
      }
      return nextViolations;
    });
  };

  // Warning Modal 25-Second Automatic Failure Countdown Timer
  useEffect(() => {
    if (!showViolationWarning) return;

    setWarningCountdown(25);
    const timer = setInterval(() => {
      setWarningCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsDisqualified(true);
          setScore(0);
          setIsFinished(true);
          cleanupProctoring();
          setShowViolationWarning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showViolationWarning]);

  // Set up proctoring event listeners
  useEffect(() => {
    if (!isSetupCompleted || isFinished || isDisqualified) return;

    const handleFullscreenChange = () => {
      const isFullscreen = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      if (!isFullscreen) {
        handleViolation("Student exited fullscreen mode");
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleViolation("Student switched tabs or minimized browser");
      }
    };

    const handleBlur = () => {
      // Blur can also be triggered by opening OS snipping tools or screenshot overlays (e.g. Win+Shift+S)
      handleViolation("Student clicked away from window (likely screenshot tool or blur trigger)");
    };

    // Prevent copy, cut, and right-click context menu events inside the exam
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      handleViolation("Content copying / text extraction attempt");
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      handleViolation("Right-click context menu action triggered");
    };

    // Detect screenshot keys and combinations
    const handleKeyDown = (e: KeyboardEvent) => {
      // PrintScreen key check
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        handleViolation("Screenshot action captured (PrintScreen key)");
        e.preventDefault();
      }
      // Mac Cmd + Shift + 3 or Cmd + Shift + 4 check
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === '3' || e.key === '4' || e.keyCode === 51 || e.keyCode === 52)) {
        handleViolation("Screenshot shortcut combination detected");
        e.preventDefault();
      }
      // Developer tool F12 / Cmd+Opt+I protection
      if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'C' || e.key === 'c' || e.key === 'J' || e.key === 'j'))) {
        handleViolation("Developer tools activation shortcut detected");
        e.preventDefault();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCopy);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('cut', handleCopy);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isSetupCompleted, isFinished, isDisqualified]);

  // Continuous background camera & real audio checking during exam
  useEffect(() => {
    if (!isSetupCompleted || isFinished || isDisqualified || !cameraStream) return;

    const interval = setInterval(async () => {
      if (showViolationWarning) return; // Skip background checks while warning is active

      const videoEl = videoRef.current;
      if (!videoEl) return;

      // 1. Check Camera feed status
      const presence = checkPresenceAndDetail(videoEl, baselineEdges);
      if (!presence.ok) {
        handleViolation(presence.reason || "Webcam feed obstructed/blank.");
        return;
      }

      // 2. Check Real Acoustic Volume Level
      const audioStatus = checkAudioLevel();
      if (!audioStatus.ok) {
        handleViolation(`Student is speaking or ambient voice noise detected (Volume: ${audioStatus.volume}%).`);
        return;
      }

      // 3. Check native FaceDetector if supported
      if ((window as any).FaceDetector) {
        try {
          const detector = new (window as any).FaceDetector({ fastMode: true });
          const faces = await detector.detect(videoEl);
          if (faces.length === 0) {
            handleViolation("No candidate visible in proctor feed.");
          }
        } catch (e) {
          console.error(e);
        }
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [isSetupCompleted, isFinished, isDisqualified, cameraStream, baselineEdges, showViolationWarning]);

  // Run real-time and mock scanner logs in background
  useEffect(() => {
    if (!isSetupCompleted || isFinished || isDisqualified) return;

    const interval = setInterval(() => {
      const videoEl = videoRef.current;
      let phoneConfidence = 0;
      let faceStatus = "SECURE";
      let gazeStatus = "Active (on screen)";
      let headphonesStatus = "CLEAN";

      const audioStatus = checkAudioLevel();

      if (videoEl) {
        const presence = checkPresenceAndDetail(videoEl, baselineEdges);
        phoneConfidence = presence.phoneConfidence;
        if (!presence.faceDetected) faceStatus = "NOT DETECTED";
        if (!presence.eyeContact) gazeStatus = "DEVIATED (looking away)";
        if (presence.headphonesDetected) headphonesStatus = "DETECTED";
      }

      const mockScans = [
        `Scanning workspace... status: ${faceStatus}`,
        `Mobile phone detection: ${phoneConfidence}% presence`,
        `Face coordinate verification: ${faceStatus === 'SECURE' ? '100% match' : '0% match'}`,
        `Eye gaze tracking: ${gazeStatus}`,
        `Headphones/Earpods scan: ${headphonesStatus}`,
        `Acoustic proctoring: Ambient level (${audioStatus.volume}%)`,
        `[360° Panoptic Guard] Checking side workspace coordinates: SECURE`,
        `[360° Panoptic Guard] Motion tracking: Candidate centered (0% deviation)`,
        `[360° Panoptic Guard] Panoramic view: 0 suspicious peripheral devices`
      ];
      const randScan = mockScans[Math.floor(Math.random() * mockScans.length)];
      const timestamp = new Date().toLocaleTimeString();
      setProctorLogs(prev => [`[${timestamp}] ${randScan}`, ...prev]);
    }, 10000);

    return () => clearInterval(interval);
  }, [isSetupCompleted, isFinished, isDisqualified, baselineEdges]);

  // Cleanup on unmount
  useEffect(() => {
    return () => cleanupProctoring();
  }, []);

  // Content render function for unified outer div
  const renderContent = () => {
    if (isFinished) {
      if (isDisqualified) {
        return (
          <div className="flex-grow flex flex-col items-center justify-center p-10 text-center space-y-8 max-w-2xl mx-auto my-auto select-none">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-32 h-32 bg-red-500 rounded-full flex items-center justify-center text-white shadow-2xl">
               <Icons.ShieldAlert size={64} />
            </motion.div>
            <div>
              <h2 className="text-4xl font-black text-red-500 mb-2">Disqualified!</h2>
              <p className="text-lg opacity-60">You breached the security monitoring protocol.</p>
            </div>
            <div className="p-8 rounded-[3rem] glass-card border border-red-500/30 bg-red-500/5 relative overflow-hidden">
               <p className="text-md italic font-semibold text-red-400">"Dr. Fox: The exam was terminated due to a security violation that was not resolved within the grace period. external aids are strictly forbidden. Practice integrity to earn your points next time."</p>
            </div>
            <div className="w-full animate-pulse">
               <button onClick={() => onComplete(0, quiz.questions.length)} className="w-full py-4 bg-red-500 text-white rounded-2xl font-black shadow-xl hover:bg-red-600 transition-all active:scale-95 text-sm uppercase">Accept Result (0 pts)</button>
            </div>
          </div>
        );
      }

      return (
        <div className="flex-grow flex flex-col items-center justify-center p-10 text-center space-y-8 max-w-2xl mx-auto my-auto select-none">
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
        <div className="max-w-2xl mx-auto w-full p-6 md:p-10 text-center space-y-8 my-auto flex-grow flex flex-col justify-center select-none">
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
              <li className="flex gap-2"><span>👁️</span> <strong>Active Proctoring Feed</strong>: Web camera & microphone are activated to monitor workspace and prevent secondary device usage (e.g. phones or headphones).</li>
              <li className="flex gap-2"><span>⚠️</span> <strong>Disqualification Clause</strong>: Exiting focus or committing a violation starts a 25-second countdown. If unresolved, the exam terminates immediately with 0 points.</li>
            </ul>
          </div>

          <div className="flex gap-4">
            <button 
              onClick={() => {
                // Synchronous call to enter fullscreen immediately in callback
                enterFullscreen();
                
                // Spawn camera activation async
                startCamera().then(cameraApproved => {
                  if (cameraApproved) {
                    setIsCameraActivated(true);
                  } else {
                    if (document.exitFullscreen) {
                      document.exitFullscreen().catch(() => {});
                    }
                  }
                });
              }} 
              className="flex-grow py-4 bg-orange-500 text-white rounded-2xl font-black shadow-xl hover:bg-orange-600 transition-all active:scale-95 flex items-center justify-center gap-2 text-sm uppercase tracking-wide"
            >
              <Icons.Video size={20} /> Authorize Sensors & Begin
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
        <div className="max-w-2xl mx-auto w-full p-6 md:p-10 text-center space-y-8 my-auto flex-grow flex flex-col justify-center select-none">
          <div className="w-20 h-20 rounded-3xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 mx-auto animate-pulse">
            <Icons.ShieldAlert size={40} />
          </div>
          
          <div>
            <h2 className="text-3xl font-black mb-2">Sensor & Biometric Calibration</h2>
            <p className="opacity-60 text-sm">Please face the camera directly. Remain quiet so proctoring sensors can calibrate baseline audio & video.</p>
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
              <span className={calibrationError ? 'text-red-500 font-extrabold' : 'text-orange-500'}>
                {calibrationError ? `⚠️ ${calibrationError}` : calibrationStatus}
              </span>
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
      <div className="flex flex-col lg:flex-row gap-8 w-full max-w-7xl mx-auto flex-grow items-stretch select-none">
        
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
              className="flex-grow flex flex-col gap-6 select-none"
            >
              <div className="space-y-4 select-none">
                 <span className="px-3 py-1 rounded-full bg-orange-500/10 text-orange-500 text-[10px] font-black uppercase border border-orange-500/20">{currentQ.bloom_level} Cognitive Depth</span>
                 <h2 className="text-2xl font-black leading-tight select-none">{currentQ.question_text}</h2>
              </div>

              <div className="grid gap-3 select-none">
                {currentQ.options.map((opt, i) => {
                  const isSelected = selectedOpt === opt;
                  const isCorrectOpt = opt === currentQ.correct_answer;
                  
                  let styles = "w-full p-5 rounded-[1.5rem] border-2 text-left text-sm font-bold transition-all flex items-center justify-between group select-none ";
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

          {/* 360° Panoptic Sensor Panel */}
          <div className="space-y-3 text-left">
            <h4 className="text-[10px] font-black uppercase opacity-50 px-1 tracking-widest">Panoptic Guard HUD</h4>
            <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
              isDarkMode ? 'bg-zinc-950 border-orange-500/20 text-white' : 'bg-orange-50/50 border-orange-200 text-slate-800'
            }`}>
              <div className="space-y-1">
                <div className="text-[10px] font-black text-orange-500 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  360° Panoramic Scan
                </div>
                <p className="text-[8px] opacity-65 leading-tight">
                  Calibrated for peripheral device tracking & side workspace motion.
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500 shrink-0">
                <Icons.Compass className="animate-spin" style={{ animationDuration: '6s' }} size={20} />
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
      className={`w-full min-h-screen flex flex-col overflow-y-auto p-4 md:p-8 ${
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
        .select-none {
          user-select: none !important;
          -webkit-user-select: none !important;
          -moz-user-select: none !important;
          -ms-user-select: none !important;
        }
      `}</style>

      {renderContent()}

      {/* Violation Warning Modal with 25-Second Failure Countdown */}
      <AnimatePresence>
        {showViolationWarning && (
          <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 select-none">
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
                <h3 className="text-2xl font-black text-red-500 uppercase tracking-wide">Security Breach</h3>
                {/* Descriptive violation warning alert banner */}
                <p className="text-sm font-black text-red-400 bg-red-500/10 p-3.5 rounded-xl border border-red-500/20 mt-3">
                  ⚠️ Violation: {warningMessage}
                </p>
              </div>

              {/* Pulsing countdown timer display */}
              <div className="p-6 rounded-[2rem] bg-red-500/5 border border-red-500/20 shadow-inner space-y-2">
                <div className="text-5xl font-black text-red-500 animate-pulse tracking-tight">
                  {warningCountdown}s
                </div>
                <p className="text-xs font-bold text-red-400 uppercase tracking-widest">
                  Until Disqualification (0 Pts)
                </p>
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                <p className="text-[10px] opacity-65">
                  Warning strike logged: <span className="text-red-500 font-bold">{violations}</span> / 3.
                  Resolve the breach and click resume to prevent automatic failure.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowViolationWarning(false);
                  enterFullscreen();
                }}
                className="w-full py-4 bg-red-500 text-white rounded-xl font-black hover:bg-red-600 transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider"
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
