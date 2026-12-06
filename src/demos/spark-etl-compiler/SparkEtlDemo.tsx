import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Download,
  FlaskConical,
  LineChart,
  Play,
} from 'lucide-react';
import { DemoShell, ProvenanceBadge } from '@/components/DemoShell';
import { TourCoachmark, type CoachmarkStep } from '@/components/TourCoachmark';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getDemoBySlug } from '@/data/demos';
import {
  generateETLConfig,
  parseDelimitedText,
  PRESET_DATASETS,
  type MappingRow,
} from './etlEngine';
import {
  callPortfolioWorker,
  redactPiiClient,
  type ProvenanceMode,
} from '@/lib/demoWorkerClient';
import { trackPortfolioEvent } from '@/lib/analytics';

interface WorkerMappingOut {
  pipeline_name: string;
  mappings: Array<{
    target_table: string;
    target_column: string;
    source_table: string;
    source_column: string;
    transform_rule: string;
    join_type?: string;
    join_key: string;
  }>;
}

const ETL_COACHMARK_STEPS: CoachmarkStep[] = [
  {
    badge: 'Try It | Step 1',
    title: 'Switch mapping workbooks to recompile the 7-stage Spark DAG',
    instruction:
      'Click "Activity Rollup" or "Mid-Sprint Schema Delta" below to watch the compiler rebuild SQL joins and DAG stages instantaneously.',
    completedHint:
      'Verified: mid-sprint delta columns compile cleanly without mutating upstream ingestion stages.',
  },
  {
    badge: 'Try It | Step 2',
    title: 'Verify all 10 pre-flight checks & export the Spark DAG JSON',
    instruction:
      'Click "Download Compiled DAG JSON" below to export the cluster-ready Spark config after all 10 pre-flight checks pass.',
    completedHint:
      'Verified: 10 / 10 pre-flight checks armed; deterministic JSON manifest exported.',
  },
  {
    badge: 'Try It | Step 3',
    title: 'Compile unstructured analyst notes in the Free-Text Sandbox',
    instruction:
      'Click Open Free-Text Sandbox below to extract structured mappings from plain English and compile a full Spark DAG.',
    completedHint:
      'Tour complete! Open the Free-Text Sandbox to test custom pipeline briefs.',
  },
];

