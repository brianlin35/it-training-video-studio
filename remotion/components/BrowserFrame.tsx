import React from 'react';
import { OffthreadVideo, staticFile } from 'remotion';

interface BrowserFrameProps {
  videoSrc: string;
  width: number;
  height: number;
  badge?: string;
  scale?: number;
}

export const BrowserFrame: React.FC<BrowserFrameProps> = ({
  videoSrc,
  width,
  height,
  badge,
  scale = 1,
}) => {
  return (
    <div style={{ position: 'relative', width, height }}>
      <div
        style={{
          width,
          height,
          borderRadius: 18,
          overflow: 'hidden',
          background: '#0f172a',
          border: '2px solid rgba(255, 255, 255, 0.16)',
          boxShadow: '0 28px 64px rgba(0, 0, 0, 0.48)',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
          }}
        >
          <OffthreadVideo
            src={staticFile(videoSrc)}
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        </div>
      </div>
      {badge ? (
        <div
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            background: 'rgba(13, 25, 36, 0.88)',
            border: '1px solid rgba(242, 201, 76, 0.65)',
            color: '#F2C94C',
            padding: '7px 14px',
            borderRadius: 999,
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: 0.3,
            boxShadow: '0 6px 16px rgba(0,0,0,0.35)',
          }}
        >
          {badge}
        </div>
      ) : null}
    </div>
  );
};
