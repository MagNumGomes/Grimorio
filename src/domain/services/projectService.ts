import type { Project, Task, TaskCategory } from '../entities/task';
import { VALID_CATEGORIES } from './taskValidation';

export interface ProjectProgressSummary {
  projectId: string;
  projectName: string;
  totalTasks: number;
  completedTasks: number;
  progressPercent: number;
}

export interface CategoryProgressSummary {
  category: TaskCategory;
  totalTasks: number;
  completedTasks: number;
  progressPercent: number;
}

export function calculateProjectProgress(project: Project, tasks: Task[]): ProjectProgressSummary {
  const projectTasks = tasks.filter((task) => (task.projectId === project.id || task.projectIds?.includes(project.id)) && !task.archived);
  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter((task) => task.status === 'done').length;
  const progressPercent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    projectId: project.id,
    projectName: project.name,
    totalTasks,
    completedTasks,
    progressPercent,
  };
}

export function getAllProjectsProgress(projects: Project[], tasks: Task[]): ProjectProgressSummary[] {
  return projects.map((project) => calculateProjectProgress(project, tasks));
}

export function getAllCategoriesProgress(tasks: Task[]): CategoryProgressSummary[] {
  const activeTasks = tasks.filter((task) => !task.archived && !task.skipped);
  return VALID_CATEGORIES.map((category) => {
    const categoryTasks = activeTasks.filter((task) => task.category === category);
    const totalTasks = categoryTasks.length;
    const completedTasks = categoryTasks.filter((task) => task.status === 'done').length;
    const progressPercent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
    return {
      category,
      totalTasks,
      completedTasks,
      progressPercent,
    };
  });
}
