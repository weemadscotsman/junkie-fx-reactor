
export interface FXEngineProps {
  addictionLevel: number; // 0-100
  sanityLevel: number;    // 0-100
  voiceInputEnabled: boolean;
  
  enableGlow: boolean;
  glowIntensity: number; // 0-1 (controlled by slider if enableGlow is true)
  enableRgbBleed: boolean;
  enableStaticNoise: boolean;
  enableFlicker: boolean;
  enableScanlines: boolean;

  triggeredEffect: FXEngineTrigger | null;

  width?: number;
  height?: number;
}

export enum FXEngineTrigger {
  GLOW_EXPANSION = 'GLOW_EXPANSION',
  SCANLINE_DISTORT = 'SCANLINE_DISTORT',
  SCREEN_SHRINK = 'SCREEN_SHRINK',
  RED_PULSE = 'RED_PULSE',
}
