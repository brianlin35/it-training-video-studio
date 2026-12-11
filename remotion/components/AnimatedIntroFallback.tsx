import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { THEME } from '../theme';

export const AnimatedIntroFallback: React.FC = () => {
  const frame = useCurrentFrame();
  const driftX = interpolate(frame, [0, 240], [-40, 40]);
  const pulse = interpolate(Math.sin(frame / 20), [-1, 1], [0.94, 1.06]);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 30% 25%, #1d5b34 0%, ${THEME.navyMid} 52%, ${THEME.navyDark} 100%)`,
        overflow: 'hidden',
      }}
    >
      {/* Animated glowing orb 1 */}
      <div
        style={{
          position: 'absolute',
          top: -120,
          right: -80 + driftX,
          width: 740,
          height: 740,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(74,140,63,0.42) 0%, rgba(74,140,63,0) 70%)',
          transform: `scale(${pulse})`,
        }}
      />
      {/* Animated glowing orb 2 */}
      <div
        style={{
          position: 'absolute',
          bottom: -180,
          left: -120 - driftX,
          width: 680,
          height: 680,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(242,201,76,0.28) 0%, rgba(242,201,76,0) 70%)',
        }}
      />
      {/* Subtle geometric grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
    </AbsoluteFill>
  );
};
