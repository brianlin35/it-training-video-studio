import React from 'react';
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { AnimatedIntroFallback } from '../components/AnimatedIntroFallback';
import { BrowserFrame } from '../components/BrowserFrame';
import { CaptionsOverlay } from '../components/CaptionsOverlay';
import { PhoneFrame } from '../components/PhoneFrame';
import { StepHeader } from '../components/StepHeader';
import { ManifestScene, THEME, TimingManifest } from '../theme';

const BackgroundCanvas: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `linear-gradient(155deg, ${THEME.navyDark} 0%, ${THEME.navyMid} 60%, #102a22 100%)`,
    }}
  />
);

const IntroScene: React.FC<{ scene: ManifestScene; manifest: TimingManifest }> = ({
  scene,
  manifest,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 6, fps, config: { damping: 16, stiffness: 100 } });
  const titleY = interpolate(pop, [0, 1], [32, 0]);
  const titleOpacity = interpolate(pop, [0, 1], [0, 1]);

  return (
    <AbsoluteFill style={{ fontFamily: THEME.fontFamily }}>
      {manifest.omniMeta?.hasOmniVideo ? (
        <OffthreadVideo
          src={staticFile(manifest.omniMeta.file || 'assets/omni-intro.mp4')}
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <AnimatedIntroFallback />
      )}

      {/* Cinematic dark gradient scrim for readability */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(13,25,36,0.52) 0%, rgba(13,25,36,0.72) 60%, rgba(13,25,36,0.9) 100%)',
        }}
      />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: '0 140px 80px',
          textAlign: 'center',
          transform: `translateY(${titleY}px)`,
          opacity: titleOpacity,
        }}
      >
        {/* Shield Icon */}
        <div
          style={{
            width: 86,
            height: 86,
            borderRadius: 24,
            background: `linear-gradient(145deg, ${THEME.greenAccent}, ${THEME.greenPrimary})`,
            border: `2px solid ${THEME.gold}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 28,
            boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
          }}
        >
          <svg width="46" height="46" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2L4 5v6c0 5.25 3.4 10.15 8 11.5 4.6-1.35 8-6.25 8-11.5V5l-8-3z"
              fill="#FFFFFF"
            />
            <path
              d="M9.5 12.2l1.8 1.8 3.6-4"
              stroke="#1E6B38"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div
          style={{
            fontSize: 22,
            fontWeight: 700,
            color: THEME.gold,
            letterSpacing: 2.2,
            textTransform: 'uppercase',
            marginBottom: 14,
          }}
        >
          {manifest.institution}
        </div>

        <div
          style={{
            fontSize: 74,
            fontWeight: 800,
            color: THEME.white,
            lineHeight: 1.08,
            marginBottom: 20,
            textShadow: '0 6px 24px rgba(0,0,0,0.4)',
          }}
        >
          {scene.headline}
        </div>

        <div
          style={{
            fontSize: 30,
            color: '#E2E8F0',
            maxWidth: 960,
            lineHeight: 1.4,
          }}
        >
          {scene.subheadline}
        </div>

        {/* Subtle visual badge showing hybrid AI + Playwright pipeline */}
        <div
          style={{
            marginTop: 34,
            padding: '9px 20px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.09)',
            border: '1px solid rgba(255,255,255,0.22)',
            color: '#CBD5E1',
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          {manifest.omniMeta?.hasOmniVideo
            ? `Intro Visual: ${manifest.omniMeta.modelUsed} • UI Walkthrough: Playwright + Remotion`
            : 'Automated IT Training Pipeline • Gemini + Playwright + Remotion'}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const SingleBrowserScene: React.FC<{
  scene: ManifestScene;
  videoSrc: string;
  badge: string;
  progress: number;
  subtleZoom?: boolean;
}> = ({ scene, videoSrc, badge, progress, subtleZoom = false }) => {
  const frame = useCurrentFrame();
  const scale = subtleZoom
    ? interpolate(frame, [0, scene.durationInFrames], [1.0, 1.045], {
        extrapolateRight: 'clamp',
      })
    : 1;

  return (
    <AbsoluteFill style={{ fontFamily: THEME.fontFamily }}>
      <BackgroundCanvas />
      <StepHeader
        label={scene.label}
        headline={scene.headline}
        subheadline={scene.subheadline}
        progress={progress}
      />
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 92,
          position: 'relative',
          zIndex: 10,
        }}
      >
        <BrowserFrame
          videoSrc={videoSrc}
          width={1360}
          height={765}
          badge={badge}
          scale={scale}
        />
      </div>
    </AbsoluteFill>
  );
};

const SplitScanScene: React.FC<{ scene: ManifestScene; progress: number }> = ({
  scene,
  progress,
}) => {
  return (
    <AbsoluteFill style={{ fontFamily: THEME.fontFamily }}>
      <BackgroundCanvas />
      <StepHeader
        label={scene.label}
        headline={scene.headline}
        subheadline={scene.subheadline}
        progress={progress}
      />
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 54,
          padding: '0 64px 90px',
          position: 'relative',
          zIndex: 10,
        }}
      >
        {/* Left column: Desktop QR reference + Official Ohlone Warnings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, width: 880 }}>
          <BrowserFrame
            videoSrc="assets/recordings/desktop-qr.mp4"
            width={880}
            height={495}
            badge="Computer Screen (QR Ready)"
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
            <div
              style={{
                background: 'rgba(242, 201, 76, 0.14)',
                border: `1.5px solid ${THEME.gold}`,
                borderRadius: 14,
                padding: '16px 20px',
                color: '#FEF3C7',
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>
                🔔 Enable Push Notifications
              </div>
              <div style={{ fontSize: 15, lineHeight: 1.4, color: '#FDE68A' }}>
                Required for Microsoft Authenticator — setup will fail if notifications are off.
              </div>
            </div>
            <div
              style={{
                background: 'rgba(30, 107, 56, 0.25)',
                border: `1.5px solid ${THEME.greenAccent}`,
                borderRadius: 14,
                padding: '16px 20px',
                color: '#DCFCE7',
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>
                ✓ Verify Label: “Ohlone College”
              </div>
              <div style={{ fontSize: 15, lineHeight: 1.4, color: '#BBF7D0' }}>
                If labeled “Microsoft Entra ID”, setup failed — start over or contact IT.
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Live Playwright Mobile Authenticator in Phone Bezel */}
        <PhoneFrame
          videoSrc="assets/recordings/mobile-scan.mp4"
          height={680}
          label="Phone — Microsoft Authenticator"
        />
      </div>
    </AbsoluteFill>
  );
};

const SplitVerifyScene: React.FC<{ scene: ManifestScene; progress: number }> = ({
  scene,
  progress,
}) => {
  return (
    <AbsoluteFill style={{ fontFamily: THEME.fontFamily }}>
      <BackgroundCanvas />
      <StepHeader
        label={scene.label}
        headline={scene.headline}
        subheadline={scene.subheadline}
        progress={progress}
      />
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 54,
          padding: '0 64px 90px',
          position: 'relative',
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: 920 }}>
          <BrowserFrame
            videoSrc="assets/recordings/desktop-verify.mp4"
            width={920}
            height={518}
            badge="Desktop — Click Next → Done"
          />
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              borderRadius: 14,
              padding: '16px 24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              color: THEME.white,
              fontSize: 18,
            }}
          >
            <span>1. Click <strong>Next</strong> on computer</span>
            <span style={{ color: THEME.gold }}>→</span>
            <span>2. Match <strong>2-digit code</strong> & tap <strong>Yes</strong></span>
            <span style={{ color: THEME.gold }}>→</span>
            <span>3. Click <strong>Done</strong></span>
          </div>
        </div>

        <PhoneFrame
          videoSrc="assets/recordings/mobile-verify.mp4"
          height={680}
          label="Phone — Approve Sign-In"
        />
      </div>
    </AbsoluteFill>
  );
};

const OutroScene: React.FC<{ manifest: TimingManifest }> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = spring({ frame, fps, config: { damping: 18, stiffness: 110 } });
  const scale = interpolate(rise, [0, 1], [0.94, 1]);
  const opacity = interpolate(rise, [0, 1], [0, 1]);

  return (
    <AbsoluteFill style={{ fontFamily: THEME.fontFamily }}>
      <BackgroundCanvas />
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 80,
          opacity,
          transform: `scale(${scale})`,
        }}
      >
        <div
          style={{
            width: 1120,
            borderRadius: 24,
            overflow: 'hidden',
            boxShadow: '0 32px 80px rgba(0,0,0,0.55)',
            border: `2px solid ${THEME.gold}`,
          }}
        >
          {/* Dark slate header mimicking Ohlone's official PDF support card */}
          <div
            style={{
              background: '#22313F',
              padding: '28px 48px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `4px solid ${THEME.gold}`,
            }}
          >
            <div style={{ fontSize: 34, fontWeight: 800, color: THEME.gold, letterSpacing: 1.4 }}>
              OHLONE COLLEGE
            </div>
            <div style={{ fontSize: 22, fontWeight: 600, color: '#A7F3D0' }}>
              Information Technology Services
            </div>
          </div>

          {/* Ohlone Green Body */}
          <div
            style={{
              background: `linear-gradient(135deg, ${THEME.greenPrimary} 0%, ${THEME.greenDark} 100%)`,
              padding: '44px 52px',
              color: THEME.white,
            }}
          >
            <div style={{ fontSize: 48, fontWeight: 800, marginBottom: 14 }}>Need Support?</div>
            <div style={{ fontSize: 23, color: '#E2F5E9', marginBottom: 34, lineHeight: 1.4 }}>
              If your Authenticator entry says “Microsoft Entra ID” or you need help resetting MFA,
              reach out to the Ohlone IT Service Desk:
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 22 }}>
              <div
                style={{
                  background: 'rgba(0,0,0,0.22)',
                  borderRadius: 14,
                  padding: '20px 22px',
                  border: '1px solid rgba(255,255,255,0.18)',
                }}
              >
                <div style={{ fontSize: 15, color: THEME.gold, fontWeight: 700, marginBottom: 6 }}>
                  SERVICE DESK PORTAL
                </div>
                <div style={{ fontSize: 24, fontWeight: 700 }}>{manifest.support.website}</div>
              </div>

              <div
                style={{
                  background: 'rgba(0,0,0,0.22)',
                  borderRadius: 14,
                  padding: '20px 22px',
                  border: '1px solid rgba(255,255,255,0.18)',
                }}
              >
                <div style={{ fontSize: 15, color: THEME.gold, fontWeight: 700, marginBottom: 6 }}>
                  EMAIL SUPPORT
                </div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>{manifest.support.email}</div>
              </div>

              <div
                style={{
                  background: 'rgba(0,0,0,0.22)',
                  borderRadius: 14,
                  padding: '20px 22px',
                  border: '1px solid rgba(255,255,255,0.18)',
                }}
              >
                <div style={{ fontSize: 15, color: THEME.gold, fontWeight: 700, marginBottom: 6 }}>
                  PHONE SUPPORT
                </div>
                <div style={{ fontSize: 24, fontWeight: 700 }}>{manifest.support.phone}</div>
              </div>
            </div>

            <div style={{ marginTop: 28, fontSize: 16, color: '#D1FAE5', opacity: 0.9 }}>
              Source Guide: {manifest.sourceDocument.title} ({manifest.sourceDocument.url})
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const OhloneMfaTraining: React.FC<{ manifest: TimingManifest }> = ({ manifest }) => {
  const allCues = manifest.scenes.flatMap((s) => s.cues);
  const totalScenes = manifest.scenes.length;

  return (
    <AbsoluteFill style={{ background: THEME.navyDark, fontFamily: THEME.fontFamily }}>
      {manifest.scenes.map((scene, index) => {
        const progress = (index + 1) / totalScenes;

        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationInFrames}
            name={scene.id}
          >
            {scene.visualSource === 'omni' && <IntroScene scene={scene} manifest={manifest} />}
            {scene.visualSource === 'ohlone-portal' && (
              <SingleBrowserScene
                scene={scene}
                videoSrc="assets/recordings/ohlone-portal.mp4"
                badge="Live Capture: ohlone.edu/it/students"
                progress={progress}
              />
            )}
            {scene.visualSource === 'desktop-qr' && (
              <SingleBrowserScene
                scene={scene}
                videoSrc="assets/recordings/desktop-qr.mp4"
                badge="Desktop Walkthrough — office.com"
                progress={progress}
                subtleZoom
              />
            )}
            {scene.visualSource === 'split-scan' && (
              <SplitScanScene scene={scene} progress={progress} />
            )}
            {scene.visualSource === 'split-verify' && (
              <SplitVerifyScene scene={scene} progress={progress} />
            )}
            {scene.visualSource === 'outro' && <OutroScene manifest={manifest} />}

            {/* Synced Narration Audio (starts 0.25s into scene for clean breathing room) */}
            <Sequence from={Math.round(0.25 * manifest.fps)}>
              <Audio src={staticFile(scene.audioFile)} />
            </Sequence>
          </Sequence>
        );
      })}

      {/* Global WCAG-accessible captions overlay */}
      <CaptionsOverlay cues={allCues} />
    </AbsoluteFill>
  );
};
