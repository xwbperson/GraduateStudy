import { create } from 'zustand';
import { dbService } from '@/lib/dbService';

export type PlanType = 'three_year' | 'year' | 'semester' | 'month' | 'week';
export type PlanStatus = 'planned' | 'active' | 'completed' | 'paused' | 'archived';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'doing' | 'done' | 'blocked' | 'cancelled';
export type CountdownStatus = 'active' | 'paused' | 'done' | 'archived';

export interface Plan {
  id: string;
  title: string;
  type: PlanType;
  description: string;
  startDate: string;
  endDate: string;
  progress: number;
  status: PlanStatus;
  priority: number;
  parentPlanId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  planId: string | null;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: string | null;
  estimateMinutes: number | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Countdown {
  id: string;
  title: string;
  description: string;
  targetAt: string;
  status: CountdownStatus;
  createdAt: string;
  updatedAt: string;
}

interface PlanState {
  plans: Plan[];
  tasks: Task[];
  countdowns: Countdown[];
  loading: boolean;
  
  fetchPlans: () => Promise<void>;
  fetchTasks: () => Promise<void>;
  fetchCountdowns: () => Promise<void>;
  
  addPlan: (plan: Omit<Plan, 'id' | 'createdAt' | 'updatedAt' | 'progress'>) => Promise<void>;
  updatePlan: (id: string, updates: Partial<Plan>) => Promise<void>;
  deletePlan: (id: string) => Promise<void>;
  
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskStatus: (id: string) => Promise<void>;

  addCountdown: (countdown: Omit<Countdown, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateCountdown: (id: string, updates: Partial<Countdown>) => Promise<void>;
  deleteCountdown: (id: string) => Promise<void>;
}

export const usePlanStore = create<PlanState>((set, get) => ({
  plans: [],
  tasks: [],
  countdowns: [],
  loading: false,
  
  fetchPlans: async () => {
    try {
      const result = await dbService.query<Plan>('plans');
      // 确保返回的是数组
      const plans = Array.isArray(result) ? result : [];
      set({ plans });
    } catch (error) {
      console.error('Failed to fetch plans:', error);
      set({ plans: [] });
    }
  },
  
  fetchTasks: async () => {
    try {
      const result = await dbService.query<Task>('tasks');
      // 确保返回的是数组
      const tasks = Array.isArray(result) ? result : [];
      set({ tasks });
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      set({ tasks: [] });
    }
  },

  fetchCountdowns: async () => {
    try {
      const result = await dbService.query<Countdown>('countdowns');
      const countdowns = Array.isArray(result)
        ? result.sort((a, b) => new Date(a.targetAt).getTime() - new Date(b.targetAt).getTime())
        : [];
      set({ countdowns });
    } catch (error) {
      console.error('Failed to fetch countdowns:', error);
      set({ countdowns: [] });
    }
  },
  
  addPlan: async (plan) => {
    const now = new Date().toISOString();
    const newPlan: Plan = {
      ...plan,
      id: crypto.randomUUID(),
      progress: 0,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await dbService.insert('plans', newPlan);
      set((state) => ({ plans: [newPlan, ...state.plans] }));
    } catch (error) {
      console.error('Failed to add plan:', error);
    }
  },
  
  updatePlan: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      await dbService.update('plans', id, { ...updates, updatedAt: now });
      set((state) => ({
        plans: state.plans.map((p) =>
          p.id === id ? { ...p, ...updates, updatedAt: now } : p
        ),
      }));
    } catch (error) {
      console.error('Failed to update plan:', error);
    }
  },
  
  deletePlan: async (id) => {
    try {
      await dbService.delete('plans', id);
      set((state) => ({
        plans: state.plans.filter((p) => p.id !== id),
        tasks: state.tasks.filter((t) => t.planId !== id),
      }));
    } catch (error) {
      console.error('Failed to delete plan:', error);
    }
  },
  
  addTask: async (task) => {
    const now = new Date().toISOString();
    const newTask: Task = {
      ...task,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    try {
      await dbService.insert('tasks', newTask);
      set((state) => ({ tasks: [newTask, ...state.tasks] }));
    } catch (error) {
      console.error('Failed to add task:', error);
    }
  },
  
  updateTask: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      await dbService.update('tasks', id, { ...updates, updatedAt: now });
      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === id ? { ...t, ...updates, updatedAt: now } : t
        ),
      }));
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  },
  
  deleteTask: async (id) => {
    try {
      await dbService.delete('tasks', id);
      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id),
      }));
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  },
  
  toggleTaskStatus: async (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    
    const newStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done';
    const completedAt = newStatus === 'done' ? new Date().toISOString() : null;
    
    await get().updateTask(id, { status: newStatus, completedAt });
  },

  addCountdown: async (countdown) => {
    const now = new Date().toISOString();
    const newCountdown: Countdown = {
      ...countdown,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    try {
      await dbService.insert('countdowns', newCountdown);
      set((state) => ({
        countdowns: [newCountdown, ...state.countdowns].sort((a, b) => new Date(a.targetAt).getTime() - new Date(b.targetAt).getTime()),
      }));
    } catch (error) {
      console.error('Failed to add countdown:', error);
    }
  },

  updateCountdown: async (id, updates) => {
    const now = new Date().toISOString();
    try {
      await dbService.update('countdowns', id, { ...updates, updatedAt: now });
      set((state) => ({
        countdowns: state.countdowns
          .map((countdown) => (countdown.id === id ? { ...countdown, ...updates, updatedAt: now } : countdown))
          .sort((a, b) => new Date(a.targetAt).getTime() - new Date(b.targetAt).getTime()),
      }));
    } catch (error) {
      console.error('Failed to update countdown:', error);
    }
  },

  deleteCountdown: async (id) => {
    try {
      await dbService.delete('countdowns', id);
      set((state) => ({
        countdowns: state.countdowns.filter((countdown) => countdown.id !== id),
      }));
    } catch (error) {
      console.error('Failed to delete countdown:', error);
    }
  },
}));
