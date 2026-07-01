import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WorkspaceState {
  rootPath: string;
  previousRootPath: string | null;
  backupByRootPath: Record<string, { lastBackupAt: string; lastBackupPath: string }>;
  setRootPath: (path: string) => void;
  setBackupInfo: (rootPath: string, backupPath: string, backedUpAt?: string) => void;
  getBackupInfo: (rootPath: string) => { lastBackupAt: string; lastBackupPath: string } | null;
  getPreviousRootPath: () => string | null;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      rootPath: '',
      previousRootPath: null,
      backupByRootPath: {},
      
      setRootPath: (path: string) => {
        const currentPath = get().rootPath;
        set({
          rootPath: path,
          previousRootPath: currentPath || null,
        });
      },

      setBackupInfo: (rootPath: string, backupPath: string, backedUpAt = new Date().toISOString()) => {
        if (!rootPath) return;
        set((state) => ({
          backupByRootPath: {
            ...state.backupByRootPath,
            [rootPath]: {
              lastBackupAt: backedUpAt,
              lastBackupPath: backupPath,
            },
          },
        }));
      },

      getBackupInfo: (rootPath: string) => {
        if (!rootPath) return null;
        return get().backupByRootPath[rootPath] || null;
      },
      
      getPreviousRootPath: () => {
        return get().previousRootPath;
      },
    }),
    {
      name: 'graduate-os-workspace',
    }
  )
);
