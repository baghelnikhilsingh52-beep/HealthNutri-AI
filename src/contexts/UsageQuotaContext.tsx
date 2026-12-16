import { createContext, useContext } from 'react';
import type { PlanTier, UsageCounterKey, UserUsageRecord } from '../types/nutriscan';
import { createEmptyUsageRecord, getCounterRemaining } from '../utils/usageLimitsEngine';

export interface UsageQuotaContextValue {
  dailyUsage: UserUsageRecord;
  effectiveTier: PlanTier;
  tryConsumeCounter: (
    key: UsageCounterKey,
    featureTitle: string,
    onAllowed: () => void,
    incrementBy?: number,
  ) => void;
  recordUsageCounter: (key: UsageCounterKey, amount?: number) => void;
  showUpgradePrompt: (title: string, reason: string) => void;
  setUsageCount: (key: UsageCounterKey, count: number) => void;
  openPricing: () => void;
}

const DEFAULT_FALLBACK_USAGE = createEmptyUsageRecord('anonymous', '1970-01-01');

const UsageQuotaContext = createContext<UsageQuotaContextValue>({
  dailyUsage: DEFAULT_FALLBACK_USAGE,
  effectiveTier: 'elite',
  tryConsumeCounter: (_key, _title, onAllowed) => onAllowed(),
  recordUsageCounter: () => {},
  showUpgradePrompt: () => {},
  setUsageCount: () => {},
  openPricing: () => {},
});

export const UsageQuotaProvider = UsageQuotaContext.Provider;

export function useUsageQuota() {
  const ctx = useContext(UsageQuotaContext);
  const getQuota = (key: UsageCounterKey) =>
    getCounterRemaining(ctx.dailyUsage, ctx.effectiveTier, key);
  return { ...ctx, getQuota };
}
