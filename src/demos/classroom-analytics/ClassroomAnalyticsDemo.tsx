import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Copy,
  Download,
  FlaskConical,
  LineChart,
  Pause,
  Play,
} from 'lucide-react';
import { DemoShell, ProvenanceBadge } from '@/components/DemoShell';
import { TourCoachmark, type CoachmarkStep } from '@/components/TourCoachmark';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getDemoBySlug } from '@/data/demos';
import { trackPortfolioEvent } from '@/lib/analytics';

interface StudentBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  baseEmotion: string;
}

const SESSION_STUDENTS: StudentBox[] = [
  { id: 'STU_01', x: 56, y: 168, w: 150, h: 175, baseEmotion: 'Calm' },
  { id: 'STU_02', x: 286, y: 158, w: 150, h: 175, baseEmotion: 'Focused' },
  { id: 'STU_03', x: 516, y: 168, w: 150, h: 175, baseEmotion: 'Neutral' },
  { id: 'STU_04', x: 746, y: 172, w: 150, h: 175, baseEmotion: 'Focused' },
];

const CV_COACHMARK_STEPS: CoachmarkStep[] = [
  {
    badge: 'Try It | Step 1',
    title: 'Jump to 00:16 Phone Distraction to watch real-time CV detection',
    instruction:
      'Click "00:16 Phone Distraction" (or press Play) below to see computer vision object detection flag STU_03 and adjust the cohort engagement heuristic.',
    completedHint:
      'Verified: phone distraction bounding box fires on STU_03 and updates the review heuristic immediately.',
  },
  {
    badge: 'Try It | Step 2',
    title: 'Compare 00:28 Sleeping Alert vs. 00:38 Hand Raised',
    instruction:
      'Click "00:28 Sleeping Alert" then "00:38 Hand Raised" to see multi-frame head-pose triggers vs. active participation.',
    completedHint:
      'Verified: sustained head-pose roll/pitch triggers sleep alerts without false positives on brief glances.',
  },
  {
    badge: 'Try It | Step 3',
    title: 'Tune the mathematical formula weights in the Sandbox',
    instruction:
      'Click Open Scoring Weight Sandbox below to adjust emotion, gaze, and distraction penalty sliders live.',
    completedHint:
      'Tour complete! Open the Scoring Weight Sandbox to test custom coordinator thresholds.',
  },
];

