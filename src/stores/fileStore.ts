import { create } from 'zustand';
import { dbService } from '@/lib/dbService';

export interface FileItem {
  id: string;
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
  version: number;
  createdAt: string;
  updatedAt: string;
}

function parseTags(tagStr: string | string[] | null | undefined): string[] {
  if (!tagStr) return [];
  if (Array.isArray(tagStr)) return tagStr;
  return tagStr
    .split(/[,，]/)
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function tagsToString(tags: string[]): string {
  return tags.join(', ');
}

function hydrateFile(row: any): FileItem {
  return {
    ...row,
    tags: parseTags(row.tags),
    category: row.category || 'other',
    version: row.version || 1,
  };
}

function parseFileIds(value: string | string[] | null | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    // Older records may be comma-separated.
  }
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function isManagedLinkedFile(row: any): boolean {
  const relativePath = String(row.relativePath || '').replace(/\\/g, '/');
  return (
    relativePath.startsWith('files/achievement/') ||
    relativePath.startsWith('files/resume/') ||
    relativePath.startsWith('papers/originals/') ||
    relativePath.startsWith('papers/translations/') ||
    relativePath.startsWith('projects/research/')
  );
}

async function cleanupOrphanManagedFileRows(rows: any[]): Promise<any[]> {
  const managedRows = rows.filter(isManagedLinkedFile);
  if (managedRows.length === 0) return rows;

  try {
    const [achievementRows, materialRows, paperRows, paperProgressRows, experimentRows, weeklyRows, issueRows] = await Promise.all([
      dbService.query<any>('achievements'),
      dbService.query<any>('resume_materials'),
      dbService.query<any>('papers'),
      dbService.query<any>('paper_progress_items'),
      dbService.query<any>('experiments'),
      dbService.query<any>('weekly_reports'),
      dbService.query<any>('project_issues'),
    ]);

    const referencedFileIds = new Set<string>();
    for (const row of [...achievementRows, ...materialRows]) {
      for (const fileId of parseFileIds(row.fileIds)) {
        referencedFileIds.add(fileId);
      }
    }
    for (const row of paperRows) {
      if (row.fileId) referencedFileIds.add(row.fileId);
      if (row.translationFileId) referencedFileIds.add(row.translationFileId);
    }
    for (const row of [...paperProgressRows, ...experimentRows, ...weeklyRows, ...issueRows]) {
      for (const fileId of parseFileIds(row.fileIds)) {
        referencedFileIds.add(fileId);
      }
    }

    const orphanRows = managedRows.filter((row) => row.id && !referencedFileIds.has(row.id));
    if (orphanRows.length === 0) return rows;

    await Promise.all(orphanRows.map((row) => dbService.delete('file_items', row.id)));
    const orphanIds = new Set(orphanRows.map((row) => row.id));
    return rows.filter((row) => !orphanIds.has(row.id));
  } catch (error) {
    console.error('Failed to cleanup orphan managed files:', error);
    return rows;
  }
}

interface FileState {
  files: FileItem[];
  inboxFiles: FileItem[];
  loading: boolean;
  fetchFiles: () => Promise<void>;
  addFile: (file: Omit<FileItem, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<FileItem | null>;
  removeFile: (id: string) => Promise<void>;
  updateFile: (id: string, updates: Partial<FileItem>) => Promise<void>;
  moveFromInbox: (id: string, targetPath: string) => Promise<void>;
  getFilesByStatus: (status: FileItem['status']) => FileItem[];
}

export const useFileStore = create<FileState>((set, get) => ({
  files: [],
  inboxFiles: [],
  loading: false,

  fetchFiles: async () => {
    set({ loading: true });
    try {
      const rows = await dbService.query<any>('file_items');
      const activeRows = Array.isArray(rows) ? await cleanupOrphanManagedFileRows(rows) : [];
      const files = activeRows.map(hydrateFile);
      set({
        files,
        inboxFiles: files.filter((file) => file.status === 'inbox'),
        loading: false,
      });
    } catch (error) {
      console.error('Failed to fetch files:', error);
      set({ files: [], inboxFiles: [], loading: false });
    }
  },

  addFile: async (file) => {
    const now = new Date().toISOString();
    const newFile: FileItem = {
      ...file,
      id: crypto.randomUUID(),
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await dbService.insert('file_items', {
        ...newFile,
        tags: tagsToString(newFile.tags),
      });
      set((state) => ({
        files: [newFile, ...state.files],
        inboxFiles: newFile.status === 'inbox' ? [newFile, ...state.inboxFiles] : state.inboxFiles,
      }));
      return newFile;
    } catch (error) {
      console.error('Failed to add file:', error);
      return null;
    }
  },

  removeFile: async (id) => {
    try {
      await dbService.delete('file_items', id);
      set((state) => ({
        files: state.files.filter((file) => file.id !== id),
        inboxFiles: state.inboxFiles.filter((file) => file.id !== id),
      }));
    } catch (error) {
      console.error('Failed to remove file:', error);
    }
  },

  updateFile: async (id, updates) => {
    const now = new Date().toISOString();
    const dataToUpdate: any = { ...updates, updatedAt: now };
    if (updates.tags) {
      dataToUpdate.tags = tagsToString(updates.tags);
    }

    try {
      await dbService.update('file_items', id, dataToUpdate);
      set((state) => {
        const updateItem = (file: FileItem) =>
          file.id === id ? { ...file, ...updates, updatedAt: now } : file;
        const files = state.files.map(updateItem);
        return {
          files,
          inboxFiles: files.filter((file) => file.status === 'inbox'),
        };
      });
    } catch (error) {
      console.error('Failed to update file:', error);
    }
  },

  moveFromInbox: async (id, targetPath) => {
    await get().updateFile(id, {
      relativePath: targetPath,
      status: 'indexed',
    });
  },

  getFilesByStatus: (status) => {
    return get().files.filter((file) => file.status === status);
  },
}));
