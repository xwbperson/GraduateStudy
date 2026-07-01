import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Beaker,
  BookOpen,
  Calendar,
  Lightbulb,
  Paperclip,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useFileStore, type FileItem } from '@/stores/fileStore';
import { useNavigationStore } from '@/stores/navigationStore';
import { useViewStore } from '@/stores/viewStore';
import { formatFileSize } from '@/lib/fileUtils';
import {
  ExperimentStatus,
  PaperProgressItem,
  PaperProgressStatus,
  ProjectIssue,
  ProjectIssueStatus,
  ResearchExperiment,
  ResearchProject,
  ResearchProjectStatus,
  WeeklyReport,
  WeeklyReportStatus,
  experimentStatusLabels,
  issueStatusLabels,
  paperProgressStatusLabels,
  paperProgressTypeLabels,
  projectStatusLabels,
  useResearchStore,
  weeklyReportStatusLabels,
} from '@/stores/researchStore';

type ResearchTab = 'overview' | 'paper' | 'experiments' | 'weekly' | 'issues';
type ProjectDraft = Omit<ResearchProject, 'id' | 'createdAt' | 'updatedAt' | 'version'>;
type PaperDraft = Omit<PaperProgressItem, 'id' | 'createdAt' | 'updatedAt' | 'version'>;
type ExperimentDraft = Omit<ResearchExperiment, 'id' | 'createdAt' | 'updatedAt' | 'version'>;
type WeeklyDraft = Omit<WeeklyReport, 'id' | 'createdAt' | 'updatedAt' | 'version'>;
type IssueDraft = Omit<ProjectIssue, 'id' | 'createdAt' | 'updatedAt' | 'version'>;
type ConfirmRequest = {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
};

type ProjectContextMenu = {
  x: number;
  y: number;
  project: ResearchProject;
};

const AUTO_SAVE_DELAY = 600;

const tabLabels: Record<ResearchTab, string> = {
  overview: '课题概览',
  paper: '论文进度',
  experiments: '实验记录',
  weekly: '周报',
  issues: '问题',
};

function createEmptyProject(): ProjectDraft {
  return {
    title: '',
    direction: '',
    background: '',
    objective: '',
    researchQuestion: '',
    technicalRoute: '',
    questionItems: [],
    routeItems: [],
    innovationPoints: [],
    referenceTexts: [],
    progress: 0,
    status: 'ideation',
    currentStageNote: '',
    supervisorFeedback: '',
    startDate: '',
    expectedEndDate: '',
  };
}

function createPaperProgress(projectId: string): PaperDraft {
  return {
    projectId,
    type: '论文初稿',
    customType: '',
    title: '',
    date: '',
    versionName: '',
    description: '',
    status: 'draft',
    fileIds: [],
  };
}

function createExperiment(projectId: string): ExperimentDraft {
  return {
    projectId,
    title: '',
    purpose: '',
    environment: '',
    datasetId: '',
    codeRepo: '',
    parameters: '',
    resultSummary: '',
    resultFiles: '',
    status: 'planned',
    authorizationStatus: 'not_confirmed',
    experimentBoundary: '',
    fileIds: [],
    startTime: '',
    endTime: '',
  };
}

function createWeeklyReport(projectId: string): WeeklyDraft {
  return {
    title: '',
    weekStart: '',
    weekEnd: '',
    description: '',
    completedWork: '',
    papersRead: '',
    experimentProgress: '',
    problems: '',
    nextPlan: '',
    supervisorFeedback: '',
    relatedProjectId: projectId,
    contentPath: '',
    fileIds: [],
    status: 'draft',
  };
}

function createIssue(projectId: string): IssueDraft {
  return {
    projectId,
    title: '',
    description: '',
    source: '',
    status: 'todo',
    resolution: '',
    fileIds: [],
  };
}

function projectToDraft(project: ResearchProject): ProjectDraft {
  return {
    title: project.title,
    direction: project.direction,
    background: project.background,
    objective: project.objective,
    researchQuestion: project.researchQuestion,
    technicalRoute: project.technicalRoute,
    questionItems: project.questionItems,
    routeItems: project.routeItems,
    innovationPoints: project.innovationPoints,
    referenceTexts: project.referenceTexts,
    progress: project.progress,
    status: project.status,
    currentStageNote: project.currentStageNote,
    supervisorFeedback: project.supervisorFeedback,
    startDate: project.startDate,
    expectedEndDate: project.expectedEndDate,
  };
}

function paperToDraft(item: PaperProgressItem): PaperDraft {
  return {
    projectId: item.projectId,
    type: item.type,
    customType: item.customType,
    title: item.title,
    date: item.date,
    versionName: item.versionName,
    description: item.description,
    status: item.status,
    fileIds: item.fileIds,
  };
}

function experimentToDraft(item: ResearchExperiment): ExperimentDraft {
  return {
    projectId: item.projectId,
    title: item.title,
    purpose: item.purpose,
    environment: item.environment,
    datasetId: item.datasetId,
    codeRepo: item.codeRepo,
    parameters: item.parameters,
    resultSummary: item.resultSummary,
    resultFiles: item.resultFiles,
    status: item.status,
    authorizationStatus: item.authorizationStatus,
    experimentBoundary: item.experimentBoundary,
    fileIds: item.fileIds,
    startTime: item.startTime,
    endTime: item.endTime,
  };
}

function weeklyToDraft(item: WeeklyReport): WeeklyDraft {
  return {
    title: item.title,
    weekStart: item.weekStart,
    weekEnd: item.weekEnd,
    description: item.description,
    completedWork: item.completedWork,
    papersRead: item.papersRead,
    experimentProgress: item.experimentProgress,
    problems: item.problems,
    nextPlan: item.nextPlan,
    supervisorFeedback: item.supervisorFeedback,
    relatedProjectId: item.relatedProjectId,
    contentPath: item.contentPath,
    fileIds: item.fileIds,
    status: item.status,
  };
}

function issueToDraft(item: ProjectIssue): IssueDraft {
  return {
    projectId: item.projectId,
    title: item.title,
    description: item.description,
    source: item.source,
    status: item.status,
    resolution: item.resolution,
    fileIds: item.fileIds,
  };
}

function draftSignature(value: unknown): string {
  return JSON.stringify(value);
}

