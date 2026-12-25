import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pause,
  Play,
  ScanSearch,
  Upload,
} from 'lucide-react';
import { DEMO_SCENARIOS } from '../data/demoData';
import {
  AnalysisResult,
  ComplianceDecision,
  DECISION_LABELS,
  DemoScenario,
  InferenceMode,
  SystemSettings,
  TemporalVoteState,
} from '../types/strapsure';
import { DetectionOverlay } from './DetectionOverlay';
import { LedSafetySign } from './LedSafetySign';
import { PersonCard } from './PersonCard';

type InputTab = 'webcam' | 'image' | 'video';

interface LiveMonitorPageProps {
  settings: SystemSettings;
  visionConfigured: boolean | null;
  cameraActive: boolean;
  onCameraActiveChange: (active: boolean) => void;
  currentAnalysis: AnalysisResult | null;
  temporalState: TemporalVoteState;
  isAnalyzing: boolean;
  analysisError: string | null;
  onClearError: () => void;
  onAnalyzeDataUrl: (
    dataUrl: string,
    mimeType: string,
    inputKind: 'webcam' | 'image' | 'video' | 'sample',
    frameIndex?: number
  ) => Promise<void>;
  onRunDemoScenario: (scenario: DemoScenario, animateVoting?: boolean) => void;
  onUpdateSettings: (patch: Partial<SystemSettings>) => void;
}

const VOTE_COLOR: Record<ComplianceDecision, string> = {
  CORRECT: 'bg-emerald-500',
  NOT_CORRECT: 'bg-red-500',
  CANNOT_TELL: 'bg-amber-500',
};

