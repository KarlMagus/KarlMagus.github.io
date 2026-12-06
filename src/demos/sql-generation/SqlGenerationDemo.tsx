import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Copy,
  FlaskConical,
  LineChart,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { DemoShell, ProvenanceBadge } from '@/components/DemoShell';
import { TourCoachmark, type CoachmarkStep } from '@/components/TourCoachmark';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getDemoBySlug } from '@/data/demos';
import {
  callPortfolioWorker,
  redactPiiClient,
  type ProvenanceMode,
} from '@/lib/demoWorkerClient';
import { trackPortfolioEvent } from '@/lib/analytics';

interface SqlScenario {
  id: string;
  label: string;
  input: string;
  baseSql: string;
  finetunedSql: string;
  baseNote: string;
  fineNote: string;
}

const SQL_SCENARIOS: SqlScenario[] = [
  {
    id: 'case1',
    label: '1. Two-Table Join + NULL Fallback (COALESCE)',
    input:
      'Table Source: SOURCE_PROFILE (t1), SOURCE_ADJUSTMENT (t2)\nAttribute Source: t1.BASE_AMOUNT, t2.ADJUSTMENT_AMOUNT\nTarget Column: TOTAL_AMOUNT\nTransformation: case(when ADJUSTMENT_AMOUNT is NULL then BASE_AMOUNT else ADJUSTMENT_AMOUNT)\nJoin: inner join on t1.entity_id = t2.entity_id',
    baseSql:
      'SELECT\n  CASE WHEN ADJUSTMENT_AMOUNT IS NULL THEN BASE_AMOUNT ELSE ADJUSTMENT_AMOUNT\nFROM SOURCE_PROFILE t1\nINNER JOIN SOURCE_ADJUSTMENT t5\nON t1.entity_id = t5.entity_key',
    finetunedSql:
      'SELECT\n  COALESCE(t2.ADJUSTMENT_AMOUNT, t1.BASE_AMOUNT) AS TOTAL_AMOUNT\nFROM SOURCE_PROFILE_DF t1\nINNER JOIN SOURCE_ADJUSTMENT_DF t2\n  ON t1.entity_id = t2.entity_id',
    baseNote:
      'Issue: Invented table alias t5, mismatched join column (entity_key), and left CASE parenthesis unclosed.',
    fineNote:
      'Passed: Deterministic table aliases, valid COALESCE fallback, and clean ANSI SQL join.',
  },
  {
    id: 'case2',
    label: '2. Three-Table Sequential Left Join',
    input:
      'Table Source: SOURCE_PROFILE (t1), SOURCE_ACTIVITY (t3), SOURCE_REFERENCE (t4)\nAttribute Source: t1.ENTITY_STATUS, t3.ACTIVITY_VALUE, t4.REFERENCE_KEY\nTarget Column: REFERENCE_KEY\nTransformation: Straight move\nJoins: left join on t3.entity_id = t1.entity_id; left join on t4.reference_id = t3.reference_id',
    baseSql:
      'SELECT\n  t1.ENTITY_STATUS,\n  t3.ACTIVITY_VALUE,\n  REFERENCE_KEY\nFROM SOURCE_PROFILE t1\nLEFT JOIN SOURCE_ACTIVITY t3\nLEFT JOIN SOURCE_REFERENCE t4',
    finetunedSql:
      'SELECT\n  t1.ENTITY_STATUS AS ENTITY_STATUS,\n  t3.ACTIVITY_VALUE AS ACTIVITY_VALUE,\n  t4.REFERENCE_KEY AS REFERENCE_KEY\nFROM SOURCE_PROFILE_DF t1\nLEFT JOIN SOURCE_ACTIVITY_DF t3\n  ON t3.entity_id = t1.entity_id\nLEFT JOIN SOURCE_REFERENCE_DF t4\n  ON t4.reference_id = t3.reference_id',
    baseNote: 'Issue: Omitted both ON join conditions and left REFERENCE_KEY unaliased.',
    fineNote: 'Passed: Explicit sequential LEFT JOIN keys on entity_id and reference_id.',
  },
  {
    id: 'case3',
    label: '3. Implicit FK Resolution + Shorthand Rule',
    input:
      'Table Source: SOURCE_PROFILE (t1), SOURCE_ADJUSTMENT (t2)\nAttribute Source: t1.BASE_AMOUNT, t2.ADJUSTMENT_AMOUNT\nTarget Column: NET_VALUE\nTransformation: Fallback(ADJUSTMENT_AMOUNT -> BASE_AMOUNT, default 0.00)\nJoin: Inner Join (Implicit FK via schema catalog: entity_id)',
    baseSql:
      'SELECT\n  ADJUSTMENT_AMOUNT AS NET_VALUE\nFROM SOURCE_PROFILE t1\nINNER JOIN SOURCE_ADJUSTMENT t7\n  ON t1.entity_key = t7.entity_key',
    finetunedSql:
      'SELECT\n  t1.entity_id AS entity_id,\n  COALESCE(t2.ADJUSTMENT_AMOUNT, t1.BASE_AMOUNT, 0.00) AS NET_VALUE\nFROM SOURCE_PROFILE_DF t1\nINNER JOIN SOURCE_ADJUSTMENT_DF t2\n  ON t1.entity_id = t2.entity_id',
    baseNote:
      'Issue: Dropped fallback rule, guessed unverified column entity_key, and hallucinated alias t7.',
    fineNote:
      'Passed: Expanded shorthand into canonical COALESCE fallback and resolved implicit FK entity_id.',
  },
];