export function ResearchView() {
  const { theme, isGlass } = useTheme();
  const { target: navigationTarget, clearNavigationTarget, requestNavigation } = useNavigationStore();
  const { setView } = useViewStore();
  const {
    projects,
    paperProgressItems,
    experiments,
    weeklyReports,
    issues,
    fetchResearchData,
    addProject,
    updateProject,
    deleteProject,
    addPaperProgress,
    updatePaperProgress,
    deletePaperProgress,
    addExperiment,
    updateExperiment,
    deleteExperiment,
    addWeeklyReport,
    updateWeeklyReport,
    deleteWeeklyReport,
    addIssue,
    updateIssue,
    deleteIssue,
  } = useResearchStore();
  const { files, fetchFiles, addFile } = useFileStore();

  const [activeTab, setActiveTab] = useState<ResearchTab>('overview');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(null);
  const [selectedExperimentId, setSelectedExperimentId] = useState<string | null>(null);
  const [selectedWeeklyId, setSelectedWeeklyId] = useState<string | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [projectDraft, setProjectDraft] = useState(createEmptyProject());
  const [paperDraft, setPaperDraft] = useState(createPaperProgress(''));
  const [experimentDraft, setExperimentDraft] = useState(createExperiment(''));
  const [weeklyDraft, setWeeklyDraft] = useState(createWeeklyReport(''));
  const [issueDraft, setIssueDraft] = useState(createIssue(''));
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const [projectContextMenu, setProjectContextMenu] = useState<ProjectContextMenu | null>(null);
  const projectAutoSaveIdRef = useRef<string | null>(null);
  const paperAutoSaveIdRef = useRef<string | null>(null);
  const experimentAutoSaveIdRef = useRef<string | null>(null);
  const weeklyAutoSaveIdRef = useRef<string | null>(null);
  const issueAutoSaveIdRef = useRef<string | null>(null);

  useEffect(() => {
    fetchResearchData();
    fetchFiles();
  }, [fetchResearchData, fetchFiles]);

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId) ?? projects[0] ?? null,
    [projects, selectedProjectId]
  );

  const currentPaperItems = paperProgressItems.filter((item) => item.projectId === selectedProject?.id);
  const currentExperiments = experiments.filter((item) => item.projectId === selectedProject?.id);
  const currentWeeklyReports = weeklyReports.filter((item) => item.relatedProjectId === selectedProject?.id);
  const currentIssues = issues.filter((item) => item.projectId === selectedProject?.id);

  const selectedPaper = currentPaperItems.find((item) => item.id === selectedPaperId) ?? currentPaperItems[0] ?? null;
  const selectedExperiment = currentExperiments.find((item) => item.id === selectedExperimentId) ?? currentExperiments[0] ?? null;
  const selectedWeekly = currentWeeklyReports.find((item) => item.id === selectedWeeklyId) ?? currentWeeklyReports[0] ?? null;
  const selectedIssue = currentIssues.find((item) => item.id === selectedIssueId) ?? currentIssues[0] ?? null;

  useEffect(() => {
    if (!navigationTarget || navigationTarget.view !== 'research') return;

    const nextTab = navigationTarget.section;
    if (
      nextTab === 'overview' ||
      nextTab === 'paper' ||
      nextTab === 'experiments' ||
      nextTab === 'weekly' ||
      nextTab === 'issues'
    ) {
      setActiveTab(nextTab);
    }

    if (navigationTarget.parentId) {
      setSelectedProjectId(navigationTarget.parentId);
    } else if (navigationTarget.entityType === 'research_project' && navigationTarget.entityId) {
      setSelectedProjectId(navigationTarget.entityId);
    }

    if (navigationTarget.entityType === 'paper_progress' && navigationTarget.entityId) {
      setSelectedPaperId(navigationTarget.entityId);
    }
    if (navigationTarget.entityType === 'experiment' && navigationTarget.entityId) {
      setSelectedExperimentId(navigationTarget.entityId);
    }
    if (navigationTarget.entityType === 'weekly_report' && navigationTarget.entityId) {
      setSelectedWeeklyId(navigationTarget.entityId);
    }
    if (navigationTarget.entityType === 'project_issue' && navigationTarget.entityId) {
      setSelectedIssueId(navigationTarget.entityId);
    }

    if (navigationTarget.action === 'create') {
      void (async () => {
        if (navigationTarget.entityType === 'research_project' || navigationTarget.section === 'overview') {
          const project = await addProject(createEmptyProject());
          if (project) {
            setSelectedProjectId(project.id);
            setActiveTab('overview');
          }
          return;
        }

        let projectId = navigationTarget.parentId || selectedProject?.id || '';
        if (!projectId) {
          const project = await addProject(createEmptyProject());
          if (!project) return;
          projectId = project.id;
          setSelectedProjectId(project.id);
        }

        if (navigationTarget.section === 'paper') {
          const item = await addPaperProgress(createPaperProgress(projectId));
          if (item) {
            setSelectedPaperId(item.id);
            setActiveTab('paper');
          }
        }
        if (navigationTarget.section === 'experiments') {
          const item = await addExperiment(createExperiment(projectId));
          if (item) {
            setSelectedExperimentId(item.id);
            setActiveTab('experiments');
          }
        }
        if (navigationTarget.section === 'weekly') {
          const item = await addWeeklyReport(createWeeklyReport(projectId));
          if (item) {
            setSelectedWeeklyId(item.id);
            setActiveTab('weekly');
          }
        }
        if (navigationTarget.section === 'issues') {
          const item = await addIssue(createIssue(projectId));
          if (item) {
            setSelectedIssueId(item.id);
            setActiveTab('issues');
          }
        }
      })();
    }

    clearNavigationTarget(navigationTarget.requestId);
  }, [addExperiment, addIssue, addPaperProgress, addProject, addWeeklyReport, clearNavigationTarget, navigationTarget, selectedProject?.id]);

  useEffect(() => {
    const closeContextMenu = () => setProjectContextMenu(null);
    window.addEventListener('click', closeContextMenu);
    window.addEventListener('scroll', closeContextMenu, true);
    return () => {
      window.removeEventListener('click', closeContextMenu);
      window.removeEventListener('scroll', closeContextMenu, true);
    };
  }, []);

  useEffect(() => {
    if (!selectedProject) return;
    setSelectedProjectId(selectedProject.id);
    setProjectDraft(projectToDraft(selectedProject));
  }, [selectedProject?.id]);

  useEffect(() => {
    if (!selectedPaper) return;
    setSelectedPaperId(selectedPaper.id);
    setPaperDraft(paperToDraft(selectedPaper));
  }, [selectedPaper?.id]);

  useEffect(() => {
    if (!selectedExperiment) return;
    setSelectedExperimentId(selectedExperiment.id);
    setExperimentDraft(experimentToDraft(selectedExperiment));
  }, [selectedExperiment?.id]);

  useEffect(() => {
    if (!selectedWeekly) return;
    setSelectedWeeklyId(selectedWeekly.id);
    setWeeklyDraft(weeklyToDraft(selectedWeekly));
  }, [selectedWeekly?.id]);

  useEffect(() => {
    if (!selectedIssue) return;
    setSelectedIssueId(selectedIssue.id);
    setIssueDraft(issueToDraft(selectedIssue));
  }, [selectedIssue?.id]);

  const cardStyle = {
    background: theme.card.background,
    border: `1px solid ${theme.card.border}`,
    boxShadow: theme.card.shadow,
    backdropFilter: isGlass ? theme.card.blur : undefined,
  };

  const inputStyle = {
    background: theme.colors.background.tertiary,
    border: `1px solid ${theme.colors.border.default}`,
    color: theme.colors.foreground.primary,
  };

  const canUseDesktopRuntime = () => typeof window !== 'undefined' && !!window.electronAPI;

  const ensureDesktopRuntime = () => {
    if (canUseDesktopRuntime()) return true;
    alert('文件和数据库操作需要在 Graduate OS 桌面应用中使用。');
    return false;
  };

  useEffect(() => {
    if (!selectedProject) {
      projectAutoSaveIdRef.current = null;
      return;
    }

    if (projectAutoSaveIdRef.current !== selectedProject.id) {
      projectAutoSaveIdRef.current = selectedProject.id;
      return;
    }

    if (draftSignature(projectDraft) === draftSignature(projectToDraft(selectedProject))) return;

    const timeoutId = window.setTimeout(() => {
      if (!canUseDesktopRuntime()) return;
      void updateProject(selectedProject.id, projectDraft);
    }, AUTO_SAVE_DELAY);

    return () => window.clearTimeout(timeoutId);
  }, [projectDraft, selectedProject, updateProject]);

  useEffect(() => {
    if (!selectedPaper) {
      paperAutoSaveIdRef.current = null;
      return;
    }

    if (paperAutoSaveIdRef.current !== selectedPaper.id) {
      paperAutoSaveIdRef.current = selectedPaper.id;
      return;
    }

    if (draftSignature(paperDraft) === draftSignature(paperToDraft(selectedPaper))) return;

    const timeoutId = window.setTimeout(() => {
      if (!canUseDesktopRuntime()) return;
      void updatePaperProgress(selectedPaper.id, paperDraft);
    }, AUTO_SAVE_DELAY);

    return () => window.clearTimeout(timeoutId);
  }, [paperDraft, selectedPaper, updatePaperProgress]);

  useEffect(() => {
    if (!selectedExperiment) {
      experimentAutoSaveIdRef.current = null;
      return;
    }

    if (experimentAutoSaveIdRef.current !== selectedExperiment.id) {
      experimentAutoSaveIdRef.current = selectedExperiment.id;
      return;
    }

    if (draftSignature(experimentDraft) === draftSignature(experimentToDraft(selectedExperiment))) return;

    const timeoutId = window.setTimeout(() => {
      if (!canUseDesktopRuntime()) return;
      void updateExperiment(selectedExperiment.id, experimentDraft);
    }, AUTO_SAVE_DELAY);

    return () => window.clearTimeout(timeoutId);
  }, [experimentDraft, selectedExperiment, updateExperiment]);

  useEffect(() => {
    if (!selectedWeekly) {
      weeklyAutoSaveIdRef.current = null;
      return;
    }

    if (weeklyAutoSaveIdRef.current !== selectedWeekly.id) {
      weeklyAutoSaveIdRef.current = selectedWeekly.id;
      return;
    }

    if (draftSignature(weeklyDraft) === draftSignature(weeklyToDraft(selectedWeekly))) return;

    const timeoutId = window.setTimeout(() => {
      if (!canUseDesktopRuntime()) return;
      void updateWeeklyReport(selectedWeekly.id, weeklyDraft);
    }, AUTO_SAVE_DELAY);

    return () => window.clearTimeout(timeoutId);
  }, [weeklyDraft, selectedWeekly, updateWeeklyReport]);

  useEffect(() => {
    if (!selectedIssue) {
      issueAutoSaveIdRef.current = null;
      return;
    }

    if (issueAutoSaveIdRef.current !== selectedIssue.id) {
      issueAutoSaveIdRef.current = selectedIssue.id;
      return;
    }

    if (draftSignature(issueDraft) === draftSignature(issueToDraft(selectedIssue))) return;

    const timeoutId = window.setTimeout(() => {
      if (!canUseDesktopRuntime()) return;
      void updateIssue(selectedIssue.id, issueDraft);
    }, AUTO_SAVE_DELAY);

    return () => window.clearTimeout(timeoutId);
  }, [issueDraft, selectedIssue, updateIssue]);

  const handleCreateProject = async () => {
    if (!ensureDesktopRuntime()) return;
    const project = await addProject(createEmptyProject());
    if (project) {
      setSelectedProjectId(project.id);
      setActiveTab('overview');
    }
  };

  const handleSaveProject = async () => {
    if (!ensureDesktopRuntime()) return;
    if (selectedProject) {
      await updateProject(selectedProject.id, projectDraft);
      return;
    }

    const project = await addProject(projectDraft);
    if (project) setSelectedProjectId(project.id);
  };

  const handleDeleteProject = (project = selectedProject) => {
    if (!project) return;
    setConfirmRequest({
      title: '删除课题',
      description: `确定删除课题「${project.title || '未命名课题'}」吗？课题下的记录会保留在数据库中但不再显示在该课题空间。`,
      confirmLabel: '删除课题',
      onConfirm: async () => {
        await deleteProject(project.id);
        if (selectedProjectId === project.id) setSelectedProjectId(null);
      },
    });
  };

  const handleCreatePlanFromProject = () => {
    setProjectContextMenu(null);
    requestNavigation({ view: 'plan', section: 'plans', action: 'create' });
    setView('plan');
  };

  const handleCreateTaskFromProject = () => {
    setProjectContextMenu(null);
    requestNavigation({ view: 'plan', section: 'tasks', action: 'create' });
    setView('plan');
  };

  const handleCreatePaper = async () => {
    if (!selectedProject || !ensureDesktopRuntime()) return;
    const item = await addPaperProgress(createPaperProgress(selectedProject.id));
    if (item) {
      setSelectedPaperId(item.id);
      setActiveTab('paper');
    }
  };

  const handleSavePaper = async () => {
    if (!selectedProject || !ensureDesktopRuntime()) return;
    if (selectedPaper) {
      await updatePaperProgress(selectedPaper.id, paperDraft);
      return;
    }

    const item = await addPaperProgress({ ...paperDraft, projectId: selectedProject.id });
    if (item) setSelectedPaperId(item.id);
  };

  const handleCreateExperiment = async () => {
    if (!selectedProject || !ensureDesktopRuntime()) return;
    const item = await addExperiment(createExperiment(selectedProject.id));
    if (item) {
      setSelectedExperimentId(item.id);
      setActiveTab('experiments');
    }
  };

  const handleSaveExperiment = async () => {
    if (!selectedProject || !ensureDesktopRuntime()) return;
    if (selectedExperiment) {
      await updateExperiment(selectedExperiment.id, experimentDraft);
      return;
    }

    const item = await addExperiment({ ...experimentDraft, projectId: selectedProject.id });
    if (item) setSelectedExperimentId(item.id);
  };

  const handleCreateWeekly = async () => {
    if (!selectedProject || !ensureDesktopRuntime()) return;
    const item = await addWeeklyReport(createWeeklyReport(selectedProject.id));
    if (item) {
      setSelectedWeeklyId(item.id);
      setActiveTab('weekly');
    }
  };

  const handleSaveWeekly = async () => {
    if (!selectedProject || !ensureDesktopRuntime()) return;
    if (selectedWeekly) {
      await updateWeeklyReport(selectedWeekly.id, weeklyDraft);
      return;
    }

    const item = await addWeeklyReport({ ...weeklyDraft, relatedProjectId: selectedProject.id });
    if (item) setSelectedWeeklyId(item.id);
  };

  const handleCreateIssue = async () => {
    if (!selectedProject || !ensureDesktopRuntime()) return;
    const item = await addIssue(createIssue(selectedProject.id));
    if (item) {
      setSelectedIssueId(item.id);
      setActiveTab('issues');
    }
  };

  const handleSaveIssue = async () => {
    if (!selectedProject || !ensureDesktopRuntime()) return;
    if (selectedIssue) {
      await updateIssue(selectedIssue.id, issueDraft);
      return;
    }

    const item = await addIssue({ ...issueDraft, projectId: selectedProject.id });
    if (item) setSelectedIssueId(item.id);
  };

  const deleteRecord = (kind: ResearchTab) => {
    const config = {
      paper: { item: selectedPaper, label: '论文进度', onDelete: deletePaperProgress, clear: () => setSelectedPaperId(null) },
      experiments: { item: selectedExperiment, label: '实验记录', onDelete: deleteExperiment, clear: () => setSelectedExperimentId(null) },
      weekly: { item: selectedWeekly, label: '周报', onDelete: deleteWeeklyReport, clear: () => setSelectedWeeklyId(null) },
      issues: { item: selectedIssue, label: '问题', onDelete: deleteIssue, clear: () => setSelectedIssueId(null) },
    }[kind as Exclude<ResearchTab, 'overview'>];
    if (!config?.item) return;

    setConfirmRequest({
      title: `删除${config.label}`,
      description: `确定删除「${config.item.title || `未命名${config.label}`}」吗？`,
      confirmLabel: '删除',
      onConfirm: async () => {
        await config.onDelete(config.item.id);
        config.clear();
      },
    });
  };

  const handleImportFiles = async (target: 'paper_progress' | 'experiment' | 'weekly' | 'issue') => {
    if (!ensureDesktopRuntime()) return;
    const importedFiles = await window.electronAPI.files.importResearchFiles(target);
    if (importedFiles.length === 0) return;

    const createdIds: string[] = [];
    for (const file of importedFiles) {
      const created = await addFile(file);
      if (created) createdIds.push(created.id);
    }

    if (target === 'paper_progress' && selectedPaper) {
      const fileIds = Array.from(new Set([...paperDraft.fileIds, ...createdIds]));
      setPaperDraft({ ...paperDraft, fileIds });
      await updatePaperProgress(selectedPaper.id, { fileIds });
    }
    if (target === 'experiment' && selectedExperiment) {
      const fileIds = Array.from(new Set([...experimentDraft.fileIds, ...createdIds]));
      setExperimentDraft({ ...experimentDraft, fileIds });
      await updateExperiment(selectedExperiment.id, { fileIds });
    }
    if (target === 'weekly' && selectedWeekly) {
      const fileIds = Array.from(new Set([...weeklyDraft.fileIds, ...createdIds]));
      setWeeklyDraft({ ...weeklyDraft, fileIds });
      await updateWeeklyReport(selectedWeekly.id, { fileIds });
    }
    if (target === 'issue' && selectedIssue) {
      const fileIds = Array.from(new Set([...issueDraft.fileIds, ...createdIds]));
      setIssueDraft({ ...issueDraft, fileIds });
      await updateIssue(selectedIssue.id, { fileIds });
    }
  };

  const filesByIds = (fileIds: string[]) => files.filter((file) => fileIds.includes(file.id));

  const handleConfirm = async () => {
    const action = confirmRequest?.onConfirm;
    setConfirmRequest(null);
    await action?.();
  };

  return (
    <div className="grid grid-cols-[340px_minmax(0,1fr)] gap-5 min-h-[720px]">
      {projectContextMenu && (
        <div
          className="fixed z-50 w-[160px] overflow-hidden rounded-xl py-1 shadow-xl"
          style={{
            left: projectContextMenu.x,
            top: projectContextMenu.y,
            background: theme.colors.background.secondary,
            border: `1px solid ${theme.colors.border.default}`,
            color: theme.colors.foreground.primary,
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleCreatePlanFromProject}
            className="w-full px-4 py-2.5 text-left text-sm transition-colors"
          >
            添加计划
          </button>
          <button
            type="button"
            onClick={handleCreateTaskFromProject}
            className="w-full px-4 py-2.5 text-left text-sm transition-colors"
          >
            添加待办
          </button>
          <button
            type="button"
            onClick={() => {
              const project = projectContextMenu.project;
              setProjectContextMenu(null);
              handleDeleteProject(project);
            }}
            className="w-full px-4 py-2.5 text-left text-sm transition-colors"
            style={{ color: '#dc2626' }}
          >
            删除
          </button>
        </div>
      )}
      <section className="rounded-xl overflow-hidden" style={cardStyle}>
        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: theme.colors.border.default }}>
          <div>
            <div className="text-sm font-semibold" style={{ color: theme.colors.foreground.primary }}>课题空间</div>
            <div className="text-xs mt-1" style={{ color: theme.colors.foreground.tertiary }}>{projects.length} 个课题</div>
          </div>
          <button onClick={handleCreateProject} className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ background: theme.colors.primary[500], color: '#fff' }}>
            <Plus size={14} />
            新建课题
          </button>
        </div>
        <div className="p-3 space-y-3 max-h-[760px] overflow-y-auto">
          {projects.length === 0 ? (
            <EmptyState label="暂无课题" hint="新建一个课题后，会生成对应的课题空间。" />
          ) : (
            projects.map((project) => (
              <button
                key={project.id}
                onClick={() => setSelectedProjectId(project.id)}
                onContextMenu={(event) => {
                  event.preventDefault();
                  setSelectedProjectId(project.id);
                  setProjectContextMenu({ x: event.clientX, y: event.clientY, project });
                }}
                className="w-full text-left rounded-xl p-4"
                style={{
                  background: selectedProject?.id === project.id ? 'rgba(59, 130, 246, 0.08)' : theme.colors.background.secondary,
                  border: `1px solid ${selectedProject?.id === project.id ? theme.colors.primary[500] : theme.colors.border.default}`,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium line-clamp-2" style={{ color: theme.colors.foreground.primary }}>
                      {project.title || '未命名课题'}
                    </div>
                    <div className="text-xs mt-1 truncate" style={{ color: theme.colors.foreground.tertiary }}>
                      {project.direction || project.currentStageNote || '尚未填写方向'}
                    </div>
                  </div>
                  <Badge>{projectStatusLabels[project.status]}</Badge>
                </div>
                <div className="mt-3 h-1.5 rounded-full overflow-hidden" style={{ background: theme.colors.border.default }}>
                  <div className="h-full rounded-full" style={{ width: `${project.progress}%`, background: theme.colors.primary[500] }} />
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl overflow-hidden" style={cardStyle}>
        {!selectedProject && projects.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <EmptyState label="选择或新建课题" hint="每个课题会拥有独立的概览、论文进度、实验、周报和问题记录。" />
          </div>
        ) : (
          <>
            <div className="px-6 py-5 border-b" style={{ borderColor: theme.colors.border.default }}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <input value={projectDraft.title} onChange={(event) => setProjectDraft({ ...projectDraft, title: event.target.value })} placeholder="课题名称" className="w-full px-4 py-3 rounded-lg text-xl font-semibold" style={inputStyle} />
                  <div className="grid grid-cols-3 gap-3 mt-3">
                    <input value={projectDraft.direction} onChange={(event) => setProjectDraft({ ...projectDraft, direction: event.target.value })} placeholder="研究方向" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                    <select value={projectDraft.status} onChange={(event) => setProjectDraft({ ...projectDraft, status: event.target.value as ResearchProjectStatus })} className="px-3 py-2 rounded-lg text-sm" style={inputStyle}>
                      {Object.entries(projectStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <input value={projectDraft.progress} onChange={(event) => setProjectDraft({ ...projectDraft, progress: Number(event.target.value) })} type="number" min={0} max={100} placeholder="进度 %" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                  </div>
                </div>
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <button onClick={handleSaveProject} className="w-[112px] h-10 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2" style={{ background: theme.colors.primary[500], color: '#fff' }}>
                    <Save size={16} />
                    保存课题
                  </button>
                  <button onClick={() => handleDeleteProject()} className="w-[112px] h-10 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2" style={{ background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}>
                    <Trash2 size={16} />
                    删除课题
                  </button>
                </div>
              </div>
              <div className="flex gap-2 mt-4 p-1 rounded-xl w-fit" style={{ background: theme.colors.background.tertiary }}>
                {(Object.keys(tabLabels) as ResearchTab[]).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
                    style={{
                      background: activeTab === tab ? theme.card.background : 'transparent',
                      color: activeTab === tab ? theme.colors.foreground.primary : theme.colors.foreground.tertiary,
                      boxShadow: activeTab === tab ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    }}
                  >
                    {tabLabels[tab]}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6">
              {activeTab === 'overview' && (
                <OverviewTab
                  projectDraft={projectDraft}
                  setProjectDraft={setProjectDraft}
                  inputStyle={inputStyle}
                />
              )}
              {activeTab === 'paper' && (
                <PaperTab
                  items={currentPaperItems}
                  selectedItem={selectedPaper}
                  draft={paperDraft}
                  setDraft={setPaperDraft}
                  setSelectedId={setSelectedPaperId}
                  onCreate={handleCreatePaper}
                  onSave={handleSavePaper}
                  onDelete={() => deleteRecord('paper')}
                  onImport={() => handleImportFiles('paper_progress')}
                  files={filesByIds(paperDraft.fileIds)}
                  inputStyle={inputStyle}
                />
              )}
              {activeTab === 'experiments' && (
                <ExperimentTab
                  items={currentExperiments}
                  selectedItem={selectedExperiment}
                  draft={experimentDraft}
                  setDraft={setExperimentDraft}
                  setSelectedId={setSelectedExperimentId}
                  onCreate={handleCreateExperiment}
                  onSave={handleSaveExperiment}
                  onDelete={() => deleteRecord('experiments')}
                  onImport={() => handleImportFiles('experiment')}
                  files={filesByIds(experimentDraft.fileIds)}
                  inputStyle={inputStyle}
                />
              )}
              {activeTab === 'weekly' && (
                <WeeklyTab
                  items={currentWeeklyReports}
                  selectedItem={selectedWeekly}
                  draft={weeklyDraft}
                  setDraft={setWeeklyDraft}
                  setSelectedId={setSelectedWeeklyId}
                  onCreate={handleCreateWeekly}
                  onSave={handleSaveWeekly}
                  onDelete={() => deleteRecord('weekly')}
                  onImport={() => handleImportFiles('weekly')}
                  files={filesByIds(weeklyDraft.fileIds)}
                  inputStyle={inputStyle}
                />
              )}
              {activeTab === 'issues' && (
                <IssueTab
                  items={currentIssues}
                  selectedItem={selectedIssue}
                  draft={issueDraft}
                  setDraft={setIssueDraft}
                  setSelectedId={setSelectedIssueId}
                  onCreate={handleCreateIssue}
                  onSave={handleSaveIssue}
                  onDelete={() => deleteRecord('issues')}
                  onImport={() => handleImportFiles('issue')}
                  files={filesByIds(issueDraft.fileIds)}
                  inputStyle={inputStyle}
                />
              )}
            </div>
          </>
        )}
      </section>

      {confirmRequest && <ConfirmDialog request={confirmRequest} onCancel={() => setConfirmRequest(null)} onConfirm={handleConfirm} />}
    </div>
  );
}

function OverviewTab({
  projectDraft,
  setProjectDraft,
  inputStyle,
}: {
  projectDraft: ReturnType<typeof createEmptyProject>;
  setProjectDraft: (draft: ReturnType<typeof createEmptyProject>) => void;
  inputStyle: React.CSSProperties;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-5">
      <div className="space-y-5">
        <EditorBlock title="研究背景与目标">
          <textarea value={projectDraft.background} onChange={(event) => setProjectDraft({ ...projectDraft, background: event.target.value })} placeholder="研究背景..." rows={4} className="w-full px-4 py-3 rounded-lg text-sm leading-7 resize-none" style={inputStyle} />
          <textarea value={projectDraft.objective} onChange={(event) => setProjectDraft({ ...projectDraft, objective: event.target.value })} placeholder="研究目标..." rows={3} className="w-full px-4 py-3 rounded-lg text-sm leading-7 resize-none mt-3" style={inputStyle} />
        </EditorBlock>
        <DynamicList title="研究问题" items={projectDraft.questionItems} placeholder="添加一个研究问题" onChange={(questionItems) => setProjectDraft({ ...projectDraft, questionItems })} />
        <DynamicList title="研究路线" items={projectDraft.routeItems} placeholder="添加一个研究路线节点" onChange={(routeItems) => setProjectDraft({ ...projectDraft, routeItems })} />
        <DynamicList title="创新点" items={projectDraft.innovationPoints} placeholder="添加一个创新点" onChange={(innovationPoints) => setProjectDraft({ ...projectDraft, innovationPoints })} />
      </div>
      <aside className="space-y-5">
        <EditorBlock title="课题进度">
          <textarea value={projectDraft.currentStageNote} onChange={(event) => setProjectDraft({ ...projectDraft, currentStageNote: event.target.value })} placeholder="当前阶段说明..." rows={5} className="w-full px-4 py-3 rounded-lg text-sm leading-7 resize-none" style={inputStyle} />
          <div className="grid grid-cols-2 gap-3 mt-3">
            <input value={projectDraft.startDate} onChange={(event) => setProjectDraft({ ...projectDraft, startDate: event.target.value })} type="date" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
            <input value={projectDraft.expectedEndDate} onChange={(event) => setProjectDraft({ ...projectDraft, expectedEndDate: event.target.value })} type="date" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
          </div>
        </EditorBlock>
        <DynamicList title="参考文献" items={projectDraft.referenceTexts} placeholder="添加参考文献条目" onChange={(referenceTexts) => setProjectDraft({ ...projectDraft, referenceTexts })} />
        <EditorBlock title="导师反馈">
          <textarea value={projectDraft.supervisorFeedback} onChange={(event) => setProjectDraft({ ...projectDraft, supervisorFeedback: event.target.value })} placeholder="导师反馈..." rows={5} className="w-full px-4 py-3 rounded-lg text-sm leading-7 resize-none" style={inputStyle} />
        </EditorBlock>
      </aside>
    </div>
  );
}

function PaperTab(props: RecordTabProps<PaperProgressItem, Omit<PaperProgressItem, 'id' | 'createdAt' | 'updatedAt' | 'version'>>) {
  const { draft, setDraft, inputStyle } = props;
  return (
    <RecordTab {...props} title="论文进度" icon={<BookOpen size={16} />} getSubtitle={(item) => item.type}>
      <div className="grid grid-cols-2 gap-3">
        <select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })} className="px-3 py-2 rounded-lg text-sm" style={inputStyle}>
          {paperProgressTypeLabels.map((type) => <option key={type} value={type}>{type}</option>)}
        </select>
        <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as PaperProgressStatus })} className="px-3 py-2 rounded-lg text-sm" style={inputStyle}>
          {Object.entries(paperProgressStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {draft.type === '其他' && <input value={draft.customType} onChange={(event) => setDraft({ ...draft, customType: event.target.value })} placeholder="自定义类型" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />}
        <input value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} type="date" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
        <input value={draft.versionName} onChange={(event) => setDraft({ ...draft, versionName: event.target.value })} placeholder="版本号/版本名" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
      </div>
      <TextArea value={draft.description} onChange={(description) => setDraft({ ...draft, description })} placeholder="说明、导师意见、修改重点..." inputStyle={inputStyle} />
    </RecordTab>
  );
}

function ExperimentTab(props: RecordTabProps<ResearchExperiment, Omit<ResearchExperiment, 'id' | 'createdAt' | 'updatedAt' | 'version'>>) {
  const { draft, setDraft, inputStyle } = props;
  return (
    <RecordTab {...props} title="实验记录" icon={<Beaker size={16} />} getSubtitle={(item) => experimentStatusLabels[item.status]}>
      <div className="grid grid-cols-2 gap-3">
        <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as ExperimentStatus })} className="px-3 py-2 rounded-lg text-sm" style={inputStyle}>
          {Object.entries(experimentStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select value={draft.authorizationStatus} onChange={(event) => setDraft({ ...draft, authorizationStatus: event.target.value })} className="px-3 py-2 rounded-lg text-sm" style={inputStyle}>
          <option value="not_confirmed">授权未确认</option>
          <option value="authorized">已授权</option>
          <option value="not_applicable">不适用</option>
        </select>
        <input value={draft.startTime} onChange={(event) => setDraft({ ...draft, startTime: event.target.value })} type="datetime-local" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
        <input value={draft.endTime} onChange={(event) => setDraft({ ...draft, endTime: event.target.value })} type="datetime-local" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
      </div>
      <TextArea value={draft.purpose} onChange={(purpose) => setDraft({ ...draft, purpose })} placeholder="实验说明/目的..." inputStyle={inputStyle} />
      <TextArea value={draft.environment} onChange={(environment) => setDraft({ ...draft, environment })} placeholder="实验环境..." inputStyle={inputStyle} />
      <TextArea value={draft.parameters} onChange={(parameters) => setDraft({ ...draft, parameters })} placeholder="参数/配置..." inputStyle={inputStyle} />
      <TextArea value={draft.resultSummary} onChange={(resultSummary) => setDraft({ ...draft, resultSummary })} placeholder="结果总结..." inputStyle={inputStyle} />
      <TextArea value={draft.experimentBoundary} onChange={(experimentBoundary) => setDraft({ ...draft, experimentBoundary })} placeholder="实验边界/隔离范围..." inputStyle={inputStyle} />
    </RecordTab>
  );
}

function WeeklyTab(props: RecordTabProps<WeeklyReport, Omit<WeeklyReport, 'id' | 'createdAt' | 'updatedAt' | 'version'>>) {
  const { draft, setDraft, inputStyle } = props;
  return (
    <RecordTab {...props} title="周报" icon={<Calendar size={16} />} getSubtitle={(item) => `${item.weekStart || '未设时间'} - ${item.weekEnd || ''}`}>
      <div className="grid grid-cols-3 gap-3">
        <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as WeeklyReportStatus })} className="px-3 py-2 rounded-lg text-sm" style={inputStyle}>
          {Object.entries(weeklyReportStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input value={draft.weekStart} onChange={(event) => setDraft({ ...draft, weekStart: event.target.value })} type="date" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
        <input value={draft.weekEnd} onChange={(event) => setDraft({ ...draft, weekEnd: event.target.value })} type="date" className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
      </div>
      <TextArea value={draft.description} onChange={(description) => setDraft({ ...draft, description })} placeholder="周报说明..." inputStyle={inputStyle} />
      <TextArea value={draft.completedWork} onChange={(completedWork) => setDraft({ ...draft, completedWork })} placeholder="本周完成..." inputStyle={inputStyle} />
      <TextArea value={draft.nextPlan} onChange={(nextPlan) => setDraft({ ...draft, nextPlan })} placeholder="下周计划..." inputStyle={inputStyle} />
      <TextArea value={draft.problems} onChange={(problems) => setDraft({ ...draft, problems })} placeholder="问题/阻塞..." inputStyle={inputStyle} />
      <TextArea value={draft.supervisorFeedback} onChange={(supervisorFeedback) => setDraft({ ...draft, supervisorFeedback })} placeholder="导师反馈..." inputStyle={inputStyle} />
    </RecordTab>
  );
}

