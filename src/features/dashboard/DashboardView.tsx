import { useMemo } from 'react';
import { Archive, Briefcase, CalendarClock, CheckCircle2, Clock, FileText, FlaskConical, Library, ListTodo } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { PageShell, useSurfaceStyle } from '@/components/ui/PageLayout';
import { useCareerStore } from '@/stores/careerStore';
import { useFileStore } from '@/stores/fileStore';
import { paperReadStatusConfig, useKnowledgeStore } from '@/stores/knowledgeStore';
import { useNavigationStore } from '@/stores/navigationStore';
import { useNoteStore } from '@/stores/noteStore';
import { usePlanStore } from '@/stores/planStore';
import { projectStatusLabels, useResearchStore } from '@/stores/researchStore';
import { useViewStore, ViewName } from '@/stores/viewStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';

type DashboardItem = {
  id: string;
  title: string;
  meta: string;
  view: ViewName;
  section?: string;
  entityType?: string;
  entityId?: string;
  parentId?: string;
};

function formatDate(value: string | null | undefined): string {
  if (!value) return '未设置时间';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
}

function formatBackup(value: string | null | undefined): string {
  if (!value) return '未备份';
  const diff = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(diff) || diff < 0) return '刚刚';
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return '今天';
  return `${days} 天前`;
}

function daysUntil(value: string): string {
  const diff = new Date(value).getTime() - Date.now();
  if (!Number.isFinite(diff)) return '时间异常';
  const days = Math.ceil(diff / 86400000);
  if (days < 0) return `已过期 ${Math.abs(days)} 天`;
  if (days === 0) return '今天截止';
  return `${days} 天后`;
}