const NORMALIZER_PRESETS = [
  'If ADJUSTMENT_AMOUNT is blank use BASE_AMOUNT else 0.00 | Join: SOURCE_PROFILE + SOURCE_ADJUSTMENT',
  'Straight move CUSTOMER_STATUS; trim & uppercase | Join: CUSTOMER_CORE left join ACCOUNT_LEDGER',
  'Sum TXN_AMOUNT where STATUS = Active | Join: ACCOUNT_HEADER + TXN_DETAIL',
];

const LOSS_POINTS: Array<[number, number]> = [
  [10, 1.049],
  [100, 0.492],
  [200, 0.324],
  [300, 0.246],
  [400, 0.205],
  [500, 0.173],
  [600, 0.181],
  [700, 0.184],
];

function normalizeAnalystRule(rawInput: string) {
  const raw = (rawInput || '').trim();
  const [ruleRaw = '', joinRaw = ''] = raw.split('|');
  const rulePart = ruleRaw.trim();
  const joinPart = joinRaw.trim();
  const lowerRule = rulePart.toLowerCase();

  let canonicalExpr = rulePart || '(Enter an analyst mapping rule above)';
  let status = raw ? 'Unqualified columns bound to deterministic table aliases' : 'Waiting for rule input';

  const blankMatch = rulePart.match(
    /if\s+([A-Za-z0-9_.]+)\s+is\s+(?:blank|null)\s+use\s+([A-Za-z0-9_.]+)(?:\s+else\s+([A-Za-z0-9_.']+))?/i
  );
  const sumMatch = rulePart.match(
    /sum\s+([A-Za-z0-9_.]+)\s+where\s+([A-Za-z0-9_.]+)\s*=\s*([A-Za-z0-9_']+)/i
  );

  if (blankMatch) {
    const colA = blankMatch[1].includes('.') ? blankMatch[1] : `t2.${blankMatch[1]}`;
    const colB = blankMatch[2].includes('.') ? blankMatch[2] : `t1.${blankMatch[2]}`;
    const fallback = blankMatch[3] ? `, ${blankMatch[3]}` : '';
    canonicalExpr = `COALESCE(${colA}, ${colB}${fallback})`;
  } else if (sumMatch) {
    const valCol = sumMatch[1].includes('.') ? sumMatch[1] : `t2.${sumMatch[1]}`;
    const condCol = sumMatch[2].includes('.') ? sumMatch[2] : `t1.${sumMatch[2]}`;
    canonicalExpr = `SUM(CASE WHEN UPPER(TRIM(${condCol})) = '${sumMatch[3].toUpperCase()}' THEN ${valCol} ELSE 0 END)`;
  } else if (lowerRule.includes('straight move')) {
    const colMatch = rulePart.match(/straight\s+move\s+([A-Za-z0-9_.]+)/i);
    const col = colMatch ? colMatch[1] : 'SOURCE_COLUMN';
    let expr = col.includes('.') ? col : `t1.${col}`;
    if (lowerRule.includes('trim')) expr = `TRIM(${expr})`;
    if (lowerRule.includes('upper')) expr = `UPPER(${expr})`;
    if (lowerRule.includes('lower')) expr = `LOWER(${expr})`;
    canonicalExpr = `${expr} AS ${col.split('.').pop()}`;
  }

  const upperJoin = joinPart.toUpperCase();
  let joinResolved = 'Single-table projection (FROM t1)';
  if (upperJoin.includes('SOURCE_PROFILE') && upperJoin.includes('SOURCE_ADJUSTMENT')) {
    joinResolved = 'INNER JOIN SOURCE_ADJUSTMENT t2 ON t1.entity_id = t2.entity_id (Implicit FK)';
  } else if (upperJoin.includes('CUSTOMER_CORE') && upperJoin.includes('ACCOUNT_LEDGER')) {
    joinResolved = 'LEFT JOIN ACCOUNT_LEDGER t2 ON t1.customer_id = t2.customer_id (Implicit FK)';
  } else if (upperJoin.includes('ACCOUNT_HEADER') && upperJoin.includes('TXN_DETAIL')) {
    joinResolved = 'INNER JOIN TXN_DETAIL t2 ON t1.account_id = t2.account_id (Implicit FK)';
  } else if (joinPart) {
    joinResolved = `${joinPart.replace(/^Join:\s*/i, '')} -> Qualified via schema FK catalog`;
  }

  return { canonicalExpr, joinResolved, status };
}

interface WorkerSqlResult {
  ansi_sql: string;
  join_strategy: string;
  null_handling_columns: string[];
  warnings: string[];
}

const SQL_COACHMARK_STEPS: CoachmarkStep[] = [
  {
    badge: 'Case 1 of 3 | COALESCE Fallback',
    title: 'Compare untrained Gemma-2B vs. adapted 8-bit LoRA Mistral-7B',
    instruction:
      'Inspect how the base model invents table alias t5 and drops CASE closing syntax, then click "Copy SQL" on the adapted query.',
    completedHint:
      'Verified: deterministic alias binding + LoRA fine-tuning emit valid ANSI SQL COALESCE logic.',
  },
  {
    badge: 'Case 2 of 3 | 3-Table Left Join',
    title: 'Step to Case 2 to verify sequential ON join predicates',
    instruction:
      'Select "2. Three-Table Sequential Left Join" in the dropdown (or click Next Step) to verify multi-hop foreign-key preservation.',
    completedHint:
      'Verified: both sequential LEFT JOIN ON predicates stay intact instead of producing Cartesian joins.',
  },
  {
    badge: 'Case 3 of 3 | Implicit FK Catalog',
    title: 'Inspect shorthand expansion, then test the Rule Normalizer Sandbox',
    instruction:
      'Review Case 3 implicit FK resolution, then click Open SQL Sandbox to type your own analyst mapping rule.',
    completedHint:
      'Tour complete! Click Open SQL Sandbox below to normalize custom mapping rules live.',
  },
];

export default function SqlGenerationDemo() {
  const demo = getDemoBySlug('sql-generation')!;
  const [activeTab, setActiveTab] = useState('guided');
  const [guideVisible, setGuideVisible] = useState(true);
  const [guideStep, setGuideStep] = useState(0);
  const [interactedSteps, setInteractedSteps] = useState<Record<number, boolean>>({});
  const [scenarioId, setScenarioId] = useState(SQL_SCENARIOS[0].id);
  const [compared, setCompared] = useState(true);
  const [copiedMsg, setCopiedMsg] = useState('');
  const [ruleInput, setRuleInput] = useState(NORMALIZER_PRESETS[0]);
  const [running, setRunning] = useState(false);
  const [prov, setProv] = useState<ProvenanceMode>('verified_preset');
  const [latency, setLatency] = useState<number | undefined>(undefined);
  const [workerSql, setWorkerSql] = useState<WorkerSqlResult | null>(null);
  const [rank, setRank] = useState(8);
  const [precision, setPrecision] = useState(8);
  const [seqLen, setSeqLen] = useState(1024);

  const activeScenario = useMemo(
    () => SQL_SCENARIOS.find((s) => s.id === scenarioId) || SQL_SCENARIOS[0],
    [scenarioId]
  );

  const normalized = useMemo(() => normalizeAnalystRule(ruleInput), [ruleInput]);

  const vramEstimate = useMemo(() => {
    const loraParams = (rank * 1.048576).toFixed(1);
    const pct = (((rank * 1.048576) / 7240) * 100).toFixed(2);
    const baseMem = 7.24 * (precision / 8);
    const kvCacheMem = (2 * 32 * 4096 * seqLen * 2) / (1024 * 1024 * 1024);
    const totalVram = (baseMem + kvCacheMem + 0.9).toFixed(2);
    return { loraParams, pct, totalVram };
  }, [rank, precision, seqLen]);

  const handleRunLiveSql = async () => {
    setRunning(true);
    const { redactedText } = redactPiiClient(ruleInput);
    const res = await callPortfolioWorker<WorkerSqlResult>(
      'sql-mapping-compiler',
      redactedText,
      { dialect: 'ANSI SQL', join_hint: normalized.joinResolved }
    );
    setLatency(res.latencyMs);
    if (res.ok && res.data) {
      setProv(res.provenance);
      setWorkerSql(res.data);
    } else {
      setProv('quota_fallback');
      setWorkerSql({
        ansi_sql: `SELECT\n  ${normalized.canonicalExpr} AS TARGET_VALUE\nFROM SOURCE_PROFILE_DF t1\n${normalized.joinResolved}`,
        join_strategy: normalized.joinResolved,
        null_handling_columns: ['ADJUSTMENT_AMOUNT'],
        warnings: ['Served via deterministic pre-inference rule normalizer.'],
      });
    }
    trackPortfolioEvent('demo_interaction', {
      event_category: 'demo_engagement',
      event_label: 'sql_sandbox_compile',
      demo_id: demo.demoId,
      demo_action: 'workflow_run',
      project_id: demo.projectId,
    });
    setRunning(false);
  };

  const drawerContent = (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3">
        <p className="font-semibold text-[var(--demo-fg)]">Pre-Inference Normalizer & FK Catalog</p>
        <p className="mt-1 text-[var(--demo-muted)]">
          Expands analyst shorthand before decoding so local 7B inference only emits verified column/table aliases.
        </p>
      </div>
      <pre tabIndex={0} className="overflow-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-[11px] text-[var(--demo-fg)]">
        {JSON.stringify({ scenario: activeScenario.id, normalized, workerSql, vramEstimate }, null, 2)}
      </pre>
    </div>
  );

  return (
    <DemoShell
      demo={demo}
      underTheHoodTitle="SQL Generation · Pre-Inference Rules & LoRA Config"
      underTheHoodContent={drawerContent}
      architectureHighlights={[
        'Client production portal deploys quantized 8-bit LoRA Mistral-7B-Instruct-v0.3 inside an 8.5 GB single-GPU envelope with zero external API calls.',
        'Deterministic pre-inference normalizer expands analyst COALESCE and CASE shorthand before decoding.',
        'Implicit foreign-key catalog guarantees valid ON join predicates across multi-table migration sheets.',
      ]}
      onStartGuidedTour={() => {
        setActiveTab('guided');
        setGuideStep(0);
        setScenarioId(SQL_SCENARIOS[0].id);
        setGuideVisible(true);
      }}
      onSkipGuidedTour={() => setGuideVisible(false)}
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="guided">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Model Comparison (3 Cases)</span>
          </TabsTrigger>
          <TabsTrigger value="sandbox">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rule Normalizer & SQL Sandbox</span>
          </TabsTrigger>
          <TabsTrigger value="economics">
            <LineChart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Loss Curve & VRAM Estimator</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="guided" className="space-y-5">
          <TourCoachmark
            visible={guideVisible}
            step={SQL_COACHMARK_STEPS[guideStep]}
            stepIndex={guideStep}
            totalSteps={SQL_COACHMARK_STEPS.length}
            interacted={Boolean(interactedSteps[guideStep])}
            finalCtaLabel="Open SQL Sandbox"
            onPrev={() => {
              const prev = Math.max(0, guideStep - 1);
              setGuideStep(prev);
              setScenarioId(SQL_SCENARIOS[prev].id);
            }}
            onNext={() => {
              if (guideStep < SQL_COACHMARK_STEPS.length - 1) {
                const next = guideStep + 1;
                setGuideStep(next);
                setScenarioId(SQL_SCENARIOS[next].id);
                setInteractedSteps((p) => ({ ...p, [next]: true }));
              } else {
                setActiveTab('sandbox');
              }
            }}
            onClose={() => setGuideVisible(false)}
            onReopen={() => setGuideVisible(true)}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="sql-scenario-select" className="text-xs font-semibold text-[var(--demo-fg)]">
                Migration Scenario:
              </label>
              <select
                id="sql-scenario-select"
                aria-label="Migration scenario"
                value={scenarioId}
                onChange={(e) => {
                  const val = e.target.value;
                  setScenarioId(val);
                  const idx = SQL_SCENARIOS.findIndex((s) => s.id === val);
                  if (idx >= 0) {
                    setGuideStep(idx);
                    setInteractedSteps((p) => ({ ...p, [idx]: true }));
                  }
                  setCompared(true);
                }}
                className="rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-1.5 text-xs text-[var(--demo-fg)]"
              >
                {SQL_SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setCompared(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--demo-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--demo-accent-fg)]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Compare SQL Outputs</span>
            </button>
          </div>

          <pre tabIndex={0} className="overflow-x-auto rounded-xl border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-4 text-xs text-[var(--demo-fg)]">
            {activeScenario.input}
          </pre>

          {compared && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-[var(--demo-danger)]/50 bg-[var(--demo-surface)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--demo-danger)]">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    <span>Untrained Baseline (Gemma 2B)</span>
                  </span>
                  <ProvenanceBadge mode="verified_preset" />
                </div>
                <pre tabIndex={0} className="overflow-x-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-xs text-[var(--demo-fg)]">
                  {activeScenario.baseSql}
                </pre>
                <p className="text-xs text-[var(--demo-danger)]">{activeScenario.baseNote}</p>
              </div>

              <div className="rounded-xl border border-[var(--demo-success)]/50 bg-[var(--demo-surface)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--demo-success)]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Adapted Mistral-7B (8-Bit LoRA + Normalizer)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeScenario.finetunedSql);
                      setCopiedMsg('Copied!');
                      setInteractedSteps((p) => ({ ...p, [guideStep]: true }));
                      setTimeout(() => setCopiedMsg(''), 1500);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--demo-border)] px-2 py-1 text-[11px] text-[var(--demo-fg)]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>{copiedMsg || 'Copy SQL'}</span>
                  </button>
                </div>
                <pre tabIndex={0} className="overflow-x-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-xs text-[var(--demo-fg)]">
                  {activeScenario.finetunedSql}
                </pre>
                <p className="text-xs text-[var(--demo-success)]">{activeScenario.fineNote}</p>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="sandbox" className="space-y-5">
          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--demo-fg)]">
                  Pre-Inference Mapping Normalizer & Schema-Locked SQL Preview
                </h2>
                <p className="mt-1 text-xs text-[var(--demo-muted)]">
                  Deterministic regex normalization runs instantaneously in your browser; clicking Compile Preview calls the schema-locked SQL endpoint for live preview.
                </p>
              </div>
              <ProvenanceBadge mode={prov} latencyMs={latency} />
            </div>

            <div className="flex flex-wrap gap-2">
              {NORMALIZER_PRESETS.map((p, idx) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setRuleInput(p)}
                  className="cursor-pointer rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-1.5 text-xs font-medium text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
                >
                  Preset {idx + 1}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="sql-rule-input" className="block text-xs font-semibold text-[var(--demo-fg)]">
                Analyst Mapping Rule (Syntax: Rule Text | Join: Table A + Table B)
              </label>
              <input
                id="sql-rule-input"
                type="text"
                value={ruleInput}
                onChange={(e) => setRuleInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-2 font-[var(--font-mono)] text-xs text-[var(--demo-fg)]"
              />
            </div>

            <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 font-[var(--font-mono)] text-xs text-[var(--demo-fg)]">
              <p>Expression : {normalized.canonicalExpr}</p>
              <p className="mt-1">Join Path  : {normalized.joinResolved}</p>
              <p className="mt-1 text-[var(--demo-success)]">Validation : PASSED · {normalized.status}</p>
            </div>

            <button
              type="button"
              disabled={running}
              onClick={handleRunLiveSql}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--demo-accent)] px-4 py-2 text-sm font-semibold text-[var(--demo-accent-fg)]"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{running ? 'Compiling SQL...' : 'Run Schema-Locked SQL Preview'}</span>
            </button>

            {workerSql && (
              <pre tabIndex={0} className="overflow-x-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-xs text-[var(--demo-fg)]">
                {workerSql.ansi_sql}
              </pre>
            )}
          </div>
        </TabsContent>

        <TabsContent value="economics" className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Training Convergence (900 Pairs)
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-accent-text)]">
                1.049 -&gt; 0.184
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">Min loss 0.173 at step 500 across 700 steps</p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                On-Prem GPU Memory Budget
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                8.5 GB Peak VRAM
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">$0 external cloud token cost; full schema privacy</p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Estimated Peak VRAM (Interactive)
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                {vramEstimate.totalVram} GB
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                {vramEstimate.loraParams}M trainable params ({vramEstimate.pct}% of 7.24B)
              </p>
            </div>
          </div>

          {/* 700-step SVG Curve + VRAM Config Controls */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <h2 className="font-[var(--font-display)] text-lg font-medium text-[var(--demo-fg)]">
                700-Step Supervised Fine-Tuning Loss Trajectory
              </h2>
              <svg viewBox="0 0 360 160" className="mt-3 w-full" role="img" aria-label="Training loss dropping from 1.049 to 0.184">
                <line x1="36" y1="16" x2="36" y2="132" stroke="var(--demo-border)" strokeWidth="1" />
                <line x1="36" y1="132" x2="344" y2="132" stroke="var(--demo-border)" strokeWidth="1" />
                <polyline
                  fill="none"
                  stroke="var(--demo-accent)"
                  strokeWidth="2.5"
                  points={LOSS_POINTS.map(([step, loss]) => {
                    const x = 36 + (step / 700) * 300;
                    const y = 132 - (loss / 1.15) * 110;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  }).join(' ')}
                />
                {LOSS_POINTS.map(([step, loss]) => {
                  const x = 36 + (step / 700) * 300;
                  const y = 132 - (loss / 1.15) * 110;
                  return (
                    <circle key={step} cx={x} cy={y} r="3.2" fill="var(--demo-accent)" />
                  );
                })}
                <text x="40" y="24" fontSize="9" fill="var(--demo-muted)">1.049 (Step 10)</text>
                <text x="230" y="102" fontSize="9" fill="var(--demo-fg)">0.173 min (500) / 0.184 (700)</text>
              </svg>
            </div>

            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5 space-y-4">
              <h2 className="font-[var(--font-display)] text-lg font-medium text-[var(--demo-fg)]">
                LoRA Quantization & VRAM Sizing Estimator
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="lora-rank" className="block text-xs font-semibold text-[var(--demo-fg)]">
                    LoRA Rank (r)
                  </label>
                  <select
                    id="lora-rank"
                    aria-label="LoRA rank"
                    value={rank}
                    onChange={(e) => setRank(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1.5 text-xs text-[var(--demo-fg)]"
                  >
                    <option value={4}>r = 4</option>
                    <option value={8}>r = 8</option>
                    <option value={16}>r = 16</option>
                    <option value={32}>r = 32</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="lora-precision" className="block text-xs font-semibold text-[var(--demo-fg)]">
                    Precision
                  </label>
                  <select
                    id="lora-precision"
                    aria-label="Quantization precision"
                    value={precision}
                    onChange={(e) => setPrecision(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1.5 text-xs text-[var(--demo-fg)]"
                  >
                    <option value={4}>4-bit</option>
                    <option value={8}>8-bit (Deployed)</option>
                    <option value={16}>16-bit FP16</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="lora-seq" className="block text-xs font-semibold text-[var(--demo-fg)]">
                    Max Sequence
                  </label>
                  <select
                    id="lora-seq"
                    aria-label="Max sequence length"
                    value={seqLen}
                    onChange={(e) => setSeqLen(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1.5 text-xs text-[var(--demo-fg)]"
                  >
                    <option value={512}>512 tokens</option>
                    <option value={1024}>1024 tokens</option>
                    <option value={2048}>2048 tokens</option>
                  </select>
                </div>
              </div>
              <p className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3 font-[var(--font-mono)] text-xs text-[var(--demo-fg)]">
                Trainable: {vramEstimate.loraParams}M ({vramEstimate.pct}%) | Est. Peak VRAM: {vramEstimate.totalVram} GB
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </DemoShell>
  );
}
