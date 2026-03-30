// src/state/url-manager.ts
import LZString from 'lz-string';
import { CalculatorStateV1 } from './schema';
import { migrateState } from './migrations';

export const encodeStateToUrl = (state: CalculatorStateV1): string => {
  try {
    const json = JSON.stringify(state);
    return LZString.compressToEncodedURIComponent(json);
  } catch (e) {
    console.error('Failed to encode state', e);
    return '';
  }
};

export const decodeStateFromUrl = (hash: string): CalculatorStateV1 | null => {
  try {
    const cleanHash = hash.replace(/^#/, '');
    if (!cleanHash) return null;

    const decompressed = LZString.decompressFromEncodedURIComponent(cleanHash);
    if (!decompressed) return null;

    const parsed = JSON.parse(decompressed);
    // Run migration (V1 -> V2 etc)
    return migrateState(parsed);
  } catch (e) {
    console.error('Failed to decode state', e);
    return null;
  }
};