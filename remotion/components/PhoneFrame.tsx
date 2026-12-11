import React from 'react';
import { OffthreadVideo, staticFile } from 'remotion';

interface PhoneFrameProps {
  videoSrc: string;
  height?: number;
  label?: string;
}

export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  videoSrc,
  height = 680,
  label = 'Mobile — Microsoft Authenticator',
}) => {
  const aspect = 390 / 844;
  const screenHeight = height - 28;
  const screenWidth = Math.round(screenHeight * aspect);
  const frameWidth = screenWidth + 24;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div
        style={{
          width: frameWidth,
          height,
          borderRadius: 46,
          background: 'linear-gradient(145deg, #2b3440 0%, #11161d 55%, #1d2530 100%)',
          padding: 12,
          boxShadow:
            '0 28px 64px rgba(0, 0, 0, 0.55), inset 0 0 0 2px rgba(255, 255, 255, 0.14)',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Dynamic Island */}
        <div
          style={{
            position: 'absolute',
            top: 22,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 86,
            height: 22,
            borderRadius: 999,
            background: '#05070a',
            zIndex: 10,
          }}
        />
        <div
          style={{
            width: screenWidth,
            height: screenHeight,
            borderRadius: 34,
            overflow: 'hidden',
            background: '#0b0f17',
            position: 'relative',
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
      {label ? (
        <div
          style={{
            fontSize: 16,
            fontWeight: 600,
            color: '#CBD5E1',
            letterSpacing: 0.3,
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
