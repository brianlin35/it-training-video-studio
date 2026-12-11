import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { CaptionCue, THEME } from '../theme';

interface CaptionsOverlayProps {
  cues: CaptionCue[];
}

export const CaptionsOverlay: React.FC<CaptionsOverlayProps> = ({ cues }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const activeCue = cues.find((c) => currentSec >= c.startSec && currentSec <= c.endSec + 0.12);
  if (!activeCue) return null;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 34,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        padding: '0 120px',
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <div
        style={{
          background: THEME.captionBg,
          color: THEME.white,
          fontSize: 27,
          fontWeight: 600,
          lineHeight: 1.38,
          textAlign: 'center',
          padding: '12px 28px',
          borderRadius: 12,
          border: '1px solid rgba(255,255,255,0.18)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
          maxWidth: 1460,
        }}
      >
        {activeCue.text}
      </div>
    </div>
  );
};
