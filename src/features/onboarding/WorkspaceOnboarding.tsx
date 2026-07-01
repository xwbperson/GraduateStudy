import { FolderOpen, HardDrive, MoveRight, ShieldCheck } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useSurfaceStyle } from '@/components/ui/PageLayout';

type WorkspaceOnboardingProps = {
  busy: boolean;
  error?: string;
  onSelectWorkspace: () => void;
};

export function WorkspaceOnboarding({ busy, error, onSelectWorkspace }: WorkspaceOnboardingProps) {
  const { theme } = useTheme();
  const surfaceStyle = useSurfaceStyle();

  return (
    <div className="flex h-screen items-center justify-center px-6 py-8">
      <section
        className="theme-surface grid w-full max-w-[1040px] grid-cols-[minmax(0,1fr)_360px] overflow-hidden rounded-lg"
        style={surfaceStyle}
      >
        <div className="p-9">
          <div
            className="mb-6 flex h-12 w-12 items-center justify-center rounded-lg"
            style={{ background: theme.colors.primary[500], color: '#fff' }}
          >
            <HardDrive size={24} />
          </div>
          <h1 className="text-3xl font-semibold tracking-normal" style={{ color: theme.colors.foreground.primary }}>
            设置项目根目录
          </h1>
          <p className="mt-3 max-w-[640px] text-base leading-7" style={{ color: theme.colors.foreground.secondary }}>
            第一次使用 Graduate OS 时，需要先选择一个文件夹作为项目根目录。数据库、笔记、文献、成果材料和导入文件都会保存在这里，之后迁移设备时可以直接迁移整个目录。
          </p>

          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { icon: FolderOpen, title: '集中存储', text: '所有项目数据都进入同一个工作区。' },
              { icon: ShieldCheck, title: '便于迁移', text: '换设备时复制根目录即可继续使用。' },
              { icon: MoveRight, title: '可随时切换', text: '后续可在设置与同步里更换目录。' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-lg p-4"
                  style={{
                    background: theme.colors.background.tertiary,
                    border: `1px solid ${theme.colors.border.default}`,
                  }}
                >
                  <Icon size={18} style={{ color: theme.colors.primary[500] }} />
                  <div className="mt-3 text-sm font-semibold" style={{ color: theme.colors.foreground.primary }}>
                    {item.title}
                  </div>
                  <div className="mt-1 text-xs leading-5" style={{ color: theme.colors.foreground.tertiary }}>
                    {item.text}
                  </div>
                </div>
              );
            })}
          </div>

          {error && (
            <div
              className="mt-6 rounded-lg px-4 py-3 text-sm"
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.18)',
                color: '#dc2626',
              }}
            >
              {error}
            </div>
          )}
        </div>

        <aside
          className="flex flex-col justify-between p-7"
          style={{
            background: theme.colors.background.secondary,
            borderLeft: `1px solid ${theme.colors.border.default}`,
          }}
        >
          <div>
            <div className="text-sm font-semibold" style={{ color: theme.colors.foreground.primary }}>
              推荐目录
            </div>
            <div
              className="mt-3 rounded-lg px-4 py-3 font-mono text-sm"
              style={{
                background: theme.input.background,
                border: `1px solid ${theme.input.border}`,
                color: theme.colors.foreground.secondary,
              }}
            >
              D:\GraduateOS-data
            </div>
            <p className="mt-3 text-sm leading-6" style={{ color: theme.colors.foreground.tertiary }}>
              也可以选择移动硬盘、同步盘或任意你方便备份的位置。建议不要放在系统临时目录。
            </p>
          </div>

          <button
            type="button"
            onClick={onSelectWorkspace}
            disabled={busy}
            className="mt-8 flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              background: theme.colors.primary[500],
              color: '#fff',
              boxShadow: '0 10px 24px rgba(37, 99, 235, 0.22)',
            }}
          >
            <FolderOpen size={17} />
            {busy ? '正在设置...' : '选择项目根目录'}
          </button>
        </aside>
      </section>
    </div>
  );
}
