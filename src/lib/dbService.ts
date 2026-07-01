// 数据库服务层 - 通过 Electron IPC 与主进程中的 SQLite 数据库交互

export function isElectronAvailable(): boolean {
  return typeof window !== 'undefined' && !!window.electronAPI;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function withDatabaseRetry<T>(operation: () => Promise<T>, attempts = 5): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      await delay(120 * (attempt + 1));
    }
  }

  throw lastError;
}

export const dbService = {
  async setRootPath(path: string, migrate: boolean = true): Promise<boolean> {
    if (!isElectronAvailable()) return false;
    return withDatabaseRetry(() => window.electronAPI.db.setRootPath(path, migrate));
  },

  async getRootPath(): Promise<string> {
    if (!isElectronAvailable()) return '';
    return withDatabaseRetry(() => window.electronAPI.db.getRootPath());
  },

  async ensureReady(): Promise<boolean> {
    if (!isElectronAvailable()) return false;
    return withDatabaseRetry(() => window.electronAPI.db.ensureReady());
  },

  async restartWorkspace(): Promise<boolean> {
    if (!isElectronAvailable()) return false;
    return withDatabaseRetry(() => window.electronAPI.db.restartWorkspace());
  },

  async reloadRootPath(): Promise<boolean> {
    if (!isElectronAvailable()) return false;
    return withDatabaseRetry(() => window.electronAPI.db.reloadRootPath());
  },

  async query<T>(dbName: string, conditions?: Record<string, any>): Promise<T[]> {
    if (!isElectronAvailable()) return [];
    return withDatabaseRetry(() => window.electronAPI.db.query(dbName, conditions));
  },

  async get<T>(dbName: string, id: string): Promise<T | null> {
    if (!isElectronAvailable()) return null;
    return withDatabaseRetry(() => window.electronAPI.db.get(dbName, id));
  },

  async insert<T extends Record<string, any>>(dbName: string, data: T): Promise<T> {
    if (!isElectronAvailable()) throw new Error('Electron not available');
    return withDatabaseRetry(() => window.electronAPI.db.insert(dbName, data));
  },

  async update<T extends Record<string, any>>(dbName: string, id: string, data: Partial<T>): Promise<T> {
    if (!isElectronAvailable()) throw new Error('Electron not available');
    return withDatabaseRetry(() => window.electronAPI.db.update(dbName, id, data));
  },

  async delete(dbName: string, id: string): Promise<boolean> {
    if (!isElectronAvailable()) return false;
    return withDatabaseRetry(() => window.electronAPI.db.delete(dbName, id));
  },

  async selectDirectory(): Promise<string | null> {
    if (!isElectronAvailable()) return null;
    return window.electronAPI.selectDirectory();
  },
};

export const backupService = {
  async createBackup() {
    if (!isElectronAvailable()) {
      return { success: false, message: '备份功能需要在桌面应用中使用。' };
    }
    return window.electronAPI.backup.create();
  },

  async restoreBackup() {
    if (!isElectronAvailable()) {
      return { success: false, message: '恢复功能需要在桌面应用中使用。' };
    }
    return window.electronAPI.backup.restore();
  },
};

// 笔记文件服务
export const notesService = {
  async getNotesDir(): Promise<string> {
    if (!isElectronAvailable()) return '';
    return window.electronAPI.notes.getDir();
  },

  async readNote(filePath: string): Promise<string> {
    if (!isElectronAvailable()) return '';
    return window.electronAPI.notes.readFile(filePath);
  },

  async writeNote(filePath: string, content: string): Promise<boolean> {
    if (!isElectronAvailable()) return false;
    return window.electronAPI.notes.writeFile(filePath, content);
  },

  async deleteNote(filePath: string): Promise<boolean> {
    if (!isElectronAvailable()) return false;
    return window.electronAPI.notes.deleteFile(filePath);
  },
};
