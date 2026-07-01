import { useCallback, useEffect, useState } from 'react';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { ToastViewport } from '@/components/ui/ToastViewport';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { useTheme } from '@/hooks/useTheme';
import { useViewStore } from '@/stores/viewStore';
import { usePlanStore } from '@/stores/planStore';
import { useKnowledgeStore } from '@/stores/knowledgeStore';
import { useNoteStore } from '@/stores/noteStore';
import { useFileStore } from '@/stores/fileStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useCareerStore } from '@/stores/careerStore';
import { useResearchStore } from '@/stores/researchStore';
import { dbService, isElectronAvailable } from '@/lib/dbService';
import { appLogger } from '@/lib/appLogger';
import { resolveWorkspaceStartup } from '@/lib/workspaceStartup';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { PlanView } from '@/features/plan/PlanView';
import { KnowledgeView } from '@/features/knowledge/KnowledgeView';
import { ResearchView } from '@/features/research/ResearchView';
import { AssetsView } from '@/features/assets/AssetsView';
import { CareerView } from '@/features/career/CareerView';
import { SettingsView } from '@/features/settings/SettingsView';
import { WorkspaceOnboarding } from '@/features/onboarding/WorkspaceOnboarding';

function isDesktopLaunch(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('desktop') === '1';
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function waitForElectronApi(): Promise<boolean> {
  for (let attempt = 0; attempt < 16; attempt += 1) {
    if (isElectronAvailable()) {
      appLogger.info('waitForElectronApi: available.', { attempt: attempt + 1 });
      return true;
    }
    await delay(125);
  }
  const available = isElectronAvailable();
  appLogger.warn('waitForElectronApi: finished.', { available });
  return available;
}

async function waitForDatabaseReady(): Promise<boolean> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    appLogger.info('waitForDatabaseReady: attempt.', { attempt: attempt + 1 });
    if (await dbService.ensureReady()) {
      appLogger.info('waitForDatabaseReady: ready.', { attempt: attempt + 1 });
      return true;
    }
    await delay(180 * (attempt + 1));
  }
  appLogger.error('waitForDatabaseReady: failed.');
  return false;
}

