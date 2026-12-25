/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_SCENARIOS, exportAggregateCsv } from './data/demoData';
import {
  computeAnalytics,
  computeTemporalVote,
  evaluatePersonCompliance,
  evaluateSceneCompliance,
} from './engine/decisionEngine';
import { AnalyticsPage } from './components/AnalyticsPage';
import { DigitalSignPage } from './components/DigitalSignPage';
import { HelmetAnalysisPage } from './components/HelmetAnalysisPage';
import { LiveMonitorPage } from './components/LiveMonitorPage';
import { OverviewPage } from './components/OverviewPage';
import { SettingsPage } from './components/SettingsPage';
import { Sidebar } from './components/Sidebar';
import {
  AnalysisResult,
  ComplianceDecision,
  DemoScenario,
  DetectedPersonRaw,
  DetectionRecord,
  ISI_DISCLAIMER,
  LightingCondition,
  NavPage,
  SystemSettings,
  TemporalVoteSample,
} from './types/strapsure';
import {
  clearAllRecords,
  loadRecords,
  loadSettings,
  resetRecordsToSeed,
  saveRecords,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settings, setSettings] = useState<SystemSettings>(() => loadSettings());
  const [records, setRecords] = useState<DetectionRecord[]>(() => loadRecords());
  const [cameraActive, setCameraActive] = useState(false);
  const [visionConfigured, setVisionConfigured] = useState<boolean | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [previewOverride, setPreviewOverride] = useState<ComplianceDecision | null>(null);
  const [temporalSamples, setTemporalSamples] = useState<TemporalVoteSample[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | null>(null);

  const demoTimerRef = useRef<number[]>([]);

  // Check server Vision AI configuration on mount
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { visionConfigured?: boolean }) => {
        setVisionConfigured(Boolean(data.visionConfigured));
      })
      .catch(() => {
        setVisionConfigured(false);
      });
  }, []);

  // Persist settings and anonymised counts to localStorage
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveRecords(records);
  }, [records]);

  // Clear pending demo sequence timers on unmount
  useEffect(() => {
    return () => {
      demoTimerRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<SystemSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const appendAnonymousRecords = useCallback(
    (result: AnalysisResult) => {
      if (!settings.anonymousLoggingEnabled || result.persons.length === 0) return;
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const newRows: DetectionRecord[] = result.persons.map((p, idx) => ({
        id: `${result.id}-p${idx}`,
        date: dateStr,
        timestamp: now.toISOString(),
        siteId: settings.siteId,
        siteName: settings.siteName,
        signMode: settings.signMode,
        source: result.source,
        role: p.role,
        helmetType: p.helmetType,
        strapStatus: p.strapStatus,
        decision: p.decision,
        confidence: p.effectiveConfidence,
      }));
      setRecords((prev) => [...prev, ...newRows]);
    },
    [settings.anonymousLoggingEnabled, settings.siteId, settings.siteName, settings.signMode]
  );

  // Run a clearly labelled Demonstration Preset with optional rolling temporal vote walkthrough
  const runDemoScenario = useCallback(
    (scenario: DemoScenario, animateVoting = true) => {
      demoTimerRef.current.forEach((id) => window.clearTimeout(id));
      demoTimerRef.current = [];
      setAnalysisError(null);

      const evaluated = scenario.persons.map((p) =>
        evaluatePersonCompliance(p, settings.confidenceThreshold)
      );
      const scene = evaluateSceneCompliance(evaluated);

      const result: AnalysisResult = {
        id: `demo-${Date.now()}`,
        source: 'demo',
        model: 'demo-preset',
        latencyMs: 0,
        timestamp: new Date().toISOString(),
        siteId: settings.siteId,
        inputKind: 'sample',
        imageUrl: scenario.imageUrl,
        motorcycleDetected: scenario.motorcycleDetected,
        motorcycleBbox: scenario.motorcycleBbox,
        sceneSummary: scenario.sceneSummary,
        lightingCondition: scenario.lightingCondition,
        persons: evaluated,
        sceneDecision: scene.decision,
        sceneReason: scene.reason,
        isiDisclaimer: ISI_DISCLAIMER,
      };

      setCurrentAnalysis(result);
      setPreviewOverride(null);

      const baseNow = Date.now();
      if (!animateVoting) {
        const samples: TemporalVoteSample[] = scenario.temporalSequence.map((step, i) => ({
          id: `tv-${scenario.id}-${i}-${baseNow}`,
          frameIndex: i + 1,
          timestampMs: baseNow - (scenario.temporalSequence.length - 1 - i) * 180,
          decision: step.decision,
          confidence: step.confidence,
          source: 'demo',
        }));
        setTemporalSamples(samples);
      } else {
        setTemporalSamples([]);
        scenario.temporalSequence.forEach((step, idx) => {
          const tid = window.setTimeout(() => {
            setTemporalSamples((prev) => [
              ...prev.slice(-11),
              {
                id: `tv-${scenario.id}-${idx}-${Date.now()}`,
                frameIndex: idx + 1,
                timestampMs: Date.now(),
                decision: step.decision,
                confidence: step.confidence,
                source: 'demo',
              },
            ]);
          }, idx * 170);
          demoTimerRef.current.push(tid);
        });
      }
    },
    [settings.confidenceThreshold, settings.siteId]
  );

  // Initialize first demo scenario cleanly so Overview, Analysis & Sign are immediately populated
  useEffect(() => {
    if (!currentAnalysis) {
      runDemoScenario(DEMO_SCENARIOS[1], false);
    }
  }, [currentAnalysis, runDemoScenario]);

  // Call genuine server-side Vision AI endpoint (/api/analyze-frame)
  const analyzeDataUrl = useCallback(
    async (
      dataUrl: string,
      mimeType: string,
      inputKind: 'webcam' | 'image' | 'video' | 'sample',
      frameIndex = 1
    ) => {
      setIsAnalyzing(true);
      setAnalysisError(null);
      setPreviewOverride(null);

      try {
        const response = await fetch('/api/analyze-frame', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType,
            frameIndex,
          }),
        });

        const payload = (await response.json()) as {
          error?: string;
          model?: string;
          latencyMs?: number;
          timestamp?: string;
          motorcycleDetected?: boolean;
          motorcycleBbox?: AnalysisResult['motorcycleBbox'];
          sceneSummary?: string;
          lightingCondition?: LightingCondition;
          persons?: DetectedPersonRaw[];
          isiDisclaimer?: string;
        };

        if (!response.ok) {
          throw new Error(payload.error || 'Vision AI analysis failed.');
        }

        const evaluated = (payload.persons ?? []).map((p) =>
          evaluatePersonCompliance(p, settings.confidenceThreshold)
        );
        const scene = evaluateSceneCompliance(evaluated);

        const result: AnalysisResult = {
          id: `live-${Date.now()}`,
          source: 'live_ai',
          model: payload.model || 'gemini-helium',
          latencyMs: payload.latencyMs || 0,
          timestamp: payload.timestamp || new Date().toISOString(),
          siteId: settings.siteId,
          inputKind,
          // Keep uploaded image preview in memory only (never retain webcam captures on disk)
          imageUrl: inputKind === 'webcam' ? undefined : dataUrl,
          motorcycleDetected: Boolean(payload.motorcycleDetected),
          motorcycleBbox: payload.motorcycleBbox ?? null,
          sceneSummary: payload.sceneSummary || 'Frame analysed via Vision AI.',
          lightingCondition: payload.lightingCondition || 'clear',
          persons: evaluated,
          sceneDecision: scene.decision,
          sceneReason: scene.reason,
          isiDisclaimer: payload.isiDisclaimer || ISI_DISCLAIMER,
        };

        setCurrentAnalysis(result);

        const avgConfidence =
          evaluated.length > 0
            ? evaluated.reduce((sum, p) => sum + p.effectiveConfidence, 0) / evaluated.length
            : 0.4;

        setTemporalSamples((prev) => [
          ...prev.slice(-11),
          {
            id: `live-tv-${Date.now()}-${frameIndex}`,
            frameIndex,
            timestampMs: Date.now(),
            decision: scene.decision,
            confidence: avgConfidence,
            source: 'live_ai',
          },
        ]);

        appendAnonymousRecords(result);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach Vision AI service. Try switching to Demo Presets.';
        setAnalysisError(message);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [settings.confidenceThreshold, settings.siteId, appendAnonymousRecords]
  );

  // Recompute temporal vote state across current window
  const temporalState = useMemo(
    () => computeTemporalVote(temporalSamples, settings.temporalWindowMs),
    [temporalSamples, settings.temporalWindowMs]
  );

  const analytics = useMemo(() => computeAnalytics(records), [records]);

  const liveSignDecision: ComplianceDecision =
    temporalState.sampleCount > 0
      ? temporalState.stableDecision
      : currentAnalysis?.sceneDecision ?? 'CANNOT_TELL';

  const handleExportCsv = (subset?: DetectionRecord[]) => {
    exportAggregateCsv(subset ?? records);
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#F8FAFC] flex flex-col lg:flex-row">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        cameraActive={cameraActive}
        signMode={settings.signMode}
        language={settings.language}
        siteName={settings.siteName}
        mobileOpen={mobileMenuOpen}
        onToggleMobile={setMobileMenuOpen}
      />

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1440px]">
        {activePage === 'overview' && (
          <OverviewPage
            analytics={analytics}
            recentRecords={records}
            currentAnalysis={currentAnalysis}
            signDecision={previewOverride ?? liveSignDecision}
            language={settings.language}
            signMode={settings.signMode}
            siteName={settings.siteName}
            cameraActive={cameraActive}
            visionConfigured={visionConfigured}
            onNavigate={setActivePage}
            onToggleLanguage={() =>
              updateSettings({ language: settings.language === 'en' ? 'ta' : 'en' })
            }
            onExportCsv={() => handleExportCsv()}
          />
        )}

        {activePage === 'monitor' && (
          <LiveMonitorPage
            settings={settings}
            visionConfigured={visionConfigured}
            cameraActive={cameraActive}
            onCameraActiveChange={setCameraActive}
            currentAnalysis={currentAnalysis}
            temporalState={temporalState}
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
            onClearError={() => setAnalysisError(null)}
            onAnalyzeDataUrl={analyzeDataUrl}
            onRunDemoScenario={(sc, animate) => {
              runDemoScenario(sc, animate);
              // Append anonymised demo record on explicit user scenario activation
              if (settings.anonymousLoggingEnabled) {
                const evals = sc.persons.map((p) =>
                  evaluatePersonCompliance(p, settings.confidenceThreshold)
                );
                const now = new Date();
                setRecords((prev) => [
                  ...prev,
                  ...evals.map((p, i) => ({
                    id: `demo-run-${Date.now()}-${i}`,
                    date: now.toISOString().slice(0, 10),
                    timestamp: now.toISOString(),
                    siteId: settings.siteId,
                    siteName: settings.siteName,
                    signMode: settings.signMode,
                    source: 'demo' as const,
                    role: p.role,
                    helmetType: p.helmetType,
                    strapStatus: p.strapStatus,
                    decision: p.decision,
                    confidence: p.effectiveConfidence,
                  })),
                ]);
              }
            }}
            onUpdateSettings={updateSettings}
          />
        )}

        {activePage === 'analysis' && (
          <HelmetAnalysisPage
            currentAnalysis={currentAnalysis}
            settings={settings}
            onSelectScenario={(sc) => runDemoScenario(sc, true)}
            onGoToMonitor={() => setActivePage('monitor')}
          />
        )}

        {activePage === 'sign' && (
          <DigitalSignPage
            liveDecision={liveSignDecision}
            previewOverride={previewOverride}
            onSetPreviewOverride={setPreviewOverride}
            language={settings.language}
            onSetLanguage={(lang) => updateSettings({ language: lang })}
            signMode={settings.signMode}
            onSetSignMode={(mode) => updateSettings({ signMode: mode })}
            siteName={settings.siteName}
            currentAnalysis={currentAnalysis}
          />
        )}

        {activePage === 'analytics' && (
          <AnalyticsPage
            records={records}
            signMode={settings.signMode}
            onSetSignMode={(mode) => updateSettings({ signMode: mode })}
            onExportCsv={(subset) => handleExportCsv(subset)}
          />
        )}

        {activePage === 'settings' && (
          <SettingsPage
            settings={settings}
            visionConfigured={visionConfigured}
            recordCount={records.length}
            onUpdateSettings={updateSettings}
            onResetSeedData={() => setRecords(resetRecordsToSeed())}
            onClearAllData={() => setRecords(clearAllRecords())}
          />
        )}
      </main>
    </div>
  );
}
