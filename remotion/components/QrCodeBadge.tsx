import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

interface QrCodeBadgeProps {
  /** Path relative to public/, e.g. "brand/guide-qr.png" */
  src: string;
  label?: string;
  size?: number;
  delayFrames?: number;
}

/**
 * Reusable scannable QR code card for closing scenes.
 * Generate a real scannable PNG first via:
 *   npm run qr -- "https://ets.fhda.edu/cybersecurity/04_data-use.html" public/brand/guide-qr.png
 */
export const QrCodeBadge: React.FC<QrCodeBadgeProps> = ({
  src,
  label = 'Scan for Full Guide',
  size = 168,
  delayFrames = 10,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - delayFrames, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        background: '#FFFFFF',
        padding: 14,
        borderRadius: 16,
        boxShadow: '0 16px 38px rgba(0, 0, 0, 0.38)',
        transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
        opacity: interpolate(pop, [0, 1], [0, 1]),
      }}
    >
      <Img src={staticFile(src)} style={{ width: size, height: size, borderRadius: 8 }} />
      {label ? (
        <div
          style={{
            fontSize: 14,
            fontWeight: 800,
            color: '#0F151A',
            letterSpacing: 0.4,
            textTransform: 'uppercase',
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
