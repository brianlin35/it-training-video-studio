export const THEME = {
  greenDark: '#144D29',
  greenPrimary: '#1E6B38',
  greenAccent: '#4A8C3F',
  greenSoft: '#E8F5EC',
  gold: '#F2C94C',
  navyDark: '#0D1924',
  navyMid: '#152736',
  slateText: '#CBD5E1',
  white: '#FFFFFF',
  captionBg: 'rgba(10, 18, 28, 0.88)',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
};

export interface CaptionCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface ManifestScene {
  id: string;
  label: string;
  stepNumber: number | null;
  headline: string;
  subheadline: string;
  visualSource: string;
  narration: string;
  audioFile: string;
  audioDurationSec: number;
  sceneDurationSec: number;
  startSec: number;
  startFrame: number;
  durationInFrames: number;
  cues: CaptionCue[];
}

export interface TimingManifest {
  id: string;
  title: string;
  institution: string;
  sourceDocument: {
    title: string;
    url: string;
    portalUrl: string;
    localCopy: string;
  };
  support: {
    website: string;
    email: string;
    phone: string;
  };
  fps: number;
  width: number;
  height: number;
  totalDurationSec: number;
  totalDurationInFrames: number;
  ttsEngineUsed: string;
  omniMeta: {
    hasOmniVideo: boolean;
    modelUsed: string;
    file?: string;
    reason?: string;
  };
  scenes: ManifestScene[];
}
