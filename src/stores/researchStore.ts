import { create } from 'zustand';
import { dbService } from '@/lib/dbService';

export type ResearchProjectStatus =
  | 'ideation'
  | 'literature'
  | 'designing'
  | 'experimenting'
  | 'writing'
  | 'submitted'
  | 'archived';

export type PaperProgressStatus = 'draft' | 'submitted_to_supervisor' | 'feedback_received' | 'completed' | 'discarded';
export type ExperimentStatus = 'planned' | 'running' | 'reviewing' | 'succeeded' | 'failed' | 'archived';
export type WeeklyReportStatus = 'draft' | 'sent' | 'reviewed' | 'archived';
export type ProjectIssueStatus = 'todo' | 'doing' | 'resolved' | 'paused' | 'discarded';

export const projectStatusLabels: Record<ResearchProjectStatus, string> = {
  ideation: '构思中',
  literature: '文献调研',
  designing: '方案设计',
  experimenting: '实验验证',
  writing: '论文写作',
  submitted: '投稿中',
  archived: '已归档',
};

export const paperProgressTypeLabels = [
  '开题报告',
  '论文初稿',
  '修改稿',
  '终稿',
  '投稿稿',
  '返修稿',
  '答辩 PPT',
  '组会 PPT',
  '其他',
];

export const paperProgressStatusLabels: Record<PaperProgressStatus, string> = {
  draft: '草稿中',
  submitted_to_supervisor: '已提交导师',
  feedback_received: '已反馈',
  completed: '已完成',
  discarded: '废弃',
};

export const experimentStatusLabels: Record<ExperimentStatus, string> = {
  planned: '计划中',
  running: '进行中',
  reviewing: '待复核',
  succeeded: '成功',
  failed: '失败',
  archived: '归档',
};

export const weeklyReportStatusLabels: Record<WeeklyReportStatus, string> = {
  draft: '草稿',
  sent: '已提交',
  reviewed: '已反馈',
  archived: '归档',
};

export const issueStatusLabels: Record<ProjectIssueStatus, string> = {
  todo: '待处理',
  doing: '处理中',
  resolved: '已解决',
  paused: '暂缓',
  discarded: '废弃',
};