export function DashboardView() {
  const { theme } = useTheme();
  const { setView } = useViewStore();
  const { requestNavigation } = useNavigationStore();
  const { tasks, countdowns } = usePlanStore();
  const { papers, questions, inspirations } = useKnowledgeStore();
  const { notes } = useNoteStore();
  const { inboxFiles } = useFileStore();
  const { projects, experiments, weeklyReports, issues } = useResearchStore();
  const { achievements, materials, jobs } = useCareerStore();
  const { rootPath, getBackupInfo } = useWorkspaceStore();
  const backupInfo = getBackupInfo(rootPath);

  const cardStyle = useSurfaceStyle();

  const sortedTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.status !== 'done' && task.status !== 'cancelled')
        .sort((a, b) => new Date(a.deadline || '2999-12-31').getTime() - new Date(b.deadline || '2999-12-31').getTime()),
    [tasks]
  );

  const activeProjects = useMemo(
    () => projects.filter((project) => project.status !== 'archived').sort((a, b) => b.progress - a.progress),
    [projects]
  );

  const recentKnowledge = useMemo<DashboardItem[]>(
    () =>
      [
        ...papers.map((paper) => ({
          id: paper.id,
          title: paper.title || '未命名文献',
          meta: `文献 · ${paperReadStatusConfig[paper.readStatus]?.label || '未开始'}`,
          view: 'knowledge' as const,
          section: 'literature',
          entityType: 'paper',
          entityId: paper.id,
          updatedAt: paper.updatedAt,
        })),
        ...notes.map((note) => ({
          id: note.id,
          title: note.title || '未命名笔记',
          meta: '笔记',
          view: 'knowledge' as const,
          section: 'notes',
          entityType: 'note',
          entityId: note.id,
          updatedAt: note.updatedAt,
        })),
        ...questions.map((question) => ({
          id: question.id,
          title: question.title || '未命名问题',
          meta: '问题池',
          view: 'knowledge' as const,
          section: 'questions',
          entityType: 'question',
          entityId: question.id,
          updatedAt: question.updatedAt,
        })),
        ...inspirations.map((inspiration) => ({
          id: inspiration.id,
          title: inspiration.title || '未命名灵感',
          meta: '灵感池',
          view: 'knowledge' as const,
          section: 'inspirations',
          entityType: 'inspiration',
          entityId: inspiration.id,
          updatedAt: inspiration.updatedAt,
        })),
      ]
        .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
        .slice(0, 5),
    [inspirations, notes, papers, questions]
  );

  const focusItems: DashboardItem[] = sortedTasks.slice(0, 4).map((task) => ({
    id: task.id,
    title: task.title || '未命名待办',
    meta: `${task.priority} · ${formatDate(task.deadline)}`,
    view: 'plan',
    section: 'tasks',
    entityType: 'task',
    entityId: task.id,
  }));

  const navigate = (item: DashboardItem) => {
    requestNavigation({
      view: item.view,
      section: item.section,
      entityType: item.entityType,
      entityId: item.entityId,
      parentId: item.parentId,
    });
    setView(item.view);
  };

  const go = (view: ViewName, section?: string) => {
    requestNavigation({ view, section });
    setView(view);
  };

  const metrics = [
    { label: '待办任务', value: sortedTasks.length, hint: '未完成', icon: ListTodo, view: 'plan' as const, section: 'tasks' },
    { label: '进行中课题', value: activeProjects.length, hint: '科研推进', icon: FlaskConical, view: 'research' as const, section: 'overview' },
    { label: '未分类资产', value: inboxFiles.length, hint: '待归档', icon: Archive, view: 'assets' as const },
    { label: '最近备份', value: formatBackup(backupInfo?.lastBackupAt), hint: '工作区', icon: CheckCircle2, view: 'settings' as const },
  ];

  return (
    <PageShell>
      <div className="grid grid-cols-4 gap-4">
        {metrics.map((metric) => (
          <button
            key={metric.label}
            type="button"
            onClick={() => go(metric.view, metric.section)}
            className="rounded-lg p-5 text-left transition-all duration-200 hover:-translate-y-0.5"
            style={{ ...cardStyle, borderTop: `3px solid ${theme.colors.primary[500]}` }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm" style={{ color: theme.colors.foreground.secondary }}>
                {metric.label}
              </span>
              <metric.icon size={18} style={{ color: theme.colors.primary[500] }} />
            </div>
            <div className="mt-3 text-3xl font-bold" style={{ color: theme.colors.foreground.primary }}>
              {metric.value}
            </div>
            <div className="mt-1 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
              {metric.hint}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[1.15fr_0.85fr] gap-5">
        <section className="theme-surface rounded-lg p-5" style={cardStyle}>
          <SectionHeader icon={<Clock size={18} />} title="今日焦点" action="查看待办" onClick={() => go('plan', 'tasks')} />
          {focusItems.length === 0 ? (
            <EmptyLine text="暂无待处理任务，今天可以安排文献阅读或整理资产。" />
          ) : (
            <div className="mt-4 space-y-2">
              {focusItems.map((item) => (
                <ItemButton key={item.id} item={item} onClick={() => navigate(item)} />
              ))}
            </div>
          )}
          <div className="mt-4 grid grid-cols-3 gap-3">
            {countdowns.filter((item) => item.status === 'active').slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go('plan', 'countdowns')}
                className="rounded-md p-3 text-left"
                style={{ background: theme.colors.background.tertiary }}
              >
                <div className="truncate text-sm font-medium" style={{ color: theme.colors.foreground.primary }}>
                  {item.title}
                </div>
                <div className="mt-1 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
                  {daysUntil(item.targetAt)}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="theme-surface rounded-lg p-5" style={cardStyle}>
          <SectionHeader icon={<FlaskConical size={18} />} title="科研推进" action="进入课题" onClick={() => go('research', 'overview')} />
          {activeProjects.length === 0 ? (
            <EmptyLine text="还没有进行中的课题，可以先在科研项目空间新建课题。" />
          ) : (
            <div className="mt-4 space-y-3">
              {activeProjects.slice(0, 3).map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() =>
                    navigate({
                      id: project.id,
                      title: project.title,
                      meta: projectStatusLabels[project.status],
                      view: 'research',
                      section: 'overview',
                      entityType: 'research_project',
                      entityId: project.id,
                    })
                  }
                  className="w-full rounded-md p-3 text-left"
                  style={{ background: theme.colors.background.tertiary }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-sm font-medium" style={{ color: theme.colors.foreground.primary }}>
                      {project.title || '未命名课题'}
                    </span>
                    <span className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>
                      {project.progress}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full" style={{ background: theme.colors.border.default }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.min(project.progress, 100)}%`, background: theme.colors.primary[500] }} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <section className="theme-surface rounded-lg p-5" style={cardStyle}>
          <SectionHeader icon={<Library size={18} />} title="知识更新" action="打开知识库" onClick={() => go('knowledge', 'literature')} />
          <div className="mt-4 space-y-2">
            {recentKnowledge.length === 0 ? <EmptyLine text="暂无文献、笔记、问题或灵感记录。" /> : recentKnowledge.map((item) => <ItemButton key={`${item.entityType}-${item.id}`} item={item} onClick={() => navigate(item)} />)}
          </div>
        </section>

        <section className="theme-surface rounded-lg p-5" style={cardStyle}>
          <SectionHeader icon={<CalendarClock size={18} />} title="科研记录" action="查看记录" onClick={() => go('research', 'experiments')} />
          <div className="mt-4 grid grid-cols-3 gap-2">
            <MiniStat label="实验" value={experiments.length} />
            <MiniStat label="周报" value={weeklyReports.length} />
            <MiniStat label="问题" value={issues.filter((issue) => issue.status !== 'resolved').length} />
          </div>
          <div className="mt-4 space-y-2">
            {issues.slice(0, 3).map((issue) => (
              <ItemButton
                key={issue.id}
                item={{
                  id: issue.id,
                  title: issue.title || '未命名问题',
                  meta: `项目问题 · ${issue.status}`,
                  view: 'research',
                  section: 'issues',
                  entityType: 'project_issue',
                  entityId: issue.id,
                  parentId: issue.projectId,
                }}
                onClick={() =>
                  navigate({
                    id: issue.id,
                    title: issue.title,
                    meta: issue.status,
                    view: 'research',
                    section: 'issues',
                    entityType: 'project_issue',
                    entityId: issue.id,
                    parentId: issue.projectId,
                  })
                }
              />
            ))}
          </div>
        </section>

        <section className="theme-surface rounded-lg p-5" style={cardStyle}>
          <SectionHeader icon={<Briefcase size={18} />} title="成果求职" action="打开空间" onClick={() => go('career', 'jobs')} />
          <div className="mt-4 grid grid-cols-3 gap-2">
            <MiniStat label="成果" value={achievements.length} />
            <MiniStat label="素材" value={materials.length} />
            <MiniStat label="职位" value={jobs.length} />
          </div>
          <div className="mt-4 space-y-2">
            {jobs.slice(0, 3).map((job) => (
              <ItemButton
                key={job.id}
                item={{
                  id: job.id,
                  title: job.title || job.company || '未命名职位',
                  meta: `${job.company || '未命名公司'} · ${job.status}`,
                  view: 'career',
                  section: 'jobs',
                  entityType: 'job',
                  entityId: job.id,
                }}
                onClick={() =>
                  navigate({
                    id: job.id,
                    title: job.title,
                    meta: job.status,
                    view: 'career',
                    section: 'jobs',
                    entityType: 'job',
                    entityId: job.id,
                  })
                }
              />
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}

function SectionHeader({ icon, title, action, onClick }: { icon: React.ReactNode; title: string; action: string; onClick: () => void }) {
  const { theme } = useTheme();
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span style={{ color: theme.colors.primary[500] }}>{icon}</span>
        <h3 className="text-base font-semibold" style={{ color: theme.colors.foreground.primary }}>
          {title}
        </h3>
      </div>
      <button type="button" onClick={onClick} className="text-xs font-medium" style={{ color: theme.colors.primary[600] }}>
        {action}
      </button>
    </div>
  );
}

function ItemButton({ item, onClick }: { item: DashboardItem; onClick: () => void }) {
  const { theme } = useTheme();
  return (
    <button type="button" onClick={onClick} className="w-full rounded-lg px-3 py-2.5 text-left" style={{ background: theme.colors.background.tertiary }}>
      <div className="flex items-center gap-2">
        <FileText size={14} style={{ color: theme.colors.foreground.tertiary }} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium" style={{ color: theme.colors.foreground.primary }}>
          {item.title}
        </span>
      </div>
      <div className="mt-1 truncate pl-6 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
        {item.meta}
      </div>
    </button>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  const { theme } = useTheme();
  return (
    <div className="rounded-lg p-3 text-center" style={{ background: theme.colors.background.tertiary }}>
      <div className="text-lg font-semibold" style={{ color: theme.colors.foreground.primary }}>
        {value}
      </div>
      <div className="mt-1 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
        {label}
      </div>
    </div>
  );
}

function EmptyLine({ text }: { text: string }) {
  const { theme } = useTheme();
  return (
    <div className="rounded-lg px-4 py-8 text-center text-sm" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.tertiary }}>
      {text}
    </div>
  );
}
