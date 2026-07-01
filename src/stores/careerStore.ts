import { create } from 'zustand';
import { dbService } from '@/lib/dbService';

export type JobStatus = 'saved' | 'contacting' | 'applied' | 'interview' | 'offer' | 'rejected';

export type AchievementType =
  | 'paper'
  | 'project'
  | 'patent'
  | 'software'
  | 'competition'
  | 'certificate'
  | 'internship'
  | 'course_project'
  | 'honor';

export interface Achievement {
  id: string;
  type: AchievementType;
  title: string;
  background: string;
  techStack: string;
  role: string;
  difficulty: string;
  solution: string;
  measurableResult: string;
  tags: string[];
  fileIds: string[];
  relatedProjectId: string | null;
  relatedFileId: string | null;
  resumeReady: boolean;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ResumeMaterial {
  id: string;
  title: string;
  materialType: 'project' | 'paper' | 'certificate' | 'internship' | 'competition' | 'skill' | 'other';
  summary: string;
  result: string;
  tags: string[];
  fileIds: string[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface JobApplication {
  id: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  experience: string;
  education: string;
  status: JobStatus;
  jobContent: string;
  requirements: string[];
  techStack: string[];
  sourceUrl: string;
  notes: string;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
  version: number;
}

function parseList(value: string | string[] | null | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Fall back to comma-separated values for hand-edited records.
  }
  return value
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function stringifyList(value: string[]): string {
  return JSON.stringify(value);
}

function hydrateAchievement(row: any): Achievement {
  return {
    ...row,
    tags: parseList(row.tags),
    fileIds: parseList(row.fileIds),
    relatedProjectId: row.relatedProjectId || null,
    relatedFileId: row.relatedFileId || null,
    resumeReady: Boolean(row.resumeReady),
    version: row.version || 1,
  };
}

function hydrateMaterial(row: any): ResumeMaterial {
  return {
    ...row,
    tags: parseList(row.tags),
    fileIds: parseList(row.fileIds),
    version: row.version || 1,
  };
}

function hydrateJob(row: any): JobApplication {
  return {
    ...row,
    requirements: parseList(row.requirements),
    techStack: parseList(row.techStack),
    favorite: Boolean(row.favorite),
    version: row.version || 1,
  };
}

interface CareerState {
  achievements: Achievement[];
  materials: ResumeMaterial[];
  jobs: JobApplication[];
  loading: boolean;
  fetchCareerData: () => Promise<void>;
  addAchievement: (achievement: Omit<Achievement, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<Achievement | null>;
  updateAchievement: (id: string, updates: Partial<Achievement>) => Promise<void>;
  deleteAchievement: (id: string) => Promise<void>;
  addMaterial: (material: Omit<ResumeMaterial, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<ResumeMaterial | null>;
  updateMaterial: (id: string, updates: Partial<ResumeMaterial>) => Promise<void>;
  deleteMaterial: (id: string) => Promise<void>;
  addJob: (job: Omit<JobApplication, 'id' | 'createdAt' | 'updatedAt' | 'version'>) => Promise<JobApplication | null>;
  updateJob: (id: string, updates: Partial<JobApplication>) => Promise<void>;
  deleteJob: (id: string) => Promise<void>;
}

export const useCareerStore = create<CareerState>((set) => ({
  achievements: [],
  materials: [],
  jobs: [],
  loading: false,

  fetchCareerData: async () => {
    set({ loading: true });
    try {
      const [achievementRows, materialRows, jobRows] = await Promise.all([
        dbService.query<any>('achievements'),
        dbService.query<any>('resume_materials'),
        dbService.query<any>('job_applications'),
      ]);
      set({
        achievements: Array.isArray(achievementRows) ? achievementRows.map(hydrateAchievement) : [],
        materials: Array.isArray(materialRows) ? materialRows.map(hydrateMaterial) : [],
        jobs: Array.isArray(jobRows) ? jobRows.map(hydrateJob) : [],
        loading: false,
      });
    } catch (error) {
      console.error('Failed to fetch career data:', error);
      set({ achievements: [], materials: [], jobs: [], loading: false });
    }
  },

  addAchievement: async (achievement) => {
    const now = new Date().toISOString();
    const newAchievement: Achievement = {
      ...achievement,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    try {
      await dbService.insert('achievements', {
        ...newAchievement,
        tags: stringifyList(newAchievement.tags),
        fileIds: stringifyList(newAchievement.fileIds),
        resumeReady: newAchievement.resumeReady ? 1 : 0,
      });
      set((state) => ({ achievements: [newAchievement, ...state.achievements] }));
      return newAchievement;
    } catch (error) {
      console.error('Failed to add achievement:', error);
      return null;
    }
  },

  updateAchievement: async (id, updates) => {
    const now = new Date().toISOString();
    const dataToUpdate: any = { ...updates, updatedAt: now };
    if (updates.tags) dataToUpdate.tags = stringifyList(updates.tags);
    if (updates.fileIds) dataToUpdate.fileIds = stringifyList(updates.fileIds);
    if (typeof updates.resumeReady === 'boolean') dataToUpdate.resumeReady = updates.resumeReady ? 1 : 0;
    try {
      await dbService.update('achievements', id, dataToUpdate);
      set((state) => ({
        achievements: state.achievements.map((achievement) =>
          achievement.id === id ? { ...achievement, ...updates, updatedAt: now } : achievement
        ),
      }));
    } catch (error) {
      console.error('Failed to update achievement:', error);
    }
  },

  deleteAchievement: async (id) => {
    try {
      await dbService.delete('achievements', id);
      set((state) => ({ achievements: state.achievements.filter((achievement) => achievement.id !== id) }));
    } catch (error) {
      console.error('Failed to delete achievement:', error);
    }
  },

  addMaterial: async (material) => {
    const now = new Date().toISOString();
    const newMaterial: ResumeMaterial = {
      ...material,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    try {
      await dbService.insert('resume_materials', {
        ...newMaterial,
        tags: stringifyList(newMaterial.tags),
        fileIds: stringifyList(newMaterial.fileIds),
      });
      set((state) => ({ materials: [newMaterial, ...state.materials] }));
      return newMaterial;
    } catch (error) {
      console.error('Failed to add resume material:', error);
      return null;
    }
  },

  updateMaterial: async (id, updates) => {
    const now = new Date().toISOString();
    const dataToUpdate: any = { ...updates, updatedAt: now };
    if (updates.tags) dataToUpdate.tags = stringifyList(updates.tags);
    if (updates.fileIds) dataToUpdate.fileIds = stringifyList(updates.fileIds);
    try {
      await dbService.update('resume_materials', id, dataToUpdate);
      set((state) => ({
        materials: state.materials.map((material) =>
          material.id === id ? { ...material, ...updates, updatedAt: now } : material
        ),
      }));
    } catch (error) {
      console.error('Failed to update resume material:', error);
    }
  },

  deleteMaterial: async (id) => {
    try {
      await dbService.delete('resume_materials', id);
      set((state) => ({ materials: state.materials.filter((material) => material.id !== id) }));
    } catch (error) {
      console.error('Failed to delete resume material:', error);
    }
  },

  addJob: async (job) => {
    const now = new Date().toISOString();
    const newJob: JobApplication = {
      ...job,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    try {
      await dbService.insert('job_applications', {
        ...newJob,
        requirements: stringifyList(newJob.requirements),
        techStack: stringifyList(newJob.techStack),
        favorite: newJob.favorite ? 1 : 0,
      });
      set((state) => ({ jobs: [newJob, ...state.jobs] }));
      return newJob;
    } catch (error) {
      console.error('Failed to add job application:', error);
      return null;
    }
  },

  updateJob: async (id, updates) => {
    const now = new Date().toISOString();
    const dataToUpdate: any = { ...updates, updatedAt: now };
    if (updates.requirements) dataToUpdate.requirements = stringifyList(updates.requirements);
    if (updates.techStack) dataToUpdate.techStack = stringifyList(updates.techStack);
    if (typeof updates.favorite === 'boolean') dataToUpdate.favorite = updates.favorite ? 1 : 0;
    try {
      await dbService.update('job_applications', id, dataToUpdate);
      set((state) => ({
        jobs: state.jobs.map((job) => (job.id === id ? { ...job, ...updates, updatedAt: now } : job)),
      }));
    } catch (error) {
      console.error('Failed to update job application:', error);
    }
  },

  deleteJob: async (id) => {
    try {
      await dbService.delete('job_applications', id);
      set((state) => ({ jobs: state.jobs.filter((job) => job.id !== id) }));
    } catch (error) {
      console.error('Failed to delete job application:', error);
    }
  },
}));
