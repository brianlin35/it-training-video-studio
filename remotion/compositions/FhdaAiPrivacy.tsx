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
import { BrowserFrame } from '../components/BrowserFrame';
import { CaptionsOverlay } from '../components/CaptionsOverlay';
import { CaptionCue } from '../theme';

export const FHDA = {
  red: '#A6192E',
  redDark: '#76232F',
  teal: '#417571',
  tealDark: '#3B5954',
  tealLight: '#A0D1CA',
  gold: '#FFC600',
  goldDark: '#B37D20',
  bgDark: '#0F151A',
  bgCard: '#172028',
  bgSurface: '#1E2A33',
  tanHeader: '#DFD2BE',
  greenOk: '#22C55E',
  greenBg: 'rgba(34, 197, 94, 0.16)',
  amberWarn: '#F59E0B',
  amberBg: 'rgba(245, 158, 11, 0.18)',
  redStop: '#EF4444',
  redBg: 'rgba(239, 68, 68, 0.18)',
  white: '#FFFFFF',
  muted: '#CBD5E1',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Public Sans", "SF Pro Display", "Segoe UI", Roboto, sans-serif',
};

export interface FhdaScene {
  id: string;
  label: string;
  headline: string;
  subheadline: string;
  visualType: string;
  narration: string;
  audioFile: string;
  audioDurationSec: number;
  sceneDurationSec: number;
  startSec: number;
  startFrame: number;
  durationInFrames: number;
  cues: CaptionCue[];
}

export interface FhdaManifest {
  id: string;
  title: string;
  subtitle: string;
  institution: string;
  unit: string;
  sourceDocument: {
    title: string;
    url: string;
    cybersecurityHome: string;
    reportUrl: string;
  };
  support: {
    website: string;
    reportSite: string;
    phone: string;
    hours: string;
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
    { id: string; file: string; modelUsed: string; durationSec: number; available: boolean }
  >;
  scenes: FhdaScene[];
}

type StatusKind = 'ok' | 'caution' | 'no';

const StatusPill: React.FC<{ kind: StatusKind; large?: boolean }> = ({ kind, large = false }) => {
  const cfg = {
    ok: {
      label: 'Appropriate',
      icon: '✓',
      color: '#4ADE80',
      bg: FHDA.greenBg,
      border: 'rgba(74, 222, 128, 0.55)',
    },
    caution: {
      label: 'Caution',
      icon: '!',
      color: '#FCD34D',
      bg: FHDA.amberBg,
      border: 'rgba(252, 211, 77, 0.6)',
    },
    no: {
      label: 'Do not use',
      icon: '✕',
      color: '#FCA5A5',
      bg: FHDA.redBg,
      border: 'rgba(239, 68, 68, 0.65)',
    },
  }[kind];

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: large ? 12 : 9,
        padding: large ? '12px 24px' : '9px 18px',
        borderRadius: 999,
        background: cfg.bg,
        border: `1.5px solid ${cfg.border}`,
        color: cfg.color,
        fontSize: large ? 22 : 18,
        fontWeight: 700,
        minWidth: large ? 190 : 162,
      }}
    >
      <span
        style={{
          width: large ? 28 : 24,
          height: large ? 28 : 24,
          borderRadius: '50%',
          background: cfg.color,
          color: '#0F151A',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: large ? 17 : 15,
          fontWeight: 900,
        }}
      >
        {cfg.icon}
      </span>
      <span>{cfg.label}</span>
    </div>
  );
};

const FhdaBg: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle at 82% 15%, rgba(65, 117, 113, 0.25) 0%, transparent 45%),
                   radial-gradient(circle at 12% 88%, rgba(166, 25, 46, 0.2) 0%, transparent 42%),
                   linear-gradient(160deg, #0D1318 0%, #131D24 55%, #0F1A1D 100%)`,
    }}
  />
);

