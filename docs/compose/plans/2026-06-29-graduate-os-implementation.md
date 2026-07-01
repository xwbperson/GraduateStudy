# Graduate OS 项目实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use compose:subagent (recommended) or compose:execute to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建研究生科研过程资产管理系统，实现本地优先的科研闭环管理

**Architecture:** 采用 Electron + React + TypeScript + SQLite 架构，模块化单体设计，支持后续扩展同步和AI能力

**Tech Stack:** Electron, React 18, TypeScript, SQLite (better-sqlite3), Drizzle ORM, Zustand, Tailwind CSS, Vite

## Global Constraints

- 本地优先：无网络时核心功能完整可用
- Workspace Root：数据库保存相对路径，不依赖绝对路径
- Markdown 优先：长文本用 Markdown 承载，数据库存索引和关系
- 课题聚合：实验、周报、导师反馈不做孤岛，以课题卡片聚合
- 可选增强：Typst、AI、Zotero、WebDAV 不阻塞主流程
- 渐进同步：先备份包，再 WebDAV，再结构化云同步
- 主题系统：统一接口，按需取用，新增主题只需创建新文件并注册

---

## 第一阶段：项目基础架构搭建

### Task 1: 项目初始化与开发环境搭建

**Covers:** 应用底座、开发工具链

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `electron/main.ts`
- Create: `electron/preload.ts`
- Create: `.gitignore`
- Create: `docs/compose/specs/` (spec目录)

**Interfaces:**
- Produces: 项目基础结构，开发服务器，Electron 主进程

- [ ] **Step 1: 初始化 package.json**

```json
{
  "name": "graduate-os",
  "version": "0.1.0",
  "description": "研究生科研过程资产管理系统",
  "main": "dist-electron/main.js",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build && electron-builder",
    "preview": "vite preview",
    "lint": "eslint src --ext ts,tsx",
    "test": "vitest"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.4.0",
    "better-sqlite3": "^9.0.0",
    "drizzle-orm": "^0.28.0",
    "react-router-dom": "^6.20.0",
    "lucide-react": "^0.294.0",
    "clsx": "^2.0.0",
    "tailwind-merge": "^2.0.0"
  },
  "devDependencies": {
    "@types/better-sqlite3": "^7.6.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "autoprefixer": "^10.4.0",
    "electron": "^28.0.0",
    "electron-builder": "^24.0.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "vitest": "^1.0.0"
  }
}
```

