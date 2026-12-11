import React from 'react';
import { Composition, staticFile } from 'remotion';
import { OhloneMfaTraining } from './compositions/OhloneMfaTraining';
import { TimingManifest } from './theme';

const DEFAULT_MANIFEST: TimingManifest = {
  id: 'ohlone-mfa',
  title: 'Setting Up Microsoft MFA for Ohlone Accounts',
  institution: 'Ohlone College IT Services',
  sourceDocument: {
    title: 'Setting up Microsoft Multi-Factor Authentication (MFA) for Ohlone accounts',
    url: 'https://www.ohlone.edu/sites/default/files/groups/IT_Services_/documents/mfa_setup_01-2025.pdf',
    portalUrl: 'https://www.ohlone.edu/it/students#multifactor-authentication-instructions',
    localCopy: 'docs/sources/mfa_setup_01-2025.pdf',
  },
  support: {
    website: 'www.ohlone.edu/it',
    email: 'itservicedesk@ohlone.edu',
    phone: '(510) 659-7333',
  },
  fps: 30,
  width: 1920,
  height: 1080,
  totalDurationSec: 45,
  totalDurationInFrames: 1350,
  ttsEngineUsed: 'pending',
  omniMeta: { hasOmniVideo: false, modelUsed: 'remotion-fallback' },
  scenes: [],
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="OhloneMfaTraining"
      component={OhloneMfaTraining}
      durationInFrames={DEFAULT_MANIFEST.totalDurationInFrames}
      fps={DEFAULT_MANIFEST.fps}
      width={DEFAULT_MANIFEST.width}
      height={DEFAULT_MANIFEST.height}
      defaultProps={{ manifest: DEFAULT_MANIFEST }}
      calculateMetadata={async () => {
        const res = await fetch(staticFile('captions/timing-manifest.json'));
        const manifest: TimingManifest = await res.json();
        return {
          durationInFrames: manifest.totalDurationInFrames,
          fps: manifest.fps,
          width: manifest.width,
          height: manifest.height,
          props: { manifest },
        };
      }}
    />
  );
};