const FhdaHeader: React.FC<{
  label: string;
  headline: string;
  subheadline: string;
  progress: number;
}> = ({ label, headline, subheadline, progress }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const y = interpolate(enter, [0, 1], [-14, 0]);
  const opacity = interpolate(enter, [0, 1], [0, 1]);

  return (
    <div style={{ width: '100%', position: 'relative', zIndex: 25 }}>
      {/* Top Progress Bar */}
      <div style={{ width: '100%', height: 6, background: 'rgba(255,255,255,0.1)' }}>
        <div
          style={{
            width: `${Math.min(100, progress * 100)}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${FHDA.red}, ${FHDA.gold}, ${FHDA.tealLight})`,
          }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '24px 58px 14px',
          transform: `translateY(${y}px)`,
          opacity,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              background: FHDA.tealDark,
              border: `1.5px solid ${FHDA.tealLight}`,
              color: FHDA.white,
              padding: '8px 18px',
              borderRadius: 999,
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: 0.9,
              textTransform: 'uppercase',
            }}
          >
            {label}
          </div>
          <div>
            <div style={{ fontSize: 35, fontWeight: 800, color: FHDA.white, lineHeight: 1.15 }}>
              {headline}
            </div>
            <div style={{ fontSize: 19, color: FHDA.muted, marginTop: 3 }}>{subheadline}</div>
          </div>
        </div>

        {/* FHDA ETS Lockup */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'rgba(118, 35, 47, 0.42)',
            border: '1px solid rgba(255, 198, 0, 0.45)',
            padding: '10px 18px',
            borderRadius: 12,
          }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: FHDA.gold,
              boxShadow: `0 0 10px ${FHDA.gold}`,
            }}
          />
          <div style={{ textAlign: 'right', lineHeight: 1.15 }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: FHDA.white, letterSpacing: 1 }}>
              FOOTHILL–DE ANZA
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: FHDA.tealLight, letterSpacing: 0.7 }}>
              EDUCATIONAL TECHNOLOGY SERVICES
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* Scene 1: Cinematic Gemini Omni Hook */
const HookScene: React.FC<{ scene: FhdaScene; manifest: FhdaManifest }> = ({ scene, manifest }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 5, fps, config: { damping: 16, stiffness: 100 } });
  const y = interpolate(pop, [0, 1], [30, 0]);
  const opacity = interpolate(pop, [0, 1], [0, 1]);
  const clip = manifest.omniClips['fhda-omni-hook'];

  return (
    <AbsoluteFill style={{ fontFamily: FHDA.fontFamily }}>
      {clip?.available ? (
        <AbsoluteFill>
          <OffthreadVideo
            src={staticFile(clip.file)}
            muted
            playbackRate={Math.min(1, (clip.durationSec || 10) / Math.max(scene.sceneDurationSec, 10))}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      ) : (
        <FhdaBg />
      )}

      {/* Rich readability scrim */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(12,18,24,0.52) 0%, rgba(12,18,24,0.72) 55%, rgba(12,18,24,0.92) 100%)',
        }}
      />

      {/* Top FHDA Red + Teal Ribbon */}
      <div
        style={{
          position: 'relative',
          zIndex: 15,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '26px 64px',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          background: 'rgba(118, 35, 47, 0.35)',
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 800, color: FHDA.white, letterSpacing: 1.5 }}>
          FOOTHILL–DE ANZA <span style={{ color: FHDA.gold }}>COMMUNITY COLLEGE DISTRICT</span>
        </div>
        <div style={{ fontSize: 16, fontWeight: 700, color: FHDA.tealLight, letterSpacing: 1.1 }}>
          EDUCATIONAL TECHNOLOGY SERVICES • CYBERSECURITY
        </div>
      </div>

      {/* Main Title Centerpiece */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: '40px 140px 90px',
          textAlign: 'center',
          transform: `translateY(${y}px)`,
          opacity,
          zIndex: 15,
        }}
      >
        {/* Traffic-Light Pill Icon */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            background: 'rgba(15, 21, 26, 0.85)',
            border: '1.5px solid rgba(255,255,255,0.2)',
            padding: '12px 24px',
            borderRadius: 999,
            marginBottom: 28,
            boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
          }}
        >
          <span style={{ width: 20, height: 20, borderRadius: '50%', background: FHDA.greenOk, boxShadow: '0 0 14px #22C55E' }} />
          <span style={{ width: 20, height: 20, borderRadius: '50%', background: FHDA.gold, boxShadow: '0 0 14px #FFC600' }} />
          <span style={{ width: 20, height: 20, borderRadius: '50%', background: FHDA.redStop, boxShadow: '0 0 14px #EF4444' }} />
          <span style={{ color: FHDA.white, fontSize: 18, fontWeight: 700, letterSpacing: 1.2, marginLeft: 6 }}>
            AI DATA PRIVACY AWARENESS
          </span>
        </div>

        <div
          style={{
            fontSize: 80,
            fontWeight: 900,
            color: FHDA.white,
            lineHeight: 1.06,
            marginBottom: 20,
            textShadow: '0 8px 32px rgba(0,0,0,0.55)',
          }}
        >
          {scene.headline}
        </div>

        <div style={{ fontSize: 31, color: '#E2E8F0', maxWidth: 980, lineHeight: 1.4 }}>
          {manifest.subtitle}
        </div>

        <div
          style={{
            marginTop: 34,
            padding: '9px 22px',
            borderRadius: 999,
            background: 'rgba(65, 117, 113, 0.28)',
            border: `1px solid ${FHDA.tealLight}`,
            color: '#E2F3F0',
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          Visuals: {manifest.videoEngineUsed} • Voice: {manifest.ttsEngineUsed} • Source: ets.fhda.edu
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* Scene 2: Three AI Tool Tiers over Gemini Omni Clip #2 */
const ThreeTiersScene: React.FC<{
  scene: FhdaScene;
  manifest: FhdaManifest;
  progress: number;
}> = ({ scene, manifest, progress }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clip = manifest.omniClips['fhda-omni-tiers'];

  const tiers = [
    {
      num: 'TIER 1',
      title: 'Public AI',
      subtitle: 'All free public versions',
      accent: FHDA.redStop,
      bg: 'rgba(23, 32, 40, 0.9)',
      bullets: ['Free ChatGPT, Gemini, Claude, etc.', 'Inputs may be retained or used to train models', 'Safe for public college info only'],
      delay: 75,
      tag: 'Highest Exposure',
    },
    {
      num: 'TIER 2',
      title: 'Personal Paid AI',
      subtitle: 'Your own paid subscription',
      accent: FHDA.gold,
      bg: 'rgba(23, 32, 40, 0.9)',
      bullets: ['Personal ChatGPT Plus, Claude Pro, etc.', 'Check privacy & training opt-out settings', 'Never approved for FERPA or HR data'],
      delay: 155,
      tag: 'Personal Account',
    },
    {
      num: 'TIER 3 • RECOMMENDED',
      title: 'Enterprise AI',
      subtitle: 'Gemini login with FHDA account',
      accent: FHDA.tealLight,
      bg: 'rgba(22, 49, 46, 0.94)',
      bullets: ['Institution-approved FHDA tenant', 'District data stays private & protected', 'Approved for college work & FERPA records'],
      delay: 255,
      tag: 'District-Approved',
      featured: true,
    },
  ];

  return (
    <AbsoluteFill style={{ fontFamily: FHDA.fontFamily }}>
      {clip?.available ? (
        <AbsoluteFill>
          <OffthreadVideo
            src={staticFile(clip.file)}
            muted
            playbackRate={Math.min(1, (clip.durationSec || 10) / Math.max(scene.sceneDurationSec, 10))}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      ) : (
        <FhdaBg />
      )}
      <AbsoluteFill style={{ background: 'rgba(12, 18, 24, 0.78)' }} />

      <FhdaHeader
        label={scene.label}
        headline={scene.headline}
        subheadline={scene.subheadline}
        progress={progress}
      />

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 34,
          padding: '30px 72px 135px',
          alignItems: 'center',
          position: 'relative',
          zIndex: 15,
        }}
      >
        {tiers.map((t) => {
          const pop = spring({ frame: frame - t.delay, fps, config: { damping: 16, stiffness: 110 } });
          const opacity = interpolate(pop, [0, 1], [0, 1]);
          const ty = interpolate(pop, [0, 1], [34, 0]);
          return (
            <div
              key={t.title}
              style={{
                background: t.bg,
                borderRadius: 22,
                border: t.featured ? `2.5px solid ${FHDA.tealLight}` : `1.5px solid rgba(255,255,255,0.16)`,
                borderTop: `8px solid ${t.accent}`,
                padding: '34px 32px',
                height: 540,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: t.featured
                  ? '0 26px 64px rgba(65, 117, 113, 0.35)'
                  : '0 22px 54px rgba(0,0,0,0.48)',
                opacity,
                transform: `translateY(${ty}px)`,
              }}
            >
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: t.accent, letterSpacing: 1.4, marginBottom: 10 }}>
                  {t.num}
                </div>
                <div style={{ fontSize: 38, fontWeight: 800, color: FHDA.white, marginBottom: 6 }}>
                  {t.title}
                </div>
                <div style={{ fontSize: 20, color: FHDA.muted, marginBottom: 28 }}>{t.subtitle}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {t.bullets.map((b) => (
                    <div
                      key={b}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 12,
                        fontSize: 20,
                        color: '#E2E8F0',
                        lineHeight: 1.4,
                      }}
                    >
                      <span style={{ color: t.accent, fontWeight: 900 }}>▸</span>
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  alignSelf: 'flex-start',
                  padding: '8px 16px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.08)',
                  border: `1px solid ${t.accent}`,
                  color: t.accent,
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                {t.tag}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* Scene 3: Everyday College Work Matrix (Rows 1–3) */
const EverydayMatrixScene: React.FC<{ scene: FhdaScene; progress: number }> = ({ scene, progress }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rows: {
    name: string;
    desc: string;
    pub: StatusKind;
    paid: StatusKind;
    ent: StatusKind;
    delay: number;
  }[] = [
    {
      name: 'Public information',
      desc: 'Published syllabi, marketing, open data',
      pub: 'ok',
      paid: 'ok',
      ent: 'ok',
      delay: 12,
    },
    {
      name: 'Non-sensitive drafts',
      desc: 'Lesson ideas, emails with no personal data',
      pub: 'caution',
      paid: 'ok',
      ent: 'ok',
      delay: 165,
    },
    {
      name: 'Unpublished research & grants',
      desc: 'Proprietary or pre-award material',
      pub: 'no',
      paid: 'caution',
      ent: 'ok',
      delay: 390,
    },
  ];

  return (
    <AbsoluteFill style={{ fontFamily: FHDA.fontFamily }}>
      <FhdaBg />
      <FhdaHeader
        label={scene.label}
        headline={scene.headline}
        subheadline={scene.subheadline}
        progress={progress}
      />

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '8px 72px 124px',
          gap: 24,
          position: 'relative',
          zIndex: 15,
        }}
      >
        <div
          style={{
            borderRadius: 20,
            overflow: 'hidden',
            border: '1.5px solid rgba(255,255,255,0.16)',
            boxShadow: '0 28px 70px rgba(0,0,0,0.48)',
            background: FHDA.bgCard,
          }}
        >
          {/* Table Header mimicking FHDA ETS warm tan header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.7fr 1fr 1fr 1.1fr',
              background: FHDA.tanHeader,
              color: '#1E2429',
              padding: '20px 30px',
              fontSize: 20,
              fontWeight: 800,
              alignItems: 'center',
            }}
          >
            <div>Type of Data</div>
            <div style={{ textAlign: 'center' }}>Public AI (Free)</div>
            <div style={{ textAlign: 'center' }}>Personal Paid AI</div>
            <div style={{ textAlign: 'center', color: '#144D29' }}>Enterprise AI (FHDA Gemini)</div>
          </div>

          {rows.map((r, idx) => {
            const pop = spring({ frame: frame - r.delay, fps, config: { damping: 18, stiffness: 115 } });
            const opacity = interpolate(pop, [0, 1], [0.18, 1]);
            const scale = interpolate(pop, [0, 1], [0.985, 1]);
            const isHighlighted = frame >= r.delay && (idx === rows.length - 1 || frame < rows[idx + 1].delay);

            return (
              <div
                key={r.name}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.7fr 1fr 1fr 1.1fr',
                  padding: '28px 30px',
                  alignItems: 'center',
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                  background: isHighlighted ? 'rgba(65, 117, 113, 0.22)' : idx % 2 === 0 ? '#18222B' : '#141D25',
                  borderLeft: isHighlighted ? `6px solid ${FHDA.gold}` : '6px solid transparent',
                  opacity,
                  transform: `scale(${scale})`,
                }}
              >
                <div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: FHDA.white }}>{r.name}</div>
                  <div style={{ fontSize: 18, color: FHDA.muted, marginTop: 4 }}>{r.desc}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <StatusPill kind={r.pub} />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <StatusPill kind={r.paid} />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <StatusPill kind={r.ent} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Official Definition Callout */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 24,
            background: 'rgba(255, 198, 0, 0.1)',
            border: '1.5px solid rgba(255, 198, 0, 0.45)',
            borderRadius: 14,
            padding: '16px 28px',
            color: '#FEF3C7',
            fontSize: 19,
          }}
        >
          <div>
            <strong style={{ color: FHDA.gold }}>! Caution:</strong> Check the tool’s privacy and
            data-training settings first.
          </div>
          <div>
            <strong style={{ color: FHDA.tealLight }}>✓ Enterprise:</strong> Institution-approved
            FHDA Gemini tenant.
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* Scene 4: Protected Campus Records (FERPA & HR — Rows 4 & 5) */
const ProtectedMatrixScene: React.FC<{ scene: FhdaScene; progress: number }> = ({ scene, progress }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const row1Pop = spring({ frame: frame - 10, fps, config: { damping: 17, stiffness: 115 } });
  const row2Pop = spring({ frame: frame - 265, fps, config: { damping: 17, stiffness: 115 } });

  return (
    <AbsoluteFill style={{ fontFamily: FHDA.fontFamily }}>
      <FhdaBg />
      <FhdaHeader
        label={scene.label}
        headline={scene.headline}
        subheadline={scene.subheadline}
        progress={progress}
      />

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '10px 72px 124px',
          gap: 28,
          position: 'relative',
          zIndex: 15,
        }}
      >
        <div
          style={{
            borderRadius: 20,
            overflow: 'hidden',
            border: '1.5px solid rgba(255,255,255,0.16)',
            boxShadow: '0 28px 70px rgba(0,0,0,0.48)',
            background: FHDA.bgCard,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.7fr 1fr 1fr 1.1fr',
              background: FHDA.tanHeader,
              color: '#1E2429',
              padding: '20px 30px',
              fontSize: 20,
              fontWeight: 800,
              alignItems: 'center',
            }}
          >
            <div>Protected Campus Data</div>
            <div style={{ textAlign: 'center' }}>Public AI (Free)</div>
            <div style={{ textAlign: 'center' }}>Personal Paid AI</div>
            <div style={{ textAlign: 'center', color: '#144D29' }}>Enterprise AI (FHDA Gemini)</div>
          </div>

          {/* Row 4: Student Records (FERPA) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.7fr 1fr 1fr 1.1fr',
              padding: '34px 30px',
              alignItems: 'center',
              background: 'rgba(166, 25, 46, 0.12)',
              borderLeft: `6px solid ${FHDA.red}`,
              opacity: interpolate(row1Pop, [0, 1], [0.2, 1]),
            }}
          >
            <div>
              <div style={{ fontSize: 28, fontWeight: 800, color: FHDA.white }}>
                Student records (FERPA)
              </div>
              <div style={{ fontSize: 19, color: FHDA.muted, marginTop: 6 }}>
                Grades, student IDs, accommodations
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <StatusPill kind="no" large />
            </div>
            <div style={{ textAlign: 'center' }}>
              <StatusPill kind="no" large />
            </div>
            <div style={{ textAlign: 'center' }}>
              <StatusPill kind="ok" large />
            </div>
          </div>

          {/* Row 5: HR & Personnel Data */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.7fr 1fr 1fr 1.1fr',
              padding: '34px 30px',
              alignItems: 'center',
              borderTop: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(65, 117, 113, 0.14)',
              borderLeft: `6px solid ${FHDA.tealLight}`,
              opacity: interpolate(row2Pop, [0, 1], [0.2, 1]),
            }}
          >
            <div>
              <div style={{ fontSize: 28, fontWeight: 800, color: FHDA.white }}>
                HR &amp; personnel data
              </div>
              <div style={{ fontSize: 19, color: FHDA.muted, marginTop: 6 }}>
                Evaluations, salaries, hiring files{' '}
                <span style={{ color: '#FCA5A5', fontWeight: 700 }}>(PII not recommended)</span>
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <StatusPill kind="no" large />
            </div>
            <div style={{ textAlign: 'center' }}>
              <StatusPill kind="no" large />
            </div>
            <div style={{ textAlign: 'center' }}>
              <StatusPill kind="ok" large />
            </div>
          </div>
        </div>

        {/* Two Key Takeaway Callouts */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div
            style={{
              background: 'rgba(23, 32, 40, 0.92)',
              border: `1.5px solid ${FHDA.tealLight}`,
              borderRadius: 16,
              padding: '22px 26px',
            }}
          >
            <div style={{ fontSize: 21, fontWeight: 800, color: FHDA.tealLight, marginBottom: 6 }}>
              🎓 Applies to All Faculty &amp; Staff
            </div>
            <div style={{ fontSize: 18, color: '#E2E8F0', lineHeight: 1.42 }}>
              Including part-time and adjunct faculty who handle FERPA-protected student records and
              accommodations every day.
            </div>
          </div>

          <div
            style={{
              background: 'rgba(118, 35, 47, 0.25)',
              border: '1.5px solid rgba(239, 68, 68, 0.55)',
              borderRadius: 16,
              padding: '22px 26px',
            }}
          >
            <div style={{ fontSize: 21, fontWeight: 800, color: '#FCA5A5', marginBottom: 6 }}>
              🛡️ Minimize Personal Info (PII)
            </div>
            <div style={{ fontSize: 18, color: '#FEE2E2', lineHeight: 1.42 }}>
              Even inside FHDA Enterprise Gemini, avoid pasting unnecessary names, IDs, or personal
              identifiers in HR files.
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* Scene 5: Universal Red Light over Gemini Omni Clip #3 */
const GoldenRuleScene: React.FC<{
  scene: FhdaScene;
  manifest: FhdaManifest;
  progress: number;
}> = ({ scene, manifest, progress }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 8, fps, config: { damping: 16, stiffness: 105 } });
  const clip = manifest.omniClips['fhda-omni-stop'];

  const items = [
    { icon: '🔑', title: 'Passwords', desc: 'Campus logins, API keys, MFA codes' },
    { icon: '🪪', title: 'Social Security Numbers', desc: 'SSNs & government tax IDs' },
    { icon: '🏦', title: 'Bank Information', desc: 'Routing, account & payment numbers' },
  ];

  return (
    <AbsoluteFill style={{ fontFamily: FHDA.fontFamily }}>
      {clip?.available ? (
        <AbsoluteFill>
          <OffthreadVideo
            src={staticFile(clip.file)}
            muted
            playbackRate={Math.min(1, (clip.durationSec || 10) / Math.max(scene.sceneDurationSec, 10))}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      ) : (
        <FhdaBg />
      )}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at center, rgba(118, 22, 35, 0.65) 0%, rgba(12, 16, 22, 0.88) 72%)',
        }}
      />

      <FhdaHeader
        label={scene.label}
        headline={scene.headline}
        subheadline={scene.subheadline}
        progress={progress}
      />

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 84px 124px',
          gap: 30,
          position: 'relative',
          zIndex: 15,
          transform: `scale(${interpolate(pop, [0, 1], [0.95, 1])})`,
          opacity: interpolate(pop, [0, 1], [0, 1]),
        }}
      >
        {/* All-Red Row */}
        <div
          style={{
            width: '100%',
            maxWidth: 1380,
            borderRadius: 20,
            background: 'rgba(18, 22, 28, 0.92)',
            border: '2.5px solid #EF4444',
            boxShadow: '0 26px 70px rgba(239, 68, 68, 0.28)',
            padding: '28px 36px',
            display: 'grid',
            gridTemplateColumns: '1.5fr 1fr 1fr 1fr',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#FCA5A5', letterSpacing: 1.2 }}>
              STRICTLY PROHIBITED EVERYWHERE
            </div>
            <div style={{ fontSize: 30, fontWeight: 900, color: FHDA.white, marginTop: 4 }}>
              Credentials &amp; Personal IDs
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 14, color: FHDA.muted, marginBottom: 8, fontWeight: 700 }}>PUBLIC AI</div>
            <StatusPill kind="no" />
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 14, color: FHDA.muted, marginBottom: 8, fontWeight: 700 }}>PAID AI</div>
            <StatusPill kind="no" />
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 14, color: FHDA.muted, marginBottom: 8, fontWeight: 700 }}>ENTERPRISE AI</div>
            <StatusPill kind="no" />
          </div>
        </div>

        {/* 3 Visual Forbidden Chips */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 26, width: '100%', maxWidth: 1380 }}>
          {items.map((item, i) => {
            const p = spring({ frame: frame - (35 + i * 28), fps, config: { damping: 16, stiffness: 120 } });
            return (
              <div
                key={item.title}
                style={{
                  background: 'rgba(28, 20, 24, 0.9)',
                  border: '1.5px solid rgba(239, 68, 68, 0.5)',
                  borderRadius: 18,
                  padding: '26px 28px',
                  textAlign: 'center',
                  opacity: interpolate(p, [0, 1], [0, 1]),
                  transform: `translateY(${interpolate(p, [0, 1], [24, 0])}px)`,
                }}
              >
                <div style={{ fontSize: 44, marginBottom: 10 }}>{item.icon}</div>
                <div style={{ fontSize: 25, fontWeight: 800, color: FHDA.white, marginBottom: 6 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 17, color: '#FECACA' }}>{item.desc}</div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            background: '#991B1B',
            color: FHDA.white,
            padding: '14px 34px',
            borderRadius: 999,
            fontSize: 21,
            fontWeight: 800,
            letterSpacing: 0.6,
            border: '1.5px solid #FCA5A5',
            boxShadow: '0 10px 28px rgba(153, 27, 27, 0.45)',
          }}
        >
          NEVER ENTER THESE INTO ANY AI TOOL — INCLUDING ENTERPRISE GEMINI
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* Scene 6: Live Playwright Capture of ets.fhda.edu/cybersecurity/04_data-use.html */
const LiveGuideScene: React.FC<{ scene: FhdaScene; progress: number }> = ({ scene, progress }) => {
  return (
    <AbsoluteFill style={{ fontFamily: FHDA.fontFamily }}>
      <FhdaBg />
      <FhdaHeader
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
          zIndex: 15,
        }}
      >
        <BrowserFrame
          videoSrc="assets/fhda/fhda-portal.mp4"
          width={1360}
          height={765}
          badge="Live Capture: ets.fhda.edu/cybersecurity/04_data-use.html"
        />
      </div>
    </AbsoluteFill>
  );
};