export interface ResearchProject {
  id: string;
  title: string;
  direction: string;
  background: string;
  objective: string;
  researchQuestion: string;
  technicalRoute: string;
  questionItems: string[];
  routeItems: string[];
  innovationPoints: string[];
  referenceTexts: string[];
  progress: number;
  status: ResearchProjectStatus;
  currentStageNote: string;
  supervisorFeedback: string;
  startDate: string;
  expectedEndDate: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface PaperProgressItem {
  id: string;
  projectId: string;
  type: string;
  customType: string;
  title: string;
  date: string;
  versionName: string;
  description: string;
  status: PaperProgressStatus;
  fileIds: string[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ResearchExperiment {
  id: string;
  projectId: string;
  title: string;
  purpose: string;
  environment: string;
  datasetId: string;
  codeRepo: string;
  parameters: string;
  resultSummary: string;
  resultFiles: string;
  status: ExperimentStatus;
  authorizationStatus: string;
  experimentBoundary: string;
  fileIds: string[];
  startTime: string;
  endTime: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface WeeklyReport {
  id: string;
  title: string;
  weekStart: string;
  weekEnd: string;
  description: string;
  completedWork: string;
  papersRead: string;
  experimentProgress: string;
  problems: string;
  nextPlan: string;
  supervisorFeedback: string;
  relatedProjectId: string;
  contentPath: string;
  fileIds: string[];
  status: WeeklyReportStatus;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ProjectIssue {
  id: string;
  projectId: string;
  title: string;
  description: string;
  source: string;
  status: ProjectIssueStatus;
  resolution: string;
  fileIds: string[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

function parseList(value: string | string[] | null | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    // Older hand-edited values may be newline or comma separated.
  }
  return value
    .split(/\r?\n|[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function stringifyList(value: string[]): string {
  return JSON.stringify(value);
}

function normalizeProjectStatus(status: string | null | undefined): ResearchProjectStatus {
  if (status && status in projectStatusLabels) return status as ResearchProjectStatus;

  const legacyStatusMap: Record<string, ResearchProjectStatus> = {
    exploring: 'ideation',
    reading: 'literature',
    defining: 'designing',
  };

  return status ? legacyStatusMap[status] || 'ideation' : 'ideation';
}

function hydrateProject(row: any): ResearchProject {
  return {
    ...row,
    questionItems: parseList(row.questionItems || row.researchQuestion),
    routeItems: parseList(row.routeItems || row.technicalRoute),
    innovationPoints: parseList(row.innovationPoints),
    referenceTexts: parseList(row.referenceTexts),
    progress: Number(row.progress || 0),
    status: normalizeProjectStatus(row.status),
    currentStageNote: row.currentStageNote || '',
    supervisorFeedback: row.supervisorFeedback || '',
    startDate: row.startDate || '',
    expectedEndDate: row.expectedEndDate || '',
    version: row.version || 1,
  };
}

function hydratePaperProgress(row: any): PaperProgressItem {
  return {
    ...row,
    projectId: row.projectId || '',
    type: row.type || '论文初稿',
    customType: row.customType || '',
    date: row.date || '',
    versionName: row.versionName || '',
    description: row.description || '',
    status: row.status || 'draft',
    fileIds: parseList(row.fileIds),
    version: row.version || 1,
  };
}

function hydrateExperiment(row: any): ResearchExperiment {
  return {
    ...row,
    projectId: row.projectId || '',
    purpose: row.purpose || '',
    environment: row.environment || '',
    datasetId: row.datasetId || '',
    codeRepo: row.codeRepo || '',
    parameters: row.parameters || '',
    resultSummary: row.resultSummary || '',
    resultFiles: row.resultFiles || '',
    status: row.status || 'planned',
    authorizationStatus: row.authorizationStatus || 'not_confirmed',
    experimentBoundary: row.experimentBoundary || '',
    fileIds: parseList(row.fileIds || row.resultFiles),
    startTime: row.startTime || '',
    endTime: row.endTime || '',
    version: row.version || 1,
  };
}

function hydrateWeeklyReport(row: any): WeeklyReport {
  return {
    ...row,
    title: row.title || '未命名周报',
    weekStart: row.weekStart || '',
    weekEnd: row.weekEnd || '',
    description: row.description || '',
    completedWork: row.completedWork || '',
    papersRead: row.papersRead || '',
    experimentProgress: row.experimentProgress || '',
    problems: row.problems || '',
    nextPlan: row.nextPlan || '',
    supervisorFeedback: row.supervisorFeedback || '',
    relatedProjectId: row.relatedProjectId || '',
    contentPath: row.contentPath || '',
    fileIds: parseList(row.fileIds),
    status: row.status || 'draft',
    version: row.version || 1,
  };
}

function hydrateIssue(row: any): ProjectIssue {
  return {
    ...row,
    projectId: row.projectId || '',
    description: row.description || '',
    source: row.source || '',
    status: row.status || 'todo',
    resolution: row.resolution || '',
    fileIds: parseList(row.fileIds),
    version: row.version || 1,
  };
}

function serializeProject(project: ResearchProject | Partial<ResearchProject>) {
  const data: any = { ...project };
  if (project.questionItems) data.questionItems = stringifyList(project.questionItems);
  if (project.routeItems) data.routeItems = stringifyList(project.routeItems);
  if (project.innovationPoints) data.innovationPoints = stringifyList(project.innovationPoints);
  if (project.referenceTexts) data.referenceTexts = stringifyList(project.referenceTexts);
  return data;
}

function serializeFileRecord<T extends { fileIds?: string[] }>(record: T | Partial<T>) {
  const data: any = { ...record };
  if (record.fileIds) data.fileIds = stringifyList(record.fileIds);
  return data;
}

interface ResearchState {
  projects: ResearchProject[];
  paperProgressItems: PaperProgressItem[];
  experiments: ResearchExperiment[];
  weeklyReports: WeeklyReport[];
  issues: ProjectIssue[];
  loading: boolean;
  fetchResearchData: () => Promise<void>;
  addProject: (project: Omit<ResearchProject, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<ResearchProject | null>;
  updateProject: (id: string, updates: Partial<ResearchProject>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  addPaperProgress: (item: Omit<PaperProgressItem, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<PaperProgressItem | null>;
  updatePaperProgress: (id: string, updates: Partial<PaperProgressItem>) => Promise<void>;
  deletePaperProgress: (id: string) => Promise<void>;
  addExperiment: (item: Omit<ResearchExperiment, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<ResearchExperiment | null>;
  updateExperiment: (id: string, updates: Partial<ResearchExperiment>) => Promise<void>;
  deleteExperiment: (id: string) => Promise<void>;
  addWeeklyReport: (item: Omit<WeeklyReport, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<WeeklyReport | null>;
  updateWeeklyReport: (id: string, updates: Partial<WeeklyReport>) => Promise<void>;
  deleteWeeklyReport: (id: string) => Promise<void>;
  addIssue: (item: Omit<ProjectIssue, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<ProjectIssue | null>;
  updateIssue: (id: string, updates: Partial<ProjectIssue>) => Promise<void>;
  deleteIssue: (id: string) => Promise<void>;
}

export const useResearchStore = create<ResearchState>((set) => ({
  projects: [],
  paperProgressItems: [],
  experiments: [],
  weeklyReports: [],
  issues: [],
  loading: false,

  fetchResearchData: async () => {
    set({ loading: true });
    try {
      const [projectRows, paperRows, experimentRows, weeklyRows, issueRows] = await Promise.all([
        dbService.query<any>('research_projects'),
        dbService.query<any>('paper_progress_items'),
        dbService.query<any>('experiments'),
        dbService.query<any>('weekly_reports'),
        dbService.query<any>('project_issues'),
      ]);
      set({
        projects: projectRows.map(hydrateProject),
        paperProgressItems: paperRows.map(hydratePaperProgress),
        experiments: experimentRows.map(hydrateExperiment),
        weeklyReports: weeklyRows.map(hydrateWeeklyReport),
        issues: issueRows.map(hydrateIssue),
        loading: false,
      });
    } catch (error) {
      console.error('Failed to fetch research data:', error);
      set({ projects: [], paperProgressItems: [], experiments: [], weeklyReports: [], issues: [], loading: false });
    }
  },

  addProject: async (project) => {
    const now = new Date().toISOString();
    const newProject: ResearchProject = { ...project, id: crypto.randomUUID(), createdAt: now, updatedAt: now, version: 1 };
    try {
      await dbService.insert('research_projects', serializeProject(newProject));
      set((state) => ({ projects: [newProject, ...state.projects] }));
      return newProject;
    } catch (error) {
      console.error('Failed to add research project:', error);
      return null;
    }
  },

  updateProject: async (id, updates) => {
    const now = new Date().toISOString();
    const dataToUpdate = serializeProject({ ...updates, updatedAt: now });
    try {
      await dbService.update('research_projects', id, dataToUpdate);
      set((state) => ({
        projects: state.projects.map((project) => (project.id === id ? { ...project, ...updates, updatedAt: now } : project)),
      }));
    } catch (error) {
      console.error('Failed to update research project:', error);
    }
  },

  deleteProject: async (id) => {
    try {
      await dbService.delete('research_projects', id);
      set((state) => ({ projects: state.projects.filter((project) => project.id !== id) }));
    } catch (error) {
      console.error('Failed to delete research project:', error);
    }
  },

  addPaperProgress: async (item) => {
    const now = new Date().toISOString();
    const newItem: PaperProgressItem = { ...item, id: crypto.randomUUID(), createdAt: now, updatedAt: now, version: 1 };
    try {
      await dbService.insert('paper_progress_items', serializeFileRecord(newItem));
      set((state) => ({ paperProgressItems: [newItem, ...state.paperProgressItems] }));
      return newItem;
    } catch (error) {
      console.error('Failed to add paper progress:', error);
      return null;
    }
  },

  updatePaperProgress: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      await dbService.update('paper_progress_items', id, serializeFileRecord({ ...updates, updatedAt: now }));
      set((state) => ({
        paperProgressItems: state.paperProgressItems.map((item) => (item.id === id ? { ...item, ...updates, updatedAt: now } : item)),
      }));
    } catch (error) {
      console.error('Failed to update paper progress:', error);
    }
  },

  deletePaperProgress: async (id) => {
    try {
      await dbService.delete('paper_progress_items', id);
      set((state) => ({ paperProgressItems: state.paperProgressItems.filter((item) => item.id !== id) }));
    } catch (error) {
      console.error('Failed to delete paper progress:', error);
    }
  },

  addExperiment: async (item) => {
    const now = new Date().toISOString();
    const newItem: ResearchExperiment = { ...item, id: crypto.randomUUID(), createdAt: now, updatedAt: now, version: 1 };
    try {
      await dbService.insert('experiments', serializeFileRecord(newItem));
      set((state) => ({ experiments: [newItem, ...state.experiments] }));
      return newItem;
    } catch (error) {
      console.error('Failed to add experiment:', error);
      return null;
    }
  },

  updateExperiment: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      await dbService.update('experiments', id, serializeFileRecord({ ...updates, updatedAt: now }));
      set((state) => ({
        experiments: state.experiments.map((item) => (item.id === id ? { ...item, ...updates, updatedAt: now } : item)),
      }));
    } catch (error) {
      console.error('Failed to update experiment:', error);
    }
  },

  deleteExperiment: async (id) => {
    try {
      await dbService.delete('experiments', id);
      set((state) => ({ experiments: state.experiments.filter((item) => item.id !== id) }));
    } catch (error) {
      console.error('Failed to delete experiment:', error);
    }
  },

  addWeeklyReport: async (item) => {
    const now = new Date().toISOString();
    const newItem: WeeklyReport = { ...item, id: crypto.randomUUID(), createdAt: now, updatedAt: now, version: 1 };
    try {
      await dbService.insert('weekly_reports', serializeFileRecord(newItem));
      set((state) => ({ weeklyReports: [newItem, ...state.weeklyReports] }));
      return newItem;
    } catch (error) {
      console.error('Failed to add weekly report:', error);
      return null;
    }
  },

  updateWeeklyReport: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      await dbService.update('weekly_reports', id, serializeFileRecord({ ...updates, updatedAt: now }));
      set((state) => ({
        weeklyReports: state.weeklyReports.map((item) => (item.id === id ? { ...item, ...updates, updatedAt: now } : item)),
      }));
    } catch (error) {
      console.error('Failed to update weekly report:', error);
    }
  },

  deleteWeeklyReport: async (id) => {
    try {
      await dbService.delete('weekly_reports', id);
      set((state) => ({ weeklyReports: state.weeklyReports.filter((item) => item.id !== id) }));
    } catch (error) {
      console.error('Failed to delete weekly report:', error);
    }
  },

  addIssue: async (item) => {
    const now = new Date().toISOString();
    const newItem: ProjectIssue = { ...item, id: crypto.randomUUID(), createdAt: now, updatedAt: now, version: 1 };
    try {
      await dbService.insert('project_issues', serializeFileRecord(newItem));
      set((state) => ({ issues: [newItem, ...state.issues] }));
      return newItem;
    } catch (error) {
      console.error('Failed to add project issue:', error);
      return null;
    }
  },

  updateIssue: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      await dbService.update('project_issues', id, serializeFileRecord({ ...updates, updatedAt: now }));
      set((state) => ({
        issues: state.issues.map((item) => (item.id === id ? { ...item, ...updates, updatedAt: now } : item)),
      }));
    } catch (error) {
      console.error('Failed to update project issue:', error);
    }
  },

  deleteIssue: async (id) => {
    try {
      await dbService.delete('project_issues', id);
      set((state) => ({ issues: state.issues.filter((item) => item.id !== id) }));
    } catch (error) {
      console.error('Failed to delete project issue:', error);
    }
  },
}));