- [ ] **Step 2: 配置 TypeScript**

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 3: 配置 Vite**

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron';
import renderer from 'vite-plugin-electron-renderer';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    electron([
      {
        entry: 'electron/main.ts',
      },
      {
        entry: 'electron/preload.ts',
        onstart(options) {
          options.reload();
        },
      },
    ]),
    renderer(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

- [ ] **Step 4: 创建 Electron 主进程**

```typescript
// electron/main.ts
import { app, BrowserWindow } from 'electron';
import path from 'path';

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
```

- [ ] **Step 5: 配置 Tailwind CSS**

```javascript
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans SC', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
```

- [ ] **Step 6: 创建基础目录结构**

```
src/
├── components/          # 通用组件
│   ├── ui/             # 基础UI组件
│   └── layout/         # 布局组件
├── features/           # 功能模块
│   ├── dashboard/      # 总览空间
│   ├── knowledge/      # 学术知识空间
│   ├── research/       # 科研项目空间
│   ├── assets/         # 资产文件空间
│   ├── career/         # 成果求职空间
│   └── settings/       # 设置与同步
├── hooks/              # 自定义hooks
├── lib/                # 工具函数
├── stores/             # Zustand状态管理
├── types/              # TypeScript类型定义
├── themes/             # 主题配置
└── App.tsx             # 主应用组件
```

- [ ] **Step 7: 运行开发服务器验证**

```bash
npm install
npm run dev
```

Expected: 浏览器打开 http://localhost:5173 显示空白页面

- [ ] **Step 8: 提交代码**

```bash
git init
git add .
git commit -m "feat: initialize project with Electron + React + TypeScript"
```

---

### Task 2: 主题系统搭建

**Covers:** 主题切换功能、设计系统

**Files:**
- Create: `src/types/theme.ts`
- Create: `src/themes/default.ts`
- Create: `src/themes/dark.ts`
- Create: `src/themes/index.ts`
- Create: `src/stores/themeStore.ts`
- Create: `src/hooks/useTheme.ts`
- Create: `src/components/ui/ThemeProvider.tsx`

**Interfaces:**
- Produces: 主题配置接口、主题切换hook、ThemeProvider组件

- [ ] **Step 1: 定义主题类型接口**

```typescript
// src/types/theme.ts
export interface ThemeColors {
  // 背景色
  background: {
    primary: string;
    secondary: string;
    tertiary: string;
  };
  // 前景色
  foreground: {
    primary: string;
    secondary: string;
    tertiary: string;
  };
  // 主色调
  primary: {
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
  };
  // 语义色
  semantic: {
    success: string;
    warning: string;
    error: string;
    info: string;
  };
  // 边框
  border: {
    default: string;
    strong: string;
  };
}

export interface ThemeCard {
  background: string;
  border: string;
  shadow: string;
  hover: {
    background: string;
    border: string;
  };
}

export interface ThemeButton {
  primary: {
    background: string;
    text: string;
    hover: {
      background: string;
    };
  };
  secondary: {
    background: string;
    text: string;
    border: string;
    hover: {
      background: string;
    };
  };
  ghost: {
    background: string;
    text: string;
    hover: {
      background: string;
    };
  };
}

export interface ThemeSidebar {
  background: string;
  text: string;
  muted: string;
  active: {
    background: string;
    text: string;
  };
  hover: {
    background: string;
  };
}

export interface ThemeTable {
  header: {
    background: string;
    text: string;
  };
  row: {
    background: string;
    hover: string;
    border: string;
  };
}

export interface ThemeInput {
  background: string;
  border: string;
  text: string;
  placeholder: string;
  focus: {
    border: string;
    ring: string;
  };
}

export interface ThemeBadge {
  success: {
    background: string;
    text: string;
  };
  warning: {
    background: string;
    text: string;
  };
  error: {
    background: string;
    text: string;
  };
  info: {
    background: string;
    text: string;
  };
  purple: {
    background: string;
    text: string;
  };
  gray: {
    background: string;
    text: string;
  };
}

export interface Theme {
  name: string;
  colors: ThemeColors;
  card: ThemeCard;
  button: ThemeButton;
  sidebar: ThemeSidebar;
  table: ThemeTable;
  input: ThemeInput;
  badge: ThemeBadge;
}
```

- [ ] **Step 2: 创建默认主题**

```typescript
// src/themes/default.ts
import { Theme } from '@/types/theme';

export const defaultTheme: Theme = {
  name: 'default',
  colors: {
    background: {
      primary: '#f9fafb',
      secondary: '#ffffff',
      tertiary: '#f3f4f6',
    },
    foreground: {
      primary: '#111827',
      secondary: '#4b5563',
      tertiary: '#9ca3af',
    },
    primary: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
    },
    semantic: {
      success: '#22c55e',
      warning: '#f59e0b',
      error: '#ef4444',
      info: '#3b82f6',
    },
    border: {
      default: '#e5e7eb',
      strong: '#d1d5db',
    },
  },
  card: {
    background: '#ffffff',
    border: '#e5e7eb',
    shadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    hover: {
      background: '#f9fafb',
      border: '#d1d5db',
    },
  },
  button: {
    primary: {
      background: '#2563eb',
      text: '#ffffff',
      hover: {
        background: '#1d4ed8',
      },
    },
    secondary: {
      background: '#ffffff',
      text: '#374151',
      border: '#d1d5db',
      hover: {
        background: '#f9fafb',
      },
    },
    ghost: {
      background: 'transparent',
      text: '#4b5563',
      hover: {
        background: '#f3f4f6',
      },
    },
  },
  sidebar: {
    background: '#111827',
    text: '#f9fafb',
    muted: '#9ca3af',
    active: {
      background: 'rgba(59, 130, 246, 0.2)',
      text: '#ffffff',
    },
    hover: {
      background: 'rgba(255, 255, 255, 0.08)',
    },
  },
  table: {
    header: {
      background: '#f9fafb',
      text: '#6b7280',
    },
    row: {
      background: '#ffffff',
      hover: '#f9fafb',
      border: '#f3f4f6',
    },
  },
  input: {
    background: '#f9fafb',
    border: '#d1d5db',
    text: '#111827',
    placeholder: '#9ca3af',
    focus: {
      border: '#3b82f6',
      ring: 'rgba(59, 130, 246, 0.2)',
    },
  },
  badge: {
    success: {
      background: '#dcfce7',
      text: '#15803d',
    },
    warning: {
      background: '#fef3c7',
      text: '#d97706',
    },
    error: {
      background: '#fee2e2',
      text: '#dc2626',
    },
    info: {
      background: '#dbeafe',
      text: '#1d4ed8',
    },
    purple: {
      background: '#f3e8ff',
      text: '#9333ea',
    },
    gray: {
      background: '#f3f4f6',
      text: '#4b5563',
    },
  },
};
```

- [ ] **Step 3: 创建深色主题**

```typescript
// src/themes/dark.ts
import { Theme } from '@/types/theme';

export const darkTheme: Theme = {
  name: 'dark',
  colors: {
    background: {
      primary: '#111827',
      secondary: '#1f2937',
      tertiary: '#374151',
    },
    foreground: {
      primary: '#f9fafb',
      secondary: '#d1d5db',
      tertiary: '#9ca3af',
    },
    primary: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
    },
    semantic: {
      success: '#22c55e',
      warning: '#f59e0b',
      error: '#ef4444',
      info: '#3b82f6',
    },
    border: {
      default: '#374151',
      strong: '#4b5563',
    },
  },
  card: {
    background: '#1f2937',
    border: '#374151',
    shadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
    hover: {
      background: '#374151',
      border: '#4b5563',
    },
  },
  button: {
    primary: {
      background: '#2563eb',
      text: '#ffffff',
      hover: {
        background: '#1d4ed8',
      },
    },
    secondary: {
      background: '#1f2937',
      text: '#d1d5db',
      border: '#4b5563',
      hover: {
        background: '#374151',
      },
    },
    ghost: {
      background: 'transparent',
      text: '#d1d5db',
      hover: {
        background: '#374151',
      },
    },
  },
  sidebar: {
    background: '#0f172a',
    text: '#f1f5f9',
    muted: '#94a3b8',
    active: {
      background: 'rgba(59, 130, 246, 0.3)',
      text: '#ffffff',
    },
    hover: {
      background: 'rgba(255, 255, 255, 0.1)',
    },
  },
  table: {
    header: {
      background: '#1f2937',
      text: '#9ca3af',
    },
    row: {
      background: '#111827',
      hover: '#1f2937',
      border: '#1f2937',
    },
  },
  input: {
    background: '#1f2937',
    border: '#4b5563',
    text: '#f9fafb',
    placeholder: '#6b7280',
    focus: {
      border: '#3b82f6',
      ring: 'rgba(59, 130, 246, 0.3)',
    },
  },
  badge: {
    success: {
      background: 'rgba(34, 197, 94, 0.2)',
      text: '#4ade80',
    },
    warning: {
      background: 'rgba(245, 158, 11, 0.2)',
      text: '#fbbf24',
    },
    error: {
      background: 'rgba(239, 68, 68, 0.2)',
      text: '#f87171',
    },
    info: {
      background: 'rgba(59, 130, 246, 0.2)',
      text: '#60a5fa',
    },
    purple: {
      background: 'rgba(168, 85, 247, 0.2)',
      text: '#c084fc',
    },
    gray: {
      background: 'rgba(107, 114, 128, 0.2)',
      text: '#9ca3af',
    },
  },
};
```

- [ ] **Step 4: 创建主题索引**

```typescript
// src/themes/index.ts
import { Theme } from '@/types/theme';
import { defaultTheme } from './default';
import { darkTheme } from './dark';

export const themes: Record<string, Theme> = {
  default: defaultTheme,
  dark: darkTheme,
};

export { defaultTheme } from './default';
export { darkTheme } from './dark';
```

- [ ] **Step 5: 创建主题状态管理**

```typescript
// src/stores/themeStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Theme } from '@/types/theme';
import { themes, defaultTheme } from '@/themes';

interface ThemeState {
  theme: Theme;
  themeName: string;
  setTheme: (name: string) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: defaultTheme,
      themeName: 'default',
      setTheme: (name: string) => {
        const theme = themes[name] || defaultTheme;
        set({ theme, themeName: name });
      },
    }),
    {
      name: 'graduate-os-theme',
    }
  )
);
```

- [ ] **Step 6: 创建主题 hook**

```typescript
// src/hooks/useTheme.ts
import { useThemeStore } from '@/stores/themeStore';

export function useTheme() {
  const { theme, themeName, setTheme } = useThemeStore();

  return {
    theme,
    themeName,
    setTheme,
    isDark: themeName === 'dark',
  };
}
```

- [ ] **Step 7: 创建 ThemeProvider 组件**

```typescript
// src/components/ui/ThemeProvider.tsx
import React, { useEffect } from 'react';
import { useTheme } from '@/hooks/useTheme';

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const { theme, isDark } = useTheme();

  useEffect(() => {
    // 应用主题到CSS变量
    const root = document.documentElement;
    
    // 背景色
    root.style.setProperty('--bg-primary', theme.colors.background.primary);
    root.style.setProperty('--bg-secondary', theme.colors.background.secondary);
    root.style.setProperty('--bg-tertiary', theme.colors.background.tertiary);
    
    // 前景色
    root.style.setProperty('--fg-primary', theme.colors.foreground.primary);
    root.style.setProperty('--fg-secondary', theme.colors.foreground.secondary);
    root.style.setProperty('--fg-tertiary', theme.colors.foreground.tertiary);
    
    // 主色调
    Object.entries(theme.colors.primary).forEach(([key, value]) => {
      root.style.setProperty(`--primary-${key}`, value);
    });
    
    // 语义色
    root.style.setProperty('--success', theme.colors.semantic.success);
    root.style.setProperty('--warning', theme.colors.semantic.warning);
    root.style.setProperty('--error', theme.colors.semantic.error);
    root.style.setProperty('--info', theme.colors.semantic.info);
    
    // 边框
    root.style.setProperty('--border-default', theme.colors.border.default);
    root.style.setProperty('--border-strong', theme.colors.border.strong);
    
    // 深色模式类名
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme, isDark]);

  return <>{children}</>;
}
```

- [ ] **Step 8: 运行测试验证主题切换**

```bash
npm run dev
```

Expected: 应用启动，主题系统正常工作

- [ ] **Step 9: 提交代码**

```bash
git add .
git commit -m "feat: implement theme system with dark mode support"
```

---

### Task 3: 数据库与数据访问层搭建

**Covers:** SQLite数据库、Drizzle ORM、数据模型

**Files:**
- Create: `src/lib/db/index.ts`
- Create: `src/lib/db/schema.ts`
- Create: `src/lib/db/migrations.ts`
- Create: `src/stores/` (各模块store)

**Interfaces:**
- Produces: 数据库连接、数据表定义、迁移脚本

- [ ] **Step 1: 配置 Drizzle ORM**

```typescript
// src/lib/db/index.ts
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import path from 'path';
import { app } from '@electron/remote';

const DB_PATH = path.join(app.getPath('userData'), 'graduate-os.db');

const sqlite = new Database(DB_PATH);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });
```

- [ ] **Step 2: 定义数据表 schema**

```typescript
// src/lib/db/schema.ts
import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';
import { createId } from '@paralleldrive/cuid2';

// 通用字段
const timestamps = {
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
  updatedAt: text('updated_at').notNull().default(new Date().toISOString()),
  deletedAt: text('deleted_at'),
};

// 计划表
export const plans = sqliteTable('plans', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  title: text('title').notNull(),
  type: text('type', { enum: ['three_year', 'year', 'semester', 'month', 'week'] }).notNull(),
  description: text('description'),
  startDate: text('start_date'),
  endDate: text('end_date'),
  progress: integer('progress').default(0),
  status: text('status', { enum: ['planned', 'active', 'completed', 'paused', 'archived'] }).default('planned'),
  priority: integer('priority').default(0),
  parentPlanId: text('parent_plan_id'),
  ...timestamps,
});

// 任务表
export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  planId: text('plan_id').references(() => plans.id),
  title: text('title').notNull(),
  description: text('description'),
  priority: text('priority', { enum: ['low', 'medium', 'high', 'urgent'] }).default('medium'),
  status: text('status', { enum: ['todo', 'doing', 'done', 'blocked', 'cancelled'] }).default('todo'),
  deadline: text('deadline'),
  estimateMinutes: integer('estimate_minutes'),
  completedAt: text('completed_at'),
  ...timestamps,
});

// 文献表
export const papers = sqliteTable('papers', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  title: text('title').notNull(),
  authors: text('authors'),
  year: integer('year'),
  venue: text('venue'),
  doi: text('doi'),
  url: text('url'),
  abstract: text('abstract'),
  keywords: text('keywords'),
  tags: text('tags'),
  readStatus: text('read_status', { enum: ['unread', 'skimmed', 'deep_read', 'summarized', 'cited', 'irrelevant'] }).default('unread'),
  importance: integer('importance').default(0),
  fileId: text('file_id'),
  citationBibtex: text('citation_bibtex'),
  ...timestamps,
});

// 笔记表
export const notes = sqliteTable('notes', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  title: text('title').notNull(),
  noteType: text('note_type', { enum: ['paper_note', 'project_note', 'experiment_note', 'weekly_note', 'idea', 'question', 'draft'] }).notNull(),
  contentPath: text('content_path'),
  contentInline: text('content_inline'),
  tags: text('tags'),
  relatedPaperId: text('related_paper_id').references(() => papers.id),
  relatedProjectId: text('related_project_id'),
  relatedFileId: text('related_file_id'),
  ...timestamps,
});

// 课题表
export const researchProjects = sqliteTable('research_projects', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  title: text('title').notNull(),
  direction: text('direction'),
  background: text('background'),
  objective: text('objective'),
  researchQuestion: text('research_question'),
  technicalRoute: text('technical_route'),
  progress: integer('progress').default(0),
  status: text('status', { enum: ['exploring', 'reading', 'defining', 'designing', 'experimenting', 'writing', 'submitted', 'archived'] }).default('exploring'),
  supervisorFeedback: text('supervisor_feedback'),
  startDate: text('start_date'),
  expectedEndDate: text('expected_end_date'),
  ...timestamps,
});

// 实验表
export const experiments = sqliteTable('experiments', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  projectId: text('project_id').references(() => researchProjects.id),
  title: text('title').notNull(),
  purpose: text('purpose'),
  environment: text('environment'),
  datasetId: text('dataset_id'),
  codeRepo: text('code_repo'),
  parameters: text('parameters'),
  resultSummary: text('result_summary'),
  resultFiles: text('result_files'),
  status: text('status', { enum: ['planned', 'running', 'succeeded', 'failed', 'archived'] }).default('planned'),
  protocolType: text('protocol_type'),
  attackType: text('attack_type'),
  deviceProfile: text('device_profile'),
  frequencyBand: text('frequency_band'),
  authorizationStatus: text('authorization_status'),
  experimentBoundary: text('experiment_boundary'),
  startTime: text('start_time'),
  endTime: text('end_time'),
  ...timestamps,
});

// 文件表
export const fileItems = sqliteTable('file_items', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name').notNull(),
  extension: text('extension'),
  mimeType: text('mime_type'),
  category: text('category'),
  size: integer('size'),
  hash: text('hash'),
  relativePath: text('relative_path').notNull(),
  originalPath: text('original_path'),
  source: text('source', { enum: ['manual', 'drag_drop', 'scan', 'android', 'generated'] }).default('manual'),
  status: text('status', { enum: ['inbox', 'indexed', 'linked', 'archived', 'missing', 'deleted'] }).default('inbox'),
  tags: text('tags'),
  version: integer('version').default(1),
  ...timestamps,
});

// 周报表
export const weeklyReports = sqliteTable('weekly_reports', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  weekStart: text('week_start').notNull(),
  weekEnd: text('week_end').notNull(),
  completedWork: text('completed_work'),
  papersRead: text('papers_read'),
  experimentProgress: text('experiment_progress'),
  problems: text('problems'),
  nextPlan: text('next_plan'),
  supervisorFeedback: text('supervisor_feedback'),
  relatedProjectId: text('related_project_id').references(() => researchProjects.id),
  contentPath: text('content_path'),
  ...timestamps,
});

// 成果表
export const achievements = sqliteTable('achievements', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  type: text('type', { enum: ['paper', 'project', 'patent', 'software', 'competition', 'certificate', 'internship', 'course_project', 'honor'] }).notNull(),
  title: text('title').notNull(),
  background: text('background'),
  techStack: text('tech_stack'),
  role: text('role'),
  difficulty: text('difficulty'),
  solution: text('solution'),
  measurableResult: text('measurable_result'),
  relatedProjectId: text('related_project_id').references(() => researchProjects.id),
  relatedFileId: text('related_file_id').references(() => fileItems.id),
  resumeReady: integer('resume_ready', { mode: 'boolean' }).default(false),
  ...timestamps,
});

// 关联表
export const entityRelations = sqliteTable('entity_relations', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  sourceType: text('source_type').notNull(),
  sourceId: text('source_id').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  relationType: text('relation_type').notNull(),
  note: text('note'),
  ...timestamps,
});

// 备份表
export const backups = sqliteTable('backups', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  fileName: text('file_name').notNull(),
  filePath: text('file_path').notNull(),
  backupTime: text('backup_time').notNull(),
  appVersion: text('app_version'),
  databaseVersion: integer('database_version'),
  fileCount: integer('file_count'),
  totalSize: integer('total_size'),
  checksum: text('checksum'),
  status: text('status', { enum: ['created', 'verified', 'restored', 'failed'] }).default('created'),
  ...timestamps,
});

// 定义关系
export const plansRelations = relations(plans, ({ many }) => ({
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  plan: one(plans, {
    fields: [tasks.planId],
    references: [plans.id],
  }),
}));

export const researchProjectsRelations = relations(researchProjects, ({ many }) => ({
  experiments: many(experiments),
  weeklyReports: many(weeklyReports),
  achievements: many(achievements),
}));

export const experimentsRelations = relations(experiments, ({ one }) => ({
  project: one(researchProjects, {
    fields: [experiments.projectId],
    references: [researchProjects.id],
  }),
}));
```

- [ ] **Step 3: 创建迁移脚本**

```typescript
// src/lib/db/migrations.ts
import { db } from './index';
import { sql } from 'drizzle-orm';

export async function runMigrations() {
  // 创建表
  db.run(sql`
    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      description TEXT,
      start_date TEXT,
      end_date TEXT,
      progress INTEGER DEFAULT 0,
      status TEXT DEFAULT 'planned',
      priority INTEGER DEFAULT 0,
      parent_plan_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      deleted_at TEXT
    )
  `);

  // ... 其他表的创建语句
}
```