function IssueTab(props: RecordTabProps<ProjectIssue, Omit<ProjectIssue, 'id' | 'createdAt' | 'updatedAt' | 'version'>>) {
  const { draft, setDraft, inputStyle } = props;
  return (
    <RecordTab {...props} title="问题" icon={<Lightbulb size={16} />} getSubtitle={(item) => issueStatusLabels[item.status]}>
      <div className="grid grid-cols-2 gap-3">
        <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as ProjectIssueStatus })} className="px-3 py-2 rounded-lg text-sm" style={inputStyle}>
          {Object.entries(issueStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input value={draft.source} onChange={(event) => setDraft({ ...draft, source: event.target.value })} placeholder="来源：实验/论文/导师反馈..." className="px-3 py-2 rounded-lg text-sm" style={inputStyle} />
      </div>
      <TextArea value={draft.description} onChange={(description) => setDraft({ ...draft, description })} placeholder="问题说明..." inputStyle={inputStyle} />
      <TextArea value={draft.resolution} onChange={(resolution) => setDraft({ ...draft, resolution })} placeholder="解决方案/结论..." inputStyle={inputStyle} />
    </RecordTab>
  );
}

type RecordTabProps<T extends { id: string; title: string; fileIds?: string[] }, D extends { title: string; fileIds: string[] }> = {
  items: T[];
  selectedItem: T | null;
  draft: D;
  setDraft: (draft: D) => void;
  setSelectedId: (id: string) => void;
  onCreate: () => void;
  onSave: () => void;
  onDelete: () => void;
  onImport: () => void;
  files: FileItem[];
  inputStyle: React.CSSProperties;
};

