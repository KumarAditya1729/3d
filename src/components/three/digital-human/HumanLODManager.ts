import type { HumanLodTier } from './types';

/**
 * Hysteresis-guarded distance LOD selector so characters never pop rapidly
 * between high/medium/low tiers when the camera lingers near a threshold.
 */
export class HumanLODManager {
  private current: HumanLodTier = 'high';
  private readonly highDist: number;
  private readonly mediumDist: number;
  private readonly hysteresis: number;

  constructor(qualityDistance = 12, hysteresis = 0.14) {
    this.highDist = Math.max(4, qualityDistance);
    this.mediumDist = this.highDist * 2.5;
    this.hysteresis = Math.max(0.05, Math.min(0.35, hysteresis));
  }

  getTier(): HumanLodTier {
    return this.current;
  }

  selectTier(distance: number, available: Partial<Record<HumanLodTier, boolean>>): HumanLodTier {
    const hUp = this.highDist * (1 + this.hysteresis);
    const hDown = this.highDist * (1 - this.hysteresis);
    const mUp = this.mediumDist * (1 + this.hysteresis);
    const mDown = this.mediumDist * (1 - this.hysteresis);

    let desired: HumanLodTier = this.current;
    if (this.current === 'high') {
      if (distance > mUp) desired = 'low';
      else if (distance > hUp) desired = 'medium';
    } else if (this.current === 'medium') {
      if (distance < hDown) desired = 'high';
      else if (distance > mUp) desired = 'low';
    } else {
      if (distance < hDown) desired = 'high';
      else if (distance < mDown) desired = 'medium';
    }

    // Fallback gracefully to the best available tier without crashing
    if (available[desired]) {
      this.current = desired;
    } else if (desired === 'low' && available.medium) {
      this.current = 'medium';
    } else if (available.high) {
      this.current = 'high';
    } else if (available.medium) {
      this.current = 'medium';
    } else if (available.low) {
      this.current = 'low';
    }

    return this.current;
  }
}