- [ ] **Step 4: 运行数据库迁移**

```bash
npm run dev
```

Expected: 数据库文件创建成功，表结构正常

- [ ] **Step 5: 提交代码**

```bash
git add .
git commit -m "feat: implement SQLite database with Drizzle ORM schema"
```

---

## 第二阶段：核心功能模块实现

### Task 4: 工作区与文件管理

**Covers:** Workspace Root、文件导入、相对路径、未分类资产箱

**Files:**
- Create: `src/features/assets/WorkspaceCard.tsx`
- Create: `src/features/assets/InboxPanel.tsx`
- Create: `src/features/assets/FileIndex.tsx`
- Create: `src/stores/workspaceStore.ts`

**Interfaces:**
- Produces: 工作区配置、文件导入、资产箱管理

- [ ] **Step 1: 创建工作区状态管理**

```typescript
// src/stores/workspaceStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WorkspaceState {
  rootPath: string;
  setRootPath: (path: string) => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      rootPath: 'D:/GraduateOS/',
      setRootPath: (path: string) => set({ rootPath: path }),
    }),
    {
      name: 'graduate-os-workspace',
    }
  )
);
```

- [ ] **Step 2: 创建工作区卡片组件**

```typescript
// src/features/assets/WorkspaceCard.tsx
import React from 'react';
import { useTheme } from '@/hooks/useTheme';
import { useWorkspaceStore } from '@/stores/workspaceStore';

export function WorkspaceCard() {
  const { theme } = useTheme();
  const { rootPath, setRootPath } = useWorkspaceStore();

  return (
    <div
      className="rounded-lg p-6"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
      }}
    >
      <h3
        className="text-lg font-semibold mb-4"
        style={{ color: theme.colors.foreground.primary }}
      >
        Workspace Root
      </h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span style={{ color: theme.colors.foreground.secondary }}>
            Windows Root
          </span>
          <input
            type="text"
            value={rootPath}
            onChange={(e) => setRootPath(e.target.value)}
            className="px-3 py-2 rounded-md text-sm"
            style={{
              background: theme.input.background,
              border: `1px solid ${theme.input.border}`,
              color: theme.input.text,
              width: '280px',
            }}
          />
        </div>
        <div className="flex items-center justify-between">
          <span style={{ color: theme.colors.foreground.secondary }}>
            路径策略
          </span>
          <span style={{ color: theme.colors.foreground.primary }}>
            数据库保存相对路径
          </span>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 创建资产箱组件**

```typescript
// src/features/assets/InboxPanel.tsx
import React from 'react';
import { useTheme } from '@/hooks/useTheme';

