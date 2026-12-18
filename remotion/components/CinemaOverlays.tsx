import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export interface StoryPalette {
  primary: string;
  secondary: string;
  accent: string;
  danger?: string;
}

export const DEFAULT_PALETTE: StoryPalette = {
  primary: '#A6192E',
  secondary: '#417571',
  accent: '#FFC600',
  danger: '#EF4444',
};

const FONT =
  '-apple-system, BlinkMacSystemFont, "Public Sans", "SF Pro Display", "Segoe UI", Roboto, sans-serif';

/**
 * Full-bleed live-action Gemini Omni video backdrop.
 * Keeps 80%+ of the acted scene bright and unobstructed (only a subtle bottom feather for caption contrast),
 * with optional smooth playback-rate stretching and low-volume ambient sound from Omni.
 */
export const CinemaBackdrop: React.FC<{
  videoSrc?: string;
  clipDurationSec?: number;
  sceneDurationSec: number;
  ambientAudioSrc?: string;
  ambientVolume?: number;
  vignetteStrength?: 'light' | 'medium';
  subtlePush?: boolean;
}> = ({
  videoSrc,
  clipDurationSec = 10,
  sceneDurationSec,
  ambientAudioSrc,
  ambientVolume = 0.14,
  vignetteStrength = 'light',
  subtlePush = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const totalFrames = Math.max(1, Math.round(sceneDurationSec * fps));
  const scale = subtlePush
    ? interpolate(frame, [0, totalFrames], [1.0, 1.045], { extrapolateRight: 'clamp' })
    : 1;
  const playbackRate = Math.min(1, Math.max(0.55, clipDurationSec / Math.max(sceneDurationSec, 1)));

  const topAlpha = vignetteStrength === 'medium' ? 0.36 : 0.18;
  const midAlpha = vignetteStrength === 'medium' ? 0.22 : 0.06;
  const botAlpha = vignetteStrength === 'medium' ? 0.78 : 0.68;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#0B1117' }}>
      {videoSrc ? (
        <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: 'center center' }}>
          <OffthreadVideo
            src={staticFile(videoSrc)}
            muted
            playbackRate={playbackRate}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      ) : null}

      {ambientAudioSrc ? <Audio src={staticFile(ambientAudioSrc)} volume={ambientVolume} /> : null}

      {/* Broadcast edge feather — keeps the center of the human action clear and natural */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(8,12,18,${topAlpha}) 0%, rgba(8,12,18,${midAlpha}) 38%, rgba(8,12,18,${midAlpha}) 68%, rgba(8,12,18,${botAlpha}) 100%)`,
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Ultra-minimal 4px top progress bar + tiny unobtrusive corner brand tag (no bulky PowerPoint headers).
 */
export const CinemaHudBar: React.FC<{
  progress: number;
  orgLabel: string;
  logoSrc?: string;
  palette?: StoryPalette;
}> = ({ progress, orgLabel, logoSrc, palette = DEFAULT_PALETTE }) => {
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30, pointerEvents: 'none' }}>
      <div style={{ width: '100%', height: 4, background: 'rgba(255,255,255,0.14)' }}>
        <div
          style={{
            width: `${Math.min(100, Math.max(0, progress * 100))}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${palette.primary}, ${palette.accent}, ${palette.secondary})`,
          }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          padding: '20px 36px 0',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            background: 'rgba(10, 16, 22, 0.56)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.18)',
            borderRadius: 999,
            padding: '7px 16px',
            fontFamily: FONT,
          }}
        >
          {logoSrc ? (
            <Img
              src={staticFile(logoSrc)}
              style={{ width: 28, height: 28, objectFit: 'contain' }}
            />
          ) : (
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: palette.accent,
                boxShadow: `0 0 8px ${palette.accent}`,
              }}
            />
          )}
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: '#F1F5F9',
              letterSpacing: 0.9,
              textTransform: 'uppercase',
            }}
          >
            {orgLabel}
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Broadcast documentary lower-third overlay.
 * Occupies < 15% of the frame, cleanly positioned above the caption bar so live-action scenes breathe.
 */
export const CinemaLowerThird: React.FC<{
  kicker?: string;
  headline: string;
  subline?: string;
  palette?: StoryPalette;
  delayFrames?: number;
  visibleDurationFrames?: number;
}> = ({
  kicker,
  headline,
  subline,
  palette = DEFAULT_PALETTE,
  delayFrames = 10,
  visibleDurationFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - delayFrames, fps, config: { damping: 18, stiffness: 120 } });
  const exit =
    visibleDurationFrames !== undefined
      ? interpolate(
          frame,
          [delayFrames + visibleDurationFrames - 12, delayFrames + visibleDurationFrames],
          [1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        )
      : 1;
  const opacity = interpolate(enter, [0, 1], [0, 1]) * exit;
  const x = interpolate(enter, [0, 1], [-28, 0]);

  if (opacity <= 0.01) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: 56,
        bottom: 124,
        zIndex: 30,
        opacity,
        transform: `translateX(${x}px)`,
        fontFamily: FONT,
        maxWidth: 780,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          background: 'rgba(10, 16, 22, 0.72)',
          backdropFilter: 'blur(14px)',
          borderRadius: 14,
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.16)',
          boxShadow: '0 16px 42px rgba(0,0,0,0.42)',
        }}
      >
        <div
          style={{
            width: 6,
            background: `linear-gradient(180deg, ${palette.accent}, ${palette.secondary})`,
            flexShrink: 0,
          }}
        />
        <div style={{ padding: '14px 24px' }}>
          {kicker ? (
            <div
              style={{
                fontSize: 13,
                fontWeight: 800,
                color: palette.accent,
                letterSpacing: 1.4,
                textTransform: 'uppercase',
                marginBottom: 4,
              }}
            >
              {kicker}
            </div>
          ) : null}
          <div style={{ fontSize: 30, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.15 }}>
            {headline}
          </div>
          {subline ? (
            <div style={{ fontSize: 17, color: '#CBD5E1', marginTop: 4, lineHeight: 1.35 }}>
              {subline}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

/**
 * Compact floating corner beat chip (e.g., "⚠ Pause Before Clicking", "✕ Deny Unexpected Duo Prompts").
 * Appears smoothly during a specific beat without covering the center subject.
 */
export const StoryBeatCallout: React.FC<{
  text: string;
  tone?: 'info' | 'warn' | 'danger' | 'success';
  startFrame?: number;
  endFrame?: number;
  position?: 'top-left' | 'bottom-right';
}> = ({ text, tone = 'warn', startFrame = 30, endFrame = 240, position = 'top-left' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame || frame > endFrame + 15) return null;

  const enter = spring({ frame: frame - startFrame, fps, config: { damping: 16, stiffness: 130 } });
  const exit = interpolate(frame, [endFrame - 10, endFrame], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = interpolate(enter, [0, 1], [0, 1]) * exit;
  const scale = interpolate(enter, [0, 1], [0.9, 1]);

  const colors = {
    info: { border: '#A0D1CA', text: '#E2F3F0', bg: 'rgba(20, 48, 46, 0.82)' },
    warn: { border: '#FFC600', text: '#FEF3C7', bg: 'rgba(42, 32, 10, 0.82)' },
    danger: { border: '#EF4444', text: '#FEE2E2', bg: 'rgba(55, 14, 18, 0.86)' },
    success: { border: '#4ADE80', text: '#DCFCE7', bg: 'rgba(14, 45, 28, 0.84)' },
  }[tone];

  const posStyle =
    position === 'top-left'
      ? { top: 28, left: 48 }
      : { bottom: 130, right: 56 };

  return (
    <div
      style={{
        position: 'absolute',
        ...posStyle,
        zIndex: 35,
        opacity,
        transform: `scale(${scale})`,
        fontFamily: FONT,
        background: colors.bg,
        backdropFilter: 'blur(12px)',
        border: `1.5px solid ${colors.border}`,
        color: colors.text,
        padding: '11px 22px',
        borderRadius: 999,
        fontSize: 19,
        fontWeight: 700,
        letterSpacing: 0.2,
        boxShadow: '0 14px 36px rgba(0,0,0,0.42)',
      }}
    >
      {text}
    </div>
  );
};

/**
 * Clean cinematic opening title floating directly over live-action campus footage.
 */
export const CinemaTitleOverlay: React.FC<{
  institution: string;
  unit?: string;
  title: string;
  subtitle?: string;
  logoSrc?: string;
  palette?: StoryPalette;
}> = ({ institution, unit, title, subtitle, logoSrc, palette = DEFAULT_PALETTE }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 8, fps, config: { damping: 16, stiffness: 105 } });
  const floatY = Math.sin(frame * 0.08) * 6;
  const tilt = Math.sin(frame * 0.06) * 2.5;

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        padding: '0 140px 80px',
        textAlign: 'center',
        zIndex: 25,
        fontFamily: FONT,
        opacity: interpolate(pop, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(pop, [0, 1], [26, 0])}px)`,
      }}
    >
      {logoSrc ? (
        <div
          style={{
            marginBottom: 16,
            transform: `translateY(${floatY}px) rotate(${tilt}deg)`,
            filter: 'drop-shadow(0 12px 28px rgba(0,0,0,0.55))',
          }}
        >
          <Img src={staticFile(logoSrc)} style={{ width: 108, height: 108, objectFit: 'contain' }} />
        </div>
      ) : null}
      <div
        style={{
          display: 'inline-block',
          background: 'rgba(10, 16, 22, 0.64)',
          backdropFilter: 'blur(10px)',
          border: `1px solid ${palette.accent}`,
          color: palette.accent,
          padding: '8px 22px',
          borderRadius: 999,
          fontSize: 16,
          fontWeight: 800,
          letterSpacing: 1.6,
          textTransform: 'uppercase',
          marginBottom: 22,
        }}
      >
        {unit ? `${institution} • ${unit}` : institution}
      </div>

      <div
        style={{
          fontSize: 78,
          fontWeight: 900,
          color: '#FFFFFF',
          lineHeight: 1.06,
          textShadow: '0 8px 34px rgba(0,0,0,0.72)',
          maxWidth: 1320,
        }}
      >
        {title}
      </div>

      {subtitle ? (
        <div
          style={{
            marginTop: 18,
            fontSize: 30,
            fontWeight: 500,
            color: '#F1F5F9',
            textShadow: '0 4px 20px rgba(0,0,0,0.75)',
            maxWidth: 960,
            lineHeight: 1.35,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
