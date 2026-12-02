import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '../components/Navbar';
import { FormPanel } from '../components/FormPanel';
import { DataJourneyPanel } from '../components/DataJourneyPanel';
import { NetworkTruthPanel } from '../components/NetworkTruthPanel';
import { ResultsCard } from '../components/ResultsCard';
import { PrivacyBudgetControl } from '../components/PrivacyBudgetControl';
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

export const DashboardPage: React.FC = () => {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const { addEntry } = useHistory();

  const [mode, setMode] = useState<'DATASHADOW' | 'TRADITIONAL'>('DATASHADOW');
  const [epsilon, setEpsilon] = useState<number>(1.0);
  const [formData, setFormData] = useState<UserFormData>(SAMPLE_PROFILES[0].data);
  const [networkLogs, setNetworkLogs] = useState<NetworkLogEntry[]>([]);
  const [lastRejectionResult, setLastRejectionResult] = useState<any | null>(null);
  const [benchmarkResponse, setBenchmarkResponse] = useState<ServerBenchmarkResponse | null>(null);
  const [premiumResponse, setPremiumResponse] = useState<ServerPremiumResponse | null>(null);
  const [reconstructed, setReconstructed] = useState<ReconstructedResults | null>(null);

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
        return true;
      }
      return false;
    } catch { return false; }
  }, []);

  const { effectiveOnline, isSimulatedOffline, setIsSimulatedOffline, lastPingTime, queuedRequests, enqueueRequest } =
    useNetworkQueue(handleDrainQueuedRequest);

  useEffect(() => { runPipeline(formData, effectiveOnline, epsilon); },
    [formData, effectiveOnline, epsilon, runPipeline]);

  const classifications = pipelineOutput?.classifications || classifyAllFields(formData);
  const notesScan      = pipelineOutput?.notesScan      || scanAndRedactText(formData.additionalNotes);
  const decisions      = pipelineOutput?.decisions      || evaluateAllTasks(formData, effectiveOnline);
  const localResults   = pipelineOutput?.localResults   || computeAllLocalFeatures(formData);

  useEffect(() => {
    if (localResults) {
      setReconstructed(reconstructResults(localResults, benchmarkResponse || undefined, premiumResponse || undefined, epsilon));
    }
  }, [localResults, benchmarkResponse, premiumResponse, epsilon]);

  const handleFormChange = (updated: Partial<UserFormData>) =>
    setFormData(prev => ({ ...prev, ...updated }));

  const handleSelectProfile = (profile: PresetProfile) => {
    setFormData(profile.data);
    setLastRejectionResult(null);
  };

  const handleExecutePipeline = async () => {
    if (!pipelineOutput) { runPipeline(formData, effectiveOnline, epsilon); return; }
    const { benchmarkPayload, premiumPayload, traditionalPayload, metrics } = pipelineOutput;

    if (mode === 'DATASHADOW') {
      if (!effectiveOnline) {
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
          mode: 'DATASHADOW',
          status: 'QUEUED',
          creditScore: reconstructed?.finalScoreMerged ?? localResults.loanEligibilityScore,
          dtiRatio: localResults.debtToIncomeRatio,
          healthRiskIndex: localResults.healthRiskIndex,
          bytesReducedPercent: metrics.bytesReducedPercent,
          rawSensitiveFieldsCount: 0,
          epsilon,
        });
        return;
      }
      try {
        const start = performance.now();
        const bRes = await fetch('/api/benchmark', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(benchmarkPayload) });
        const bData = await bRes.json();
        const duration = Math.round(performance.now() - start);
        if (bRes.ok && bData.data) setBenchmarkResponse(bData.data);

        const pRes = await fetch('/api/insurance-premium', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(premiumPayload) });
        const pData = await pRes.json();
        if (pRes.ok && pData.data) setPremiumResponse(pData.data);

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
          mode: 'DATASHADOW',
          status,
          creditScore: reconstructed?.finalScoreMerged ?? localResults.loanEligibilityScore,
          dtiRatio: localResults.debtToIncomeRatio,
          healthRiskIndex: localResults.healthRiskIndex,
          bytesReducedPercent: metrics.bytesReducedPercent,
          rawSensitiveFieldsCount: 0,
          epsilon,
        });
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
          mode: 'TRADITIONAL',
          status,
          creditScore: reconstructed?.finalScoreMerged ?? localResults.loanEligibilityScore,
          dtiRatio: localResults.debtToIncomeRatio,
          healthRiskIndex: localResults.healthRiskIndex,
          bytesReducedPercent: 0,
          rawSensitiveFieldsCount: metrics.rawSensitiveFieldsInTraditional,
          epsilon,
        });
      } catch (err: any) { console.error(err); }
    }
  };

  const handleTriggerRejectionTest = async () => {
    const dirtyPayload = {
      clientSaltedHash: 'ds_test_probe_99',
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
    } catch (err: any) { console.error(err); }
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

      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 24px 48px', display: 'flex', flexDirection: 'column', gap: 16 }}>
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
        />

        {/* Privacy budget */}
        <PrivacyBudgetControl
          epsilon={epsilon}
          onChange={setEpsilon}
          noisedValue={pipelineOutput?.benchmarkPayload?.noisedAggregatedHealthIndex}
          rawScore={localResults?.healthRiskIndex}
        />

        {/* Form + Journey side by side */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 16 }}>
          <FormPanel
            formData={formData}
            onChange={handleFormChange}
            classifications={classifications}
            notesScan={notesScan}
            onSubmit={handleExecutePipeline}
            isProcessing={isProcessing}
          />
          <DataJourneyPanel decisions={decisions} mode={mode} />
        </div>
      </main>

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