interface InboxItem {
  id: string;
  name: string;
  source: string;
  suggestedTarget: string;
  status: 'pending' | 'archived' | 'ignored';
}

export function InboxPanel() {
  const { theme } = useTheme();

  const items: InboxItem[] = [
    {
      id: '1',
      name: '实验报错截图.png',
      source: 'Android',
      suggestedTarget: '实验 07',
      status: 'pending',
    },
    {
      id: '2',
      name: 'wireless-security-survey.pdf',
      source: '下载目录',
      suggestedTarget: '文献中心',
      status: 'pending',
    },
  ];

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
      }}
    >
      <div
        className="px-6 py-4 flex items-center justify-between"
        style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
      >
        <h3
          className="text-lg font-semibold"
          style={{ color: theme.colors.foreground.primary }}
        >
          未分类资产箱
        </h3>
        <button
          className="px-4 py-2 rounded-md text-sm font-medium"
          style={{
            background: theme.button.secondary.background,
            color: theme.button.secondary.text,
            border: `1px solid ${theme.button.secondary.border}`,
          }}
        >
          批量归档
        </button>
      </div>
      <table className="w-full">
        <thead>
          <tr style={{ background: theme.table.header.background }}>
            <th
              className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider"
              style={{ color: theme.table.header.text }}
            >
              文件
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider"
              style={{ color: theme.table.header.text }}
            >
              来源
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider"
              style={{ color: theme.table.header.text }}
            >
              建议归档
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider"
              style={{ color: theme.table.header.text }}
            >
              状态
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.id}
              style={{
                background: theme.table.row.background,
                borderBottom: `1px solid ${theme.table.row.border}`,
              }}
              className="hover:opacity-80"
            >
              <td className="px-6 py-4">
                <div
                  className="font-medium"
                  style={{ color: theme.colors.foreground.primary }}
                >
                  {item.name}
                </div>
              </td>
              <td
                className="px-6 py-4"
                style={{ color: theme.colors.foreground.secondary }}
              >
                {item.source}
              </td>
              <td
                className="px-6 py-4"
                style={{ color: theme.colors.foreground.secondary }}
              >
                {item.suggestedTarget}
              </td>
              <td className="px-6 py-4">
                <span
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                  style={{
                    background: theme.badge.warning.background,
                    color: theme.badge.warning.text,
                  }}
                >
                  待归档
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 4: 提交代码**

```bash
git add .
git commit -m "feat: implement workspace root and asset inbox"
```

---

### Task 5: 计划任务模块

**Covers:** 三年规划、学期计划、周计划、待办、截止日期

**Files:**
- Create: `src/features/dashboard/TaskList.tsx`
- Create: `src/features/dashboard/PlanCard.tsx`
- Create: `src/stores/taskStore.ts`

**Interfaces:**
- Produces: 任务创建、编辑、状态管理

- [ ] **Step 1: 创建任务状态管理**

```typescript
// src/stores/taskStore.ts
import { create } from 'zustand';
import { db } from '@/lib/db';
import { tasks } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

interface Task {
  id: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'todo' | 'doing' | 'done' | 'blocked' | 'cancelled';
  deadline?: string;
}

interface TaskState {
  tasks: Task[];
  loading: boolean;
  fetchTasks: () => Promise<void>;
  addTask: (task: Omit<Task, 'id'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
}

export const useTaskStore = create<TaskState>((set) => ({
  tasks: [],
  loading: false,
  fetchTasks: async () => {
    set({ loading: true });
    try {
      const result = await db.select().from(tasks).where(eq(tasks.deletedAt, null));
      set({ tasks: result as Task[], loading: false });
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      set({ loading: false });
    }
  },
  addTask: async (task) => {
    try {
      const [newTask] = await db.insert(tasks).values(task).returning();
      set((state) => ({ tasks: [...state.tasks, newTask as Task] }));
    } catch (error) {
      console.error('Failed to add task:', error);
    }
  },
  updateTask: async (id, updates) => {
    try {
      await db.update(tasks).set(updates).where(eq(tasks.id, id));
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      }));
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  },
  deleteTask: async (id) => {
    try {
      await db.update(tasks).set({ deletedAt: new Date().toISOString() }).where(eq(tasks.id, id));
      set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) }));
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  },
}));
```

- [ ] **Step 2: 创建任务列表组件**

```typescript
// src/features/dashboard/TaskList.tsx
import React, { useEffect } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { useTaskStore } from '@/stores/taskStore';

export function TaskList() {
  const { theme } = useTheme();
  const { tasks, loading, fetchTasks } = useTaskStore();

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
      }}
    >
      <div
        className="px-6 py-4 flex items-center justify-between"
        style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
      >
        <h3
          className="text-lg font-semibold"
          style={{ color: theme.colors.foreground.primary }}
        >
          今日焦点
        </h3>
        <button
          className="text-sm font-medium"
          style={{ color: theme.colors.primary[600] }}
        >
          查看全部
        </button>
      </div>
      <div className="p-4 space-y-3">
        {tasks.slice(0, 5).map((task) => (
          <div
            key={task.id}
            className="flex items-start gap-3 p-3 rounded-lg cursor-pointer"
            style={{ background: theme.colors.background.tertiary }}
          >
            <div
              className="w-5 h-5 border-2 rounded flex-shrink-0 mt-0.5"
              style={{ borderColor: theme.colors.border.strong }}
            />
            <div className="flex-1 min-w-0">
              <div
                className="font-medium"
                style={{ color: theme.colors.foreground.primary }}
              >
                {task.title}
              </div>
              {task.description && (
                <div
                  className="text-sm mt-1"
                  style={{ color: theme.colors.foreground.tertiary }}
                >
                  {task.description}
                </div>
              )}
            </div>
            <span
              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
              style={{
                background:
                  task.priority === 'high'
                    ? theme.badge.error.background
                    : task.priority === 'medium'
                    ? theme.badge.warning.background
                    : theme.badge.success.background,
                color:
                  task.priority === 'high'
                    ? theme.badge.error.text
                    : task.priority === 'medium'
                    ? theme.badge.warning.text
                    : theme.badge.success.text,
              }}
            >
              {task.priority === 'high'
                ? '高优先级'
                : task.priority === 'medium'
                ? '中优先级'
                : '低优先级'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 提交代码**

```bash
git add .
git commit -m "feat: implement task management with CRUD operations"
```

---

### Task 6: 学术知识空间

**Covers:** 文献管理、阅读状态、Markdown笔记、研究问题池

**Files:**
- Create: `src/features/knowledge/PaperList.tsx`
- Create: `src/features/knowledge/NoteEditor.tsx`
- Create: `src/features/knowledge/QuestionPool.tsx`
- Create: `src/stores/paperStore.ts`

**Interfaces:**
- Produces: 文献导入、笔记编辑、问题管理

- [ ] **Step 1: 创建文献状态管理**

```typescript
// src/stores/paperStore.ts
import { create } from 'zustand';
import { db } from '@/lib/db';
import { papers } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

interface Paper {
  id: string;
  title: string;
  authors?: string;
  year?: number;
  readStatus: 'unread' | 'skimmed' | 'deep_read' | 'summarized' | 'cited' | 'irrelevant';
  tags?: string;
}

