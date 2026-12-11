import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';

interface StepHeaderProps {
  label: string;
  headline: string;
  subheadline: string;
  progress: number;
}

export const StepHeader: React.FC<StepHeaderProps> = ({
  label,
  headline,
  subheadline,
  progress,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const translateY = interpolate(enter, [0, 1], [-18, 0]);
  const opacity = interpolate(enter, [0, 1], [0, 1]);

  return (
    <div style={{ width: '100%', position: 'relative', zIndex: 20 }}>
      {/* Progress Bar */}
      <div style={{ width: '100%', height: 6, background: 'rgba(255,255,255,0.12)' }}>
        <div
          style={{
            width: `${Math.min(100, Math.max(0, progress * 100))}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${THEME.greenAccent}, ${THEME.gold})`,
          }}
        />
      </div>

      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '24px 56px 16px',
          transform: `translateY(${translateY}px)`,
          opacity,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              background: THEME.greenPrimary,
              border: `1.5px solid ${THEME.gold}`,
              color: THEME.white,
              padding: '8px 18px',
              borderRadius: 999,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: 0.6,
              textTransform: 'uppercase',
            }}
          >
            {label}
          </div>
          <div>
            <div style={{ fontSize: 34, fontWeight: 700, color: THEME.white, lineHeight: 1.15 }}>
              {headline}
            </div>
            <div style={{ fontSize: 19, color: THEME.slateText, marginTop: 4 }}>{subheadline}</div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.14)',
            padding: '10px 18px',
            borderRadius: 12,
          }}
        >
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              background: THEME.gold,
              boxShadow: `0 0 12px ${THEME.gold}`,
            }}
          />
          <span
            style={{
              fontSize: 17,
              fontWeight: 700,
              color: THEME.white,
              letterSpacing: 0.8,
            }}
          >
            OHLONE COLLEGE <span style={{ color: THEME.gold }}>IT</span>
          </span>
        </div>
      </div>
    </div>
  );
};
