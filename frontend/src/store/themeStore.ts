import { create } from 'zustand';

type Theme = 'light' | 'dark' | 'amoled';

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: (localStorage.getItem('premium-theme') as Theme) || 'dark',
  setTheme: (theme: Theme) => {
    localStorage.setItem('premium-theme', theme);
    const root = window.document.documentElement;
    root.classList.remove('dark');
    
    if (theme === 'dark' || theme === 'amoled') {
      root.classList.add('dark');
    }
    
    set({ theme });
  },
}));