interface PaperState {
  papers: Paper[];
  loading: boolean;
  fetchPapers: () => Promise<void>;
  addPaper: (paper: Omit<Paper, 'id'>) => Promise<void>;
  updatePaper: (id: string, updates: Partial<Paper>) => Promise<void>;
}

export const usePaperStore = create<PaperState>((set) => ({
  papers: [],
  loading: false,
  fetchPapers: async () => {
    set({ loading: true });
    try {
      const result = await db.select().from(papers).where(eq(papers.deletedAt, null));
      set({ papers: result as Paper[], loading: false });
    } catch (error) {
      console.error('Failed to fetch papers:', error);
      set({ loading: false });
    }
  },
  addPaper: async (paper) => {
    try {
      const [newPaper] = await db.insert(papers).values(paper).returning();
      set((state) => ({ papers: [...state.papers, newPaper as Paper] }));
    } catch (error) {
      console.error('Failed to add paper:', error);
    }
  },
  updatePaper: async (id, updates) => {
    try {
      await db.update(papers).set(updates).where(eq(papers.id, id));
      set((state) => ({
        papers: state.papers.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      }));
    } catch (error) {
      console.error('Failed to update paper:', error);
    }
  },
}));
```

- [ ] **Step 2: 创建文献列表组件**

```typescript
// src/features/knowledge/PaperList.tsx
import React, { useEffect } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { usePaperStore } from '@/stores/paperStore';

