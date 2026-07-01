export {};

declare global {
  type WorkspaceFilePayload = {
    name: string;
    extension: string;
    mimeType: string;
    category: string;
    size: number;
    hash: string;
    relativePath: string;
    originalPath: string;
    source: 'manual' | 'drag_drop' | 'scan' | 'android' | 'generated';
    status: 'inbox' | 'indexed' | 'linked' | 'archived' | 'missing' | 'deleted';
    tags: string[];
  };

  interface Window {
    electronAPI: {
      selectDirectory: () => Promise<string | null>;
      backup: {
        create: () => Promise<{
          success: boolean;
          canceled?: boolean;
          backupPath?: string;
          restoredPath?: string;
          message: string;
        }>;
        restore: () => Promise<{
          success: boolean;
          canceled?: boolean;
          backupPath?: string;
          restoredPath?: string;
          message: string;
        }>;
      };
      db: {
        query: (dbName: string, conditions?: Record<string, any>) => Promise<any[]>;
        get: (dbName: string, id: string) => Promise<any | null>;
        insert: (dbName: string, data: Record<string, any>) => Promise<any>;
        update: (dbName: string, id: string, data: Record<string, any>) => Promise<any>;
        delete: (dbName: string, id: string) => Promise<boolean>;
        setRootPath: (path: string, migrate?: boolean) => Promise<boolean>;
        getRootPath: () => Promise<string>;
        ensureReady: () => Promise<boolean>;
        restartWorkspace: () => Promise<boolean>;
        reloadRootPath: () => Promise<boolean>;
      };
      notes: {
        getDir: () => Promise<string>;
        readFile: (filePath: string) => Promise<string>;
        writeFile: (filePath: string, content: string) => Promise<boolean>;
        deleteFile: (filePath: string) => Promise<boolean>;
      };
      files: {
        importAssetFiles: () => Promise<WorkspaceFilePayload[]>;
        copyDroppedAssetFiles: (filePaths: string[]) => Promise<WorkspaceFilePayload[]>;
        archiveAssetFile: (relativePath: string, category: string) => Promise<WorkspaceFilePayload | null>;
        importCareerFiles: (target?: 'achievement' | 'resume') => Promise<WorkspaceFilePayload[]>;
        importPaperFiles: (target?: 'original' | 'translation') => Promise<WorkspaceFilePayload[]>;
        importResearchFiles: (target?: 'project' | 'paper_progress' | 'experiment' | 'weekly' | 'issue') => Promise<WorkspaceFilePayload[]>;
      };
      log: {
        info: (message: string, meta?: unknown) => void;
        warn: (message: string, meta?: unknown) => void;
        error: (message: string, meta?: unknown) => void;
      };
      send: (channel: string, data: unknown) => void;
      receive: (channel: string, func: (...args: unknown[]) => void) => void;
    };
  }
}
