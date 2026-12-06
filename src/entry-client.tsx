import { hydrateRoot } from 'react-dom/client';
import { App } from '@/App';
import '@/index.css';

const projectId =
  typeof document !== 'undefined' ? document.body?.dataset?.projectId || undefined : undefined;
const demoSlug =
  typeof document !== 'undefined' ? document.body?.dataset?.demoSlug || undefined : undefined;

const container = document.getElementById('root');
if (container) {
  hydrateRoot(container, <App projectId={projectId} demoSlug={demoSlug} />);
}
