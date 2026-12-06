import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FlaskConical,
  Gauge,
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

type M365Tab = 'rescue' | 'sharepoint' | 'dataverse' | 'economics';

const SP_LISTS: Record<string, Array<[string, string, string, string]>> = {
  'Requests (~20 cols)': [
    ['ID / Title', 'Counter / Text', 'Primary key (auto-indexed)', 'Item-level: Requester + Manager + HR'],
    ['Employee', 'Lookup -> Employees', 'INDEXED (>5k delegation-safe)', 'Scoped to authenticated UPN'],
    ['Status / RequestType', 'Choice', 'Status INDEXED', 'Validates transitions pre-submit'],
    ['Amount / Dates', 'Currency / DateTime', 'Created INDEXED (range)', 'Duplicate + date-range guard'],
  ],
  Employees: [
    ['UPN / DisplayName', 'Text / Person', 'Indexed UPN lookup', 'Entra Security Group: Employee'],
    ['LineManager', 'Person / Lookup', 'Resolves Teams approver', 'Entra Group: Manager'],
  ],
  Departments: [
    ['DeptCode / Title', 'Text', 'Small ref (<100 rows)', 'Cached once via ClearCollect'],
    ['EscalationApprover', 'Person', '48h reminder escalation', 'Maintained by HR Admins'],
  ],
  'Request Types': [
    ['TypeCode / Category', 'Choice / Text', 'Dynamic Canvas validation', 'Leave vs. Expense branching'],
    ['RequiresReceipt', 'Boolean', 'Blocks missing PDFs', 'HR Admin config'],
  ],
  'Audit/Log': [
    ['RequestID', 'Number / Lookup', 'Power BI Teams dataset', 'Append-only Service Account flow'],
    ['Actor / Decision', 'Text / Choice', 'Measures days -> ~1 day', 'Immutable governance log'],
  ],
};

const FLOW_LOGS: Record<'normal' | 'escalation' | 'error', string[]> = {
  normal: [
    '[1. Canvas Pre-Submit Guard] Verified receipt PDF, valid dates, and 0 duplicate UPN entries.',
    '[2. Service Account Connection Ref] Triggered cleanly under svc-powerplatform (turnover-proof).',
    '[3. SharePoint Item-Level Security] Restricted read access strictly to Requester, Manager, and HR.',
    '[4. Teams Adaptive Card] Manager approved inline in 18h (turnaround cut from days to ~1 day).',
    '[5. Audit & BI Refresh] Sealed row in Audit/Log and refreshed embedded Power BI Teams tab.',
  ],
  escalation: [
    '[1. Submit & Dispatch] Set Status=Pending; sent Teams Adaptive Card + Outlook email to Line Manager.',
    '[2. 48h Reminder Timer] Manager had not acted after 48 hours -> automated Teams reminder dispatched.',
    '[3. Escalation Routing] Escalated to Departments.EscalationApprover and logged escalation timestamp.',
  ],
  error: [
    '[1. Try Scope] Executed OData Get items (Status eq \'Pending\') with concurrency control.',
    '[2. Fault Injected] Throttling (HTTP 429) detected inside Try Scope.',
    '[3. Catch Scope] Captured exact workflow().run URL + JSON payload -> Admin alert email sent immediately.',
  ],
};

interface PolicyBotResult {
  answered: boolean;
  reply: string;
  citations: Array<{ doc_id: string; section: string; exact_quote: string }>;
  escalate_ticket: boolean;
  ticket_category: string;
}

const PRESET_BOT_QUESTIONS = [
  'How do I submit travel expenses and see approval status?',
  'Who assigns Day-1 laptop setup for new hires?',
  'Can I carry over 18 leave days under the merged entity annex?',
];

