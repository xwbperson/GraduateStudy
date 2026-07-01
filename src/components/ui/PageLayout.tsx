import type { CSSProperties, ReactNode } from 'react';
import { useTheme } from '@/hooks/useTheme';

export function useSurfaceStyle(extra?: CSSProperties): CSSProperties {
  const { theme, isGlass } = useTheme();
  return {
    background: theme.card.background,
    border: `1px solid ${theme.colors.border.default}`,
    boxShadow: isGlass ? theme.card.shadow : '0 1px 2px rgba(15, 23, 42, 0.05)',
    backdropFilter: isGlass ? theme.card.blur : undefined,
    WebkitBackdropFilter: isGlass ? theme.card.blur : undefined,
    ...extra,
  };
}

export function PageShell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1500px] space-y-4 pb-8 ${className}`}>{children}</div>;
}

export function Surface({
  children,
  className = '',
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const surfaceStyle = useSurfaceStyle(style);
  return (
    <section className={`theme-surface overflow-hidden rounded-lg transition-all duration-200 ${className}`} style={surfaceStyle}>
      {children}
    </section>
  );
}

export function SurfaceHeader({
  title,
  subtitle,
  action,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <div
      className={`flex items-center justify-between gap-4 ${compact ? 'px-4 py-3' : 'px-5 py-4'}`}
      style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
    >
      <div className="min-w-0">
        <h3 className="truncate text-base font-semibold" style={{ color: theme.colors.foreground.primary }}>
          {title}
        </h3>
        {subtitle && (
          <p className="mt-1 truncate text-sm" style={{ color: theme.colors.foreground.tertiary }}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

export function SegmentedTabs<T extends string>({
  tabs,
  active,
  onChange,
  className = '',
}: {
  tabs: Array<{ id: T; label: string; count?: number }>;
  active: T;
  onChange: (tab: T) => void;
  className?: string;
}) {
  const { theme } = useTheme();
  return (
    <div
      className={`flex w-fit gap-1 rounded-lg p-1 ${className}`}
      style={{
        background: theme.colors.background.tertiary,
        border: `1px solid ${theme.colors.border.default}`,
      }}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className="flex h-9 items-center gap-2 rounded-md px-4 text-sm font-medium transition-all duration-200"
          style={{
            background: active === tab.id ? theme.colors.primary[500] : 'transparent',
            color: active === tab.id ? '#fff' : theme.colors.foreground.secondary,
            boxShadow: active === tab.id ? '0 1px 2px rgba(37, 99, 235, 0.24)' : 'none',
          }}
        >
          {tab.label}
          {typeof tab.count === 'number' && (
            <span
              className="rounded-full px-2 py-0.5 text-xs"
              style={{
                background: active === tab.id ? theme.colors.primary[100] : theme.colors.border.default,
                color: active === tab.id ? theme.colors.primary[700] : theme.colors.foreground.tertiary,
              }}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function TwoPaneLayout({
  children,
  sidebar,
  sidebarWidth = 340,
  minHeight = 640,
}: {
  children: ReactNode;
  sidebar: ReactNode;
  sidebarWidth?: number;
  minHeight?: number;
}) {
  return (
    <div
      className="grid gap-4"
      style={{
        gridTemplateColumns: `${sidebarWidth}px minmax(0, 1fr)`,
        minHeight,
      }}
    >
      {sidebar}
      {children}
    </div>
  );
}
