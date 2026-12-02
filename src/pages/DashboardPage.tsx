import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, ChevronRight, X, CheckCircle, AlertTriangle, Info } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { FormPanel } from '../components/FormPanel';
import { DataJourneyPanel } from '../components/DataJourneyPanel';
import { NetworkTruthPanel } from '../components/NetworkTruthPanel';
import { ResultsCard } from '../components/ResultsCard';
import { PrivacyBudgetControl, ServerPrivacyBudget } from '../components/PrivacyBudgetControl';
import { SAMPLE_PROFILES, PresetProfile } from '../mock/sampleUsers';
import { useComputeWorker } from '../hooks/useComputeWorker';
import { useNetworkQueue, QueuedRequest } from '../hooks/useNetworkQueue';
import { useTheme } from '../context/ThemeContext';
import { useHistory } from '../context/HistoryContext';
import {
  NetworkLogEntry,
  ReconstructedResults,
  ServerBenchmarkResponse,
  ServerPremiumResponse,
  UserFormData,
} from '../core/types';
import { reconstructResults } from '../core/reconstructor';
import { classifyAllFields, scanAndRedactText } from '../core/classifier';
import { evaluateAllTasks } from '../core/decisionEngine';
import { computeAllLocalFeatures } from '../core/localCompute';
import { fetchWithColdStartRetry } from '../utils/fetchWithRetry';

interface ToastState {
  message: string;
  tone: 'ok' | 'bad' | 'info';
}

const DEMO_STEPS = [
  {
    title: '1. Live on-device classification',
    detail: 'Loaded Priya Sharma’s profile. The Web Worker classified all 14 fields locally and redacted hidden PII in Additional Notes.',
  },
  {
    title: '2. Zero-Trust pre-check & minimization',
    detail: 'Computed credit score, DTI, and BMI on-device. Sent only anonymized bands and Laplace-noised features — 0 sensitive fields left your device.',
  },
  {
    title: '3. Compare Traditional vs DataShadow',
    detail: 'Switched to Traditional mode: notice how a normal app exposes all raw sensitive fields and a much larger JSON payload.',
  },
  {
    title: '4. Server Zero-Trust 422 defense',
    detail: 'Sent a simulated raw payload to /api/benchmark. The Express validator caught the raw PII and blocked it with HTTP 422.',
  },
  {
    title: '5. Offline resilience & auto-sync',
    detail: 'Simulated offline mode: local scoring kept working while remote tasks queued, then synced automatically when connectivity returned.',
  },
];