const M365_COACHMARK_STEPS: CoachmarkStep[] = [
  {
    badge: 'Pillar 1 of 3 | Canvas App Rescue',
    title: 'Toggle Before vs. After Refactor (~9.0s -> ~3.0s)',
    instruction:
      'Click "Before Rescue (Legacy ~9.0s)" then "After Refactor (~3.0s)" below to compare N+1 LookUp bottlenecks against Concurrent() caching.',
    completedHint:
      'Verified: 0 delegation warnings past 500 rows and ~67% faster startup load.',
  },
  {
    badge: 'Pillar 2 of 3 | SharePoint & Try/Catch',
    title: 'Inspect the 5-list schema & inject an HTTP 429 flow fault',
    instruction:
      'Click through the 5 SharePoint lists and click "HTTP 429 + Try/Catch" to see structured Power Automate failure routing.',
    completedHint:
      'Verified: throttling faults route into Catch scope admin alerts instead of silent approval drops.',
  },
  {
    badge: 'Pillar 3 of 3 | Dataverse & Policy Bot',
    title: 'Ask the grounded Teams Policy Bot an uncovered edge-case question',
    instruction:
      'Click the merged-entity 18-day carryover preset (or type a custom question) to verify safe ticket escalation (#SD-4819).',
    completedHint:
      'Tour complete! Grounded SOP answers cite exact SharePoint sections while uncovered policies escalate cleanly.',
  },
];