/* Scene 7: FHDA ETS Cybersecurity Closing Card */
const FhdaOutroScene: React.FC<{ manifest: FhdaManifest }> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 18, stiffness: 110 } });

  return (
    <AbsoluteFill style={{ fontFamily: FHDA.fontFamily }}>
      <FhdaBg />
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 84,
          opacity: interpolate(pop, [0, 1], [0, 1]),
          transform: `scale(${interpolate(pop, [0, 1], [0.95, 1])})`,
          zIndex: 15,
        }}
      >
        <div
          style={{
            width: 1220,
            borderRadius: 24,
            overflow: 'hidden',
            boxShadow: '0 32px 84px rgba(0,0,0,0.58)',
            border: `2px solid ${FHDA.gold}`,
          }}
        >
          {/* FHDA District Red Header */}
          <div
            style={{
              background: `linear-gradient(90deg, ${FHDA.redDark} 0%, ${FHDA.red} 100%)`,
              padding: '28px 48px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `4px solid ${FHDA.gold}`,
            }}
          >
            <div>
              <div style={{ fontSize: 32, fontWeight: 900, color: FHDA.white, letterSpacing: 1.4 }}>
                FOOTHILL–DE ANZA
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#FDE68A', letterSpacing: 1.8 }}>
                COMMUNITY COLLEGE DISTRICT
              </div>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: FHDA.white }}>
              Educational Technology Services
            </div>
          </div>

          {/* ETS Shoreline Teal Body */}
          <div
            style={{
              background: `linear-gradient(135deg, ${FHDA.tealDark} 0%, ${FHDA.teal} 100%)`,
              padding: '44px 50px',
              color: FHDA.white,
            }}
          >
            <div style={{ fontSize: 46, fontWeight: 800, marginBottom: 12 }}>
              Protecting Campus Data Together
            </div>
            <div style={{ fontSize: 22, color: '#E2F3F0', marginBottom: 34, lineHeight: 1.4 }}>
              When in doubt, check the Traffic-Light Guide or reach out to ETS Cybersecurity — you
              will never get in trouble for reporting a concern.
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 1.1fr', gap: 22 }}>
              <div
                style={{
                  background: 'rgba(12, 22, 24, 0.35)',
                  borderRadius: 14,
                  padding: '22px 24px',
                  border: '1px solid rgba(255,255,255,0.22)',
                }}
              >
                <div style={{ fontSize: 14, color: FHDA.gold, fontWeight: 800, marginBottom: 8 }}>
                  AI DATA TRAFFIC-LIGHT GUIDE
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.35 }}>
                  ets.fhda.edu/cybersecurity/
                  <br />
                  <span style={{ color: FHDA.gold }}>04_data-use.html</span>
                </div>
              </div>

              <div
                style={{
                  background: 'rgba(12, 22, 24, 0.35)',
                  borderRadius: 14,
                  padding: '22px 24px',
                  border: '1px solid rgba(255,255,255,0.22)',
                }}
              >
                <div style={{ fontSize: 14, color: FHDA.gold, fontWeight: 800, marginBottom: 8 }}>
                  ETS HELP DESK (URGENT)
                </div>
                <div style={{ fontSize: 26, fontWeight: 800 }}>{manifest.support.phone}</div>
                <div style={{ fontSize: 14, color: '#D1ECE7', marginTop: 4 }}>{manifest.support.hours}</div>
              </div>

              <div
                style={{
                  background: 'rgba(12, 22, 24, 0.35)',
                  borderRadius: 14,
                  padding: '22px 24px',
                  border: '1px solid rgba(255,255,255,0.22)',
                }}
              >
                <div style={{ fontSize: 14, color: FHDA.gold, fontWeight: 800, marginBottom: 8 }}>
                  REPORT A CONCERN
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.35 }}>
                  ets.fhda.edu/cybersecurity/
                  <br />
                  <span style={{ color: FHDA.gold }}>02_report.html</span>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 28, fontSize: 16, color: '#D1ECE7', opacity: 0.92 }}>
              Source: {manifest.sourceDocument.title} • {manifest.sourceDocument.url}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const FhdaAiPrivacy: React.FC<{ manifest: FhdaManifest }> = ({ manifest }) => {
  const allCues = manifest.scenes.flatMap((s) => s.cues);
  const totalScenes = manifest.scenes.length;

  return (
    <AbsoluteFill style={{ background: FHDA.bgDark, fontFamily: FHDA.fontFamily }}>
      {manifest.scenes.map((scene, idx) => {
        const progress = (idx + 1) / totalScenes;
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationInFrames}
            name={scene.id}
          >
            {scene.visualType === 'omni-hook' && <HookScene scene={scene} manifest={manifest} />}
            {scene.visualType === 'three-tiers' && (
              <ThreeTiersScene scene={scene} manifest={manifest} progress={progress} />
            )}
            {scene.visualType === 'matrix-everyday' && (
              <EverydayMatrixScene scene={scene} progress={progress} />
            )}
            {scene.visualType === 'matrix-protected' && (
              <ProtectedMatrixScene scene={scene} progress={progress} />
            )}
            {scene.visualType === 'golden-rule' && (
              <GoldenRuleScene scene={scene} manifest={manifest} progress={progress} />
            )}
            {scene.visualType === 'live-portal' && (
              <LiveGuideScene scene={scene} progress={progress} />
            )}
            {scene.visualType === 'outro' && <FhdaOutroScene manifest={manifest} />}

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
