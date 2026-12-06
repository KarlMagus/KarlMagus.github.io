import { HomePage } from '@/components/HomePage';
import { ProjectDetailPage } from '@/components/ProjectDetailPage';
import { DemoPageHost } from '@/components/DemoPageHost';
import { getProjectById } from '@/data/projects';
import { getDemoBySlug, type DemoSlug } from '@/data/demos';

export interface AppProps {
  projectId?: string;
  demoSlug?: string;
}

export function App({ projectId, demoSlug }: AppProps) {
  if (demoSlug) {
    const demo = getDemoBySlug(demoSlug);
    if (demo) {
      return <DemoPageHost demoSlug={demo.slug as DemoSlug} />;
    }
  }
  if (projectId) {
    const project = getProjectById(projectId);
    if (project) {
      return <ProjectDetailPage project={project} />;
    }
  }
  return <HomePage />;
}
