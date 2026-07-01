import { useTheme } from '@/hooks/useTheme';
import { useViewStore, ViewName } from '@/stores/viewStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const navItems: { id: ViewName; label: string; icon: string }[] = [
  { id: 'dashboard', label: '总览空间', icon: 'layout-dashboard' },
  { id: 'plan', label: '计划管理', icon: 'calendar' },
  { id: 'knowledge', label: '学术知识空间', icon: 'book-open' },
  { id: 'research', label: '科研项目空间', icon: 'flask-conical' },
  { id: 'assets', label: '资产文件空间', icon: 'folder-open' },
  { id: 'career', label: '成果求职空间', icon: 'briefcase' },
  { id: 'settings', label: '设置与同步', icon: 'settings' },
];

const iconPaths: Record<string, string> = {
  'layout-dashboard': 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'calendar': 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  'book-open': 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
  'flask-conical': 'M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2 M8.5 2h7',
  'folder-open': 'M6 20V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4z',
  'briefcase': 'M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16',
  'settings': 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
};

function formatBackupAge(isoTime: string): string {
  const time = new Date(isoTime).getTime();
  if (Number.isNaN(time)) return '未知';

  const diffMinutes = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (diffMinutes < 1) return '刚刚';
  if (diffMinutes < 60) return `${diffMinutes}分钟前`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}小时前`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}天前`;
}

export function Sidebar() {
  const { theme, isGlass } = useTheme();
  const { activeView, setView } = useViewStore();
  const { rootPath, getBackupInfo } = useWorkspaceStore();
  const backupInfo = getBackupInfo(rootPath);
  const backupReady = Boolean(backupInfo);

  return (
    <aside
      className="w-[260px] h-screen flex flex-col flex-shrink-0 transition-all duration-200"
      style={{
        background: theme.sidebar.background,
        color: theme.sidebar.text,
        borderRight: theme.sidebar.border || `1px solid ${theme.colors.border.default}`,
        backdropFilter: isGlass ? theme.sidebar.blur : undefined,
      }}
    >
      {/* 品牌头部 */}
      <div className="p-5 border-b" style={{ borderColor: isGlass ? 'rgba(255,255,255,0.2)' : theme.colors.border.default }}>
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm"
            style={{
              background: isGlass
                ? 'linear-gradient(135deg, #818cf8, #c084fc, #f472b6)'
                : theme.colors.primary[500],
              color: '#fff',
            }}
          >
            GO
          </div>
          <div>
            <h1 className="font-semibold text-sm">Graduate OS</h1>
            <p className="text-xs" style={{ color: theme.sidebar.muted }}>
              科研过程资产管理系统
            </p>
          </div>
        </div>
      </div>

      {/* 导航菜单 */}
      <nav className="flex-1 p-3 overflow-y-auto">
        <div className="mb-6">
          <div
            className="text-xs font-semibold uppercase tracking-wider px-3 mb-2"
            style={{ color: theme.sidebar.muted }}
          >
            工作空间
          </div>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium mb-1 transition-all duration-200"
              style={{
                background: activeView === item.id ? theme.sidebar.active.background : 'transparent',
                color: activeView === item.id ? theme.sidebar.active.text : theme.sidebar.text,
                transform: activeView === item.id && isGlass ? 'translateX(2px)' : undefined,
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={iconPaths[item.icon]} />
              </svg>
              <span className="flex-1 text-left">{item.label}</span>
              {activeView === item.id && isGlass && (
                <div
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: theme.colors.primary[400] }}
                />
              )}
            </button>
          ))}
        </div>
      </nav>

      {/* 底部信息 */}
      <div className="p-4 border-t" style={{ borderColor: isGlass ? 'rgba(255,255,255,0.2)' : theme.colors.border.default }}>
        <div
          className="p-3 rounded-lg"
          style={{
            background: isGlass ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)',
            backdropFilter: isGlass ? 'blur(10px)' : undefined,
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold">备份状态</span>
            <span
              className="px-2 py-0.5 rounded-full text-xs"
              style={{
                background: backupReady ? theme.badge.success.background : theme.badge.gray.background,
                color: backupReady ? theme.badge.success.text : theme.badge.gray.text,
              }}
            >
              {backupReady ? '正常' : '未备份'}
            </span>
          </div>
          <p className="text-xs truncate" style={{ color: theme.sidebar.muted }} title={backupInfo?.lastBackupPath || '尚未创建本地备份'}>
            最近备份: {backupInfo ? formatBackupAge(backupInfo.lastBackupAt) : '无'}
            <br />
            完整工作区备份包
          </p>
        </div>
      </div>
    </aside>
  );
}
