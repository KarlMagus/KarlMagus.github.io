import { HomePage } from '@/components/HomePage';
import { ProjectDetailPage } from '@/components/ProjectDetailPage';
import { getProjectById } from '@/data/projects';

export interface AppProps {
  projectId?: string;
}

export function App({ projectId }: AppProps) {
  if (projectId) {
    const project = getProjectById(projectId);
    if (project) {
      return <ProjectDetailPage project={project} />;
    }
  }
  return <HomePage />;
}
