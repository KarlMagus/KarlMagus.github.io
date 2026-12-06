import * as React from 'react';
import type { DemoSlug } from '@/data/demos';
import { getDemoBySlug } from '@/data/demos';
import { DemoShell } from '@/components/DemoShell';

const SupportCopilotDemo = React.lazy(() => import('@/demos/support-copilot/SupportCopilotDemo'));
const PropertyStatutoryDemo = React.lazy(() => import('@/demos/property-statutory-gate/PropertyStatutoryDemo'));
const DealflowCrmDemo = React.lazy(() => import('@/demos/dealflow-crm-sync/DealflowCrmDemo'));
const ClinicalIntakeDemo = React.lazy(() => import('@/demos/clinical-intake-clearance/ClinicalIntakeDemo'));
const SqlGenerationDemo = React.lazy(() => import('@/demos/sql-generation/SqlGenerationDemo'));
const SparkEtlDemo = React.lazy(() => import('@/demos/spark-etl-compiler/SparkEtlDemo'));
const ClassroomAnalyticsDemo = React.lazy(() => import('@/demos/classroom-analytics/ClassroomAnalyticsDemo'));
const M365PowerPlatformDemo = React.lazy(() => import('@/demos/m365-power-platform/M365PowerPlatformDemo'));

function DemoLoadingFallback({ demoSlug }: { demoSlug: DemoSlug }) {
  const demo = getDemoBySlug(demoSlug);
  if (!demo) return null;
  return (
    <DemoShell demo={demo}>
      <div className="space-y-4 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-6 text-sm text-[var(--demo-muted)]">
        <p className="text-sm leading-relaxed text-[var(--demo-fg)]">{demo.welcomeSummary}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {demo.welcomePillars.map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3.5"
            >
              <p className="text-xs font-semibold text-[var(--demo-fg)]">{pillar.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--demo-muted)]">{pillar.detail}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-[var(--demo-muted)]">
          Loading interactive workbench modules for <strong className="text-[var(--demo-fg)]">{demo.title}</strong>...
        </p>
      </div>
    </DemoShell>
  );
}

export function DemoPageHost({ demoSlug }: { demoSlug: DemoSlug }) {
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return <DemoLoadingFallback demoSlug={demoSlug} />;
  }

  return (
    <React.Suspense fallback={<DemoLoadingFallback demoSlug={demoSlug} />}>
      {demoSlug === 'support-copilot' && <SupportCopilotDemo />}
      {demoSlug === 'property-statutory-gate' && <PropertyStatutoryDemo />}
      {demoSlug === 'dealflow-crm-sync' && <DealflowCrmDemo />}
      {demoSlug === 'clinical-intake-clearance' && <ClinicalIntakeDemo />}
      {demoSlug === 'sql-generation' && <SqlGenerationDemo />}
      {demoSlug === 'spark-etl-compiler' && <SparkEtlDemo />}
      {demoSlug === 'classroom-analytics' && <ClassroomAnalyticsDemo />}
      {demoSlug === 'm365-power-platform' && <M365PowerPlatformDemo />}
    </React.Suspense>
  );
}