export default function M365PowerPlatformDemo() {
  const demo = getDemoBySlug('m365-power-platform')!;
  const [activeTab, setActiveTab] = useState<M365Tab>('rescue');
  const [guideVisible, setGuideVisible] = useState(true);
  const [guideStep, setGuideStep] = useState(0);
  const [interactedSteps, setInteractedSteps] = useState<Record<number, boolean>>({});
  const [rescueMode, setRescueMode] = useState<'before' | 'after'>('after');
  const [activeSpList, setActiveSpList] = useState('Requests (~20 cols)');
  const [flowMode, setFlowMode] = useState<'normal' | 'escalation' | 'error'>('normal');
  const [question, setQuestion] = useState(PRESET_BOT_QUESTIONS[0]);
  const [botRunning, setBotRunning] = useState(false);
  const [botProv, setBotProv] = useState<ProvenanceMode>('verified_preset');
  const [botLatency, setBotLatency] = useState<number | undefined>(undefined);
  const [botOut, setBotOut] = useState<PolicyBotResult>({
    answered: true,
    reply:
      'Open the Leave & Expense Portal tab in Microsoft Teams, attach your receipt PDF, and submit. Your line manager receives a Teams Adaptive Card with an automated 48h escalation reminder.',
    citations: [
      {
        doc_id: 'sp_leave_policy',
        section: '/Policies/Expense_and_Leave_Guide_v4.pdf',
        exact_quote:
          'Travel expenses require a PDF receipt submitted inside the Leave & Expense Portal Teams tab; line managers receive a Teams Adaptive Card with a 48h escalation reminder.',
      },
    ],
    escalate_ticket: false,
    ticket_category: 'none',
  });

  useEffect(() => {
    const syncHash = () => {
      const h = (window.location.hash || '').replace('#', '').trim();
      if (h === 'rescue' || h === 'sharepoint' || h === 'dataverse' || h === 'economics') {
        setActiveTab(h);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const handleTabChange = (val: string) => {
    const next = val as M365Tab;
    setActiveTab(next);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', `#${next}`);
    }
  };

  const askBot = async (qText: string) => {
    setQuestion(qText);
    setBotRunning(true);
    const { redactedText } = redactPiiClient(qText);
    const res = await callPortfolioWorker<PolicyBotResult>('m365-policy-copilot', redactedText, {
      channel: 'ms_teams',
    });
    setBotLatency(res.latencyMs);

    if (res.ok && res.data) {
      setBotProv(res.provenance);
      setBotOut(res.data);
    } else {
      setBotProv('quota_fallback');
      const isCarryoverException = /18\s*days|merged entity|annex/i.test(qText);
      if (isCarryoverException) {
        setBotOut({
          answered: false,
          reply:
            'Approved SharePoint SOPs cap standard carryover at 5 working days and do not cover merged-entity carryover exceptions. Logged Ticket #SD-4819 via Power Automate with full transcript.',
          citations: [],
          escalate_ticket: true,
          ticket_category: 'hr_policy',
        });
      } else if (/laptop|onboarding|day-1/i.test(qText)) {
        setBotOut({
          answered: true,
          reply:
            'Opening an Onboarding Case in Dataverse triggers Power Automate to assign Task Templates across HR, IT, and hiring managers with Teams notifications for Day-1 hardware setup.',
          citations: [
            {
              doc_id: 'sp_onboarding_it',
              section: '/IT/Onboarding_SOP.docx',
              exact_quote:
                'Opening an Onboarding Case in Dataverse expands Task Templates via Power Automate into role-assigned HR, IT, and hiring manager tasks.',
            },
          ],
          escalate_ticket: false,
          ticket_category: 'none',
        });
      } else {
        setBotOut({
          answered: true,
          reply:
            'Attach your receipt PDF inside the Leave & Expense Portal Teams tab; line managers approve via Teams Adaptive Cards with 48h reminders.',
          citations: [
            {
              doc_id: 'sp_leave_policy',
              section: '/Policies/Expense_and_Leave_Guide_v4.pdf',
              exact_quote:
                'Travel expenses require a PDF receipt submitted inside the Leave & Expense Portal Teams tab; line managers receive a Teams Adaptive Card with a 48h escalation reminder.',
            },
          ],
          escalate_ticket: false,
          ticket_category: 'none',
        });
      }
    }

    trackPortfolioEvent('demo_interaction', {
      event_category: 'demo_engagement',
      event_label: 'm365_copilot_query',
      demo_id: demo.demoId,
      demo_action: 'workflow_run',
      project_id: demo.projectId,
    });
    setBotRunning(false);
  };

  const rescueCode =
    rescueMode === 'before'
      ? `// BEFORE (Slow & Non-Delegable -> 500-row cap)
SortByColumns(
  Search(
    AddColumns(InventoryRequests,
      "Dept", LookUp(Departments, ID = DeptId).Title // N+1 per row
    ), txtSearch.Text, "Title"
  ), "Created", SortOrder.Descending
)`
      : `// AFTER (~9s -> ~3s, 0 Delegation Warnings)
Concurrent(
  ClearCollect(colDepts, ShowColumns(Departments, "ID", "Title")),
  ClearCollect(colEmployees, ShowColumns(Employees, "ID", "DisplayName"))
);
With({ wFiltered: Filter(InventoryRequests, Status.Value = ddStatus.Selected.Value && Created >= dpFrom.SelectedDate) },
  Search(wFiltered, txtSearch.Text, "Title")
)`;

  const drawerContent = (
    <div className="space-y-4">
      <pre tabIndex={0} className="overflow-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-[11px] text-[var(--demo-fg)]">
        {JSON.stringify({ activeTab, rescueMode, activeSpList, flowMode, botOut }, null, 2)}
      </pre>
    </div>
  );

  return (
    <DemoShell
      demo={demo}
      underTheHoodTitle="M365 & Power Platform · Power Fx, Schemas & Flows"
      underTheHoodContent={drawerContent}
      architectureHighlights={[
        'Refactored Power Fx Filter() + ClearCollect() eliminated N+1 queries and silent 500-row truncation (~9s -> ~3s).',
        'SharePoint columns indexed up front stay delegable past the 5,000-item threshold with Entra ID & Try/Catch governance.',
        'Copilot Studio answers strictly from approved SharePoint SOPs and opens #SD-4819 tickets for uncovered edge cases.',
      ]}
      onStartGuidedTour={() => {
        setActiveTab('rescue');
        setGuideStep(0);
        setGuideVisible(true);
      }}
      onSkipGuidedTour={() => setGuideVisible(false)}
    >
      <div className="mb-5">
        <TourCoachmark
          visible={guideVisible}
          step={M365_COACHMARK_STEPS[guideStep]}
          stepIndex={guideStep}
          totalSteps={M365_COACHMARK_STEPS.length}
          interacted={Boolean(interactedSteps[guideStep])}
          finalCtaLabel="View ALM & Impact"
          onPrev={() => {
            const prev = Math.max(0, guideStep - 1);
            setGuideStep(prev);
            setActiveTab((['rescue', 'sharepoint', 'dataverse'] as const)[prev]);
          }}
          onNext={() => {
            if (guideStep < M365_COACHMARK_STEPS.length - 1) {
              const next = guideStep + 1;
              setGuideStep(next);
              setActiveTab((['rescue', 'sharepoint', 'dataverse'] as const)[next]);
            } else {
              setActiveTab('economics');
            }
          }}
          onClose={() => setGuideVisible(false)}
          onReopen={() => setGuideVisible(true)}
        />
      </div>
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="rescue">
            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            <span>1. App Speed Rescue (~9s -&gt; ~3s)</span>
          </TabsTrigger>
          <TabsTrigger value="sharepoint">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>2. SharePoint & Try/Catch Flows</span>
          </TabsTrigger>
          <TabsTrigger value="dataverse">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>3. Dataverse & Live Teams Bot</span>
          </TabsTrigger>
          <TabsTrigger value="economics">
            <LineChart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ALM & Impact</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rescue" className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRescueMode('before');
                setInteractedSteps((p) => ({ ...p, 0: true }));
              }}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold ${
                rescueMode === 'before'
                  ? 'border-[var(--demo-danger)] bg-[var(--demo-danger-soft)] text-[var(--demo-danger)]'
                  : 'border-[var(--demo-border)] bg-[var(--demo-surface)] text-[var(--demo-fg)]'
              }`}
            >
              Before Rescue (Legacy ~9.0s)
            </button>
            <button
              type="button"
              onClick={() => setRescueMode('after')}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold ${
                rescueMode === 'after'
                  ? 'border-[var(--demo-accent)] bg-[var(--demo-accent)] text-[var(--demo-accent-fg)]'
                  : 'border-[var(--demo-border)] bg-[var(--demo-surface)] text-[var(--demo-fg)]'
              }`}
            >
              After Refactor (~3.0s · Delivered)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
              <p className="text-xs text-[var(--demo-muted)]">Initial Screen Load</p>
              <p className="mt-1 font-[var(--font-display)] text-2xl font-medium text-[var(--demo-accent-text)]">
                {rescueMode === 'before' ? '~9.0 seconds' : '~3.0 seconds (~67% faster)'}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
              <p className="text-xs text-[var(--demo-muted)]">Delegation Warnings</p>
              <p className="mt-1 font-[var(--font-display)] text-2xl font-medium text-[var(--demo-fg)]">
                {rescueMode === 'before' ? '2 Caps (500 rows)' : '0 Warnings'}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
              <p className="text-xs text-[var(--demo-muted)]">Gallery Lookup Pattern</p>
              <p className="mt-1 font-[var(--font-display)] text-2xl font-medium text-[var(--demo-fg)]">
                {rescueMode === 'before' ? 'N+1 Per Row' : '1x ClearCollect Cache'}
              </p>
            </div>
          </div>

          <pre tabIndex={0} className="overflow-x-auto rounded-xl border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-4 text-xs text-[var(--demo-fg)]">
            {rescueCode}
          </pre>
        </TabsContent>

        <TabsContent value="sharepoint" className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {Object.keys(SP_LISTS).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setActiveSpList(name)}
                className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold ${
                  activeSpList === name
                    ? 'border-[var(--demo-accent)] bg-[var(--demo-accent)] text-[var(--demo-accent-fg)]'
                    : 'border-[var(--demo-border)] bg-[var(--demo-surface)] text-[var(--demo-fg)]'
                }`}
              >
                {name}
              </button>
            ))}
          </div>

          <div tabIndex={0} role="region" aria-label="Scrollable SharePoint schema table" className="overflow-x-auto rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--demo-border)] text-[var(--demo-muted)]">
                <tr>
                  <th className="py-2 pr-3">Column</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">5k Indexing</th>
                  <th className="py-2 pr-3">Governance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--demo-border)]">
                {SP_LISTS[activeSpList].map((row) => (
                  <tr key={row[0]}>
                    <td className="py-2 pr-3 font-semibold text-[var(--demo-fg)]">{row[0]}</td>
                    <td className="py-2 pr-3 text-[var(--demo-muted)]">{row[1]}</td>
                    <td className="py-2 pr-3 font-[var(--font-mono)] text-[var(--demo-accent-text)]">{row[2]}</td>
                    <td className="py-2 pr-3 text-[var(--demo-muted)]">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[var(--demo-fg)]">Power Automate Flow Simulator:</p>
              {(['normal', 'escalation', 'error'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setFlowMode(m);
                    setInteractedSteps((p) => ({ ...p, 1: true }));
                  }}
                  className={`cursor-pointer rounded border px-2.5 py-1 text-xs font-semibold ${
                    flowMode === m
                      ? 'border-[var(--demo-accent)] bg-[var(--demo-accent)] text-[var(--demo-accent-fg)]'
                      : 'border-[var(--demo-border)] bg-[var(--demo-surface-alt)] text-[var(--demo-fg)]'
                  }`}
                >
                  {m === 'normal' ? 'Standard Approval (~1 day)' : m === 'escalation' ? '48h Escalation' : 'HTTP 429 + Try/Catch'}
                </button>
              ))}
            </div>
            <div className="space-y-1.5 rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 font-[var(--font-mono)] text-xs text-[var(--demo-fg)]">
              {FLOW_LOGS[flowMode].map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="dataverse" className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Table 01 · Employee', '1:N to Case · Entra UPN'],
              ['Table 02 · Onboarding Case', 'Business Rules + Auto-Close'],
              ['Table 03 · Task', 'HR/IT Assignments + Overdue Digest'],
              ['Table 04 · Task Template', '1:N SLAOffsets -> Seeded on Start'],
            ].map(([title, sub]) => (
              <div key={title} className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
                <p className="text-xs font-semibold text-[var(--demo-accent-text)]">{title}</p>
                <p className="mt-1 text-xs text-[var(--demo-muted)]">{sub}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--demo-fg)]">
                Live Grounded Teams Policy Agent (SharePoint SOPs + Service Desk Fallback)
              </h2>
              <ProvenanceBadge mode={botProv} latencyMs={botLatency} />
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESET_BOT_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => askBot(q)}
                  className="cursor-pointer rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-1.5 text-left text-xs text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                aria-label="Ask Teams HR or IT policy question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className="min-w-[240px] flex-1 rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-2 text-sm text-[var(--demo-fg)]"
              />
              <button
                type="button"
                disabled={botRunning}
                onClick={() => askBot(question)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--demo-accent)] px-4 py-2 text-sm font-semibold text-[var(--demo-accent-fg)]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{botRunning ? 'Querying...' : 'Ask Grounded Bot'}</span>
              </button>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-4 text-sm">
              <div className="flex items-center gap-2">
                {botOut.escalate_ticket ? (
                  <ShieldAlert className="h-4 w-4 text-[var(--demo-warning)]" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-[var(--demo-success)]" aria-hidden="true" />
                )}
                <span className="font-semibold text-[var(--demo-fg)]">
                  {botOut.escalate_ticket ? 'Guardrail Escalation -> Ticket Logged' : 'Grounded SharePoint Citation'}
                </span>
              </div>
              <p className="text-[var(--demo-fg)]">{botOut.reply}</p>
              {botOut.citations.length > 0 && (
                <p className="font-[var(--font-mono)] text-xs text-[var(--demo-success)]">
                  Source: {botOut.citations.map((c) => `${c.section} (${c.doc_id})`).join(', ')}
                </p>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="economics">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Active User Coverage
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-accent-text)]">
                ~400 Staff
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">Turnaround reduced from days to ~1 day</p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Canvas App Rescue
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                ~67% Faster
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">~9s to ~3s screen load with 0 delegation errors</p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Release Governance
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                Dev -&gt; Test -&gt; Prod
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">Managed Solutions, Service Accounts & Business Unit RBAC</p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </DemoShell>
  );
}