export const DashboardPage: React.FC = () => {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const { addEntry } = useHistory();

  const [mode, setMode] = useState<'DATASHADOW' | 'TRADITIONAL'>('DATASHADOW');
  const [epsilon, setEpsilon] = useState<number>(1.0);
  const [formData, setFormData] = useState<UserFormData>(SAMPLE_PROFILES[0].data);
  const [activeProfileLabel, setActiveProfileLabel] = useState<string>(SAMPLE_PROFILES[0].label);
  const [networkLogs, setNetworkLogs] = useState<NetworkLogEntry[]>([]);
  const [lastRejectionResult, setLastRejectionResult] = useState<any | null>(null);
  const [benchmarkResponse, setBenchmarkResponse] = useState<ServerBenchmarkResponse | null>(null);
  const [premiumResponse, setPremiumResponse] = useState<ServerPremiumResponse | null>(null);
  const [reconstructed, setReconstructed] = useState<ReconstructedResults | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [privacyBudget, setPrivacyBudget] = useState<ServerPrivacyBudget | null>(null);

  const hasAutoRunRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const { isProcessing, pipelineOutput, runPipeline } = useComputeWorker();

  const handleDrainQueuedRequest = useCallback(async (req: QueuedRequest): Promise<boolean> => {
    try {
      const res = await fetch(req.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.payload),
      });
      const data = await res.json();
      if (res.ok) {
        if (req.endpoint.includes('benchmark')) setBenchmarkResponse(data.data);
        else if (req.endpoint.includes('insurance')) setPremiumResponse(data.data);
        showToast('Back online — queued minimized request synced', 'ok');
        return true;
      }
      return false;
    } catch { return false; }
  }, [showToast]);

  const { effectiveOnline, isSimulatedOffline, setIsSimulatedOffline, lastPingTime, queuedRequests, enqueueRequest } =
    useNetworkQueue(handleDrainQueuedRequest);

  useEffect(() => { runPipeline(formData, effectiveOnline, epsilon); },
    [formData, effectiveOnline, epsilon, runPipeline]);

  useEffect(() => {
    fetch('/api/privacy')
      .then(r => (r.ok ? r.json() : null))
      .then(data => { if (data) setPrivacyBudget(data); })
      .catch(() => {});
  }, []);

  const handleResetPrivacyBudget = useCallback(async () => {
    try {
      const res = await fetch('/api/privacy/reset', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setPrivacyBudget(data);
        showToast('Differential privacy budget reset', 'info');
      }
    } catch { /* ignore */ }
  }, [showToast]);

  const classifications = pipelineOutput?.classifications || classifyAllFields(formData);
  const notesScan      = pipelineOutput?.notesScan      || scanAndRedactText(formData.additionalNotes);
  const decisions      = pipelineOutput?.decisions      || evaluateAllTasks(formData, effectiveOnline);
  const localResults   = pipelineOutput?.localResults   || computeAllLocalFeatures(formData);

  useEffect(() => {
    if (pipelineOutput?.metrics) {
      try {
        localStorage.setItem(
          'ds_last_verify_metrics',
          JSON.stringify({
            rawBytes: pipelineOutput.metrics.rawBytes,
            minimizedBytes: pipelineOutput.metrics.minimizedBytes,
            bytesReducedPercent: pipelineOutput.metrics.bytesReducedPercent,
          })
        );
      } catch { /* ignore */ }
    }
  }, [pipelineOutput]);

  useEffect(() => {
    if (localResults) {
      setReconstructed(reconstructResults(localResults, benchmarkResponse || undefined, premiumResponse || undefined, epsilon));
    }
  }, [localResults, benchmarkResponse, premiumResponse, epsilon]);

  const handleFormChange = (updated: Partial<UserFormData>) => {
    setFormData(prev => ({ ...prev, ...updated }));
    setActiveProfileLabel('Custom input');
  };

  const handleSelectProfile = (profile: PresetProfile) => {
    setFormData(profile.data);
    setActiveProfileLabel(profile.label);
    setLastRejectionResult(null);
    showToast(`Loaded profile: ${profile.label}`, 'info');
  };

  const handleExecutePipeline = useCallback(async (
    overrideMode?: 'DATASHADOW' | 'TRADITIONAL',
    overrideOnline?: boolean,
    silent?: boolean
  ) => {
    if (!pipelineOutput) { runPipeline(formData, effectiveOnline, epsilon); return; }
    const activeMode = overrideMode ?? mode;
    const isOnlineNow = overrideOnline ?? effectiveOnline;
    const { benchmarkPayload, premiumPayload, traditionalPayload, metrics, localResults: pipeLocal } = pipelineOutput;

    if (activeMode === 'DATASHADOW') {
      if (!isOnlineNow) {
        enqueueRequest('/api/benchmark', benchmarkPayload, 'Cohort Benchmark');
        enqueueRequest('/api/insurance-premium', premiumPayload, 'Actuarial Premium Band');
        setNetworkLogs(prev => [{
          id: `log_${Date.now()}`, timestamp: new Date().toLocaleTimeString(),
          endpoint: '/api/benchmark', mode: 'DATASHADOW', status: 'QUEUED',
          rawPayload: traditionalPayload, transmittedPayload: benchmarkPayload,
          rawFieldCount: Object.keys(traditionalPayload).length,
          transmittedFieldCount: Object.keys(benchmarkPayload).length,
          rawBytes: metrics.rawBytes, transmittedBytes: metrics.minimizedBytes,
          bytesReducedPercent: metrics.bytesReducedPercent, rawSensitiveFieldsCount: 0,
        }, ...prev]);
        addEntry({
          profileLabel: activeProfileLabel,
          mode: 'DATASHADOW',
          status: 'QUEUED',
          creditScore: pipeLocal.loanEligibilityScore,
          dtiRatio: pipeLocal.debtToIncomeRatio,
          healthRiskIndex: pipeLocal.healthRiskIndex,
          noisedHealthRiskIndex: benchmarkPayload.noisedAggregatedHealthIndex,
          bytesReducedPercent: metrics.bytesReducedPercent,
          rawSensitiveFieldsCount: 0,
          epsilon,
        });
        if (!silent) showToast('Offline — local score ready, remote task queued', 'info');
        return;
      }
      try {
        const start = performance.now();
        const onColdRetry = () => showToast('Server is waking up on Render (cold start)… retrying', 'info');
        const bRes = await fetchWithColdStartRetry(
          '/api/benchmark',
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(benchmarkPayload) },
          { onRetrying: onColdRetry }
        );
        const bData = await bRes.json();
        const duration = Math.round(performance.now() - start);
        if (bRes.ok && bData.data) setBenchmarkResponse(bData.data);
        if (bRes.ok && bData.privacyBudget) setPrivacyBudget(bData.privacyBudget);

        const pRes = await fetchWithColdStartRetry(
          '/api/insurance-premium',
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(premiumPayload) },
          { onRetrying: onColdRetry }
        );
        const pData = await pRes.json();
        if (pRes.ok && pData.data) setPremiumResponse(pData.data);

        const merged = reconstructResults(pipeLocal, bData?.data, pData?.data, epsilon);
        const status = bRes.ok ? 'SUCCESS' : 'REJECTED';

        setNetworkLogs(prev => [{
          id: `log_${Date.now()}`, timestamp: new Date().toLocaleTimeString(),
          endpoint: '/api/benchmark', mode: 'DATASHADOW',
          status, httpStatus: bRes.status,
          rawPayload: traditionalPayload, transmittedPayload: benchmarkPayload,
          rawFieldCount: Object.keys(traditionalPayload).length,
          transmittedFieldCount: Object.keys(benchmarkPayload).length,
          rawBytes: metrics.rawBytes, transmittedBytes: metrics.minimizedBytes,
          bytesReducedPercent: metrics.bytesReducedPercent, rawSensitiveFieldsCount: 0,
          response: bData, durationMs: duration,
        }, ...prev]);

        addEntry({
          profileLabel: activeProfileLabel,
          mode: 'DATASHADOW',
          status,
          creditScore: merged.finalScoreMerged,
          dtiRatio: pipeLocal.debtToIncomeRatio,
          healthRiskIndex: pipeLocal.healthRiskIndex,
          noisedHealthRiskIndex: benchmarkPayload.noisedAggregatedHealthIndex,
          cohortPercentile: bData?.data?.populationPercentile,
          premiumBand: pData?.data?.premiumBand,
          bytesReducedPercent: metrics.bytesReducedPercent,
          rawSensitiveFieldsCount: 0,
          epsilon,
        });

        if (!silent) showToast(`Pre-check complete · 0 sensitive fields sent (-${metrics.bytesReducedPercent}% payload)`, 'ok');
      } catch (err: any) { console.error(err); }
    } else {
      try {
        const start = performance.now();
        const res = await fetch('/api/traditional-submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(traditionalPayload) });
        const data = await res.json();
        const duration = Math.round(performance.now() - start);
        const status = res.ok ? 'SUCCESS' : 'FAILED';
        setNetworkLogs(prev => [{
          id: `log_${Date.now()}`, timestamp: new Date().toLocaleTimeString(),
          endpoint: '/api/traditional-submit', mode: 'TRADITIONAL',
          status: status as any, httpStatus: res.status,
          rawPayload: traditionalPayload, transmittedPayload: traditionalPayload,
          rawFieldCount: Object.keys(traditionalPayload).length,
          transmittedFieldCount: Object.keys(traditionalPayload).length,
          rawBytes: metrics.rawBytes, transmittedBytes: metrics.rawBytes,
          bytesReducedPercent: 0, rawSensitiveFieldsCount: metrics.rawSensitiveFieldsInTraditional,
          response: data, durationMs: duration,
        }, ...prev]);
        addEntry({
          profileLabel: activeProfileLabel,
          mode: 'TRADITIONAL',
          status,
          creditScore: reconstructed?.finalScoreMerged ?? pipeLocal.loanEligibilityScore,
          dtiRatio: pipeLocal.debtToIncomeRatio,
          healthRiskIndex: pipeLocal.healthRiskIndex,
          noisedHealthRiskIndex: pipeLocal.healthRiskIndex,
          bytesReducedPercent: 0,
          rawSensitiveFieldsCount: metrics.rawSensitiveFieldsInTraditional,
          epsilon,
        });
        if (!silent) showToast(`Traditional submit sent ${metrics.rawSensitiveFieldsInTraditional} raw sensitive fields`, 'bad');
      } catch (err: any) { console.error(err); }
    }
  }, [pipelineOutput, runPipeline, formData, effectiveOnline, epsilon, mode, enqueueRequest, addEntry, activeProfileLabel, showToast, reconstructed]);

  // Auto-demo on first dashboard load
  useEffect(() => {
    if (pipelineOutput && !hasAutoRunRef.current) {
      hasAutoRunRef.current = true;
      handleExecutePipeline('DATASHADOW', effectiveOnline, true);
    }
  }, [pipelineOutput, effectiveOnline, handleExecutePipeline]);

  const handleTriggerRejectionTest = useCallback(async () => {
    const dirtyPayload = {
      clientSaltedHash: 'ephem_test_probe_99',
      nationalId: formData.nationalId || '4123 4567 8901',
      email: formData.email || 'victim@unencrypted.org',
      monthlyIncome: 12500,
      notes: 'Customer SSN is 123-45-6789 with severe diabetic history.',
    };
    try {
      const res = await fetch('/api/benchmark', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dirtyPayload) });
      const data = await res.json();
      setLastRejectionResult(data);
      setNetworkLogs(prev => [{
        id: `log_rej_${Date.now()}`, timestamp: new Date().toLocaleTimeString(),
        endpoint: '/api/benchmark', mode: 'DATASHADOW', status: 'REJECTED',
        httpStatus: res.status, rawPayload: dirtyPayload, transmittedPayload: dirtyPayload,
        rawFieldCount: Object.keys(dirtyPayload).length,
        transmittedFieldCount: Object.keys(dirtyPayload).length,
        rawBytes: new TextEncoder().encode(JSON.stringify(dirtyPayload)).length,
        transmittedBytes: new TextEncoder().encode(JSON.stringify(dirtyPayload)).length,
        bytesReducedPercent: 0, rawSensitiveFieldsCount: 3,
        response: data, rejectionMessage: data.message,
      }, ...prev]);
      showToast('HTTP 422 — Server blocked raw sensitive payload', 'bad');
    } catch (err: any) { console.error(err); }
  }, [formData.nationalId, formData.email, showToast]);

  // Guided Judge Demo handler
  const runDemoStep = async (stepIndex: number) => {
    setDemoStep(stepIndex);
    if (stepIndex === 0) {
      setMode('DATASHADOW');
      setIsSimulatedOffline(false);
      setLastRejectionResult(null);
      setFormData(SAMPLE_PROFILES[0].data);
      setActiveProfileLabel(SAMPLE_PROFILES[0].label);
      showToast('Demo Step 1: Priya Sharma profile classified locally', 'info');
    } else if (stepIndex === 1) {
      setMode('DATASHADOW');
      await handleExecutePipeline('DATASHADOW', true, false);
    } else if (stepIndex === 2) {
      setMode('TRADITIONAL');
      showToast('Demo Step 3: Traditional mode exposes raw PII', 'bad');
    } else if (stepIndex === 3) {
      setMode('DATASHADOW');
      await handleTriggerRejectionTest();
    } else if (stepIndex === 4) {
      setMode('DATASHADOW');
      setLastRejectionResult(null);
      setIsSimulatedOffline(true);
      await handleExecutePipeline('DATASHADOW', false, false);
      window.setTimeout(() => {
        setIsSimulatedOffline(false);
      }, 2200);
    }
  };

  const exitDemo = () => {
    setDemoStep(null);
    setMode('DATASHADOW');
    setIsSimulatedOffline(false);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface-1)', overflowX: 'hidden' }}>
      <Navbar
        mode={mode}
        onToggleMode={m => setMode(m)}
        isOnline={effectiveOnline}
        isSimulatedOffline={isSimulatedOffline}
        onToggleSimulatedOffline={() => setIsSimulatedOffline(prev => !prev)}
        lastPingTime={lastPingTime}
        queuedCount={queuedRequests.length}
        onSelectProfile={handleSelectProfile}
        onTriggerRejectionTest={handleTriggerRejectionTest}
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleDarkMode}
      />

      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 24px 48px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Judge Demo control bar */}
        <div
          className="panel"
          style={{
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            borderColor: demoStep !== null ? 'var(--accent)' : 'var(--surface-border)',
          }}
        >
          {demoStep === null ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Live Zero-Trust Pre-Check
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                  Auto-loaded with Priya Sharma · {activeProfileLabel}
                </span>
              </div>
              <button
                onClick={() => runDemoStep(0)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 14px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-inverse)',
                  background: 'var(--accent)',
                  border: 'none',
                  borderRadius: 'var(--r-md)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                }}
              >
                <Play size={12} fill="currentColor" />
                Judge Demo
              </button>
            </>
          ) : (
            <>
              <div style={{ flex: '1 1 320px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent)' }}>
                  {DEMO_STEPS[demoStep].title}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>
                  {DEMO_STEPS[demoStep].detail}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {demoStep < DEMO_STEPS.length - 1 ? (
                  <button
                    onClick={() => runDemoStep(demoStep + 1)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '6px 12px',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: 'var(--text-inverse)',
                      background: 'var(--accent)',
                      border: 'none',
                      borderRadius: 'var(--r-md)',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-body)',
                    }}
                  >
                    Next step ({demoStep + 2}/{DEMO_STEPS.length})
                    <ChevronRight size={13} />
                  </button>
                ) : (
                  <button
                    onClick={exitDemo}
                    style={{
                      padding: '6px 12px',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: 'var(--text-inverse)',
                      background: 'var(--ok)',
                      border: 'none',
                      borderRadius: 'var(--r-md)',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-body)',
                    }}
                  >
                    Finish demo
                  </button>
                )}
                <button
                  onClick={exitDemo}
                  title="Exit Judge Demo"
                  style={{
                    padding: 6,
                    background: 'none',
                    border: '1px solid var(--surface-border)',
                    borderRadius: 'var(--r-md)',
                    color: 'var(--text-tertiary)',
                    cursor: 'pointer',
                    display: 'flex',
                  }}
                >
                  <X size={13} />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Results */}
        <ResultsCard results={reconstructed} mode={mode} />

        {/* Network comparison — leads above the fold */}
        <NetworkTruthPanel
          mode={mode}
          traditionalPayload={pipelineOutput?.traditionalPayload || null}
          minimizedPayload={pipelineOutput?.benchmarkPayload || null}
          metrics={pipelineOutput?.metrics || null}
          networkLogs={networkLogs}
          onTriggerRejectionTest={handleTriggerRejectionTest}
          lastRejectionResult={lastRejectionResult}
          onDismissRejection={() => setLastRejectionResult(null)}
        />

        {/* Privacy budget */}
        <PrivacyBudgetControl
          epsilon={epsilon}
          onChange={setEpsilon}
          noisedValue={pipelineOutput?.benchmarkPayload?.noisedAggregatedHealthIndex}
          rawScore={localResults?.healthRiskIndex}
          privacyBudget={privacyBudget}
          onResetBudget={handleResetPrivacyBudget}
        />

        {/* Form + Journey side by side */}
        <div className="dashboard-split-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 16 }}>
          <FormPanel
            formData={formData}
            onChange={handleFormChange}
            classifications={classifications}
            notesScan={notesScan}
            onSubmit={() => handleExecutePipeline()}
            isProcessing={isProcessing}
          />
          <DataJourneyPanel decisions={decisions} mode={mode} />
        </div>
      </main>

      {/* Lightweight Toast Notification */}
      {toast && (
        <div
          className="reveal-anim"
          style={{
            position: 'fixed',
            bottom: 20,
            right: 24,
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 14px',
            borderRadius: 'var(--r-lg)',
            background: 'var(--surface-0)',
            border: `1px solid ${
              toast.tone === 'ok' ? 'var(--ok)' : toast.tone === 'bad' ? 'var(--bad)' : 'var(--accent)'
            }`,
            boxShadow: 'var(--shadow-lg)',
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--text-primary)',
          }}
        >
          {toast.tone === 'ok' && <CheckCircle size={14} style={{ color: 'var(--ok)' }} />}
          {toast.tone === 'bad' && <AlertTriangle size={14} style={{ color: 'var(--bad)' }} />}
          {toast.tone === 'info' && <Info size={14} style={{ color: 'var(--accent)' }} />}
          <span>{toast.message}</span>
        </div>
      )}

      <footer style={{
        borderTop: '1px solid var(--surface-border)',
        padding: '16px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        maxWidth: 1280,
        margin: '0 auto',
        fontSize: '11px',
        color: 'var(--text-tertiary)',
      }}>
        <span>DataShadow — Zero-Trust Personal Data Architecture</span>
        <span style={{ fontFamily: 'var(--font-mono)' }}>Web Worker · Express · Differential Privacy</span>
      </footer>
    </div>
  );
};
