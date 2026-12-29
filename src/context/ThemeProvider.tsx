import { useState, useEffect, type ReactNode } from 'react';
import { ThemeContext, type Theme } from '@/hooks/useTheme';

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('cute_smile_theme');
        if (saved === 'light' || saved === 'dark') return saved;
      } catch {
        return 'dark';
      }
    }
    // Default to dark mode
    return 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#182039' : '#ffffff');
    try {
      localStorage.setItem('cute_smile_theme', theme);
    } catch {
      // The current theme still works when preferences cannot be saved.
    }
  }, [theme]);

  const toggleTheme = () => {
    setThemeState(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