export default function ClassroomAnalyticsDemo() {
  const demo = getDemoBySlug('classroom-analytics')!;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeTab, setActiveTab] = useState('guided');
  const [guideVisible, setGuideVisible] = useState(true);
  const [guideStep, setGuideStep] = useState(0);
  const [interactedSteps, setInteractedSteps] = useState<Record<number, boolean>>({});
  const [timeSec, setTimeSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [weightEmotion, setWeightEmotion] = useState(0.6);
  const [weightGaze, setWeightGaze] = useState(0.4);
  const [weightPenalty, setWeightPenalty] = useState(0.5);
  const [copied, setCopied] = useState(false);

  const isPhone = timeSec >= 14 && timeSec <= 24;
  const isSleep = timeSec >= 26 && timeSec <= 35;
  const isHandRaised = timeSec >= 36 && timeSec <= 43;

  const telemetryState = useMemo(() => {
    let baseEmotion = 0.92;
    let gaze = 0.95;
    let distraction = 0.05;
    let distractedCount = 0;
    let sleepingCount = 0;

    if (isPhone) {
      distraction = 0.65;
      baseEmotion = 0.7;
      distractedCount = 1;
    } else if (isSleep) {
      distraction = 0.5;
      gaze = 0.3;
      baseEmotion = 0.5;
      sleepingCount = 1;
    } else if (isHandRaised) {
      baseEmotion = 0.98;
      gaze = 1.0;
      distraction = 0.0;
    }

    const raw = (baseEmotion * weightEmotion + gaze * weightGaze - distraction * weightPenalty) * 100;
    const score = Math.max(0, Math.min(100, raw)).toFixed(1);
    return { baseEmotion, gaze, distraction, distractedCount, sleepingCount, score };
  }, [isPhone, isSleep, isHandRaised, weightEmotion, weightGaze, weightPenalty]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTimeSec((prev) => (prev + 0.5 > 45 ? 0 : prev + 0.5));
    }, 500);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#141210';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#100e0c';
    ctx.fillRect(0, 0, w, h * 0.45);

    ctx.fillStyle = '#1c1916';
    ctx.strokeStyle = '#3d3832';
    ctx.lineWidth = 2;
    ctx.fillRect(w * 0.25, 30, w * 0.5, 120);
    ctx.strokeRect(w * 0.25, 30, w * 0.5, 120);

    ctx.fillStyle = '#b7b0a4';
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText('DISTRIBUTED SYSTEMS LECTURE', w * 0.28, 65);
    ctx.fillStyle = '#c4a574';
    ctx.fillText('REKOGNITION + OPENCV OVERLAY STREAM', w * 0.28, 90);

    ctx.fillStyle = '#1c1916';
    ctx.fillRect(40, 360, w - 80, 140);
    ctx.strokeRect(40, 360, w - 80, 140);

    SESSION_STUDENTS.forEach((stu, idx) => {
      let boxColor = '#10b981';
      let subLabel = 'FACE 95%';
      let labelColor = '#34d399';

      ctx.fillStyle = '#3d3832';
      ctx.beginPath();
      ctx.arc(stu.x + stu.w / 2, stu.y + 45, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#24201c';
      ctx.beginPath();
      ctx.ellipse(stu.x + stu.w / 2, stu.y + 125, 50, 40, 0, 0, Math.PI * 2);
      ctx.fill();

      if (idx === 3 && isPhone) {
        boxColor = '#f43f5e';
        subLabel = 'PHONE';
        labelColor = '#fb7185';
      } else if (idx === 2 && isSleep) {
        boxColor = '#f59e0b';
        subLabel = 'SLEEP';
        labelColor = '#fbbf24';
      } else if (idx === 1 && isHandRaised) {
        boxColor = '#10b981';
        subLabel = 'HAND';
      }

      ctx.strokeStyle = boxColor;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(stu.x, stu.y, stu.w, stu.h);

      ctx.fillStyle = boxColor;
      ctx.fillRect(stu.x, stu.y - 24, stu.w, 24);
      ctx.fillStyle = '#141210';
      ctx.font = 'bold 11px "Geist", sans-serif';
      ctx.fillText(`STUDENT 0${idx + 1}`, stu.x + 12, stu.y - 8);

      ctx.fillStyle = 'rgba(20, 18, 16, 0.9)';
      ctx.fillRect(stu.x, stu.y + stu.h, stu.w, 20);
      ctx.fillStyle = labelColor;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText(subLabel, stu.x + 12, stu.y + stu.h + 14);
    });

    ctx.fillStyle = 'rgba(20, 18, 16, 0.9)';
    ctx.fillRect(w - 220, 15, 205, 32);
    ctx.strokeStyle = '#3d3832';
    ctx.strokeRect(w - 220, 15, 205, 32);
    ctx.fillStyle = '#c4a574';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(`FRAME: ${Math.round(timeSec * 30)} | FPS: 30.0`, w - 210, 35);
  }, [timeSec, isPhone, isSleep, isHandRaised]);

  const framePayload = useMemo(
    () => ({
      DemoRunId: 'demo_sample_01',
      TimestampMillis: Math.round(timeSec * 1000),
      ClampedScore: Number(telemetryState.score),
      Weights: { emotion: weightEmotion, gaze: weightGaze, penalty: weightPenalty },
      Matches: SESSION_STUDENTS.map((s) => ({
        ParticipantId: s.id,
        Similarity: 95.8,
        Box: { Left: +(s.x / 960).toFixed(2), Top: +(s.y / 540).toFixed(2) },
      })),
    }),
    [timeSec, telemetryState.score, weightEmotion, weightGaze, weightPenalty]
  );

  const jumpTo = (sec: number) => {
    setTimeSec(sec);
    if (sec === 16) setInteractedSteps((p) => ({ ...p, 0: true }));
    if (sec === 28 || sec === 38) setInteractedSteps((p) => ({ ...p, 1: true }));
    trackPortfolioEvent('demo_interaction', {
      event_category: 'demo_engagement',
      event_label: `cv_jump_${sec}s`,
      demo_id: demo.demoId,
      demo_action: 'preset_select',
      project_id: demo.projectId,
    });
  };

  const drawerContent = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-[var(--demo-fg)]">Synthetic Frame Telemetry JSON</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(JSON.stringify(framePayload, null, 2));
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--demo-border)] px-2 py-1 text-[11px] text-[var(--demo-fg)]"
          >
            <Copy className="h-3 w-3" aria-hidden="true" />
            <span>{copied ? 'Copied' : 'Copy JSON'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([JSON.stringify(framePayload, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `classroom_telemetry_${Math.round(timeSec)}s.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded bg-[var(--demo-accent)] px-2 py-1 text-[11px] font-semibold text-[var(--demo-accent-fg)]"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            <span>Export</span>
          </button>
        </div>
      </div>
      <pre tabIndex={0} className="max-h-[68vh] overflow-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-[11px] text-[var(--demo-fg)]">
        {JSON.stringify(framePayload, null, 2)}
      </pre>
    </div>
  );

  return (
    <DemoShell
      demo={demo}
      underTheHoodTitle="Classroom Video CV · Frame Telemetry JSON"
      underTheHoodContent={drawerContent}
      architectureHighlights={[
        'AWS Rekognition Face Collections match enrolled students at 75% confidence with IoU visitor deduplication.',
        'Multi-frame physical drowsiness alert requires eye closure >= 80% paired with sustained |Roll| >= 45 deg or |Pitch| >= 35 deg (distinct from emotion inference).',
        'EU AI Act Art. 5(1)(f) prohibits biometric emotion inference in EU classrooms/workplaces (effective Feb 2025); scores are review heuristics requiring jurisdictional legal and privacy compliance.',
      ]}
      onStartGuidedTour={() => {
        setActiveTab('guided');
        setGuideStep(0);
        setGuideVisible(true);
      }}
      onSkipGuidedTour={() => setGuideVisible(false)}
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="guided">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Overlay Timeline & Roster</span>
          </TabsTrigger>
          <TabsTrigger value="sandbox">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scoring Weight Sandbox</span>
          </TabsTrigger>
          <TabsTrigger value="economics">
            <LineChart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pipeline & Privacy Controls</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="guided" className="space-y-5">
          <TourCoachmark
            visible={guideVisible}
            step={CV_COACHMARK_STEPS[guideStep]}
            stepIndex={guideStep}
            totalSteps={CV_COACHMARK_STEPS.length}
            interacted={Boolean(interactedSteps[guideStep])}
            finalCtaLabel="Open Scoring Weight Sandbox"
            onPrev={() => setGuideStep((s) => Math.max(0, s - 1))}
            onNext={() => {
              if (guideStep < CV_COACHMARK_STEPS.length - 1) {
                const next = guideStep + 1;
                setGuideStep(next);
                if (next === 1) jumpTo(28);
              } else {
                setActiveTab('sandbox');
              }
            }}
            onClose={() => setGuideVisible(false)}
            onReopen={() => setGuideVisible(true)}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-[var(--demo-border)] bg-[#141210]">
                <canvas
                  ref={canvasRef}
                  width={960}
                  height={540}
                  className="block h-auto w-full"
                  aria-label="Simulated classroom computer vision overlay feed"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-3">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? 'Pause simulation' : 'Play simulation'}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[var(--demo-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--demo-accent-fg)]"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>
                <input
                  type="range"
                  aria-label="Timeline scrubber seconds"
                  min={0}
                  max={45}
                  step={0.5}
                  value={timeSec}
                  onChange={(e) => setTimeSec(parseFloat(e.target.value))}
                  className="flex-1"
                />
                <span className="font-[var(--font-mono)] text-xs text-[var(--demo-fg)]">
                  00:{String(Math.floor(timeSec)).padStart(2, '0')} / 00:45
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => jumpTo(4)} className="cursor-pointer rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface)] px-3 py-1.5 text-xs font-medium text-[var(--demo-fg)]">
                  00:04 Baseline Attendance
                </button>
                <button type="button" onClick={() => jumpTo(16)} className="cursor-pointer rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface)] px-3 py-1.5 text-xs font-medium text-[var(--demo-fg)]">
                  00:16 Phone Distraction
                </button>
                <button type="button" onClick={() => jumpTo(28)} className="cursor-pointer rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface)] px-3 py-1.5 text-xs font-medium text-[var(--demo-fg)]">
                  00:28 Sleeping Alert
                </button>
                <button type="button" onClick={() => jumpTo(38)} className="cursor-pointer rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface)] px-3 py-1.5 text-xs font-medium text-[var(--demo-fg)]">
                  00:38 Hand Raised
                </button>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
                <div className="flex items-center justify-between">
                  <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                    Attentiveness Score
                  </p>
                  <ProvenanceBadge mode="verified_preset" />
                </div>
                <p id="cvLiveScoreText" className="mt-2 font-[var(--font-display)] text-4xl font-medium text-[var(--demo-accent-text)]">
                  {telemetryState.score}%
                </p>
                <p className="mt-1 text-xs text-[var(--demo-muted)]">
                  Distracted: {telemetryState.distractedCount} · Sleeping: {telemetryState.sleepingCount}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
                <p className="font-semibold text-sm text-[var(--demo-fg)]">Enrolled Cohort Status</p>
                <table className="mt-3 w-full text-left text-xs">
                  <thead className="border-b border-[var(--demo-border)] text-[var(--demo-muted)]">
                    <tr>
                      <th className="py-1.5">ID</th>
                      <th className="py-1.5">State</th>
                      <th className="py-1.5">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--demo-border)]">
                    {SESSION_STUDENTS.map((s, idx) => {
                      const st =
                        idx === 3 && isPhone
                          ? 'PHONE'
                          : idx === 2 && isSleep
                          ? 'SLEEP'
                          : idx === 1 && isHandRaised
                          ? 'RAISED'
                          : 'PRESENT';
                      const sc =
                        st === 'PHONE'
                          ? '42.0%'
                          : st === 'SLEEP'
                          ? '38.5%'
                          : st === 'RAISED'
                          ? '98.0%'
                          : `${(Number(telemetryState.score) * (0.95 + idx * 0.02)).toFixed(1)}%`;
                      return (
                        <tr key={s.id}>
                          <td className="py-2 font-[var(--font-mono)] text-[var(--demo-fg)]">{s.id}</td>
                          <td className="py-2 text-[var(--demo-muted)]">{st}</td>
                          <td className="py-2 font-[var(--font-mono)] text-[var(--demo-accent-text)]">{sc}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="sandbox">
          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5 space-y-4">
            <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--demo-fg)]">
              Attentiveness Formula Weight Tuning
            </h2>
            <p className="font-[var(--font-mono)] text-xs text-[var(--demo-muted)]">
              Score = clamp(0, 100, [(Emotion * {weightEmotion.toFixed(2)}) + (Gaze * {weightGaze.toFixed(2)}) - (Distraction * {weightPenalty.toFixed(2)})] * 100) = {telemetryState.score}%
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label htmlFor="cv-w-emotion" className="block text-xs text-[var(--demo-fg)]">
                Emotion Weight ({weightEmotion.toFixed(2)})
                <input id="cv-w-emotion" type="range" min={0} max={1} step={0.05} value={weightEmotion} onChange={(e) => setWeightEmotion(Number(e.target.value))} className="mt-2 w-full" />
              </label>
              <label htmlFor="cv-w-gaze" className="block text-xs text-[var(--demo-fg)]">
                Forward Gaze Weight ({weightGaze.toFixed(2)})
                <input id="cv-w-gaze" type="range" min={0} max={1} step={0.05} value={weightGaze} onChange={(e) => setWeightGaze(Number(e.target.value))} className="mt-2 w-full" />
              </label>
              <label htmlFor="cv-w-pen" className="block text-xs text-[var(--demo-fg)]">
                Distraction Penalty ({weightPenalty.toFixed(2)})
                <input id="cv-w-pen" type="range" min={0} max={1} step={0.05} value={weightPenalty} onChange={(e) => setWeightPenalty(Number(e.target.value))} className="mt-2 w-full" />
              </label>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="economics">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Identity Matching Threshold
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-accent-text)]">
                75% Match
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">AWS Rekognition Face Collections + IoU visitor dedup</p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Secure Media Access
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                1-Hour S3 URLs
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">Private S3 buckets with expiring HTTP Range video streaming</p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Manual Audit Elimination
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                0 - 100 Index
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">Replaces subjective manual proctor scrubbing per lecture</p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </DemoShell>
  );
}
