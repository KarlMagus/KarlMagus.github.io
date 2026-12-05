import { renderToString } from 'react-dom/server';
import { App } from '@/App';
import { PORTFOLIO_PROJECTS } from '@/data/projects';

export { PORTFOLIO_PROJECTS };

export function renderRoute(projectId?: string): string {
  return renderToString(<App projectId={projectId} />);
}