function AppContent() {
  const { theme, isGlass } = useTheme();
  const { activeView } = useViewStore();
  const { fetchPlans, fetchTasks, fetchCountdowns } = usePlanStore();
  const { fetchPapers, fetchQuestions, fetchInspirations } = useKnowledgeStore();
  const { fetchNotes } = useNoteStore();
  const { fetchFiles } = useFileStore();
  const { fetchCareerData } = useCareerStore();
  const { fetchResearchData } = useResearchStore();
  const { rootPath, setRootPath } = useWorkspaceStore();
  const [initialized, setInitialized] = useState(false);
  const [startupError, setStartupError] = useState('');
  const [reloadingWorkspace, setReloadingWorkspace] = useState(false);
  const [settingWorkspace, setSettingWorkspace] = useState(false);
  const desktopLaunch = isDesktopLaunch();

  const fetchAllData = useCallback(async () => {
    appLogger.info('fetchAllData: start.');
    await Promise.all([
      fetchPlans(),
      fetchTasks(),
      fetchCountdowns(),
      fetchPapers(),
      fetchQuestions(),
      fetchInspirations(),
      fetchNotes(),
      fetchFiles(),
      fetchCareerData(),
      fetchResearchData(),
    ]);
    appLogger.info('fetchAllData: complete.');
  }, [
    fetchPlans,
    fetchTasks,
    fetchCountdowns,
    fetchPapers,
    fetchQuestions,
    fetchInspirations,
    fetchNotes,
    fetchFiles,
    fetchCareerData,
    fetchResearchData,
  ]);

  const reloadWorkspaceData = useCallback(async () => {
    appLogger.info('reloadWorkspaceData: start.');
    setReloadingWorkspace(true);
    setStartupError('');
    try {
      const hasElectronApi = await waitForElectronApi();
      if (!hasElectronApi) {
        console.warn('Electron API is not available. Workspace reload skipped.');
        return;
      }

      const restarted = await dbService.restartWorkspace();
      appLogger.info('reloadWorkspaceData: restartWorkspace complete.', { restarted });
      if (!restarted) {
        console.error('Workspace database restart did not complete.');
        const ready = await waitForDatabaseReady();
        if (!ready) {
          setStartupError('数据库暂时无法连接，可能仍被其他 Graduate OS 窗口占用。请关闭旧窗口后重试。');
          return;
        }
      }
      const mainProcessPath = await dbService.getRootPath();
      appLogger.info('reloadWorkspaceData: root path after restart.', { mainProcessPath });
      const workspace = resolveWorkspaceStartup(mainProcessPath, rootPath);
      if (workspace.rootPath) {
        setRootPath(workspace.rootPath);
      }
      await fetchAllData();
      setStartupError('');
      setInitialized(true);
      appLogger.info('reloadWorkspaceData: complete.');
    } catch (error) {
      console.error('Failed to reload workspace data:', error);
      appLogger.error('reloadWorkspaceData: failed.', error instanceof Error ? error.message : String(error));
      setStartupError('重新载入数据库失败，请确认项目根目录可访问且没有旧窗口占用。');
    } finally {
      setReloadingWorkspace(false);
    }
  }, [fetchAllData, rootPath, setRootPath]);

  const handleInitialWorkspaceSetup = useCallback(async () => {
    setSettingWorkspace(true);
    setStartupError('');

    try {
      const hasElectronApi = await waitForElectronApi();
      if (!hasElectronApi) {
        setStartupError('文件和数据库操作需要在 Graduate OS 桌面应用中使用。');
        return;
      }

      const selectedPath = await dbService.selectDirectory();
      if (!selectedPath) return;

      const switched = await dbService.setRootPath(selectedPath, false);
      if (!switched) {
        setStartupError('项目根目录设置失败，请确认该文件夹可访问后重试。');
        return;
      }

      setRootPath(selectedPath);
      const ready = await waitForDatabaseReady();
      if (!ready) {
        setStartupError('数据库暂时无法连接，请确认项目根目录可访问且没有旧窗口占用。');
        return;
      }

      await fetchAllData();
      setStartupError('');
      setInitialized(true);
    } catch (error) {
      console.error('Failed to set initial workspace root:', error);
      appLogger.error('handleInitialWorkspaceSetup: failed.', error instanceof Error ? error.message : String(error));
      setStartupError('项目根目录设置失败，请查看日志后重试。');
    } finally {
      setSettingWorkspace(false);
    }
  }, [fetchAllData, setRootPath]);

  useEffect(() => {
    let cancelled = false;

    const initApp = async () => {
      appLogger.info('initApp: start.');
      const hasElectronApi = await waitForElectronApi();
      if (cancelled) return;

      if (!hasElectronApi) {
        console.warn('Electron API is not available. Database-backed features are disabled.');
        setInitialized(true);
        return;
      }

      const mainProcessPath = await dbService.getRootPath();
      appLogger.info('initApp: root path loaded.', { mainProcessPath });
      if (cancelled) return;
      const workspace = resolveWorkspaceStartup(mainProcessPath, rootPath);

      if (!workspace.rootPath) {
        if (!cancelled) setInitialized(true);
        return;
      }

      if (workspace.shouldWriteRootPathToMain) {
        await dbService.setRootPath(workspace.rootPath, false);
      }

      setRootPath(workspace.rootPath);
      const ready = await waitForDatabaseReady();
      appLogger.info('initApp: database ready result.', { ready });
      if (!ready) {
        console.error('Workspace database did not become ready during startup.');
        if (!cancelled) setStartupError('数据库暂时无法连接，可能仍被其他 Graduate OS 窗口占用。请关闭旧窗口后点击顶部刷新。');
        return;
      }
      await fetchAllData();
      if (!cancelled) {
        setStartupError('');
        setInitialized(true);
        appLogger.info('initApp: complete.');
      }
    };

    initApp().catch((error) => {
      console.error('Failed to initialize app:', error);
      appLogger.error('initApp: failed.', error instanceof Error ? error.message : String(error));
      if (!cancelled) setStartupError('启动数据库失败，请确认项目根目录可访问且没有旧窗口占用。');
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />;
      case 'plan':
        return <PlanView />;
      case 'knowledge':
        return <KnowledgeView />;
      case 'research':
        return <ResearchView />;
      case 'assets':
        return <AssetsView />;
      case 'career':
        return <CareerView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  const needsWorkspaceSetup = desktopLaunch && initialized && !rootPath;

  if (needsWorkspaceSetup) {
    return (
      <div
        className="min-h-screen transition-all duration-300"
        style={{
          background: theme.colors.background.primary,
        }}
      >
        <WorkspaceOnboarding
          busy={settingWorkspace}
          error={startupError}
          onSelectWorkspace={handleInitialWorkspaceSetup}
        />
        <ToastViewport />
      </div>
    );
  }

  return (
    <div
      className="flex h-screen overflow-hidden transition-all duration-300"
      style={{
        background: theme.colors.background.primary,
      }}
    >
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Topbar onReloadWorkspace={reloadWorkspaceData} reloadingWorkspace={reloadingWorkspace} />
        <main
          className="flex-1 overflow-y-auto px-5 py-5 transition-all duration-200"
          style={{
            background: isGlass ? 'transparent' : theme.colors.background.primary,
          }}
        >
          {!initialized && desktopLaunch ? (
            <div className="h-full flex items-center justify-center">
              <div
                className="rounded-xl px-5 py-4 text-sm"
                style={{
                  background: theme.card.background,
                  border: `1px solid ${theme.colors.border.default}`,
                  color: theme.colors.foreground.secondary,
                }}
              >
                {startupError || '正在连接桌面数据库...'}
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-[1500px]">
              {renderView()}
            </div>
          )}
        </main>
      </div>
      <ToastViewport />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;
