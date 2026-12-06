import { renderToString } from 'react-dom/server';
import { App } from '@/App';
import { PORTFOLIO_PROJECTS } from '@/data/projects';
import { DEMO_CATALOG } from '@/data/demos';

export { PORTFOLIO_PROJECTS, DEMO_CATALOG };

export function renderRoute(projectId?: string, demoSlug?: string): string {
  return renderToString(<App projectId={projectId} demoSlug={demoSlug} />);
}
