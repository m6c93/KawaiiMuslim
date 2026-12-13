import { METRE } from './flight-engine.mjs?v=6';

// Existing saves use world units. The game and both home screens show whole metres.
export const bestKey = 'mimi-distance-normal';
export function savedBest() {
  try {
    const value = Number(localStorage.getItem(bestKey));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}
export const metres = distance => Math.floor(distance / METRE) + ' m';
