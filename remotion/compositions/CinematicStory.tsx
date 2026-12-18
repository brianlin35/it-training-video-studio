import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { BrowserFrame } from '../components/BrowserFrame';
import { CaptionsOverlay } from '../components/CaptionsOverlay';
import {
  CinemaBackdrop,
  CinemaHudBar,
  CinemaLowerThird,
  CinemaTitleOverlay,
  DEFAULT_PALETTE,
  StoryBeatCallout,
  StoryPalette,
} from '../components/CinemaOverlays';
import { QrCodeBadge } from '../components/QrCodeBadge';
import { CaptionCue } from '../theme';

export interface StoryCalloutSpec {
  text: string;
  tone?: 'info' | 'warn' | 'danger' | 'success';
  startSec?: number;
  endSec?: number;
  position?: 'top-left' | 'bottom-right';
}

export interface CinematicSceneSpec {
  id: string;
  label: string;
  headline: string;
  subheadline?: string;
  /** 'title' | 'story' | 'live-page' | 'outro' */
  sceneKind: 'title' | 'story' | 'live-page' | 'outro';
  /** ID referencing an entry in manifest.omniClips */
  omniClipId?: string;
  /** Path relative to public/ for 'live-page' scenes */
  portalVideoFile?: string;
  portalBadge?: string;
  /** Optional timed micro-callouts overlaid unobtrusively over acted scenes */
  callouts?: StoryCalloutSpec[];
  narration: string;
  audioFile: string;
  audioDurationSec: number;
  sceneDurationSec: number;
  startSec: number;
  startFrame: number;
  durationInFrames: number;
  cues: CaptionCue[];
}

export interface CinematicStoryManifest {
  id: string;
  title: string;
  subtitle?: string;
  institution: string;
  unit?: string;
  palette?: StoryPalette;
  logoFile?: string;
  sourceDocument?: {
    title: string;
    url: string;
  };
  support?: {
    website?: string;
    reportSite?: string;
    phone?: string;
    hours?: string;
    email?: string;
  };
  qrCode?: {
    url: string;
    file: string;
    label?: string;
  };
  fps: number;
  width: number;
  height: number;
  totalDurationSec: number;
  totalDurationInFrames: number;
  ttsEngineUsed: string;
  videoEngineUsed: string;
  omniClips: Record<
    string,
    {
      id: string;
      file: string;
      ambientAudioFile?: string;
      modelUsed: string;
      durationSec: number;
      available: boolean;
    }
  >;
  scenes: CinematicSceneSpec[];
}

const FONT =
  '-apple-system, BlinkMacSystemFont, "Public Sans", "SF Pro Display", "Segoe UI", Roboto, sans-serif';

