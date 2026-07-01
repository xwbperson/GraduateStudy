import { create } from 'zustand';
import { dbService } from '@/lib/dbService';

// 解析标签字符串（支持中英文逗号）
export function parseTags(tagStr: string): string[] {
  if (!tagStr) return [];
  return tagStr
    .split(/[,，;；]/)
    .map(t => t.trim())
    .filter(Boolean);
}

// 标签数组转字符串
export function tagsToString(tags: string[]): string {
  return tags.join(', ');
}

export type QuestionStatus = 'unsolved' | 'solving' | 'solved' | 'discarded';
export type InspirationStatus = 'not_started' | 'creating' | 'completed' | 'discarded';
export type PaperReadStatus = 'not_started' | 'reading' | 'skimmed' | 'deep_read' | 'summarized' | 'discarded';

export const questionStatusConfig: Record<QuestionStatus, { label: string; color: string; bg: string }> = {
  unsolved: { label: '未解决', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
  solving: { label: '解决中', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)' },
  solved: { label: '已解决', color: '#16a34a', bg: 'rgba(34, 197, 94, 0.1)' },
  discarded: { label: '废弃', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.1)' },
};

export const inspirationStatusConfig: Record<InspirationStatus, { label: string; color: string; bg: string }> = {
  not_started: { label: '未开始', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
  creating: { label: '创作中', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)' },
  completed: { label: '已完成', color: '#16a34a', bg: 'rgba(34, 197, 94, 0.1)' },
  discarded: { label: '废弃', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.1)' },
};

export const paperReadStatusConfig: Record<PaperReadStatus, { label: string; color: string; bg: string }> = {
  not_started: { label: '未开始', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.1)' },
  reading: { label: '阅读中', color: '#2563eb', bg: 'rgba(59, 130, 246, 0.1)' },
  skimmed: { label: '已粗读', color: '#0891b2', bg: 'rgba(8, 145, 178, 0.1)' },
  deep_read: { label: '已精读', color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.1)' },
  summarized: { label: '已总结', color: '#16a34a', bg: 'rgba(34, 197, 94, 0.1)' },
  discarded: { label: '废弃', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.1)' },
};

export interface Paper {
  id: string;
  title: string;
  authors: string;
  year: number | null;
  venue: string;
  doi: string;
  url: string;
  abstract: string;
  citationKey: string;
  paperType: string;
  affiliations: string;
  volume: string;
  issue: string;
  pageRange: string;
  startPage: number | null;
  endPage: number | null;
  pageCount: number | null;
  issn: string;
  cnkiClassification: string;
  sourceDatabase: string;
  publisher: string;
  editor: string;
  isbn: string;
  publishedMonth: string;
  importNote: string;
  keywords: string[];
  tags: string[];
  readStatus: PaperReadStatus;
  importance: number;
  fileId: string | null;
  translationFileId: string | null;
  translationNoteId: string | null;
  relatedNoteId: string | null;
  citationBibtex: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ResearchQuestion {
  id: string;
  title: string;
  content: string;
  source: string;
  tags: string[];
  status: QuestionStatus;
  value: 'high' | 'medium' | 'low';
  relatedNoteId: string | null;
  relatedPaperId: string | null;
  relatedProjectId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Inspiration {
  id: string;
  title: string;
  content: string;
  source: string;
  tags: string[];
  status: InspirationStatus;
  relatedNoteId: string | null;
  relatedPaperId: string | null;
  relatedProjectId: string | null;
  createdAt: string;
  updatedAt: string;
}

interface KnowledgeState {
  papers: Paper[];
  questions: ResearchQuestion[];
  inspirations: Inspiration[];
  loading: boolean;
  
  fetchPapers: () => Promise<void>;
  fetchQuestions: () => Promise<void>;
  fetchInspirations: () => Promise<void>;
  
  addPaper: (paper: Omit<Paper, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<Paper | null>;
  updatePaper: (id: string, updates: Partial<Paper>) => Promise<void>;
  deletePaper: (id: string) => Promise<void>;

  addQuestion: (question: Omit<ResearchQuestion, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateQuestion: (id: string, updates: Partial<ResearchQuestion>) => Promise<void>;
  deleteQuestion: (id: string) => Promise<void>;
  
  addInspiration: (inspiration: Omit<Inspiration, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateInspiration: (id: string, updates: Partial<Inspiration>) => Promise<void>;
  deleteInspiration: (id: string) => Promise<void>;
}

export const useKnowledgeStore = create<KnowledgeState>((set) => ({
  papers: [],
  questions: [],
  inspirations: [],
  loading: false,

  fetchPapers: async () => {
    try {
      const result = await dbService.query<any>('papers');
      const papers = Array.isArray(result) ? result : [];
      const parsed: Paper[] = papers.map((paper) => ({
        ...paper,
        year: paper.year ? Number(paper.year) : null,
        keywords: typeof paper.keywords === 'string' ? parseTags(paper.keywords) : (Array.isArray(paper.keywords) ? paper.keywords : []),
        tags: typeof paper.tags === 'string' ? parseTags(paper.tags) : (Array.isArray(paper.tags) ? paper.tags : []),
        readStatus:
          paper.readStatus === 'unread'
            ? 'not_started'
            : paper.readStatus === 'completed'
              ? 'summarized'
              : (paper.readStatus || 'not_started'),
        importance: paper.importance || 0,
        fileId: paper.fileId || null,
        translationFileId: paper.translationFileId || null,
        translationNoteId: paper.translationNoteId || null,
        relatedNoteId: paper.relatedNoteId || null,
        citationKey: paper.citationKey || '',
        paperType: paper.paperType || '',
        affiliations: paper.affiliations || '',
        volume: paper.volume || '',
        issue: paper.issue || '',
        pageRange: paper.pageRange || '',
        startPage: paper.startPage ? Number(paper.startPage) : null,
        endPage: paper.endPage ? Number(paper.endPage) : null,
        pageCount: paper.pageCount ? Number(paper.pageCount) : null,
        issn: paper.issn || '',
        cnkiClassification: paper.cnkiClassification || '',
        sourceDatabase: paper.sourceDatabase || '',
        publisher: paper.publisher || '',
        editor: paper.editor || '',
        isbn: paper.isbn || '',
        publishedMonth: paper.publishedMonth || '',
        importNote: paper.importNote || '',
        citationBibtex: paper.citationBibtex || '',
        version: paper.version || 1,
      }));
      set({ papers: parsed });
    } catch (error) {
      console.error('Failed to fetch papers:', error);
      set({ papers: [] });
    }
  },

  addPaper: async (paper) => {
    const now = new Date().toISOString();
    const newPaper: Paper = {
      ...paper,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    try {
      await dbService.insert('papers', {
        ...newPaper,
        year: newPaper.year ?? null,
        startPage: newPaper.startPage ?? null,
        endPage: newPaper.endPage ?? null,
        pageCount: newPaper.pageCount ?? null,
        keywords: tagsToString(newPaper.keywords),
        tags: tagsToString(newPaper.tags),
      });
      set((state) => ({ papers: [newPaper, ...state.papers] }));
      return newPaper;
    } catch (error) {
      console.error('Failed to add paper:', error);
      return null;
    }
  },

  updatePaper: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      const dataToUpdate: any = { ...updates, updatedAt: now };
      if (updates.keywords) dataToUpdate.keywords = tagsToString(updates.keywords);
      if (updates.tags) dataToUpdate.tags = tagsToString(updates.tags);
      if (updates.year === null) dataToUpdate.year = null;
      if (updates.startPage === null) dataToUpdate.startPage = null;
      if (updates.endPage === null) dataToUpdate.endPage = null;
      if (updates.pageCount === null) dataToUpdate.pageCount = null;

      await dbService.update('papers', id, dataToUpdate);
      set((state) => ({
        papers: state.papers.map((paper) =>
          paper.id === id ? { ...paper, ...updates, updatedAt: now } : paper
        ),
      }));
    } catch (error) {
      console.error('Failed to update paper:', error);
    }
  },

  deletePaper: async (id) => {
    try {
      await dbService.delete('papers', id);
      set((state) => ({
        papers: state.papers.filter((paper) => paper.id !== id),
      }));
    } catch (error) {
      console.error('Failed to delete paper:', error);
    }
  },
  
  fetchQuestions: async () => {
    try {
      const result = await dbService.query<ResearchQuestion>('questions');
      const questions = Array.isArray(result) ? result : [];
      const parsed = questions.map(q => ({
        ...q,
        tags: typeof q.tags === 'string' ? parseTags(q.tags) : (Array.isArray(q.tags) ? q.tags : []),
        status: q.status || 'pending',
      }));
      set({ questions: parsed });
    } catch (error) {
      console.error('Failed to fetch questions:', error);
      set({ questions: [] });
    }
  },
  
  fetchInspirations: async () => {
    try {
      const result = await dbService.query<Inspiration>('inspirations');
      const inspirations = Array.isArray(result) ? result : [];
      const parsed = inspirations.map(insp => ({
        ...insp,
        tags: typeof insp.tags === 'string' ? parseTags(insp.tags) : (Array.isArray(insp.tags) ? insp.tags : []),
        status: insp.status || 'pending',
      }));
      set({ inspirations: parsed });
    } catch (error) {
      console.error('Failed to fetch inspirations:', error);
      set({ inspirations: [] });
    }
  },
  
  addQuestion: async (question) => {
    const now = new Date().toISOString();
    const newQuestion: ResearchQuestion = {
      ...question,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    try {
      const dataToSave = {
        ...newQuestion,
        tags: tagsToString(newQuestion.tags),
      };
      await dbService.insert('questions', dataToSave);
      set((state) => ({ questions: [newQuestion, ...state.questions] }));
    } catch (error) {
      console.error('Failed to add question:', error);
    }
  },
  
  updateQuestion: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      const dataToUpdate: any = { ...updates, updatedAt: now };
      if (updates.tags) {
        dataToUpdate.tags = tagsToString(updates.tags);
      }
      await dbService.update('questions', id, dataToUpdate);
      set((state) => ({
        questions: state.questions.map((q) =>
          q.id === id ? { ...q, ...updates, updatedAt: now } : q
        ),
      }));
    } catch (error) {
      console.error('Failed to update question:', error);
    }
  },
  
  deleteQuestion: async (id) => {
    try {
      await dbService.delete('questions', id);
      set((state) => ({
        questions: state.questions.filter((q) => q.id !== id),
      }));
    } catch (error) {
      console.error('Failed to delete question:', error);
    }
  },
  
  addInspiration: async (inspiration) => {
    const now = new Date().toISOString();
    const newInspiration: Inspiration = {
      ...inspiration,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    try {
      const dataToSave = {
        ...newInspiration,
        tags: tagsToString(newInspiration.tags),
      };
      await dbService.insert('inspirations', dataToSave);
      set((state) => ({ inspirations: [newInspiration, ...state.inspirations] }));
    } catch (error) {
      console.error('Failed to add inspiration:', error);
    }
  },
  
  updateInspiration: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      const dataToUpdate: any = { ...updates, updatedAt: now };
      if (updates.tags) {
        dataToUpdate.tags = tagsToString(updates.tags);
      }
      await dbService.update('inspirations', id, dataToUpdate);
      set((state) => ({
        inspirations: state.inspirations.map((i) =>
          i.id === id ? { ...i, ...updates, updatedAt: now } : i
        ),
      }));
    } catch (error) {
      console.error('Failed to update inspiration:', error);
    }
  },
  
  deleteInspiration: async (id) => {
    try {
      await dbService.delete('inspirations', id);
      set((state) => ({
        inspirations: state.inspirations.filter((i) => i.id !== id),
      }));
    } catch (error) {
      console.error('Failed to delete inspiration:', error);
    }
  },
}));
