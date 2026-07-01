import { useEffect, useRef, useState, useCallback, type ChangeEvent } from 'react';
import { PageShell, useSurfaceStyle } from '@/components/ui/PageLayout';
import { useTheme } from '@/hooks/useTheme';
import { themeList } from '@/themes';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { usePlanStore } from '@/stores/planStore';
import { useKnowledgeStore } from '@/stores/knowledgeStore';
import { useNoteStore } from '@/stores/noteStore';
import { useFileStore } from '@/stores/fileStore';
import { useCareerStore } from '@/stores/careerStore';
import { useResearchStore } from '@/stores/researchStore';
import { useToastStore } from '@/stores/toastStore';
import { backupService, dbService } from '@/lib/dbService';

const themeDescriptions: Record<string, string> = {
  light: '清爽明亮，适合日常录入与长时间阅读。',
  warm: '暖白底色配低饱和绿，适合夜间阅读和长时间写作。',
  dark: '低亮深色，适合夜间整理文献和代码材料。',
  academic: '纸张感和墨绿色强调，偏论文、资料和学术工作台。',
  monochrome: '黑白高对比，接近命令行风格，适合强专注场景。',
  glassmorphism: '渐变背景、磨砂玻璃和半透明层级，适合现代桌面体验。',
};

function formatBackupTime(isoTime: string): string {
  const date = new Date(isoTime);
  if (Number.isNaN(date.getTime())) return '未知时间';
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function SettingsView() {
  const { theme, themeName, setTheme } = useTheme();
  const { rootPath, setRootPath, setBackupInfo, getBackupInfo } = useWorkspaceStore();
  const { showToast } = useToastStore();
  const { fetchPlans, fetchTasks, fetchCountdowns } = usePlanStore();
  const { fetchPapers, fetchQuestions, fetchInspirations } = useKnowledgeStore();
  const { fetchNotes } = useNoteStore();
  const { fetchFiles } = useFileStore();
  const { fetchCareerData } = useCareerStore();
  const { fetchResearchData } = useResearchStore();
  const [showMigrateDialog, setShowMigrateDialog] = useState(false);
  const [migrateTargetPath, setMigrateTargetPath] = useState('');
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const themeScrollerRef = useRef<HTMLDivElement | null>(null);
  const backupInfo = getBackupInfo(rootPath);
  const cardStyle = useSurfaceStyle();

  // 重新加载所有数据
  const reloadAllData = useCallback(async () => {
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

  const handleThemeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const name = e.target.value;
    setTheme(name);
  };

  useEffect(() => {
    const scroller = themeScrollerRef.current;
    if (!scroller) return undefined;

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

      const maxScrollLeft = scroller.scrollWidth - scroller.clientWidth;
      if (maxScrollLeft <= 0) return;

      const scrollingLeft = event.deltaY < 0;
      const scrollingRight = event.deltaY > 0;
      const atLeftEdge = scroller.scrollLeft <= 0;
      const atRightEdge = scroller.scrollLeft >= maxScrollLeft - 1;

      if ((scrollingLeft && atLeftEdge) || (scrollingRight && atRightEdge)) return;

      event.preventDefault();
      scroller.scrollLeft += event.deltaY;
    };

    scroller.addEventListener('wheel', handleWheel, { passive: false });
    return () => scroller.removeEventListener('wheel', handleWheel);
  }, []);

  // 选择新项目（不复制当前工作区）
  const handleSelectProject = async () => {
    try {
      const selectedPath = await dbService.selectDirectory();
      if (selectedPath) {
        // 1. 先让主进程切换数据库
        await dbService.setRootPath(selectedPath, false);
        // 2. 更新本地状态
        setRootPath(selectedPath);
        // 3. 等待数据加载完成
        await reloadAllData();
      }
    } catch (error) {
      console.error('选择文件夹失败:', error);
      showToast('选择文件夹失败，请重试。', 'error');
    }
  };

  // 转移项目数据（复制工作区目录并切换根目录）
  const handleMigrateDatabase = async () => {
    try {
      const selectedPath = await dbService.selectDirectory();
      if (selectedPath && selectedPath !== rootPath) {
        setMigrateTargetPath(selectedPath);
        setShowMigrateDialog(true);
      }
    } catch (error) {
      console.error('选择文件夹失败:', error);
      showToast('选择文件夹失败，请重试。', 'error');
    }
  };

  const handleConfirmMigrate = async () => {
    if (!migrateTargetPath) return;
    
    try {
      // 1. 先让主进程迁移并切换数据库
      await dbService.setRootPath(migrateTargetPath, true);
      // 2. 更新本地状态
      setRootPath(migrateTargetPath);
      setShowMigrateDialog(false);
      setMigrateTargetPath('');
      // 3. 等待数据加载完成
      await reloadAllData();
      showToast('项目数据已成功转移到新目录。', 'success');
    } catch (error) {
      console.error('转移项目数据失败:', error);
      showToast('转移项目数据失败，请查看日志。', 'error');
    }
  };

  const handleCancelMigrate = () => {
    setShowMigrateDialog(false);
    setMigrateTargetPath('');
  };

  const handleCreateBackup = async () => {
    setBackupBusy(true);
    setBackupMessage('');
    try {
      const result = await backupService.createBackup();
      if (!result.canceled) {
        if (result.success && result.backupPath) {
          setBackupInfo(rootPath, result.backupPath);
        }
        setBackupMessage(result.success && result.backupPath ? `备份完成：${result.backupPath}` : result.message);
      }
    } catch (error) {
      console.error('创建备份失败:', error);
      setBackupMessage('创建备份失败，请查看日志。');
      showToast('创建备份失败，请查看日志。', 'error');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreBackup = async () => {
    setBackupBusy(true);
    setBackupMessage('');
    try {
      const result = await backupService.restoreBackup();
      if (result.canceled) return;

      if (result.success && result.restoredPath) {
        setRootPath(result.restoredPath);
        if (result.backupPath) {
          setBackupInfo(result.restoredPath, result.backupPath);
        }
        await reloadAllData();
        setBackupMessage(`恢复完成，当前项目已切换到：${result.restoredPath}`);
        return;
      }

      setBackupMessage(result.message);
    } catch (error) {
      console.error('恢复备份失败:', error);
      setBackupMessage('恢复备份失败，请查看日志。');
      showToast('恢复备份失败，请查看日志。', 'error');
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <PageShell>
      {/* 转移项目数据确认对话框 */}
      {showMigrateDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)' }}
          onClick={handleCancelMigrate}
        >
          <div
            className="w-[500px] rounded-2xl overflow-hidden shadow-xl"
            style={{ background: theme.card.background }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b" style={{ borderColor: theme.colors.border.default }}>
              <h3 className="text-lg font-semibold" style={{ color: theme.colors.foreground.primary }}>
                转移项目数据
              </h3>
            </div>
            <div className="px-6 py-5">
              <p className="text-sm mb-4" style={{ color: theme.colors.foreground.secondary }}>
                将把当前项目数据复制到新目录并切换工作区。如果新目录已有同名文件，将直接覆盖。
              </p>
              <div className="p-3 rounded-lg" style={{ background: theme.colors.background.tertiary }}>
                <div className="mb-2">
                  <span className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>原目录：</span>
                  <span className="text-sm font-medium" style={{ color: theme.colors.foreground.primary }}>{rootPath || '未设置'}</span>
                </div>
                <div>
                  <span className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>新目录：</span>
                  <span className="text-sm font-medium" style={{ color: theme.colors.foreground.primary }}>{migrateTargetPath}</span>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-3" style={{ borderColor: theme.colors.border.default }}>
              <button
                onClick={handleCancelMigrate}
                className="px-5 py-2.5 rounded-lg text-sm font-medium"
                style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary }}
              >
                取消
              </button>
              <button
                onClick={handleConfirmMigrate}
                className="px-5 py-2.5 rounded-lg text-sm font-medium"
                style={{ background: theme.colors.primary[500], color: '#fff' }}
              >
                确认转移
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 主题设置 */}
      <div
        className="theme-surface rounded-xl overflow-hidden"
        style={cardStyle}
      >
        <div className="px-6 py-4" style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}>
          <h3 className="text-lg font-semibold" style={{ color: theme.colors.foreground.primary }}>主题设置</h3>
          <p className="text-sm mt-1" style={{ color: theme.colors.foreground.tertiary }}>选择您喜欢的主题风格</p>
        </div>
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium mb-1" style={{ color: theme.colors.foreground.primary }}>当前主题</div>
              <div className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>选择主题以更改界面外观</div>
            </div>
            <select
              value={themeName}
              onChange={handleThemeChange}
              className="px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
              style={{ background: theme.input.background, border: `1px solid ${theme.input.border}`, color: theme.input.text, minWidth: '180px' }}
            >
              {themeList.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div
            ref={themeScrollerRef}
            className="mt-6 flex gap-3 overflow-x-auto overscroll-x-contain pb-2"
          >
            {themeList.map((t) => {
              const isActive = themeName === t.name;
              return (
                <button
                  type="button"
                  key={t.name}
                  className="w-[260px] flex-shrink-0 p-3 rounded-lg text-left transition-all duration-200"
                  style={{
                    background: isActive ? theme.colors.primary[50] : theme.colors.background.tertiary,
                    border: `2px solid ${isActive ? theme.colors.primary[500] : theme.colors.border.default}`,
                    cursor: 'pointer',
                  }}
                  onClick={() => setTheme(t.name)}
                >
                  <div
                    className="w-full h-12 rounded mb-2 p-2"
                    style={{
                      background: t.colors.background.primary,
                      border: `1px solid ${t.colors.border.default}`,
                    }}
                  >
                    <div
                      className="h-full rounded"
                      style={{
                        background: t.card.background,
                        border: `1px solid ${t.card.border}`,
                        boxShadow: t.name === 'glassmorphism' ? 'inset 0 1px 0 rgba(255,255,255,0.45)' : t.card.shadow,
                        backdropFilter: t.name === 'glassmorphism' ? t.card.blur : undefined,
                      }}
                    />
                  </div>
                  <div className="text-xs font-medium text-center" style={{ color: isActive ? theme.colors.primary[700] : theme.colors.foreground.secondary }}>
                    {t.label}
                  </div>
                  <div className="mt-1 line-clamp-2 text-center text-[10px] leading-4" style={{ color: theme.colors.foreground.tertiary }}>
                    {themeDescriptions[t.name]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 系统设置 */}
      <div
        className="theme-surface rounded-xl overflow-hidden"
        style={cardStyle}
      >
        <div className="px-6 py-4" style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}>
          <h3 className="text-lg font-semibold" style={{ color: theme.colors.foreground.primary }}>系统设置</h3>
        </div>
        <div className="px-6">
          <div className="py-4" style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-medium" style={{ color: theme.colors.foreground.primary }}>工作区根目录</div>
                <div className="text-sm mt-1" style={{ color: theme.colors.foreground.tertiary }}>当前项目的数据存储位置</div>
              </div>
              <div
                className="px-3 py-2 rounded-lg text-sm max-w-[300px] truncate"
                style={{ background: theme.colors.background.tertiary, color: rootPath ? theme.colors.foreground.primary : theme.colors.foreground.tertiary }}
                title={rootPath || '未设置'}
              >
                {rootPath || '未设置'}
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleMigrateDatabase}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}
              >
                转移项目数据
              </button>
              <button
                onClick={handleSelectProject}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{ background: theme.button.primary.background, color: theme.button.primary.text }}
              >
                选择项目
              </button>
            </div>
            <div className="mt-2 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
              "转移项目数据"会复制当前工作区目录到新目录（覆盖同名文件），"选择项目"只切换到已有项目目录
            </div>
          </div>

          <div className="py-4" style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-medium" style={{ color: theme.colors.foreground.primary }}>完整备份与恢复</div>
                <div className="text-sm mt-1" style={{ color: theme.colors.foreground.tertiary }}>
                  将项目根目录打包为备份包；恢复时先选择备份包，再选择恢复文件夹
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-sm" style={{ background: theme.badge.gray.background, color: theme.badge.gray.text }}>
                完整工作区备份
              </span>
            </div>
            <div className="mb-3 p-3 rounded-lg text-sm" style={{ background: theme.colors.background.tertiary }}>
              <div className="flex items-center justify-between gap-4">
                <span style={{ color: theme.colors.foreground.tertiary }}>最近备份</span>
                <span className="font-medium truncate" style={{ color: theme.colors.foreground.primary }} title={backupInfo?.lastBackupPath || '尚未创建本地备份'}>
                  {backupInfo ? formatBackupTime(backupInfo.lastBackupAt) : '尚未备份'}
                </span>
              </div>
              <div className="mt-1 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
                备份包包含数据库、笔记、文献和素材文件，默认排除 backups 目录。
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleCreateBackup}
                disabled={backupBusy || !rootPath}
                className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}
              >
                {backupBusy ? '处理中...' : '创建备份'}
              </button>
              <button
                onClick={handleRestoreBackup}
                disabled={backupBusy}
                className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                style={{ background: theme.button.primary.background, color: theme.button.primary.text }}
              >
                恢复备份
              </button>
            </div>
            {backupMessage && (
              <div className="mt-3 text-xs break-all" style={{ color: theme.colors.foreground.secondary }}>
                {backupMessage}
              </div>
            )}
          </div>

          {[
            { label: 'Typst 导出', desc: '作为默认 PDF 输出方向', value: '预留' },
            { label: 'AI Provider', desc: '默认关闭，保护隐私', value: '关闭' },
          ].map((item, index, arr) => (
            <div
              key={item.label}
              className="flex items-center justify-between py-4"
              style={{ borderBottom: index < arr.length - 1 ? `1px solid ${theme.colors.border.default}` : 'none' }}
            >
              <div>
                <div className="font-medium" style={{ color: theme.colors.foreground.primary }}>{item.label}</div>
                <div className="text-sm mt-1" style={{ color: theme.colors.foreground.tertiary }}>{item.desc}</div>
              </div>
              <span className="px-3 py-1 rounded-full text-sm" style={{ background: theme.badge.gray.background, color: theme.badge.gray.text }}>
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 同步演进 */}
      <div
        className="theme-surface rounded-xl overflow-hidden"
        style={cardStyle}
      >
        <div className="px-6 py-4" style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}>
          <h3 className="text-lg font-semibold" style={{ color: theme.colors.foreground.primary }}>同步演进</h3>
        </div>
        <div className="px-6">
          {[
            { label: '本地备份包', desc: '第一版当前模式', status: '当前', statusType: 'success' },
            { label: 'WebDAV 备份', desc: '同步备份包，不同步运行中的 SQLite', status: '后续', statusType: 'info' },
            { label: '结构化云同步', desc: 'UUID、version、deleted_at 和 sync_queue', status: '长期', statusType: 'gray' },
          ].map((item, index, arr) => (
            <div
              key={item.label}
              className="flex items-center justify-between py-4"
              style={{ borderBottom: index < arr.length - 1 ? `1px solid ${theme.colors.border.default}` : 'none' }}
            >
              <div>
                <div className="font-medium" style={{ color: theme.colors.foreground.primary }}>{item.label}</div>
                <div className="text-sm mt-1" style={{ color: theme.colors.foreground.tertiary }}>{item.desc}</div>
              </div>
              <span
                className="px-3 py-1 rounded-full text-sm"
                style={{
                  background: theme.badge[item.statusType as keyof typeof theme.badge].background,
                  color: theme.badge[item.statusType as keyof typeof theme.badge].text,
                }}
              >
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