export function LiveMonitorPage({
  settings,
  visionConfigured,
  cameraActive,
  onCameraActiveChange,
  currentAnalysis,
  temporalState,
  isAnalyzing,
  analysisError,
  onClearError,
  onAnalyzeDataUrl,
  onRunDemoScenario,
  onUpdateSettings,
}: LiveMonitorPageProps) {
  const [inputTab, setInputTab] = useState<InputTab>('image');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(
    DEMO_SCENARIOS[1].imageUrl
  );
  const [uploadedImageMime, setUploadedImageMime] = useState<string>('image/jpeg');
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [autoStreamAnalyze, setAutoStreamAnalyze] = useState(false);
  const [frameCounter, setFrameCounter] = useState(0);
  const [videoBatchRunning, setVideoBatchRunning] = useState(false);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(DEMO_SCENARIOS[1].id);
  const [showOverlay, setShowOverlay] = useState(settings.showBoundingBoxes);
  const [showChin, setShowChin] = useState(settings.showChinZoom);
  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const uploadedVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageFileInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);

  // Clean up webcam and object URLs on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (uploadedVideoUrl) {
        URL.revokeObjectURL(uploadedVideoUrl);
      }
    };
  }, [uploadedVideoUrl]);

  // Enumerate cameras when tab switches to webcam
  useEffect(() => {
    if (inputTab !== 'webcam' || !navigator.mediaDevices?.enumerateDevices) return;
    navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        setAvailableDevices(devices.filter((d) => d.kind === 'videoinput'));
      })
      .catch(() => {
        // Permission may be needed first
      });
  }, [inputTab, cameraActive]);

  const captureElementFrame = (
    sourceEl: HTMLVideoElement | HTMLImageElement,
    maxWidth = 960
  ): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const srcW =
      sourceEl instanceof HTMLVideoElement
        ? sourceEl.videoWidth
        : sourceEl.naturalWidth || sourceEl.width;
    const srcH =
      sourceEl instanceof HTMLVideoElement
        ? sourceEl.videoHeight
        : sourceEl.naturalHeight || sourceEl.height;

    if (!srcW || !srcH) return null;
    const scale = Math.min(1, maxWidth / srcW);
    canvas.width = Math.round(srcW * scale);
    canvas.height = Math.round(srcH * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(sourceEl, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  };

  const startCamera = async () => {
    setCameraError(null);
    onClearError();
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Your browser does not support webcam access here. Use Image Upload or Video Upload instead.'
      );
      return;
    }

    try {
      const videoConstraints: MediaTrackConstraints = settings.selectedDeviceId
        ? { deviceId: { exact: settings.selectedDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: settings.cameraFacingMode, width: { ideal: 1280 }, height: { ideal: 720 } };

      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      onCameraActiveChange(true);
    } catch (err) {
      const e = err as DOMException;
      if (e?.name === 'NotAllowedError') {
        setCameraError(
          'Camera permission was denied. Allow camera access in your browser address bar, or upload a photo/video.'
        );
      } else if (e?.name === 'NotFoundError') {
        setCameraError('No webcam device detected. Connect a camera or use Image/Video Upload.');
      } else {
        setCameraError(e?.message || 'Unable to start webcam stream.');
      }
      onCameraActiveChange(false);
    }
  };

  const stopCamera = () => {
    setAutoStreamAnalyze(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    onCameraActiveChange(false);
  };

  // Auto-analyze interval for active webcam stream
  useEffect(() => {
    if (!cameraActive || !autoStreamAnalyze || inputTab !== 'webcam') return;
    if (settings.detectionMode !== 'live_ai') return;

    const timer = window.setInterval(() => {
      if (videoRef.current && !isAnalyzing) {
        const dataUrl = captureElementFrame(videoRef.current, 800);
        if (dataUrl) {
          const nextIdx = frameCounter + 1;
          setFrameCounter(nextIdx);
          void onAnalyzeDataUrl(dataUrl, 'image/jpeg', 'webcam', nextIdx);
        }
      }
    }, Math.max(2500, settings.autoAnalyzeIntervalMs));

    return () => window.clearInterval(timer);
  }, [
    cameraActive,
    autoStreamAnalyze,
    inputTab,
    isAnalyzing,
    frameCounter,
    settings.detectionMode,
    settings.autoAnalyzeIntervalMs,
    onAnalyzeDataUrl,
  ]);

  const handleCaptureWebcam = async () => {
    if (!videoRef.current) return;
    const dataUrl = captureElementFrame(videoRef.current, 960);
    if (!dataUrl) {
      setCameraError('Camera frame is not ready yet. Wait a second and try again.');
      return;
    }
    const nextIdx = frameCounter + 1;
    setFrameCounter(nextIdx);
    await onAnalyzeDataUrl(dataUrl, 'image/jpeg', 'webcam', nextIdx);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onClearError();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setCameraError('Unsupported image format. Please choose a JPEG, PNG, or WebP file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedImageUrl(reader.result);
        setUploadedImageMime(file.type);
        setSelectedScenarioId('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeActiveImage = async () => {
    if (!uploadedImageUrl) return;
    onClearError();

    // If user chose a built-in demo scenario while in Demo mode, run its clearly-labelled preset
    const matchingScenario = DEMO_SCENARIOS.find((s) => s.id === selectedScenarioId);
    if (settings.detectionMode === 'demo' && matchingScenario) {
      onRunDemoScenario(matchingScenario, true);
      return;
    }

    // Real AI Vision path: encode data URL (fetching local asset if needed)
    let dataUrl = uploadedImageUrl;
    let mime = uploadedImageMime;

    if (!uploadedImageUrl.startsWith('data:')) {
      try {
        const res = await fetch(uploadedImageUrl);
        const blob = await res.blob();
        mime = blob.type || 'image/jpeg';
        dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Failed to read sample image'));
          reader.readAsDataURL(blob);
        });
      } catch {
        setCameraError('Unable to load image bytes for analysis.');
        return;
      }
    }

    const nextIdx = frameCounter + 1;
    setFrameCounter(nextIdx);
    await onAnalyzeDataUrl(dataUrl, mime, matchingScenario ? 'sample' : 'image', nextIdx);
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onClearError();
    if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
    const url = URL.createObjectURL(file);
    setUploadedVideoUrl(url);
    setVideoPlaying(false);
  };

  const handleAnalyzeVideoFrame = async () => {
    const v = uploadedVideoRef.current;
    if (!v) return;
    const dataUrl = captureElementFrame(v, 900);
    if (!dataUrl) {
      setCameraError('Video frame not loaded yet. Press play briefly or seek to a visible frame.');
      return;
    }
    const nextIdx = frameCounter + 1;
    setFrameCounter(nextIdx);
    await onAnalyzeDataUrl(dataUrl, 'image/jpeg', 'video', nextIdx);
  };

  const handleRunVideoSequence = async () => {
    const v = uploadedVideoRef.current;
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return;
    setVideoBatchRunning(true);
    onClearError();
    const sampleCount = 3;
    try {
      for (let i = 0; i < sampleCount; i++) {
        const targetTime = Math.min(v.duration - 0.1, (v.duration / (sampleCount + 1)) * (i + 1));
        v.currentTime = targetTime;
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            v.removeEventListener('seeked', onSeeked);
            resolve();
          };
          v.addEventListener('seeked', onSeeked);
        });
        const dataUrl = captureElementFrame(v, 800);
        if (dataUrl) {
          const nextIdx = frameCounter + i + 1;
          await onAnalyzeDataUrl(dataUrl, 'image/jpeg', 'video', nextIdx);
        }
      }
      setFrameCounter((c) => c + sampleCount);
    } finally {
      setVideoBatchRunning(false);
    }
  };

  const handleSelectScenario = (scenario: DemoScenario) => {
    setInputTab('image');
    setSelectedScenarioId(scenario.id);
    setUploadedImageUrl(scenario.imageUrl);
    setUploadedImageMime('image/jpeg');
    onClearError();
    setCameraError(null);
    if (settings.detectionMode === 'demo') {
      onRunDemoScenario(scenario, true);
    }
  };

  const handleModeChange = (mode: InferenceMode) => {
    onUpdateSettings({ detectionMode: mode });
    if (mode === 'demo' && selectedScenarioId) {
      const scenario = DEMO_SCENARIOS.find((s) => s.id === selectedScenarioId);
      if (scenario) onRunDemoScenario(scenario, true);
    }
  };

  const overlayMatchesCurrentImage =
    inputTab === 'image' &&
    currentAnalysis &&
    (currentAnalysis.imageUrl === uploadedImageUrl ||
      (selectedScenarioId &&
        currentAnalysis.imageUrl === DEMO_SCENARIOS.find((s) => s.id === selectedScenarioId)?.imageUrl));

  return (
    <div className="space-y-6">
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      {/* Header + Inference Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#1E293B]">
        <div>
          <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
            <span>{settings.siteName}</span>
            <span aria-hidden="true">·</span>
            <span>Threshold: {Math.round(settings.confidenceThreshold * 100)}%</span>
            <span aria-hidden="true">·</span>
            <span>Voting Window: {(settings.temporalWindowMs / 1000).toFixed(1)}s</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight mt-1">
            Live Camera & Frame Monitoring
          </h1>
        </div>

        {/* Transparent Inference Mode Selector */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0D1424] border border-[#1E293B] shrink-0">
          <button
            type="button"
            onClick={() => handleModeChange('live_ai')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              settings.detectionMode === 'live_ai'
                ? 'bg-[#2563EB] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Live Vision AI
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('demo')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              settings.detectionMode === 'demo'
                ? 'bg-amber-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Demo Presets
          </button>
        </div>
      </div>

      {/* Explicit transparency banner */}
      <div
        className={`flex items-start gap-2.5 px-4 py-2.5 rounded-lg border text-xs leading-relaxed ${
          settings.detectionMode === 'live_ai'
            ? 'bg-[#0F1B33] border-[#253B66] text-blue-100'
            : 'bg-[#2B1D08] border-[#66410B] text-amber-100'
        }`}
      >
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          {settings.detectionMode === 'live_ai' ? (
            <>
              <span className="font-semibold">Live Vision AI Mode:</span> Frames are analysed on-demand by the server-side vision model. Nothing is saved to disk.{' '}
              {visionConfigured === false && (
                <span className="text-amber-300 font-medium">
                  Server API key is currently missing — switch to Demo Presets to walk through sample scenarios.
                </span>
              )}
            </>
          ) : (
            <>
              <span className="font-semibold">Demonstration Mode (Simulated Presets):</span> Showing curated sample gate scenarios and temporal voting walkthroughs without claiming live model inference. Switch to Live Vision AI to run real analysis on any webcam snapshot, photo, or video frame.
            </>
          )}
        </div>
      </div>

      {/* Main split workspace: Viewport + Live Sign/Temporal sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Camera / Image / Video Viewer */}
        <div className="xl:col-span-8 space-y-4">
          {/* Input source tabs + overlay toggles */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111827] border border-[#1E293B]">
              {[
                { id: 'webcam' as InputTab, label: 'Live Webcam', icon: Camera },
                { id: 'image' as InputTab, label: 'Upload Image', icon: ImageIcon },
                { id: 'video' as InputTab, label: 'Upload Video', icon: Film },
              ].map((t) => {
                const Icon = t.icon;
                const active = inputTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setInputTab(t.id);
                      setCameraError(null);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'bg-[#1E293B] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showOverlay}
                  onChange={(e) => setShowOverlay(e.target.checked)}
                  className="accent-[#3B82F6] rounded"
                />
                <span>Bounding boxes</span>
              </label>
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showChin}
                  onChange={(e) => setShowChin(e.target.checked)}
                  className="accent-[#3B82F6] rounded"
                />
                <span>Chin ROI</span>
              </label>
            </div>
          </div>

          {/* Primary Video / Image Stage */}
          <div className="relative aspect-video w-full rounded-xl bg-[#070B14] border border-[#1E293B] overflow-hidden">
            {inputTab === 'webcam' && (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                {!cameraActive && (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#111827] border border-[#1E293B] flex items-center justify-center">
                      <Camera className="w-6 h-6 text-slate-400" aria-hidden="true" />
                    </div>
                    <div className="font-display text-lg font-medium text-white">
                      Webcam Ready to Connect
                    </div>
                    <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                      Click Start Camera to request local browser camera permission. No video stream leaves your browser except individual snapshot frames sent when you run Live Vision AI analysis.
                    </p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="mt-1 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors cursor-pointer"
                    >
                      Start Camera
                    </button>
                  </div>
                )}
                {cameraActive && currentAnalysis?.inputKind === 'webcam' && (
                  <DetectionOverlay
                    motorcycleBbox={currentAnalysis.motorcycleBbox}
                    persons={currentAnalysis.persons}
                    visible={showOverlay}
                    showChinHighlight={showChin}
                  />
                )}
              </>
            )}

            {inputTab === 'image' && uploadedImageUrl && (
              <>
                <img
                  src={uploadedImageUrl}
                  alt="Selected frame for helmet and chin strap analysis"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {overlayMatchesCurrentImage && currentAnalysis && (
                  <DetectionOverlay
                    motorcycleBbox={currentAnalysis.motorcycleBbox}
                    persons={currentAnalysis.persons}
                    visible={showOverlay}
                    showChinHighlight={showChin}
                  />
                )}
              </>
            )}

            {inputTab === 'image' && !uploadedImageUrl && (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3">
                <Upload className="w-7 h-7 text-slate-500" aria-hidden="true" />
                <div className="text-sm text-slate-300">Upload a motorcycle photo to inspect</div>
                <button
                  type="button"
                  onClick={() => imageFileInputRef.current?.click()}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] cursor-pointer"
                >
                  Choose Image
                </button>
              </div>
            )}

            {inputTab === 'video' && (
              <>
                {uploadedVideoUrl ? (
                  <>
                    <video
                      ref={uploadedVideoRef}
                      src={uploadedVideoUrl}
                      controls
                      onPlay={() => setVideoPlaying(true)}
                      onPause={() => setVideoPlaying(false)}
                      className="w-full h-full object-contain bg-black"
                    />
                    {currentAnalysis?.inputKind === 'video' && (
                      <DetectionOverlay
                        motorcycleBbox={currentAnalysis.motorcycleBbox}
                        persons={currentAnalysis.persons}
                        visible={showOverlay}
                        showChinHighlight={showChin}
                      />
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3">
                    <Film className="w-8 h-8 text-slate-500" aria-hidden="true" />
                    <div className="font-display text-base font-medium text-white">
                      Upload Roadway Video for Frame Analysis
                    </div>
                    <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                      Upload an MP4 or WebM clip to inspect frames step-by-step and evaluate multi-frame temporal voting.
                    </p>
                    <button
                      type="button"
                      onClick={() => videoFileInputRef.current?.click()}
                      className="mt-1 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] cursor-pointer"
                    >
                      Select Video File
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Active analyzing overlay */}
            {(isAnalyzing || videoBatchRunning) && (
              <div className="absolute inset-0 bg-[#0B1120]/55 backdrop-blur-[2px] flex items-center justify-center">
                <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#0F172A] border border-[#334155] text-xs font-medium text-white">
                  <Loader2 className="w-4 h-4 animate-spin text-[#60A5FA]" aria-hidden="true" />
                  <span>
                    {videoBatchRunning
                      ? 'Sampling video frames & running temporal vote...'
                      : 'Inspecting helmet type & chin strap ROI...'}
                  </span>
                </div>
              </div>
            )}

            {/* Subtle top-left data provenance caption */}
            {currentAnalysis && (
              <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded bg-[#0B1120]/85 border border-[#1E293B] text-[11px] font-mono text-slate-200 tabular-nums">
                {currentAnalysis.source === 'live_ai' ? 'LIVE AI VISION' : 'DEMO PRESET'} ·{' '}
                {currentAnalysis.persons.length} PERSON{currentAnalysis.persons.length === 1 ? '' : 'S'}
                {currentAnalysis.source === 'live_ai' ? ` · ${currentAnalysis.latencyMs}ms` : ''}
              </div>
            )}
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#111827] border border-[#1E293B] px-4 py-3">
            {inputTab === 'webcam' && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {!cameraActive ? (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      Start Camera
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 cursor-pointer"
                      >
                        <CameraOff className="w-3.5 h-3.5" aria-hidden="true" />
                        Stop Camera
                      </button>
                      <button
                        type="button"
                        onClick={handleCaptureWebcam}
                        disabled={isAnalyzing || settings.detectionMode !== 'live_ai'}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
                      >
                        <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
                        Analyze Frame
                      </button>
                    </>
                  )}

                  {availableDevices.length > 1 && (
                    <select
                      aria-label="Camera device"
                      value={settings.selectedDeviceId}
                      onChange={(e) => onUpdateSettings({ selectedDeviceId: e.target.value })}
                      className="px-2.5 py-2 rounded-lg text-xs bg-[#0B1120] border border-[#1E293B] text-slate-200"
                    >
                      <option value="">Default Camera</option>
                      {availableDevices.map((d, i) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.label || `Camera ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {cameraActive && settings.detectionMode === 'live_ai' && (
                  <button
                    type="button"
                    onClick={() => setAutoStreamAnalyze((v) => !v)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      autoStreamAnalyze
                        ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-[#0B1120] border-[#1E293B] text-slate-300 hover:text-white'
                    }`}
                  >
                    {autoStreamAnalyze ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {autoStreamAnalyze ? 'Stop Auto-Scan' : 'Auto-Scan Frames'}
                  </button>
                )}
              </>
            )}

            {inputTab === 'image' && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={imageFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleImageFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => imageFileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-200 bg-[#0B1120] border border-[#334155] hover:border-slate-400 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Upload Photo
                  </button>
                  <button
                    type="button"
                    onClick={handleAnalyzeActiveImage}
                    disabled={!uploadedImageUrl || isAnalyzing}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
                  >
                    <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
                    {settings.detectionMode === 'live_ai'
                      ? 'Analyze with Vision AI'
                      : 'Load Demo Analysis'}
                  </button>
                </div>
                <div className="text-[11px] text-slate-400">
                  Supports JPEG, PNG, WebP · Processed without saving image
                </div>
              </>
            )}

            {inputTab === 'video' && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={videoFileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={handleVideoFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => videoFileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-200 bg-[#0B1120] border border-[#334155] hover:border-slate-400 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Choose Video
                  </button>
                  <button
                    type="button"
                    onClick={handleAnalyzeVideoFrame}
                    disabled={!uploadedVideoUrl || isAnalyzing || videoBatchRunning || settings.detectionMode !== 'live_ai'}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
                  >
                    <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
                    Analyze Current Frame
                  </button>
                  <button
                    type="button"
                    onClick={handleRunVideoSequence}
                    disabled={!uploadedVideoUrl || isAnalyzing || videoBatchRunning || settings.detectionMode !== 'live_ai'}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-blue-200 bg-[#172542] border border-[#2B4370] hover:bg-[#1E3156] disabled:opacity-50 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    Run 3-Frame Vote
                  </button>
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {videoPlaying ? 'Playing' : 'Paused'} · {frameCounter} frames evaluated
                </div>
              </>
            )}
          </div>

          {/* Real error banners */}
          {(cameraError || analysisError) && (
            <div className="flex items-start justify-between gap-3 px-4 py-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200">
              <span>{cameraError || analysisError}</span>
              <button
                type="button"
                onClick={() => {
                  setCameraError(null);
                  onClearError();
                }}
                className="text-red-300 hover:text-white font-medium shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Sample Gate Scenarios Strip */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">Sample Gate Test Scenes</span>
              <span className="text-slate-400">
                Click any scene to inspect or run Live Vision AI on it
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {DEMO_SCENARIOS.map((scene) => {
                const isSelected = selectedScenarioId === scene.id && inputTab === 'image';
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => handleSelectScenario(scene)}
                    className={`text-left rounded-lg overflow-hidden border transition-colors cursor-pointer bg-[#111827] ${
                      isSelected
                        ? 'border-[#3B82F6] ring-1 ring-[#3B82F6]/40'
                        : 'border-[#1E293B] hover:border-[#334155]'
                    }`}
                  >
                    <div className="aspect-video w-full overflow-hidden bg-[#0B1120]">
                      <img
                        src={scene.imageUrl}
                        alt={scene.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="px-2.5 py-2">
                      <div className="text-xs font-medium text-slate-100 truncate">
                        {scene.shortLabel}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {scene.persons.length} rider{scene.persons.length === 1 ? '' : 's'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Real-time Safety Sign + Temporal Voting Window */}
        <div className="xl:col-span-4 space-y-4">
          <LedSafetySign
            decision={temporalState.stableDecision}
            language={settings.language}
            signMode={settings.signMode}
            size="compact"
          />

          {/* Multi-Frame Temporal Voting Readout */}
          <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-4 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-white">
                Temporal Voting ({(temporalState.windowMs / 1000).toFixed(1)}s Window)
              </h2>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {temporalState.sampleCount} frame{temporalState.sampleCount === 1 ? '' : 's'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
              <div className="rounded-lg bg-[#0D1424] border border-[#1E293B] py-2">
                <div className="text-[10px] text-emerald-400 font-mono">CORRECT</div>
                <div className="font-mono text-lg font-semibold text-white">
                  {temporalState.counts.CORRECT}
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1424] border border-[#1E293B] py-2">
                <div className="text-[10px] text-red-400 font-mono">INCORRECT</div>
                <div className="font-mono text-lg font-semibold text-white">
                  {temporalState.counts.NOT_CORRECT}
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1424] border border-[#1E293B] py-2">
                <div className="text-[10px] text-amber-400 font-mono">CANNOT TELL</div>
                <div className="font-mono text-lg font-semibold text-white">
                  {temporalState.counts.CANNOT_TELL}
                </div>
              </div>
            </div>

            {/* Frame-by-frame vote timeline strip */}
            {temporalState.samples.length > 0 ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 h-3">
                  {temporalState.samples.slice(-8).map((s) => (
                    <div
                      key={s.id}
                      title={`Frame #${s.frameIndex}: ${DECISION_LABELS[s.decision]} (${Math.round(s.confidence * 100)}%)`}
                      className={`flex-1 h-full rounded-sm ${VOTE_COLOR[s.decision]}`}
                      style={{ opacity: Math.max(0.45, s.confidence) }}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>
                    Stability: <strong className="text-slate-200">{Math.round(temporalState.stabilityRatio * 100)}%</strong>
                  </span>
                  <span>
                    {temporalState.isStabilized ? 'Consensus locked' : 'Awaiting frames'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                Run an analysis or choose a sample scene to populate the rolling temporal vote.
              </div>
            )}
          </div>

          {/* Scene summary */}
          {currentAnalysis && (
            <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span>Lighting: <strong className="text-slate-200 capitalize">{currentAnalysis.lightingCondition.replace('_', ' ')}</strong></span>
                <span className="font-mono">
                  {currentAnalysis.motorcycleDetected ? 'Motorcycle ID' : 'Close-up ID'}
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed">{currentAnalysis.sceneSummary}</p>
              <p className="text-[11px] text-slate-500 pt-1 border-t border-[#1E293B]">
                {currentAnalysis.sceneReason}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Individual Driver & Pillion Detection Cards */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-white">
            Individual Rider & Pillion Evaluations
          </h2>
          <span className="text-xs text-slate-400">
            Independent helmet type and chin strap compliance checks per detected person
          </span>
        </div>

        {!currentAnalysis || currentAnalysis.persons.length === 0 ? (
          <div className="rounded-xl bg-[#111827] border border-[#1E293B] p-8 text-center text-sm text-slate-400">
            No riders analysed yet in this session. Click Analyze with Vision AI or select a sample gate scene above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentAnalysis.persons.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                sourceImageUrl={currentAnalysis.imageUrl}
                showChinCrop={settings.showChinZoom && Boolean(currentAnalysis.imageUrl)}
                dataSourceLabel={currentAnalysis.source === 'live_ai' ? 'Live AI' : 'Demo Preset'}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
