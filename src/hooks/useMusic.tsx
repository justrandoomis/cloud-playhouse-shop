import { createContext, useContext } from 'react';
import type { PostgrestError } from '@supabase/supabase-js';

export interface MusicTrack {
  id: string;
  title: string;
  fileUrl: string;
  isActive: boolean;
  sortOrder: number;
}

interface MusicContextType {
  tracks: MusicTrack[];
  loading: boolean;
  isPlaying: boolean;
  currentTrack: MusicTrack | undefined;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  nextTrack: () => void;
  addTrack: (title: string, fileUrl: string) => Promise<{ success: boolean; error?: PostgrestError }>;
  deleteTrack: (id: string) => Promise<{ success: boolean; error?: PostgrestError }>;
  toggleTrackStatus: (id: string) => Promise<{ success: boolean; error?: PostgrestError }>;
  fetchTracks: () => Promise<void>;
}

export const MusicContext = createContext<MusicContextType | undefined>(undefined);

export const useMusic = () => {
  const context = useContext(MusicContext);
  if (!context) {
    throw new Error('useMusic must be used within a MusicProvider');
  }
  return context;
};
