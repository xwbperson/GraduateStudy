import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { useViewStore, ViewName } from '@/stores/viewStore';
import { usePlanStore } from '@/stores/planStore';
import { useKnowledgeStore } from '@/stores/knowledgeStore';
import { useNoteStore } from '@/stores/noteStore';
import { useFileStore } from '@/stores/fileStore';
import { useResearchStore } from '@/stores/researchStore';
import { useCareerStore } from '@/stores/careerStore';
import { useNavigationStore } from '@/stores/navigationStore';
import { useToastStore } from '@/stores/toastStore';
import {
  Archive,
  BookOpen,
  Briefcase,
  CalendarClock,
  FileQuestion,
  FileText,
  FlaskConical,
  Layers,
  Lightbulb,
  ListChecks,
  RefreshCw,
  Search,
  Trophy,
  Upload,
  X,
} from 'lucide-react';

type SearchEntityType =
  | 'plan'
  | 'task'
  | 'countdown'
  | 'paper'
  | 'note'
  | 'question'
  | 'inspiration'
  | 'file'
  | 'research_project'
  | 'paper_progress'
  | 'experiment'
  | 'weekly_report'
  | 'project_issue'
  | 'achievement'
  | 'resume_material'
  | 'job';

type SearchCandidate = {
  id: string;
  entityType: SearchEntityType;
  view: ViewName;
  label: string;
  title: string;
  subtitle: string;
  section?: string;
  parentId?: string;
  fields: unknown[];
  updatedAt?: string;
};

type SearchResult = SearchCandidate & {
  score: number;
  snippet: string;
};

type QuickRecordMode = 'question' | 'inspiration' | 'file';

type CreateShortcut = {
  label: string;
  hint: string;
  icon: ReactNode;
  view: ViewName;
  section?: string;
  entityType?: string;
};

const viewMeta: Record<string, { title: string; subtitle: string }> = {
  dashboard: {
    title: '总览空间',
    subtitle: '聚合今日任务、本周科研推进、未分类资产和备份状态',
  },
  plan: {
    title: '计划管理',
    subtitle: '管理三年规划、学期计划、周计划和待办任务',
  },
  knowledge: {
    title: '学术知识空间',
    subtitle: '管理文献、Markdown 笔记、研究问题和学习路线',
  },
  research: {
    title: '科研项目空间',
    subtitle: '以课题卡片聚合实验、数据、文件、周报和导师反馈',
  },
  assets: {
    title: '资产文件空间',
    subtitle: '使用 Workspace Root、相对路径、hash 和未分类资产箱管理文件',
  },
  career: {
    title: '成果求职空间',
    subtitle: '从成果库沉淀简历素材，后续扩展求职看板和毕业材料',
  },
  settings: {
    title: '设置与同步',
    subtitle: '配置工作区、备份恢复、排版引擎、AI Provider 和同步演进',
  },
};

const resultLabels: Record<SearchEntityType, string> = {
  plan: '计划',
  task: '待办',
  countdown: '倒计时',
  paper: '文献',
  note: '笔记',
  question: '问题',
  inspiration: '灵感',
  file: '文件',
  research_project: '课题',
  paper_progress: '论文进度',
  experiment: '实验',
  weekly_report: '周报',
  project_issue: '项目问题',
  achievement: '成果',
  resume_material: '简历素材',
  job: '职位',
};

function toSearchText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(toSearchText).join(' ');
  return String(value);
}

function compactText(value: unknown, maxLength = 92): string {
  const text = toSearchText(value).replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
}

function scoreCandidate(candidate: SearchCandidate, tokens: string[]): number | null {
  const title = toSearchText(candidate.title).toLowerCase();
  const subtitle = toSearchText(candidate.subtitle).toLowerCase();
  const body = candidate.fields.map(toSearchText).join(' ').toLowerCase();
  const allText = `${title} ${subtitle} ${body}`;

  if (!tokens.every((token) => allText.includes(token))) return null;

  return tokens.reduce((score, token) => {
    if (title.includes(token)) return score + 12;
    if (subtitle.includes(token)) return score + 6;
    return score + 2;
  }, 0);
}

function buildSnippet(candidate: SearchCandidate, tokens: string[]): string {
  const firstMatch = candidate.fields.find((field) => {
    const text = toSearchText(field).toLowerCase();
    return tokens.some((token) => text.includes(token));
  });
  return compactText(firstMatch || candidate.subtitle || candidate.title);
}