export function PaperList() {
  const { theme } = useTheme();
  const { papers, loading, fetchPapers } = usePaperStore();

  useEffect(() => {
    fetchPapers();
  }, [fetchPapers]);

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string; label: string }> = {
      unread: { bg: theme.badge.gray.background, text: theme.badge.gray.text, label: '未读' },
      skimmed: { bg: theme.badge.warning.background, text: theme.badge.warning.text, label: '粗读' },
      deep_read: { bg: theme.badge.success.background, text: theme.badge.success.text, label: '精读' },
      summarized: { bg: theme.badge.info.background, text: theme.badge.info.text, label: '已总结' },
    };
    return statusMap[status] || statusMap.unread;
  };

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
      }}
    >
      <table className="w-full">
        <thead>
          <tr style={{ background: theme.table.header.background }}>
            <th
              className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider"
              style={{ color: theme.table.header.text }}
            >
              标题
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider"
              style={{ color: theme.table.header.text }}
            >
              年份
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider"
              style={{ color: theme.table.header.text }}
            >
              状态
            </th>
          </tr>
        </thead>
        <tbody>
          {papers.map((paper) => {
            const statusBadge = getStatusBadge(paper.readStatus);
            return (
              <tr
                key={paper.id}
                style={{
                  background: theme.table.row.background,
                  borderBottom: `1px solid ${theme.table.row.border}`,
                }}
                className="hover:opacity-80 cursor-pointer"
              >
                <td className="px-6 py-4">
                  <div
                    className="font-medium"
                    style={{ color: theme.colors.foreground.primary }}
                  >
                    {paper.title}
                  </div>
                  {paper.authors && (
                    <div
                      className="text-sm mt-1"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      {paper.authors}
                    </div>
                  )}
                </td>
                <td
                  className="px-6 py-4"
                  style={{ color: theme.colors.foreground.secondary }}
                >
                  {paper.year || '-'}
                </td>
                <td className="px-6 py-4">
                  <span
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                    style={{ background: statusBadge.bg, color: statusBadge.text }}
                  >
                    {statusBadge.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 3: 提交代码**

```bash
git add .
git commit -m "feat: implement paper management with read status tracking"
```

---

### Task 7: 科研项目空间

**Covers:** 课题卡片、实验记录、周报

**Files:**
- Create: `src/features/research/ProjectCard.tsx`
- Create: `src/features/research/ExperimentList.tsx`
- Create: `src/features/research/WeeklyReport.tsx`
- Create: `src/stores/projectStore.ts`

**Interfaces:**
- Produces: 课题管理、实验记录、周报编辑

- [ ] **Step 1: 创建课题状态管理**

```typescript
// src/stores/projectStore.ts
import { create } from 'zustand';
import { db } from '@/lib/db';
import { researchProjects } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

interface ResearchProject {
  id: string;
  title: string;
  direction?: string;
  progress: number;
  status: string;
}

interface ProjectState {
  projects: ResearchProject[];
  loading: boolean;
  fetchProjects: () => Promise<void>;
  addProject: (project: Omit<ResearchProject, 'id'>) => Promise<void>;
  updateProject: (id: string, updates: Partial<ResearchProject>) => Promise<void>;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  loading: false,
  fetchProjects: async () => {
    set({ loading: true });
    try {
      const result = await db.select().from(researchProjects).where(eq(researchProjects.deletedAt, null));
      set({ projects: result as ResearchProject[], loading: false });
    } catch (error) {
      console.error('Failed to fetch projects:', error);
      set({ loading: false });
    }
  },
  addProject: async (project) => {
    try {
      const [newProject] = await db.insert(researchProjects).values(project).returning();
      set((state) => ({ projects: [...state.projects, newProject as ResearchProject] }));
    } catch (error) {
      console.error('Failed to add project:', error);
    }
  },
  updateProject: async (id, updates) => {
    try {
      await db.update(researchProjects).set(updates).where(eq(researchProjects.id, id));
      set((state) => ({
        projects: state.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      }));
    } catch (error) {
      console.error('Failed to update project:', error);
    }
  },
}));
```

- [ ] **Step 2: 创建课题卡片组件**

```typescript
// src/features/research/ProjectCard.tsx
import React from 'react';
import { useTheme } from '@/hooks/useTheme';

interface ProjectCardProps {
  project: {
    id: string;
    title: string;
    direction?: string;
    progress: number;
    status: string;
  };
  isActive: boolean;
  onClick: () => void;
}

export function ProjectCard({ project, isActive, onClick }: ProjectCardProps) {
  const { theme } = useTheme();

  return (
    <div
      className="p-4 rounded-lg cursor-pointer transition-all"
      style={{
        background: isActive ? theme.colors.primary[50] : theme.card.background,
        border: `1px solid ${isActive ? theme.colors.primary[500] : theme.card.border}`,
      }}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-2">
        <h4
          className="font-semibold"
          style={{ color: theme.colors.foreground.primary }}
        >
          {project.title}
        </h4>
        <span
          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
          style={{
            background: theme.badge.warning.background,
            color: theme.badge.warning.text,
          }}
        >
          {project.progress}%
        </span>
      </div>
      {project.direction && (
        <p
          className="text-sm mb-3"
          style={{ color: theme.colors.foreground.tertiary }}
        >
          {project.direction}
        </p>
      )}
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="h-2 rounded-full"
          style={{
            width: `${project.progress}%`,
            background: `linear-gradient(90deg, ${theme.colors.primary[500]}, ${theme.colors.primary[600]})`,
          }}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 提交代码**

```bash
git add .
git commit -m "feat: implement research project cards with progress tracking"
```

---

### Task 8: 成果求职空间

**Covers:** 成果库、简历素材、求职看板

**Files:**
- Create: `src/features/career/AchievementList.tsx`
- Create: `src/features/career/ResumeBuilder.tsx`
- Create: `src/features/career/JobBoard.tsx`
- Create: `src/stores/achievementStore.ts`

**Interfaces:**
- Produces: 成果管理、简历生成、求职跟踪

- [ ] **Step 1: 创建成果状态管理**

```typescript
// src/stores/achievementStore.ts
import { create } from 'zustand';
import { db } from '@/lib/db';
import { achievements } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

interface Achievement {
  id: string;
  type: string;
  title: string;
  background?: string;
  techStack?: string;
  role?: string;
  resumeReady: boolean;
}

interface AchievementState {
  achievements: Achievement[];
  loading: boolean;
  fetchAchievements: () => Promise<void>;
  addAchievement: (achievement: Omit<Achievement, 'id'>) => Promise<void>;
  updateAchievement: (id: string, updates: Partial<Achievement>) => Promise<void>;
}

export const useAchievementStore = create<AchievementState>((set) => ({
  achievements: [],
  loading: false,
  fetchAchievements: async () => {
    set({ loading: true });
    try {
      const result = await db.select().from(achievements).where(eq(achievements.deletedAt, null));
      set({ achievements: result as Achievement[], loading: false });
    } catch (error) {
      console.error('Failed to fetch achievements:', error);
      set({ loading: false });
    }
  },
  addAchievement: async (achievement) => {
    try {
      const [newAchievement] = await db.insert(achievements).values(achievement).returning();
      set((state) => ({ achievements: [...state.achievements, newAchievement as Achievement] }));
    } catch (error) {
      console.error('Failed to add achievement:', error);
    }
  },
  updateAchievement: async (id, updates) => {
    try {
      await db.update(achievements).set(updates).where(eq(achievements.id, id));
      set((state) => ({
        achievements: state.achievements.map((a) => (a.id === id ? { ...a, ...updates } : a)),
      }));
    } catch (error) {
      console.error('Failed to update achievement:', error);
    }
  },
}));
```

- [ ] **Step 2: 创建成果列表组件**

```typescript
// src/features/career/AchievementList.tsx
import React, { useEffect } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { useAchievementStore } from '@/stores/achievementStore';

export function AchievementList() {
  const { theme } = useTheme();
  const { achievements, loading, fetchAchievements } = useAchievementStore();

  useEffect(() => {
    fetchAchievements();
  }, [fetchAchievements]);

  const getTypeLabel = (type: string) => {
    const typeMap: Record<string, string> = {
      paper: '论文成果',
      project: '工程项目',
      certificate: '证书材料',
      competition: '竞赛获奖',
    };
    return typeMap[type] || type;
  };

  return (
    <div className="grid grid-cols-3 gap-4">
      {achievements.map((achievement) => (
        <div
          key={achievement.id}
          className="p-5 rounded-lg"
          style={{
            background: theme.colors.background.tertiary,
            border: `1px solid ${theme.colors.border.default}`,
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <h4
              className="font-semibold"
              style={{ color: theme.colors.foreground.primary }}
            >
              {getTypeLabel(achievement.type)}
            </h4>
            <span
              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
              style={{
                background: achievement.resumeReady
                  ? theme.badge.success.background
                  : theme.badge.warning.background,
                color: achievement.resumeReady
                  ? theme.badge.success.text
                  : theme.badge.warning.text,
              }}
            >
              {achievement.resumeReady ? '可写简历' : '草稿'}
            </span>
          </div>
          <p
            className="text-sm"
            style={{ color: theme.colors.foreground.secondary }}
          >
            {achievement.title}
          </p>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: 提交代码**

```bash
git add .
git commit -m "feat: implement achievement management for career space"
```

---

### Task 9: 总览空间聚合

**Caps:** 仪表盘、今日任务、本周进度、未分类资产、备份状态

**Files:**
- Create: `src/features/dashboard/DashboardView.tsx`
- Create: `src/features/dashboard/StatsGrid.tsx`
- Create: `src/features/dashboard/DataChain.tsx`

**Interfaces:**
- Consumes: 任务、文献、课题、文件数据
- Produces: 总览页面展示

- [ ] **Step 1: 创建统计卡片组件**

```typescript
// src/features/dashboard/StatsGrid.tsx
import React from 'react';
import { useTheme } from '@/hooks/useTheme';

interface StatCardProps {
  label: string;
  value: string | number;
  change?: string;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'amber' | 'red';
}

export function StatCard({ label, value, change, icon, color }: StatCardProps) {
  const { theme } = useTheme();

  const colorMap = {
    blue: { bg: theme.colors.primary[100], text: theme.colors.primary[600] },
    green: { bg: theme.badge.success.background, text: theme.badge.success.text },
    amber: { bg: theme.badge.warning.background, text: theme.badge.warning.text },
    red: { bg: theme.badge.error.background, text: theme.badge.error.text },
  };

  return (
    <div
      className="p-5 rounded-lg"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <span
          className="text-sm font-medium"
          style={{ color: theme.colors.foreground.secondary }}
        >
          {label}
        </span>
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center"
          style={{ background: colorMap[color].bg, color: colorMap[color].text }}
        >
          {icon}
        </div>
      </div>
      <div
        className="text-3xl font-bold mb-1"
        style={{ color: theme.colors.foreground.primary }}
      >
        {value}
      </div>
      {change && (
        <div
          className="text-sm"
          style={{ color: theme.colors.foreground.tertiary }}
        >
          {change}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 创建数据链组件**

```typescript
// src/features/dashboard/DataChain.tsx
import React from 'react';
import { useTheme } from '@/hooks/useTheme';

interface ChainNodeProps {
  label: string;
  count: string;
}

function ChainNode({ label, count }: ChainNodeProps) {
  const { theme } = useTheme();

  return (
    <div
      className="flex-shrink-0 p-3 rounded-lg text-center min-w-[100px]"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
      }}
    >
      <div
        className="font-semibold text-sm"
        style={{ color: theme.colors.foreground.primary }}
      >
        {label}
      </div>
      <div
        className="text-xs mt-1"
        style={{ color: theme.colors.foreground.tertiary }}
      >
        {count}
      </div>
    </div>
  );
}

export function DataChain() {
  const { theme } = useTheme();

  const nodes = [
    { label: '计划', count: '3 层级' },
    { label: '任务', count: '18 项' },
    { label: '课题', count: '2 个' },
    { label: '文献', count: '126 篇' },
    { label: '笔记', count: '44 条' },
    { label: '实验', count: '7 次' },
    { label: '文件', count: '238 个' },
    { label: '周报', count: '4 篇' },
    { label: '成果', count: '9 条' },
    { label: '简历', count: '3 版' },
  ];

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
      }}
    >
      <div
        className="px-6 py-4"
        style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
      >
        <h3
          className="text-lg font-semibold"
          style={{ color: theme.colors.foreground.primary }}
        >
          科研数据链
        </h3>
        <p
          className="text-sm mt-1"
          style={{ color: theme.colors.foreground.tertiary }}
        >
          第一版围绕计划、任务、课题、文献、笔记、实验、文件、周报、成果和简历素材形成闭环
        </p>
      </div>
      <div className="p-4 flex gap-2 overflow-x-auto">
        {nodes.map((node, index) => (
          <React.Fragment key={node.label}>
            <ChainNode label={node.label} count={node.count} />
            {index < nodes.length - 1 && (
              <div className="flex items-center text-gray-300">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 创建总览视图**

```typescript
// src/features/dashboard/DashboardView.tsx
import React from 'react';
import { useTheme } from '@/hooks/useTheme';
import { StatsGrid } from './StatsGrid';
import { DataChain } from './DataChain';
import { TaskList } from './TaskList';

export function DashboardView() {
  const { theme } = useTheme();

  return (
    <div className="space-y-6">
      <StatsGrid />
      <DataChain />
      <div className="grid grid-cols-2 gap-6">
        <TaskList />
        {/* 其他组件 */}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: 提交代码**

```bash
git add .
git commit -m "feat: implement dashboard with stats and data chain"
```

---

### Task 10: 备份与恢复

**Covers:** 本地备份包、manifest、checksums

**Files:**
- Create: `src/lib/backup/export.ts`
- Create: `src/lib/backup/import.ts`
- Create: `src/features/settings/BackupPanel.tsx`

**Interfaces:**
- Produces: 备份导出、导入、校验

- [ ] **Step 1: 创建备份导出功能**

```typescript
// src/lib/backup/export.ts
import archiver from 'archiver';
import fs from 'fs';
import path from 'path';
import { db } from '@/lib/db';
import { createHash } from 'crypto';

interface Manifest {
  backupTime: string;
  appVersion: string;
  deviceId: string;
  databaseVersion: number;
  fileCount: number;
  totalSize: number;
  checksumAlgorithm: string;
}

export async function exportBackup(outputPath: string): Promise<void> {
  const output = fs.createWriteStream(outputPath);
  const archive = archiver('zip', { zlib: { level: 9 } });

  return new Promise((resolve, reject) => {
    output.on('close', resolve);
    archive.on('error', reject);

    archive.pipe(output);

    // 添加数据库文件
    const dbPath = path.join(process.env.APPDATA || '', 'graduate-os', 'graduate-os.db');
    if (fs.existsSync(dbPath)) {
      archive.file(dbPath, { name: 'data.db' });
    }

    // 创建 manifest
    const manifest: Manifest = {
      backupTime: new Date().toISOString(),
      appVersion: '0.1.0',
      deviceId: 'windows-main',
      databaseVersion: 1,
      fileCount: 0,
      totalSize: 0,
      checksumAlgorithm: 'sha256',
    };

    archive.append(JSON.stringify(manifest, null, 2), { name: 'manifest.json' });

    archive.finalize();
  });
}
```

- [ ] **Step 2: 创建备份面板组件**

```typescript
// src/features/settings/BackupPanel.tsx
import React, { useState } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { exportBackup } from '@/lib/backup/export';

export function BackupPanel() {
  const { theme } = useTheme();
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const outputPath = `graduate-os-backup-${new Date().toISOString().split('T')[0]}.zip`;
      await exportBackup(outputPath);
      alert('备份导出成功');
    } catch (error) {
      console.error('备份导出失败:', error);
      alert('备份导出失败');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
      }}
    >
      <div
        className="px-6 py-4"
        style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
      >
        <h3
          className="text-lg font-semibold"
          style={{ color: theme.colors.foreground.primary }}
        >
          备份包状态
        </h3>
      </div>
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span style={{ color: theme.colors.foreground.secondary }}>
            最新备份
          </span>
          <span style={{ color: theme.colors.foreground.primary }}>
            graduate-os-backup-2026-06-29.zip
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span style={{ color: theme.colors.foreground.secondary }}>
            校验状态
          </span>
          <span
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
            style={{
              background: theme.badge.success.background,
              color: theme.badge.success.text,
            }}
          >
            已校验
          </span>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="w-full px-4 py-2 rounded-md text-sm font-medium"
          style={{
            background: theme.button.primary.background,
            color: theme.button.primary.text,
          }}
        >
          {exporting ? '导出中...' : '导出备份包'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 提交代码**

```bash
git add .
git commit -m "feat: implement backup export and restore functionality"
```

---

## 第三阶段：UI完善与优化

### Task 11: 布局组件完善

**Covers:** 侧边栏、顶部栏、响应式布局

**Files:**
- Create: `src/components/layout/Sidebar.tsx`
- Create: `src/components/layout/Topbar.tsx`
- Create: `src/components/layout/MainLayout.tsx`

**Interfaces:**
- Produces: 完整的应用布局

- [ ] **Step 1: 创建侧边栏组件**

```typescript
// src/components/layout/Sidebar.tsx
import React from 'react';
import { useTheme } from '@/hooks/useTheme';

interface SidebarProps {
  activeView: string;
  onViewChange: (view: string) => void;
}

export function Sidebar({ activeView, onViewChange }: SidebarProps) {
  const { theme } = useTheme();

  const navItems = [
    { id: 'dashboard', label: '总览空间', icon: '📊' },
    { id: 'knowledge', label: '学术知识空间', icon: '📚', badge: '126' },
    { id: 'research', label: '科研项目空间', icon: '🔬', badge: '2' },
    { id: 'assets', label: '资产文件空间', icon: '📁', badge: '12' },
    { id: 'career', label: '成果求职空间', icon: '💼', badge: '9' },
    { id: 'settings', label: '设置与同步', icon: '⚙️' },
  ];

  return (
    <aside
      className="w-[260px] h-screen flex flex-col flex-shrink-0"
      style={{ background: theme.sidebar.background, color: theme.sidebar.text }}
    >
      {/* 品牌头部 */}
      <div className="p-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center font-bold"
            style={{ background: theme.colors.primary[500], color: '#fff' }}
          >
            GO
          </div>
          <div>
            <h1 className="font-semibold">Graduate OS</h1>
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
              onClick={() => onViewChange(item.id)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium mb-1 transition-colors"
              style={{
                background:
                  activeView === item.id
                    ? theme.sidebar.active.background
                    : 'transparent',
                color:
                  activeView === item.id
                    ? theme.sidebar.active.text
                    : theme.sidebar.text,
              }}
            >
              <span>{item.icon}</span>
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge && (
                <span
                  className="px-2 py-0.5 rounded-full text-xs"
                  style={{ background: 'rgba(255,255,255,0.15)' }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>

      {/* 备份状态 */}
      <div className="p-4 border-t border-white/10">
        <div
          className="p-3 rounded-lg"
          style={{ background: 'rgba(255,255,255,0.05)' }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold">备份状态</span>
            <span
              className="px-2 py-0.5 rounded-full text-xs"
              style={{ background: theme.badge.success.background, color: theme.badge.success.text }}
            >
              正常
            </span>
          </div>
          <p className="text-xs" style={{ color: theme.sidebar.muted }}>
            最近备份: 2天前
            <br />
            本地备份包模式
          </p>
        </div>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: 创建顶部栏组件**

```typescript
// src/components/layout/Topbar.tsx
import React from 'react';
import { useTheme } from '@/hooks/useTheme';

interface TopbarProps {
  title: string;
  subtitle: string;
}

export function Topbar({ title, subtitle }: TopbarProps) {
  const { theme } = useTheme();

  return (
    <header
      className="h-16 flex items-center justify-between px-6 border-b"
      style={{
        background: theme.colors.background.secondary,
        borderColor: theme.colors.border.default,
      }}
    >
      <div>
        <h2
          className="text-lg font-semibold"
          style={{ color: theme.colors.foreground.primary }}
        >
          {title}
        </h2>
        <p
          className="text-sm"
          style={{ color: theme.colors.foreground.tertiary }}
        >
          {subtitle}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="text"
          placeholder="搜索文献、笔记、文件、课题..."
          className="px-4 py-2 rounded-lg text-sm w-80"
          style={{
            background: theme.colors.background.tertiary,
            border: `1px solid ${theme.colors.border.default}`,
            color: theme.colors.foreground.primary,
          }}
        />
        <button
          className="px-4 py-2 rounded-lg text-sm font-medium"
          style={{
            background: theme.button.secondary.background,
            color: theme.button.secondary.text,
            border: `1px solid ${theme.button.secondary.border}`,
          }}
        >
          快速记录
        </button>
        <button
          className="px-4 py-2 rounded-lg text-sm font-medium"
          style={{
            background: theme.button.primary.background,
            color: theme.button.primary.text,
          }}
        >
          新建
        </button>
      </div>
    </header>
  );
}
```

- [ ] **Step 3: 提交代码**

```bash
git add .
git commit -m "feat: implement sidebar and topbar layout components"
```

---

### Task 12: 设置页面完善

**Covers:** 系统设置、同步演进、AI配置

**Files:**
- Create: `src/features/settings/SettingsView.tsx`
- Create: `src/features/settings/SystemSettings.tsx`
- Create: `src/features/settings/SyncSettings.tsx`

**Interfaces:**
- Produces: 设置页面展示和配置

- [ ] **Step 1: 创建系统设置组件**

```typescript
// src/features/settings/SystemSettings.tsx
import React from 'react';
import { useTheme } from '@/hooks/useTheme';
import { useWorkspaceStore } from '@/stores/workspaceStore';

export function SystemSettings() {
  const { theme } = useTheme();
  const { rootPath, setRootPath } = useWorkspaceStore();

  const settings = [
    {
      label: '工作区根目录',
      desc: '所有文件和数据将存储在此目录下',
      action: (
        <input
          type="text"
          value={rootPath}
          onChange={(e) => setRootPath(e.target.value)}
          className="px-3 py-2 rounded-md text-sm w-72"
          style={{
            background: theme.input.background,
            border: `1px solid ${theme.input.border}`,
            color: theme.input.text,
          }}
        />
      ),
    },
    {
      label: '备份策略',
      desc: '第一版使用本地备份包，后续再进入 WebDAV 和结构化云同步',
      action: (
        <span
          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
          style={{
            background: theme.badge.success.background,
            color: theme.badge.success.text,
          }}
        >
          本地备份包
        </span>
      ),
    },
    {
      label: 'Typst 导出',
      desc: '作为默认 PDF 输出方向，LaTeX 保留为高级外置选项',
      action: (
        <span
          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
          style={{
            background: theme.badge.gray.background,
            color: theme.badge.gray.text,
          }}
        >
          预留
        </span>
      ),
    },
    {
      label: 'AI Provider',
      desc: '默认关闭。未发表论文、实验数据和导师反馈不发送到云端',
      action: (
        <span
          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
          style={{
            background: theme.badge.gray.background,
            color: theme.badge.gray.text,
          }}
        >
          关闭
        </span>
      ),
    },
  ];

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
      }}
    >
      <div
        className="px-6 py-4"
        style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
      >
        <h3
          className="text-lg font-semibold"
          style={{ color: theme.colors.foreground.primary }}
        >
          系统设置
        </h3>
      </div>
      <div className="px-6">
        {settings.map((setting, index) => (
          <div
            key={index}
            className="flex items-center justify-between py-4"
            style={{
              borderBottom:
                index < settings.length - 1
                  ? `1px solid ${theme.colors.border.default}`
                  : 'none',
            }}
          >
            <div>
              <div
                className="font-medium"
                style={{ color: theme.colors.foreground.primary }}
              >
                {setting.label}
              </div>
              <div
                className="text-sm mt-1"
                style={{ color: theme.colors.foreground.tertiary }}
              >
                {setting.desc}
              </div>
            </div>
            <div>{setting.action}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 提交代码**

```bash
git add .
git commit -m "feat: implement settings page with system and sync configuration"
```

---

## 第四阶段：测试与优化

### Task 13: 单元测试编写

**Covers:** 核心功能测试

**Files:**
- Create: `src/stores/__tests__/taskStore.test.ts`
- Create: `src/stores/__tests__/paperStore.test.ts`
- Create: `src/components/__tests__/Sidebar.test.tsx`

**Interfaces:**
- Produces: 测试覆盖率报告

- [ ] **Step 1: 配置测试环境**

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

- [ ] **Step 2: 编写任务 store 测试**

```typescript
// src/stores/__tests__/taskStore.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { useTaskStore } from '../taskStore';

describe('taskStore', () => {
  beforeEach(() => {
    useTaskStore.setState({ tasks: [] });
  });

  it('should add a task', async () => {
    const { addTask } = useTaskStore.getState();
    await addTask({
      title: '测试任务',
      priority: 'high',
      status: 'todo',
    });

    const { tasks } = useTaskStore.getState();
    expect(tasks).toHaveLength(1);
    expect(tasks[0].title).toBe('测试任务');
  });

  it('should update a task', async () => {
    const { addTask, updateTask } = useTaskStore.getState();
    await addTask({
      title: '测试任务',
      priority: 'high',
      status: 'todo',
    });

    const { tasks } = useTaskStore.getState();
    await updateTask(tasks[0].id, { status: 'done' });

    const { tasks: updatedTasks } = useTaskStore.getState();
    expect(updatedTasks[0].status).toBe('done');
  });
});
```

- [ ] **Step 3: 运行测试**

```bash
npm test
```

Expected: 所有测试通过

- [ ] **Step 4: 提交代码**

```bash
git add .
git commit -m "test: add unit tests for core stores and components"
```

---

### Task 14: 性能优化

**Covers:** 响应速度、虚拟列表、异步加载

**Files:**
- Create: `src/components/ui/VirtualList.tsx`
- Modify: 各列表组件添加虚拟滚动

**Interfaces:**
- Produces: 性能优化后的组件

- [ ] **Step 1: 创建虚拟列表组件**

```typescript
// src/components/ui/VirtualList.tsx
import React, { useRef, useState, useEffect } from 'react';

interface VirtualListProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
}

export function VirtualList<T>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
}: VirtualListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const startIndex = Math.floor(scrollTop / itemHeight);
  const endIndex = Math.min(
    startIndex + Math.ceil(containerHeight / itemHeight) + 1,
    items.length
  );

  const visibleItems = items.slice(startIndex, endIndex);
  const totalHeight = items.length * itemHeight;
  const offsetY = startIndex * itemHeight;

  const handleScroll = () => {
    if (containerRef.current) {
      setScrollTop(containerRef.current.scrollTop);
    }
  };

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      style={{ height: containerHeight, overflow: 'auto' }}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {visibleItems.map((item, index) => renderItem(item, startIndex + index))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 优化文献列表性能**

```typescript
// src/features/knowledge/PaperList.tsx
import { VirtualList } from '@/components/ui/VirtualList';

// 修改 PaperList 使用虚拟列表
export function PaperList() {
  // ... 其他代码

  return (
    <VirtualList
      items={papers}
      itemHeight={72}
      containerHeight={600}
      renderItem={(paper, index) => (
        // ... 渲染逻辑
      )}
    />
  );
}
```

- [ ] **Step 3: 提交代码**

```bash
git add .
git commit -m "perf: implement virtual list for large datasets"
```

---

### Task 15: 最终集成测试

**Covers:** 端到端测试、用户流程验证

**Files:**
- Create: `e2e/` 目录
- Create: `e2e/dashboard.spec.ts`

**Interfaces:**
- Produces: 集成测试报告

- [ ] **Step 1: 配置 Playwright**

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
});
```

- [ ] **Step 2: 编写端到端测试**

```typescript
// e2e/dashboard.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display stats cards', async ({ page }) => {
    await expect(page.locator('text=学期计划完成度')).toBeVisible();
    await expect(page.locator('text=本周关键任务')).toBeVisible();
    await expect(page.locator('text=未分类资产')).toBeVisible();
    await expect(page.locator('text=最近备份')).toBeVisible();
  });

  test('should display data chain', async ({ page }) => {
    await expect(page.locator('text=科研数据链')).toBeVisible();
    await expect(page.locator('text=计划')).toBeVisible();
    await expect(page.locator('text=任务')).toBeVisible();
    await expect(page.locator('text=课题')).toBeVisible();
  });

  test('should switch views', async ({ page }) => {
    await page.click('text=学术知识空间');
    await expect(page.locator('text=文献')).toBeVisible();
    await expect(page.locator('text=笔记')).toBeVisible();
    await expect(page.locator('text=问题池')).toBeVisible();
  });
});
```

- [ ] **Step 3: 运行端到端测试**

```bash
npx playwright test
```

Expected: 所有测试通过

- [ ] **Step 4: 提交代码**

```bash
git add .
git commit -m "test: add end-to-end tests with Playwright"
```

---

## 计划总结

本计划共包含 **15 个主要任务**，分为 **4 个阶段**：

### 第一阶段：项目基础架构搭建
- [ ] Task 1: 项目初始化与开发环境搭建
- [ ] Task 2: 主题系统搭建
- [ ] Task 3: 数据库与数据访问层搭建

### 第二阶段：核心功能模块实现
- [ ] Task 4: 工作区与文件管理
- [ ] Task 5: 计划任务模块
- [ ] Task 6: 学术知识空间
- [ ] Task 7: 科研项目空间
- [ ] Task 8: 成果求职空间
- [ ] Task 9: 总览空间聚合
- [ ] Task 10: 备份与恢复

### 第三阶段：UI完善与优化
- [ ] Task 11: 布局组件完善
- [ ] Task 12: 设置页面完善

### 第四阶段：测试与优化
- [ ] Task 13: 单元测试编写
- [ ] Task 14: 性能优化
- [ ] Task 15: 最终集成测试

---

## 主题切换功能说明

主题系统已集成到 Task 2 中，支持：
- 统一接口：所有组件通过 `theme` prop 接收主题
- 按需取用：使用 `theme.colors.xxx`、`theme.card.xxx`
- 新增主题：只需创建新的主题文件并注册到 `themes` 对象
- 新增样式：在 `types.ts` 中添加新接口，所有主题配置中同步添加

当前支持的主题：
- `default`: 默认浅色主题
- `dark`: 深色主题

---

## 后续扩展计划

完成以上核心功能后，可按以下顺序继续开发：

### 第二版：科研闭环增强版
- 文献笔记模板
- 课题详情子标签
- 数据集管理
- 代码仓库关联
- 导师反馈
- 周报草稿生成
- 本地全文搜索

### 第三版：文件自动化与写作版
- 文件自动归档
- 批量重命名
- 重复文件检测
- PDF 工具
- Typst 导出
- 写作项目
- 动态简历基础版

### 第四版：成果求职与毕业版
- 完整成果库
- 简历版本管理
- 求职看板
- 面试记录
- Offer 对比
- 毕业要求清单

### 第五版：Android 与同步版
- Android 输入漏斗
- WebDAV 备份
- 云盘备份目录
- Markdown Diff
- 结构化同步
- 文件按需下载

### 第六版：AI 与插件生态版
- AI Provider
- 文献总结
- 周报生成
- 简历润色
- Zotero 集成
- OpenAlex/Semantic Scholar
- 模板市场
- 插件适配器
