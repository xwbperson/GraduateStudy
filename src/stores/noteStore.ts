import { create } from 'zustand';
import { dbService, notesService } from '@/lib/dbService';

export type NoteStatus = 'not_started' | 'writing' | 'completed' | 'discarded';

export const statusConfig: Record<NoteStatus, { label: string; color: string; bg: string }> = {
  not_started: { label: '待开始', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.1)' },
  writing: { label: '写作中', color: '#2563eb', bg: 'rgba(59, 130, 246, 0.1)' },
  completed: { label: '已完成', color: '#16a34a', bg: 'rgba(34, 197, 94, 0.1)' },
  discarded: { label: '废弃', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.1)' },
};

export interface Note {
  id: string;
  title: string;
  tags: string[];
  status: NoteStatus;
  progress: number;
  filePath: string;
  createdAt: string;
  updatedAt: string;
}

// 解析标签字符串（支持中英文逗号）
export function parseTags(tagStr: string): string[] {
  if (!tagStr) return [];
  return tagStr
    .split(/[,，]/)
    .map(t => t.trim())
    .filter(Boolean);
}

// 标签数组转字符串
export function tagsToString(tags: string[]): string {
  return tags.join(', ');
}

// 生成文件名（从标题）
function generateFileName(title: string): string {
  // 移除特殊字符，保留中文、英文、数字、空格
  const cleanTitle = title
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '_')
    .trim();
  // 截取前50个字符，避免文件名过长
  const shortTitle = cleanTitle.length > 50 ? cleanTitle.substring(0, 50) : cleanTitle;
  return `${shortTitle}.md`;
}

function generateNotePath(id: string, title: string): string {
  return `notes/${id}-${generateFileName(title)}`;
}

interface NoteState {
  notes: Note[];
  currentNote: Note | null;
  currentContent: string;
  
  fetchNotes: () => Promise<void>;
  createNote: (title: string, tags?: string[]) => Promise<Note>;
  updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  
  setCurrentNote: (note: Note | null) => void;
  loadNoteContent: (note: Note) => Promise<void>;
  saveNoteContent: (content: string) => Promise<void>;
}

export const useNoteStore = create<NoteState>((set, get) => ({
  notes: [],
  currentNote: null,
  currentContent: '',
  
  fetchNotes: async () => {
    try {
      const result = await dbService.query<Note>('notes');
      const notes = Array.isArray(result) ? result : [];
      const parsed = notes.map(note => ({
        ...note,
        tags: typeof note.tags === 'string' ? parseTags(note.tags) : (Array.isArray(note.tags) ? note.tags : []),
      }));
      set({ notes: parsed });
    } catch (error) {
      console.error('Failed to fetch notes:', error);
      set({ notes: [] });
    }
  },
  
  createNote: async (title, tags = []) => {
    const id = crypto.randomUUID();
    const filePath = generateNotePath(id, title);
    
    const now = new Date().toISOString();
    const newNote: Note = {
      id,
      title,
      tags,
      status: 'not_started',
      progress: 0,
      filePath,
      createdAt: now,
      updatedAt: now,
    };
    
    try {
      await notesService.writeNote(filePath, `# ${title}\n\n`);
      await dbService.insert('notes', {
        ...newNote,
        tags: tagsToString(tags),
      });
      set((state) => ({ notes: [newNote, ...state.notes] }));
      return newNote;
    } catch (error) {
      console.error('Failed to create note:', error);
      throw error;
    }
  },
  
  updateNote: async (id, updates) => {
    const { notes } = get();
    const note = notes.find(n => n.id === id);
    if (!note) return;
    
    const now = new Date().toISOString();
    
    try {
      // 如果标题改变了，需要重命名文件
      if (updates.title && updates.title !== note.title) {
        const newFilePath = generateNotePath(id, updates.title);
        
        // 读取旧文件内容
        const content = await notesService.readNote(note.filePath);
        // 写入新文件
        await notesService.writeNote(newFilePath, content);
        // 删除旧文件
        await notesService.deleteNote(note.filePath);
        
        updates.filePath = newFilePath;
      }
      
      const dataToUpdate: any = { ...updates, updatedAt: now };
      if (updates.tags) {
        dataToUpdate.tags = tagsToString(updates.tags);
      }
      
      await dbService.update('notes', id, dataToUpdate);
      set((state) => ({
        notes: state.notes.map((n) =>
          n.id === id ? { ...n, ...updates, updatedAt: now } : n
        ),
        currentNote: state.currentNote?.id === id
          ? { ...state.currentNote, ...updates, updatedAt: now }
          : state.currentNote,
      }));
    } catch (error) {
      console.error('Failed to update note:', error);
    }
  },
  
  deleteNote: async (id) => {
    const note = get().notes.find((n) => n.id === id);
    if (!note) return;
    
    try {
      await notesService.deleteNote(note.filePath);
      await dbService.delete('notes', id);
      set((state) => ({
        notes: state.notes.filter((n) => n.id !== id),
        currentNote: state.currentNote?.id === id ? null : state.currentNote,
        currentContent: state.currentNote?.id === id ? '' : state.currentContent,
      }));
    } catch (error) {
      console.error('Failed to delete note:', error);
    }
  },
  
  setCurrentNote: (note) => {
    set({ currentNote: note });
  },
  
  loadNoteContent: async (note) => {
    try {
      const content = await notesService.readNote(note.filePath);
      set({ currentNote: note, currentContent: content });
    } catch (error) {
      console.error('Failed to load note content:', error);
      set({ currentNote: note, currentContent: '' });
    }
  },
  
  saveNoteContent: async (content) => {
    const { currentNote } = get();
    if (!currentNote) return;
    
    try {
      await notesService.writeNote(currentNote.filePath, content);
      set({ currentContent: content });
    } catch (error) {
      console.error('Failed to save note content:', error);
    }
  },
}));