const StoryOutroCard: React.FC<{
  scene: CinematicSceneSpec;
  manifest: CinematicStoryManifest;
  palette: StoryPalette;
}> = ({ scene, manifest, palette }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 6, fps, config: { damping: 18, stiffness: 110 } });
  const floatY = Math.sin(frame * 0.08) * 6;
  const tilt = Math.sin(frame * 0.06) * 2.5;
  const clip = scene.omniClipId ? manifest.omniClips[scene.omniClipId] : undefined;

  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <CinemaBackdrop
        videoSrc={clip?.available ? clip.file : undefined}
        clipDurationSec={clip?.durationSec || 10}
        sceneDurationSec={scene.sceneDurationSec}
        ambientAudioSrc={clip?.ambientAudioFile}
        vignetteStrength="medium"
      />

      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 86,
          opacity: interpolate(pop, [0, 1], [0, 1]),
          transform: `scale(${interpolate(pop, [0, 1], [0.95, 1])})`,
          zIndex: 25,
        }}
      >
        <div
          style={{
            width: 1180,
            borderRadius: 24,
            overflow: 'hidden',
            background: 'rgba(13, 21, 28, 0.86)',
            backdropFilter: 'blur(18px)',
            border: `2px solid ${palette.accent}`,
            boxShadow: '0 32px 84px rgba(0,0,0,0.58)',
          }}
        >
          <div
            style={{
              background: palette.primary,
              padding: '22px 42px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `3px solid ${palette.accent}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {manifest.logoFile ? (
                <Img
                  src={staticFile(manifest.logoFile)}
                  style={{ width: 42, height: 42, objectFit: 'contain' }}
                />
              ) : null}
              <div style={{ fontSize: 26, fontWeight: 900, color: '#FFFFFF', letterSpacing: 1.2 }}>
                {manifest.institution}
              </div>
            </div>
            {manifest.unit ? (
              <div style={{ fontSize: 18, fontWeight: 700, color: '#FDE68A' }}>{manifest.unit}</div>
            ) : null}
          </div>

          <div
            style={{
              padding: '38px 44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 36,
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 44, fontWeight: 800, color: '#FFFFFF', marginBottom: 10 }}>
                {scene.headline}
              </div>
              {scene.subheadline ? (
                <div style={{ fontSize: 21, color: '#CBD5E1', marginBottom: 28, lineHeight: 1.4 }}>
                  {scene.subheadline}
                </div>
              ) : null}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
                {manifest.support?.phone ? (
                  <div
                    style={{
                      background: 'rgba(255,255,255,0.07)',
                      border: '1px solid rgba(255,255,255,0.16)',
                      borderRadius: 14,
                      padding: '16px 22px',
                      minWidth: 230,
                    }}
                  >
                    <div style={{ fontSize: 13, color: palette.accent, fontWeight: 800, marginBottom: 4 }}>
                      HELP DESK
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: '#FFFFFF' }}>
                      {manifest.support.phone}
                    </div>
                    {manifest.support.hours ? (
                      <div style={{ fontSize: 13, color: '#CBD5E1', marginTop: 2 }}>
                        {manifest.support.hours}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {manifest.support?.website ? (
                  <div
                    style={{
                      background: 'rgba(255,255,255,0.07)',
                      border: '1px solid rgba(255,255,255,0.16)',
                      borderRadius: 14,
                      padding: '16px 22px',
                      minWidth: 260,
                    }}
                  >
                    <div style={{ fontSize: 13, color: palette.accent, fontWeight: 800, marginBottom: 4 }}>
                      OFFICIAL GUIDE
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: '#FFFFFF' }}>
                      {manifest.support.website}
                    </div>
                  </div>
                ) : null}

                {manifest.support?.email ? (
                  <div
                    style={{
                      background: 'rgba(255,255,255,0.07)',
                      border: '1px solid rgba(255,255,255,0.16)',
                      borderRadius: 14,
                      padding: '16px 22px',
                      minWidth: 240,
                    }}
                  >
                    <div style={{ fontSize: 13, color: palette.accent, fontWeight: 800, marginBottom: 4 }}>
                      EMAIL
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: '#FFFFFF' }}>
                      {manifest.support.email}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
              {manifest.logoFile ? (
                <div
                  style={{
                    transform: `translateY(${floatY}px) rotate(${tilt}deg)`,
                    filter: 'drop-shadow(0 14px 28px rgba(0,0,0,0.5))',
                  }}
                >
                  <Img
                    src={staticFile(manifest.logoFile)}
                    style={{ width: 136, height: 136, objectFit: 'contain' }}
                  />
                </div>
              ) : null}
              {manifest.qrCode?.file ? (
                <QrCodeBadge
                  src={manifest.qrCode.file}
                  label={manifest.qrCode.label || 'Scan for Guide'}
                  size={172}
                />
              ) : null}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const CinematicStory: React.FC<{ manifest: CinematicStoryManifest }> = ({ manifest }) => {
  const palette = manifest.palette || DEFAULT_PALETTE;
  const allCues = manifest.scenes.flatMap((s) => s.cues);
  const totalScenes = Math.max(1, manifest.scenes.length);

  return (
    <AbsoluteFill style={{ background: '#0B1117', fontFamily: FONT }}>
      {manifest.scenes.map((scene, idx) => {
        const progress = (idx + 1) / totalScenes;
        const clip = scene.omniClipId ? manifest.omniClips[scene.omniClipId] : undefined;

        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationInFrames}
            name={scene.id}
          >
            {scene.sceneKind === 'title' && (
              <AbsoluteFill>
                <CinemaBackdrop
                  videoSrc={clip?.available ? clip.file : undefined}
                  clipDurationSec={clip?.durationSec || 10}
                  sceneDurationSec={scene.sceneDurationSec}
                  ambientAudioSrc={clip?.ambientAudioFile}
                  vignetteStrength="medium"
                />
                <CinemaTitleOverlay
                  institution={manifest.institution}
                  unit={manifest.unit}
                  title={scene.headline || manifest.title}
                  subtitle={scene.subheadline || manifest.subtitle}
                  logoSrc={manifest.logoFile}
                  palette={palette}
                />
              </AbsoluteFill>
            )}

            {scene.sceneKind === 'story' && (
              <AbsoluteFill>
                <CinemaBackdrop
                  videoSrc={clip?.available ? clip.file : undefined}
                  clipDurationSec={clip?.durationSec || 10}
                  sceneDurationSec={scene.sceneDurationSec}
                  ambientAudioSrc={clip?.ambientAudioFile}
                  vignetteStrength="light"
                />
                <CinemaHudBar
                  progress={progress}
                  orgLabel={manifest.unit || manifest.institution}
                  logoSrc={manifest.logoFile}
                  palette={palette}
                />
                <CinemaLowerThird
                  kicker={scene.label}
                  headline={scene.headline}
                  subline={scene.subheadline}
                  palette={palette}
                />
                {(scene.callouts || []).map((c, ci) => (
                  <StoryBeatCallout
                    key={`${scene.id}-callout-${ci}`}
                    text={c.text}
                    tone={c.tone}
                    position={c.position}
                    startFrame={Math.round((c.startSec ?? 1.2) * manifest.fps)}
                    endFrame={Math.round(
                      (c.endSec ?? Math.max(3, scene.sceneDurationSec - 0.8)) * manifest.fps
                    )}
                  />
                ))}
              </AbsoluteFill>
            )}

            {scene.sceneKind === 'live-page' && (
              <AbsoluteFill style={{ background: '#0D151C' }}>
                <CinemaBackdrop
                  videoSrc={clip?.available ? clip.file : undefined}
                  clipDurationSec={clip?.durationSec || 10}
                  sceneDurationSec={scene.sceneDurationSec}
                  vignetteStrength="medium"
                />
                <CinemaHudBar
                  progress={progress}
                  orgLabel={manifest.unit || manifest.institution}
                  logoSrc={manifest.logoFile}
                  palette={palette}
                />
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingTop: 48,
                    paddingBottom: 112,
                    position: 'relative',
                    zIndex: 20,
                  }}
                >
                  {scene.portalVideoFile ? (
                    <BrowserFrame
                      videoSrc={scene.portalVideoFile}
                      width={1320}
                      height={742}
                      badge={scene.portalBadge || manifest.support?.website}
                    />
                  ) : null}
                </div>
              </AbsoluteFill>
            )}

            {scene.sceneKind === 'outro' && (
              <StoryOutroCard scene={scene} manifest={manifest} palette={palette} />
            )}

            {/* Primary narration audio */}
            <Sequence from={Math.round(0.25 * manifest.fps)}>
              <Audio src={staticFile(scene.audioFile)} />
            </Sequence>
          </Sequence>
        );
      })}

      <CaptionsOverlay cues={allCues} />
    </AbsoluteFill>
  );
};
