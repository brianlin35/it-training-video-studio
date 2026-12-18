import React from 'react';
import { Composition, staticFile } from 'remotion';
import { CinematicStory, CinematicStoryManifest } from './compositions/CinematicStory';
import { FhdaAiPrivacy, FhdaManifest } from './compositions/FhdaAiPrivacy';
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

const DEFAULT_FHDA_MANIFEST: FhdaManifest = {
  id: 'fhda-ai-privacy',
  title: 'Safely Using Data with AI',
  subtitle: 'A Traffic-Light Guide for Faculty & Staff',
  institution: 'Foothill–De Anza Community College District',
  unit: 'Educational Technology Services',
  sourceDocument: {
    title: 'Safely Using Data with AI (ETAC Presentation, Oct 14, 2026)',
    url: 'https://ets.fhda.edu/cybersecurity/04_data-use.html',
    cybersecurityHome: 'https://ets.fhda.edu/cybersecurity/',
    reportUrl: 'https://ets.fhda.edu/cybersecurity/02_report.html',
  },
  support: {
    website: 'ets.fhda.edu/cybersecurity/04_data-use.html',
    reportSite: 'ets.fhda.edu/cybersecurity/02_report.html',
    phone: '(408) 864-8324',
    hours: 'Mon–Fri, 7:30 a.m. – 4:30 p.m.',
  },
  fps: 30,
  width: 1920,
  height: 1080,
  totalDurationSec: 80,
  totalDurationInFrames: 2400,
  ttsEngineUsed: 'gemini-3.8-flash-tts',
  videoEngineUsed: 'gemini-omni-1.2-flash',
  omniClips: {},
  scenes: [],
};

const DEFAULT_STORY_MANIFEST: CinematicStoryManifest = {
  id: 'sample-story',
  title: 'Cinematic Training Video',
  subtitle: 'Story-First Awareness Training',
  institution: 'Your Organization',
  unit: 'Information Technology Services',
  fps: 30,
  width: 1920,
  height: 1080,
  totalDurationSec: 45,
  totalDurationInFrames: 1350,
  ttsEngineUsed: 'gemini-3.8-flash-tts',
  videoEngineUsed: 'gemini-omni-1.2-flash',
  omniClips: {},
  scenes: [],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CinematicStory"
        component={CinematicStory}
        durationInFrames={DEFAULT_STORY_MANIFEST.totalDurationInFrames}
        fps={DEFAULT_STORY_MANIFEST.fps}
        width={DEFAULT_STORY_MANIFEST.width}
        height={DEFAULT_STORY_MANIFEST.height}
        defaultProps={{ manifest: DEFAULT_STORY_MANIFEST }}
        calculateMetadata={async () => {
          const res = await fetch(staticFile('captions/active-story-manifest.json'));
          const manifest: CinematicStoryManifest = await res.json();
          return {
            durationInFrames: manifest.totalDurationInFrames,
            fps: manifest.fps,
            width: manifest.width,
            height: manifest.height,
            props: { manifest },
          };
        }}
      />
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
      <Composition
        id="FhdaAiPrivacy"
        component={FhdaAiPrivacy}
        durationInFrames={DEFAULT_FHDA_MANIFEST.totalDurationInFrames}
        fps={DEFAULT_FHDA_MANIFEST.fps}
        width={DEFAULT_FHDA_MANIFEST.width}
        height={DEFAULT_FHDA_MANIFEST.height}
        defaultProps={{ manifest: DEFAULT_FHDA_MANIFEST }}
        calculateMetadata={async () => {
          const res = await fetch(staticFile('captions/fhda-ai-privacy-manifest.json'));
          const manifest: FhdaManifest = await res.json();
          return {
            durationInFrames: manifest.totalDurationInFrames,
            fps: manifest.fps,
            width: manifest.width,
            height: manifest.height,
            props: { manifest },
          };
        }}
      />
    </>
  );
};
