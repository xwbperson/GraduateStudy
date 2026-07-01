import { create } from 'zustand';
import { ViewName } from './viewStore';

export type WorkspaceNavigationTarget = {
  requestId: string;
  view: ViewName;
  section?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  parentId?: string;
};

interface NavigationState {
  target: WorkspaceNavigationTarget | null;
  requestNavigation: (target: Omit<WorkspaceNavigationTarget, 'requestId'>) => void;
  clearNavigationTarget: (requestId?: string) => void;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  target: null,
  requestNavigation: (target) => {
    set({
      target: {
        ...target,
        requestId: crypto.randomUUID(),
      },
    });
  },
  clearNavigationTarget: (requestId) => {
    const current = get().target;
    if (requestId && current?.requestId !== requestId) return;
    set({ target: null });
  },
}));
