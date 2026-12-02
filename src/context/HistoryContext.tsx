import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

export interface EvaluationHistoryItem {
  id: string;
  timestamp: string;
  profileLabel: string;
  mode: 'DATASHADOW' | 'TRADITIONAL';
  status: 'SUCCESS' | 'QUEUED' | 'REJECTED' | 'FAILED';
  creditScore: number;
  dtiRatio: number;
  healthRiskIndex: number;
  noisedHealthRiskIndex: number;
  cohortPercentile?: number;
  premiumBand?: string;
  bytesReducedPercent: number;
  rawSensitiveFieldsCount: number;
  epsilon: number;
}

interface HistoryContextValue {
  items: EvaluationHistoryItem[];
  addEntry: (entry: Omit<EvaluationHistoryItem, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
}

const HistoryContext = createContext<HistoryContextValue | undefined>(undefined);

export const HistoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const storageKey = user ? `ds_history_${user.id}` : 'ds_history_anon';
  const [items, setItems] = useState<EvaluationHistoryItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setItems(raw ? JSON.parse(raw) : []);
    } catch {
      setItems([]);
    }
  }, [storageKey]);

  const addEntry = useCallback(
    (entry: Omit<EvaluationHistoryItem, 'id' | 'timestamp'>) => {
      const nextItem: EvaluationHistoryItem = {
        ...entry,
        id: `eval_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleString(),
      };
      setItems(prev => {
        const updated = [nextItem, ...prev].slice(0, 30);
        try {
          localStorage.setItem(storageKey, JSON.stringify(updated));
        } catch {
          // ignore quota errors
        }
        return updated;
      });
    },
    [storageKey]
  );

  const clearHistory = useCallback(() => {
    setItems([]);
    localStorage.removeItem(storageKey);
  }, [storageKey]);

  return (
    <HistoryContext.Provider value={{ items, addEntry, clearHistory }}>
      {children}
    </HistoryContext.Provider>
  );
};

export function useHistory(): HistoryContextValue {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error('useHistory must be used within HistoryProvider');
  return ctx;
}
