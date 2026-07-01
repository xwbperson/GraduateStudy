import { create } from 'zustand';

export type ViewName = 
  | 'dashboard' 
  | 'plan'
  | 'knowledge' 
  | 'research' 
  | 'assets' 
  | 'career' 
  | 'settings';

interface ViewState {
  activeView: ViewName;
  setView: (view: ViewName) => void;
}

export const useViewStore = create<ViewState>((set) => ({
  activeView: 'dashboard',
  setView: (view: ViewName) => set({ activeView: view }),
}));
