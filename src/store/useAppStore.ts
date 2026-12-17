import { create } from 'zustand';
import { todayISO } from '../lib/date';

interface AppState {
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  resetToToday: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  selectedDate: todayISO(),
  setSelectedDate: (selectedDate) => set({ selectedDate }),
  resetToToday: () => set({ selectedDate: todayISO() }),
}));
