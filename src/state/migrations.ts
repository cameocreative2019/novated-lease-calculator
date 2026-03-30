// src/state/migrations.ts
import { CalculatorStateV1, DEFAULT_STATE } from './schema';

export const migrateState = (data: any): CalculatorStateV1 => {
  if (!data || typeof data !== 'object') return DEFAULT_STATE;

  // Start with defaults to ensure new fields (like 'investmentRate') are populated
  // even if the incoming 'data' is from an older version that didn't have them.
  const migrated: CalculatorStateV1 = {
    ...DEFAULT_STATE,
    ...data
  };

  // Sanity Checks / Constraints
  // The spread above handles adding new fields from DEFAULT_STATE
  // if the incoming data is from an older version.

  // Force correct version tag
  migrated.version = 17;

  return migrated;
};