function createSearchResults(candidates: SearchCandidate[], query: string): SearchResult[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return [];

  return candidates
    .map((candidate) => {
      const score = scoreCandidate(candidate, tokens);
      if (score === null) return null;
      return {
        ...candidate,
        score,
        snippet: buildSnippet(candidate, tokens),
      };
    })
    .filter((result): result is SearchResult => Boolean(result))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
    })
    .slice(0, 14);
}

interface TopbarProps {
  onReloadWorkspace?: () => void;
  reloadingWorkspace?: boolean;
}

export function Topbar({ onReloadWorkspace, reloadingWorkspace = false }: TopbarProps) {
  const { theme, isGlass } = useTheme();
  const { activeView, setView } = useViewStore();
  const { requestNavigation } = useNavigationStore();
  const { showToast } = useToastStore();
  const { plans, tasks, countdowns } = usePlanStore();
  const { papers, questions, inspirations, addQuestion, addInspiration } = useKnowledgeStore();
  const { notes, loadNoteContent } = useNoteStore();
  const { files, addFile } = useFileStore();
  const { projects, paperProgressItems, experiments, weeklyReports, issues } = useResearchStore();
  const { achievements, materials, jobs } = useCareerStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickMode, setQuickMode] = useState<QuickRecordMode>('question');
  const [quickText, setQuickText] = useState('');
  const [quickFiles, setQuickFiles] = useState<WorkspaceFilePayload[]>([]);
  const [quickDragActive, setQuickDragActive] = useState(false);
  const [quickWorking, setQuickWorking] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const meta = viewMeta[activeView] || viewMeta.dashboard;
  const searchCandidates = useMemo<SearchCandidate[]>(() => {
    const candidates: SearchCandidate[] = [];
    const add = (candidate: SearchCandidate) => candidates.push(candidate);

    plans.forEach((plan) =>
      add({
        id: plan.id,
        entityType: 'plan',
        view: 'plan',
        section: 'plans',
        label: resultLabels.plan,
        title: plan.title,
        subtitle: `计划管理 · ${plan.type}`,
        fields: [plan.description, plan.status, plan.startDate, plan.endDate],
        updatedAt: plan.updatedAt,
      })
    );
    tasks.forEach((task) =>
      add({
        id: task.id,
        entityType: 'task',
        view: 'plan',
        section: 'tasks',
        label: resultLabels.task,
        title: task.title,
        subtitle: `计划管理 · ${task.status}`,
        fields: [task.description, task.priority, task.deadline],
        updatedAt: task.updatedAt,
      })
    );
    countdowns.forEach((countdown) =>
      add({
        id: countdown.id,
        entityType: 'countdown',
        view: 'plan',
        section: 'countdowns',
        label: resultLabels.countdown,
        title: countdown.title,
        subtitle: `计划管理 · ${countdown.targetAt}`,
        fields: [countdown.description, countdown.status],
        updatedAt: countdown.updatedAt,
      })
    );
    papers.forEach((paper) =>
      add({
        id: paper.id,
        entityType: 'paper',
        view: 'knowledge',
        section: 'literature',
        label: resultLabels.paper,
        title: paper.title,
        subtitle: `学术知识 · ${paper.authors || paper.venue || '文献'}`,
        fields: [paper.abstract, paper.keywords, paper.tags, paper.doi, paper.url, paper.citationKey],
        updatedAt: paper.updatedAt,
      })
    );
    notes.forEach((note) =>
      add({
        id: note.id,
        entityType: 'note',
        view: 'knowledge',
        section: 'notes',
        label: resultLabels.note,
        title: note.title,
        subtitle: `学术知识 · ${note.status}`,
        fields: [note.tags, note.filePath, note.progress],
        updatedAt: note.updatedAt,
      })
    );
    questions.forEach((question) =>
      add({
        id: question.id,
        entityType: 'question',
        view: 'knowledge',
        section: 'questions',
        label: resultLabels.question,
        title: question.title,
        subtitle: `学术知识 · ${question.status}`,
        fields: [question.content, question.source, question.tags, question.value],
        updatedAt: question.updatedAt,
      })
    );
    inspirations.forEach((inspiration) =>
      add({
        id: inspiration.id,
        entityType: 'inspiration',
        view: 'knowledge',
        section: 'inspirations',
        label: resultLabels.inspiration,
        title: inspiration.title,
        subtitle: `学术知识 · ${inspiration.status}`,
        fields: [inspiration.content, inspiration.source, inspiration.tags],
        updatedAt: inspiration.updatedAt,
      })
    );
    files.forEach((file) =>
      add({
        id: file.id,
        entityType: 'file',
        view: 'assets',
        label: resultLabels.file,
        title: file.name,
        subtitle: `资产文件 · ${file.status}`,
        fields: [file.relativePath, file.originalPath, file.category, file.extension, file.tags],
        updatedAt: file.updatedAt,
      })
    );
    projects.forEach((project) =>
      add({
        id: project.id,
        entityType: 'research_project',
        view: 'research',
        section: 'overview',
        label: resultLabels.research_project,
        title: project.title,
        subtitle: `科研项目 · ${project.status}`,
        fields: [
          project.direction,
          project.background,
          project.objective,
          project.researchQuestion,
          project.technicalRoute,
          project.questionItems,
          project.routeItems,
          project.innovationPoints,
          project.referenceTexts,
        ],
        updatedAt: project.updatedAt,
      })
    );
    paperProgressItems.forEach((item) =>
      add({
        id: item.id,
        entityType: 'paper_progress',
        view: 'research',
        section: 'paper',
        parentId: item.projectId,
        label: resultLabels.paper_progress,
        title: item.title,
        subtitle: `科研项目 · ${item.type || item.customType || '论文进度'}`,
        fields: [item.description, item.versionName, item.status, item.date],
        updatedAt: item.updatedAt,
      })
    );
    experiments.forEach((experiment) =>
      add({
        id: experiment.id,
        entityType: 'experiment',
        view: 'research',
        section: 'experiments',
        parentId: experiment.projectId,
        label: resultLabels.experiment,
        title: experiment.title,
        subtitle: `科研项目 · ${experiment.status}`,
        fields: [experiment.purpose, experiment.environment, experiment.parameters, experiment.resultSummary, experiment.codeRepo],
        updatedAt: experiment.updatedAt,
      })
    );
    weeklyReports.forEach((report) =>
      add({
        id: report.id,
        entityType: 'weekly_report',
        view: 'research',
        section: 'weekly',
        parentId: report.relatedProjectId,
        label: resultLabels.weekly_report,
        title: report.title,
        subtitle: `科研项目 · ${report.weekStart || '周报'}`,
        fields: [report.description, report.completedWork, report.papersRead, report.experimentProgress, report.problems, report.nextPlan],
        updatedAt: report.updatedAt,
      })
    );
    issues.forEach((issue) =>
      add({
        id: issue.id,
        entityType: 'project_issue',
        view: 'research',
        section: 'issues',
        parentId: issue.projectId,
        label: resultLabels.project_issue,
        title: issue.title,
        subtitle: `科研项目 · ${issue.status}`,
        fields: [issue.description, issue.source, issue.resolution],
        updatedAt: issue.updatedAt,
      })
    );
    achievements.forEach((achievement) =>
      add({
        id: achievement.id,
        entityType: 'achievement',
        view: 'career',
        section: 'achievements',
        label: resultLabels.achievement,
        title: achievement.title,
        subtitle: `成果求职 · ${achievement.type}`,
        fields: [achievement.background, achievement.techStack, achievement.role, achievement.difficulty, achievement.solution, achievement.measurableResult, achievement.tags],
        updatedAt: achievement.updatedAt,
      })
    );
    materials.forEach((material) =>
      add({
        id: material.id,
        entityType: 'resume_material',
        view: 'career',
        section: 'materials',
        label: resultLabels.resume_material,
        title: material.title,
        subtitle: `成果求职 · ${material.materialType}`,
        fields: [material.summary, material.result, material.tags],
        updatedAt: material.updatedAt,
      })
    );
    jobs.forEach((job) =>
      add({
        id: job.id,
        entityType: 'job',
        view: 'career',
        section: 'jobs',
        label: resultLabels.job,
        title: job.title || job.company || '未命名职位',
        subtitle: `成果求职 · ${job.company || job.status}`,
        fields: [job.location, job.salary, job.experience, job.education, job.jobContent, job.requirements, job.techStack, job.sourceUrl, job.notes],
        updatedAt: job.updatedAt,
      })
    );

    return candidates;
  }, [
    achievements,
    countdowns,
    experiments,
    files,
    inspirations,
    issues,
    jobs,
    materials,
    notes,
    paperProgressItems,
    papers,
    plans,
    projects,
    questions,
    tasks,
    weeklyReports,
  ]);
  const searchResults = useMemo(() => createSearchResults(searchCandidates, searchQuery), [searchCandidates, searchQuery]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectSearchResult = async (result: SearchResult) => {
    if (result.entityType === 'note') {
      const note = notes.find((item) => item.id === result.id);
      if (note) await loadNoteContent(note);
    }
    requestNavigation({
      view: result.view,
      section: result.section,
      entityType: result.entityType,
      entityId: result.id,
      parentId: result.parentId,
    });
    setView(result.view);
    setSearchOpen(false);
    setSearchQuery('');
  };

  const ensureDesktopRuntime = () => {
    if (typeof window !== 'undefined' && window.electronAPI) return true;
    showToast('文件和数据库操作需要在 Graduate OS 桌面应用中使用。', 'warning');
    return false;
  };

  const resetQuickRecord = () => {
    setQuickText('');
    setQuickFiles([]);
    setQuickDragActive(false);
    setQuickWorking(false);
  };

  const closeQuickRecord = () => {
    setQuickOpen(false);
    resetQuickRecord();
  };

  const handleImportQuickFiles = async () => {
    if (!ensureDesktopRuntime()) return;
    setQuickWorking(true);
    try {
      const importedFiles = await window.electronAPI.files.importAssetFiles();
      setQuickFiles((current) => [...current, ...importedFiles]);
    } finally {
      setQuickWorking(false);
    }
  };

  const handleDropQuickFiles = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setQuickDragActive(false);
    if (!ensureDesktopRuntime()) return;

    const droppedPaths = Array.from(event.dataTransfer.files)
      .map((file) => (file as File & { path?: string }).path || '')
      .filter(Boolean);
    if (droppedPaths.length === 0) return;

    setQuickWorking(true);
    try {
      const importedFiles = await window.electronAPI.files.copyDroppedAssetFiles(droppedPaths);
      setQuickFiles((current) => [...current, ...importedFiles]);
    } finally {
      setQuickWorking(false);
    }
  };

  const handleSaveQuickRecord = async () => {
    if (!ensureDesktopRuntime()) return;

    const title = quickText.trim();
    if (quickMode === 'question') {
      if (!title) return;
      await addQuestion({
        title,
        content: '',
        source: '快速记录',
        tags: [],
        status: 'unsolved',
        value: 'medium',
        relatedNoteId: null,
        relatedPaperId: null,
        relatedProjectId: null,
      });
      closeQuickRecord();
      return;
    }

    if (quickMode === 'inspiration') {
      if (!title) return;
      await addInspiration({
        title,
        content: '',
        source: '快速记录',
        tags: [],
        status: 'not_started',
        relatedNoteId: null,
        relatedPaperId: null,
        relatedProjectId: null,
      });
      closeQuickRecord();
      return;
    }

    if (quickFiles.length === 0) return;
    setQuickWorking(true);
    try {
      for (const file of quickFiles) {
        await addFile(file);
      }
      closeQuickRecord();
    } finally {
      setQuickWorking(false);
    }
  };

  const createShortcuts: Array<{ group: string; items: CreateShortcut[] }> = [
    {
      group: '计划管理',
      items: [
        { label: '新建计划', hint: '打开计划表单', icon: <ListChecks size={18} />, view: 'plan', section: 'plans', entityType: 'plan' },
        { label: '新建待办', hint: '打开待办表单', icon: <FileText size={18} />, view: 'plan', section: 'tasks', entityType: 'task' },
        { label: '新建倒计时', hint: '打开倒计时表单', icon: <CalendarClock size={18} />, view: 'plan', section: 'countdowns', entityType: 'countdown' },
      ],
    },
    {
      group: '学术知识',
      items: [
        { label: '新建文献', hint: '进入文献编辑', icon: <BookOpen size={18} />, view: 'knowledge', section: 'literature', entityType: 'paper' },
        { label: '新建笔记', hint: '生成空白笔记', icon: <FileText size={18} />, view: 'knowledge', section: 'notes', entityType: 'note' },
        { label: '新建问题', hint: '打开问题表单', icon: <FileQuestion size={18} />, view: 'knowledge', section: 'questions', entityType: 'question' },
        { label: '记录灵感', hint: '打开灵感表单', icon: <Lightbulb size={18} />, view: 'knowledge', section: 'inspirations', entityType: 'inspiration' },
      ],
    },
    {
      group: '科研项目',
      items: [
        { label: '新建课题', hint: '生成课题空间', icon: <FlaskConical size={18} />, view: 'research', section: 'overview', entityType: 'research_project' },
        { label: '论文进度', hint: '当前课题下添加', icon: <FileText size={18} />, view: 'research', section: 'paper', entityType: 'paper_progress' },
        { label: '实验记录', hint: '当前课题下添加', icon: <Layers size={18} />, view: 'research', section: 'experiments', entityType: 'experiment' },
        { label: '周报', hint: '当前课题下添加', icon: <CalendarClock size={18} />, view: 'research', section: 'weekly', entityType: 'weekly_report' },
        { label: '课题问题', hint: '当前课题下添加', icon: <FileQuestion size={18} />, view: 'research', section: 'issues', entityType: 'project_issue' },
      ],
    },
    {
      group: '成果求职',
      items: [
        { label: '新建成果', hint: '打开成果库', icon: <Trophy size={18} />, view: 'career', section: 'achievements', entityType: 'achievement' },
        { label: '新建素材', hint: '打开简历素材', icon: <FileText size={18} />, view: 'career', section: 'materials', entityType: 'resume_material' },
        { label: '新建职位', hint: '打开求职看板', icon: <Briefcase size={18} />, view: 'career', section: 'jobs', entityType: 'job' },
      ],
    },
    {
      group: '资产文件',
      items: [
        { label: '导入资产', hint: '进入未分类资产箱', icon: <Archive size={18} />, view: 'assets' },
      ],
    },
  ];

  const handleCreateShortcut = (item: CreateShortcut) => {
    requestNavigation({
      view: item.view,
      section: item.section,
      action: 'create',
      entityType: item.entityType,
    });
    setView(item.view);
    setCreateOpen(false);
  };

  return (
    <>
    <header
      className="h-[68px] flex items-center justify-between gap-5 px-5 border-b transition-all duration-200"
      style={{
        background: isGlass ? 'rgba(255, 255, 255, 0.12)' : theme.colors.background.secondary,
        borderColor: isGlass ? 'rgba(255,255,255,0.2)' : theme.colors.border.default,
        backdropFilter: isGlass ? 'blur(20px)' : undefined,
        boxShadow: isGlass ? undefined : '0 1px 2px rgba(15, 23, 42, 0.04)',
      }}
    >
      <div className="min-w-[220px]">
        <h2
          className="text-base font-semibold"
          style={{ color: theme.colors.foreground.primary }}
        >
          {meta.title}
        </h2>
        <p
          className="mt-0.5 max-w-[420px] truncate text-xs"
          style={{ color: theme.colors.foreground.tertiary }}
        >
          {meta.subtitle}
        </p>
      </div>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onReloadWorkspace}
          disabled={reloadingWorkspace}
          title="重新载入根目录数据库"
          aria-label="重新载入根目录数据库"
          className="h-10 w-10 rounded-lg inline-flex items-center justify-center transition-all duration-200 disabled:opacity-60"
          style={{
            background: isGlass ? 'rgba(255, 255, 255, 0.12)' : theme.button.secondary.background,
            color: theme.button.secondary.text,
            border: `1px solid ${isGlass ? 'rgba(255,255,255,0.3)' : theme.button.secondary.border}`,
            backdropFilter: isGlass ? 'blur(10px)' : undefined,
          }}
        >
          <RefreshCw size={18} className={reloadingWorkspace ? 'animate-spin' : ''} />
        </button>
        <div ref={searchRef} className="relative w-[360px]">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: theme.colors.foreground.tertiary }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder="搜索文献、笔记、文件、课题..."
            className="h-10 w-full rounded-lg py-2 pl-9 pr-9 text-sm transition-all duration-200"
            style={{
              background: isGlass ? 'rgba(255, 255, 255, 0.2)' : theme.colors.background.tertiary,
              border: `1px solid ${isGlass ? 'rgba(255,255,255,0.3)' : theme.colors.border.default}`,
              color: theme.colors.foreground.primary,
              backdropFilter: isGlass ? 'blur(10px)' : undefined,
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchOpen(false);
              }}
              className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md"
              style={{ color: theme.colors.foreground.tertiary }}
              aria-label="清空搜索"
            >
              <X size={14} />
            </button>
          )}
          {searchOpen && searchQuery.trim() && (
            <div
              className="absolute right-0 top-full z-50 mt-2 max-h-[68vh] w-[520px] max-w-[calc(100vw-340px)] overflow-hidden rounded-xl shadow-2xl"
              style={{
                background: theme.colors.background.secondary,
                border: `1px solid ${theme.colors.border.default}`,
                color: theme.colors.foreground.primary,
              }}
            >
              <div className="max-h-[68vh] overflow-y-auto p-2">
                {searchResults.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm" style={{ color: theme.colors.foreground.tertiary }}>
                    没有匹配结果
                  </div>
                ) : (
                  searchResults.map((result) => (
                    <button
                      key={`${result.entityType}-${result.id}`}
                      type="button"
                      onClick={() => void handleSelectSearchResult(result)}
                      className="w-full rounded-lg px-3 py-2.5 text-left transition-colors"
                      style={{ background: 'transparent' }}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className="mt-0.5 shrink-0 rounded-md px-2 py-0.5 text-xs font-medium"
                          style={{ background: theme.colors.primary[50], color: theme.colors.primary[700] }}
                        >
                          {result.label}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium" style={{ color: theme.colors.foreground.primary }}>
                            {result.title}
                          </div>
                          <div className="mt-0.5 truncate text-xs" style={{ color: theme.colors.foreground.tertiary }}>
                            {result.subtitle}
                          </div>
                          {result.snippet && (
                            <div className="mt-1 line-clamp-2 text-xs leading-5" style={{ color: theme.colors.foreground.secondary }}>
                              {result.snippet}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setQuickOpen(true)}
          className="h-10 px-4 rounded-lg text-sm font-medium transition-all duration-200"
          style={{
            background: isGlass ? 'rgba(255, 255, 255, 0.12)' : theme.button.secondary.background,
            color: theme.button.secondary.text,
            border: `1px solid ${isGlass ? 'rgba(255,255,255,0.3)' : theme.button.secondary.border}`,
            backdropFilter: isGlass ? 'blur(10px)' : undefined,
          }}
        >
          快速记录
        </button>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-10 px-4 rounded-lg text-sm font-medium transition-all duration-200"
          style={{
            background: isGlass ? 'rgba(99, 102, 241, 0.3)' : theme.button.primary.background,
            color: isGlass ? '#4338ca' : theme.button.primary.text,
            backdropFilter: isGlass ? 'blur(10px)' : undefined,
          }}
        >
          新建
        </button>
      </div>
    </header>
    {quickOpen && (
      <div className="fixed inset-0 z-[80] flex items-center justify-center px-4" style={{ background: 'rgba(15, 23, 42, 0.34)' }}>
        <div className="absolute inset-0" onClick={closeQuickRecord} />
        <div
          className="relative w-full max-w-[560px] rounded-2xl p-5 shadow-2xl"
          style={{
            background: theme.colors.background.secondary,
            border: `1px solid ${theme.colors.border.default}`,
            color: theme.colors.foreground.primary,
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold">快速记录</h3>
              <p className="mt-1 text-sm" style={{ color: theme.colors.foreground.tertiary }}>
                先收进系统，后面再慢慢整理。
              </p>
            </div>
            <button type="button" onClick={closeQuickRecord} className="rounded-lg p-2" aria-label="关闭快速记录" style={{ color: theme.colors.foreground.tertiary }}>
              <X size={18} />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            {[
              { id: 'question' as const, label: '问题', icon: <FileQuestion size={16} /> },
              { id: 'inspiration' as const, label: '灵感', icon: <Lightbulb size={16} /> },
              { id: 'file' as const, label: '文件', icon: <Upload size={16} /> },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setQuickMode(mode.id);
                  setQuickText('');
                }}
                className="h-11 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2"
                style={{
                  background: quickMode === mode.id ? theme.colors.primary[500] : theme.colors.background.tertiary,
                  color: quickMode === mode.id ? '#fff' : theme.colors.foreground.secondary,
                  border: `1px solid ${quickMode === mode.id ? theme.colors.primary[500] : theme.colors.border.default}`,
                }}
              >
                {mode.icon}
                {mode.label}
              </button>
            ))}
          </div>

          {quickMode === 'file' ? (
            <div
              className="mt-5 rounded-xl border border-dashed p-5"
              onDragEnter={(event) => {
                event.preventDefault();
                setQuickDragActive(true);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setQuickDragActive(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setQuickDragActive(false);
              }}
              onDrop={handleDropQuickFiles}
              style={{
                background: quickDragActive ? 'rgba(59, 130, 246, 0.08)' : theme.colors.background.tertiary,
                borderColor: quickDragActive ? theme.colors.primary[500] : theme.colors.border.default,
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium" style={{ color: theme.colors.foreground.primary }}>
                    拖入多个文件，或点击导入文件
                  </div>
                  <div className="mt-1 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
                    点击记录后会放入未分类资产箱。
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleImportQuickFiles}
                  disabled={quickWorking}
                  className="h-10 rounded-lg px-4 text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
                  style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}
                >
                  <Upload size={16} />
                  导入文件
                </button>
              </div>
              {quickFiles.length > 0 && (
                <div className="mt-4 max-h-36 space-y-2 overflow-y-auto">
                  {quickFiles.map((file, index) => (
                    <div key={`${file.relativePath}-${index}`} className="rounded-lg px-3 py-2 text-sm" style={{ background: theme.colors.background.secondary, color: theme.colors.foreground.secondary }}>
                      {file.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <textarea
              value={quickText}
              onChange={(event) => setQuickText(event.target.value)}
              autoFocus
              rows={4}
              placeholder={quickMode === 'question' ? '输入一个问题，标题就用这段内容...' : '输入一个灵感，标题就用这段内容...'}
              className="mt-5 w-full resize-none rounded-xl px-4 py-3 text-sm outline-none"
              style={{
                background: theme.colors.background.tertiary,
                border: `1px solid ${theme.colors.border.default}`,
                color: theme.colors.foreground.primary,
              }}
            />
          )}

          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={closeQuickRecord} className="h-10 rounded-lg px-4 text-sm font-medium" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary }}>
              取消
            </button>
            <button
              type="button"
              onClick={() => void handleSaveQuickRecord()}
              disabled={quickWorking || (quickMode === 'file' ? quickFiles.length === 0 : !quickText.trim())}
              className="h-10 rounded-lg px-5 text-sm font-medium disabled:opacity-60"
              style={{ background: theme.colors.primary[500], color: '#fff' }}
            >
              记录
            </button>
          </div>
        </div>
      </div>
    )}
    {createOpen && (
      <div className="fixed inset-0 z-[80] flex items-center justify-center px-4" style={{ background: 'rgba(15, 23, 42, 0.34)' }}>
        <div className="absolute inset-0" onClick={() => setCreateOpen(false)} />
        <div
          className="relative w-full max-w-[720px] rounded-2xl p-5 shadow-2xl"
          style={{
            background: theme.colors.background.secondary,
            border: `1px solid ${theme.colors.border.default}`,
            color: theme.colors.foreground.primary,
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold">新建</h3>
              <p className="mt-1 text-sm" style={{ color: theme.colors.foreground.tertiary }}>
                选择目标后会跳转到对应空间并打开新建表单。
              </p>
            </div>
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg p-2" aria-label="关闭新建" style={{ color: theme.colors.foreground.tertiary }}>
              <X size={18} />
            </button>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4">
            {createShortcuts.map((group) => (
              <section key={group.group} className="rounded-xl p-3" style={{ background: theme.colors.background.tertiary }}>
                <div className="mb-2 text-xs font-medium" style={{ color: theme.colors.foreground.tertiary }}>
                  {group.group}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {group.items.map((item) => (
                    <button
                      key={`${group.group}-${item.label}`}
                      type="button"
                      onClick={() => handleCreateShortcut(item)}
                      className="rounded-lg p-3 text-left transition-colors"
                      style={{ background: theme.colors.background.secondary, border: `1px solid ${theme.colors.border.default}` }}
                    >
                      <div className="flex items-center gap-2 text-sm font-medium" style={{ color: theme.colors.foreground.primary }}>
                        <span style={{ color: theme.colors.primary[500] }}>{item.icon}</span>
                        {item.label}
                      </div>
                      <div className="mt-1 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
                        {item.hint}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    )}
    </>
  );
}
