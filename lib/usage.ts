// Tokens for someone who has no plan credits (the free trial)
export const FREE_TOKEN_LIMIT = 10_000;

type Meter = { creditedUnits: number; consumedUnits: number } | undefined;

export function usageOf(meter: Meter) {
  const limit = meter && meter.creditedUnits > 0 ? meter.creditedUnits : FREE_TOKEN_LIMIT;
  const used = meter?.consumedUnits ?? 0;
  return {
    limit,
    used,
    remaining: Math.max(limit - used, 0),
    percent: Math.min((used / limit) * 100, 100),
    isOverLimit: used >= limit,
  };
}