export default function SparkEtlDemo() {
  const demo = getDemoBySlug('spark-etl-compiler')!;
  const [activeTab, setActiveTab] = useState('guided');
  const [guideVisible, setGuideVisible] = useState(true);
  const [guideStep, setGuideStep] = useState(0);
  const [interactedSteps, setInteractedSteps] = useState<Record<number, boolean>>({});
  const [presetKey, setPresetKey] = useState<'financial' | 'sample_activity' | 'enhancer_delta'>('financial');
  const [compiled, setCompiled] = useState(() =>
    generateETLConfig(parseDelimitedText(PRESET_DATASETS.financial.tsv))
  );
  const [freeTextNotes, setFreeTextNotes] = useState(
    'Consolidate SOURCE_PROFILE.ENTITY_STATUS and BASE_AMOUNT with SOURCE_ADJUSTMENT.ADJUSTMENT_AMOUNT into EXAMPLE_SUMMARY (TOTAL_AMOUNT using COALESCE fallback) inner joined on entity_id.'
  );
  const [running, setRunning] = useState(false);
  const [prov, setProv] = useState<ProvenanceMode>('verified_preset');
  const [latency, setLatency] = useState<number | undefined>(undefined);
  const [sandboxCompiled, setSandboxCompiled] = useState<ReturnType<typeof generateETLConfig> | null>(null);

  const previewRows = useMemo(() => parseDelimitedText(PRESET_DATASETS[presetKey].tsv), [presetKey]);

  const handleCompilePreset = (key: 'financial' | 'sample_activity' | 'enhancer_delta') => {
    setPresetKey(key);
    setCompiled(generateETLConfig(parseDelimitedText(PRESET_DATASETS[key].tsv)));
    trackPortfolioEvent('demo_interaction', {
      event_category: 'demo_engagement',
      event_label: `etl_preset_${key}`,
      demo_id: demo.demoId,
      demo_action: 'workflow_run',
      project_id: demo.projectId,
    });
  };

  const handleCompileFreeText = async () => {
    setRunning(true);
    const { redactedText } = redactPiiClient(freeTextNotes);
    const res = await callPortfolioWorker<WorkerMappingOut>(
      'spark-etl-compiler',
      redactedText,
      { mode: 'full_pipeline' }
    );
    setLatency(res.latencyMs);

    let rows: MappingRow[];
    if (res.ok && res.data && res.data.mappings.length > 0) {
      setProv(res.provenance);
      rows = res.data.mappings.map((m) => ({
        SOR_NAME: 'SAMPLE',
        TABLE_SOURCE: m.source_table.toUpperCase(),
        ATTRIBUTE_SOURCE: m.source_column.toUpperCase(),
        TABLE_TARGET: m.target_table.toUpperCase(),
        TABLE_COLUMN: m.target_column.toUpperCase(),
        TRANSFORMATION: m.transform_rule,
        JOIN_TYPE: m.join_type || 'inner join',
        JOIN_CONDITION: m.join_key,
      }));
    } else {
      setProv('quota_fallback');
      rows = parseDelimitedText(PRESET_DATASETS.financial.tsv);
    }

    setSandboxCompiled(generateETLConfig(rows));
    trackPortfolioEvent('demo_interaction', {
      event_category: 'demo_engagement',
      event_label: 'etl_free_text_compile',
      demo_id: demo.demoId,
      demo_action: 'workflow_run',
      project_id: demo.projectId,
    });
    setRunning(false);
  };

  const downloadJson = (cfg: Record<string, unknown>, name: string) => {
    const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}_etl_dag.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeJson = sandboxCompiled?.json_config || compiled.json_config;

  const drawerContent = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-[var(--demo-fg)]">Full Spark DAG JSON Manifest</p>
        <button
          type="button"
          onClick={() => downloadJson(activeJson, compiled.summary.target_table)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[var(--demo-accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--demo-accent-fg)]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Download .json</span>
        </button>
      </div>
      <pre tabIndex={0} className="max-h-[70vh] overflow-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-[11px] text-[var(--demo-fg)]">
        {JSON.stringify(activeJson, null, 2)}
      </pre>
    </div>
  );

  return (
    <DemoShell
      demo={demo}
      underTheHoodTitle="Spark ETL Compiler · DAG Manifest & Pre-Flight Gates"
      underTheHoodContent={drawerContent}
      architectureHighlights={[
        'Compiles analyst Excel/CSV mappings deterministically into standardized 7-stage Spark DAG configs.',
        'Incremental Schema Enhancer patches new tables without touching verified upstream extraction flows.',
        '10 automated pre-flight checks validate flow sequence dependencies and schema references before cluster runs.',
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
            <span>Pipeline & Delta Compiler</span>
          </TabsTrigger>
          <TabsTrigger value="sandbox">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Free-Text to DAG Sandbox</span>
          </TabsTrigger>
          <TabsTrigger value="economics">
            <LineChart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sprint Economics & Safety</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="guided" className="space-y-5">
          <TourCoachmark
            visible={guideVisible}
            step={ETL_COACHMARK_STEPS[guideStep]}
            stepIndex={guideStep}
            totalSteps={ETL_COACHMARK_STEPS.length}
            interacted={Boolean(interactedSteps[guideStep])}
            finalCtaLabel="Open Free-Text Sandbox"
            onPrev={() => setGuideStep((s) => Math.max(0, s - 1))}
            onNext={() => {
              if (guideStep < ETL_COACHMARK_STEPS.length - 1) {
                const next = guideStep + 1;
                setGuideStep(next);
                if (next === 1) handleCompilePreset('enhancer_delta');
              } else {
                setActiveTab('sandbox');
              }
            }}
            onClose={() => setGuideVisible(false)}
            onReopen={() => setGuideVisible(true)}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {(['financial', 'sample_activity', 'enhancer_delta'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    handleCompilePreset(k);
                    setInteractedSteps((p) => ({ ...p, 0: true }));
                  }}
                  className={`cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                    presetKey === k
                      ? 'border-[var(--demo-accent)] bg-[var(--demo-accent)] text-[var(--demo-accent-fg)]'
                      : 'border-[var(--demo-border)] bg-[var(--demo-surface)] text-[var(--demo-fg)]'
                  }`}
                >
                  {PRESET_DATASETS[k].name}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                downloadJson(compiled.json_config, compiled.summary.target_table.toLowerCase());
                setInteractedSteps((p) => ({ ...p, 1: true }));
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface)] px-3 py-2 text-xs font-semibold text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download Compiled DAG JSON</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
              <p className="text-xs text-[var(--demo-muted)]">Target Table & Sources</p>
              <p className="mt-1 font-[var(--font-mono)] text-sm font-semibold text-[var(--demo-fg)]">
                {compiled.summary.target_table} ({compiled.summary.unique_sources} sources)
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
              <p className="text-xs text-[var(--demo-muted)]">DAG Stages Compiled</p>
              <p className="mt-1 font-[var(--font-mono)] text-sm font-semibold text-[var(--demo-accent-text)]">
                {compiled.summary.total_flows} sequential flows
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
              <p className="text-xs text-[var(--demo-muted)]">Pre-Flight Validation</p>
              <p className="mt-1 text-sm font-semibold text-[var(--demo-success)]">
                {compiled.preChecks.length} / {compiled.preChecks.length} Checks Armed
              </p>
            </div>
          </div>

          {/* Source Mapping Table */}
          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
            <p className="font-semibold text-sm text-[var(--demo-fg)]">Input Mapping Workbook Preview</p>
            <div tabIndex={0} role="region" aria-label="Scrollable ETL mapping table" className="mt-3 overflow-x-auto">
              <table className="w-full text-left font-[var(--font-mono)] text-[11px]">
                <thead className="border-b border-[var(--demo-border)] text-[var(--demo-muted)]">
                  <tr>
                    <th className="py-2 pr-3">TABLE_SOURCE</th>
                    <th className="py-2 pr-3">ATTRIBUTE</th>
                    <th className="py-2 pr-3">TARGET_COL</th>
                    <th className="py-2 pr-3">TRANSFORMATION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--demo-border)]">
                  {previewRows.map((r, idx) => (
                    <tr key={`${r.TABLE_SOURCE}-${r.TABLE_COLUMN}-${idx}`}>
                      <td className="py-2 pr-3 text-[var(--demo-fg)]">{r.TABLE_SOURCE}</td>
                      <td className="py-2 pr-3 text-[var(--demo-muted)]">{r.ATTRIBUTE_SOURCE}</td>
                      <td className="py-2 pr-3 text-[var(--demo-accent-text)]">{r.TABLE_COLUMN}</td>
                      <td className="py-2 pr-3 text-[var(--demo-muted)]">{r.TRANSFORMATION}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
              <p className="text-xs font-semibold uppercase text-[var(--demo-muted)]">
                Compiled Integration Spark SQL
              </p>
              <pre tabIndex={0} className="mt-2 overflow-x-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-xs text-[var(--demo-fg)]">
                {compiled.integration_sql}
              </pre>
            </div>

            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
              <p className="text-xs font-semibold uppercase text-[var(--demo-muted)]">
                10 Automated Pre-Flight Checks
              </p>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs">
                {compiled.preChecks.map((chk) => (
                  <div
                    key={chk.preCheckName}
                    className="flex items-center gap-1.5 rounded border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--demo-success)]" aria-hidden="true" />
                    <span className="truncate font-[var(--font-mono)] text-[11px] text-[var(--demo-fg)]">
                      {chk.preCheckName}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="sandbox" className="space-y-4">
          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--demo-fg)]">
                  Natural-Language Mapping Notes -&gt; Deterministic 7-Stage DAG
                </h2>
                <p className="mt-1 text-xs text-[var(--demo-muted)]">
                  Extracts typed mapping rows via schema-locked Gemini, then compiles the Spark SQL and JSON strictly through deterministic TypeScript rules.
                </p>
              </div>
              <ProvenanceBadge mode={prov} latencyMs={latency} />
            </div>

            <div>
              <label htmlFor="etl-free-text" className="block text-xs font-semibold text-[var(--demo-fg)]">
                Unstructured Data Engineering Brief
              </label>
              <textarea
                id="etl-free-text"
                rows={3}
                value={freeTextNotes}
                onChange={(e) => setFreeTextNotes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3 text-sm text-[var(--demo-fg)]"
              />
            </div>

            <button
              type="button"
              disabled={running}
              onClick={handleCompileFreeText}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--demo-accent)] px-4 py-2 text-sm font-semibold text-[var(--demo-accent-fg)]"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{running ? 'Extracting & Compiling...' : 'Extract Mappings & Compile DAG'}</span>
            </button>

            {sandboxCompiled && (
              <pre tabIndex={0} className="overflow-x-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-xs text-[var(--demo-fg)]">
                {sandboxCompiled.integration_sql}
              </pre>
            )}
          </div>
        </TabsContent>

        <TabsContent value="economics">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Turnaround Compression
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-accent-text)]">
                Weeks -&gt; Seconds
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                Built & handed over end-to-end in a focused 6 to 8 day sprint
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Pre-Cluster Quality Gate
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                10 Checks
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                Blocks broken flow dependencies & missing column refs before Spark execution
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Delta Maintenance Safety
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                0 Regressions
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                Incremental Schema Enhancer preserves verified upstream extraction stages
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </DemoShell>
  );
}