function RecordTab<T extends { id: string; title: string; fileIds?: string[] }, D extends { title: string; fileIds: string[] }>({
  items,
  selectedItem,
  draft,
  setDraft,
  setSelectedId,
  onCreate,
  onSave,
  onDelete,
  onImport,
  files,
  inputStyle,
  title,
  icon,
  getSubtitle,
  children,
}: RecordTabProps<T, D> & { title: string; icon: ReactNode; getSubtitle: (item: T) => string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <div className="grid grid-cols-[300px_minmax(0,1fr)] gap-5">
      <section className="rounded-xl overflow-hidden" style={{ border: `1px solid ${theme.colors.border.default}` }}>
        <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: theme.colors.border.default }}>
          <div className="text-sm font-semibold inline-flex items-center gap-2" style={{ color: theme.colors.foreground.primary }}>
            {icon}
            {title}
          </div>
          <button onClick={onCreate} className="p-2 rounded-lg" title={`新建${title}`} style={{ background: theme.colors.primary[500], color: '#fff' }}>
            <Plus size={15} />
          </button>
        </div>
        <div className="p-3 space-y-2 max-h-[560px] overflow-y-auto">
          {items.length === 0 ? (
            <EmptyState label={`暂无${title}`} hint={`点击右上角新建${title}。`} />
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className="w-full text-left rounded-lg p-3"
                style={{
                  background: selectedItem?.id === item.id ? 'rgba(59,130,246,0.08)' : theme.colors.background.tertiary,
                  border: `1px solid ${selectedItem?.id === item.id ? theme.colors.primary[500] : 'transparent'}`,
                }}
              >
                <div className="text-sm font-medium line-clamp-1" style={{ color: theme.colors.foreground.primary }}>
                  {item.title || `未命名${title}`}
                </div>
                <div className="text-xs mt-1" style={{ color: theme.colors.foreground.tertiary }}>
                  {getSubtitle(item)}
                </div>
              </button>
            ))
          )}
        </div>
      </section>
      <section className="space-y-4">
        {!selectedItem && items.length === 0 ? (
          <EmptyState label={`选择或新建${title}`} hint="记录会保存到当前课题空间内。" />
        ) : (
          <>
            <div className="flex gap-3">
              <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder={`${title}标题`} className="min-w-0 flex-1 px-4 py-3 rounded-lg text-lg font-semibold" style={inputStyle} />
              <button onClick={onSave} className="w-[96px] rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2" style={{ background: theme.colors.primary[500], color: '#fff' }}>
                <Save size={16} />
                保存
              </button>
              <button onClick={onDelete} className="w-[96px] rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2" style={{ background: 'rgba(239,68,68,0.1)', color: '#dc2626' }}>
                <Trash2 size={16} />
                删除
              </button>
            </div>
            {children}
            <AttachmentBlock files={files} onImport={onImport} />
          </>
        )}
      </section>
    </div>
  );
}

function DynamicList({ title, items, placeholder, onChange }: { title: string; items: string[]; placeholder: string; onChange: (items: string[]) => void }) {
  const { theme } = useTheme();
  const [inputValue, setInputValue] = useState('');
  return (
    <EditorBlock title={title}>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={`${item}-${index}`} className="flex items-start gap-2 rounded-lg px-3 py-2" style={{ background: theme.colors.background.tertiary }}>
            <span className="mt-1 h-2 w-2 rounded-full flex-shrink-0" style={{ background: theme.colors.primary[500] }} />
            <textarea
              value={item}
              onChange={(event) => {
                const next = [...items];
                next[index] = event.target.value;
                onChange(next);
              }}
              rows={2}
              className="flex-1 bg-transparent outline-none resize-none text-sm leading-6"
              style={{ color: theme.colors.foreground.primary }}
            />
            <button onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))} className="p-1 rounded" style={{ color: theme.colors.foreground.tertiary }}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <div className="flex gap-2">
          <input value={inputValue} onChange={(event) => setInputValue(event.target.value)} onKeyDown={(event) => {
            if (event.key !== 'Enter' || !inputValue.trim()) return;
            onChange([...items, inputValue.trim()]);
            setInputValue('');
          }} placeholder={placeholder} className="flex-1 px-3 py-2 rounded-lg text-sm" style={{ background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}`, color: theme.colors.foreground.primary }} />
          <button onClick={() => {
            if (!inputValue.trim()) return;
            onChange([...items, inputValue.trim()]);
            setInputValue('');
          }} className="px-3 py-2 rounded-lg text-sm font-medium" style={{ background: theme.colors.primary[500], color: '#fff' }}>
            添加
          </button>
        </div>
      </div>
    </EditorBlock>
  );
}

function AttachmentBlock({ files, onImport }: { files: FileItem[]; onImport: () => void }) {
  const { theme } = useTheme();
  return (
    <EditorBlock title="附件">
      <div className="rounded-lg p-3" style={{ background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}` }}>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>
            {files.length === 0 ? '尚未导入附件' : `${files.length} 个附件`}
          </div>
          <button onClick={onImport} className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2" style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}>
            <Paperclip size={16} />
            导入附件
          </button>
        </div>
        {files.length > 0 && (
          <div className="grid gap-2 mt-3">
            {files.map((file) => (
              <div key={file.id} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2" style={{ background: theme.colors.background.secondary }}>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate" style={{ color: theme.colors.foreground.primary }}>{file.name}</div>
                  <div className="text-xs truncate" style={{ color: theme.colors.foreground.tertiary }}>{file.relativePath} · {formatFileSize(file.size)}</div>
                </div>
                <span className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>{file.extension?.toUpperCase()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </EditorBlock>
  );
}

function TextArea({ value, onChange, placeholder, inputStyle }: { value: string; onChange: (value: string) => void; placeholder: string; inputStyle: React.CSSProperties }) {
  return (
    <textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={4} className="w-full px-4 py-3 rounded-lg text-sm leading-7 resize-none" style={inputStyle} />
  );
}

function EditorBlock({ title, children }: { title: string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <section>
      <h3 className="text-base font-semibold mb-3" style={{ color: theme.colors.foreground.primary }}>{title}</h3>
      {children}
    </section>
  );
}

function Badge({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  return <span className="px-2 py-0.5 rounded text-xs flex-shrink-0" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary }}>{children}</span>;
}

function EmptyState({ label, hint }: { label: string; hint: string }) {
  const { theme } = useTheme();
  return (
    <div className="text-center py-12 px-4">
      <div className="text-sm font-medium mb-1" style={{ color: theme.colors.foreground.primary }}>{label}</div>
      <div className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>{hint}</div>
    </div>
  );
}

function ConfirmDialog({ request, onCancel, onConfirm }: { request: ConfirmRequest; onCancel: () => void; onConfirm: () => void | Promise<void> }) {
  const { theme } = useTheme();
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button aria-label="关闭确认" className="absolute inset-0 cursor-default" style={{ background: 'rgba(15, 23, 42, 0.34)' }} onClick={onCancel} />
      <div className="relative w-full max-w-[420px] rounded-xl p-5 shadow-2xl" style={{ background: theme.colors.background.secondary, border: `1px solid ${theme.colors.border.default}`, color: theme.colors.foreground.primary }}>
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg p-2" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626' }}>
            <AlertTriangle size={18} />
          </div>
          <div>
            <h3 className="text-base font-semibold">{request.title}</h3>
            <p className="mt-2 text-sm leading-6" style={{ color: theme.colors.foreground.secondary }}>{request.description}</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="h-10 min-w-[88px] rounded-lg px-4 text-sm font-medium" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary, border: `1px solid ${theme.colors.border.default}` }}>取消</button>
          <button type="button" onClick={onConfirm} className="h-10 min-w-[96px] rounded-lg px-4 text-sm font-medium" style={{ background: '#dc2626', color: '#fff' }}>{request.confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
