import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface MusicTrack {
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
  addTrack: (title: string, fileUrl: string) => Promise<{ success: boolean; error?: any }>;
  deleteTrack: (id: string) => Promise<{ success: boolean; error?: any }>;
  toggleTrackStatus: (id: string) => Promise<{ success: boolean; error?: any }>;
  fetchTracks: () => Promise<void>;
}

const MusicContext = createContext<MusicContextType | undefined>(undefined);

export const MusicProvider = ({ children }: { children: ReactNode }) => {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetchTracks();
  }, []);

  const fetchTracks = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('music_tracks')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (!error && data) {
      setTracks(data.map((t: any) => ({
        id: t.id,
        title: t.title,
        fileUrl: t.file_url,
        isActive: t.is_active,
        sortOrder: t.sort_order,
      })));
    }
    setLoading(false);
  };

  const play = () => {
    if (tracks.length === 0) return;
    
    if (!audioRef.current) {
      audioRef.current = new Audio(tracks[currentTrackIndex].fileUrl);
      audioRef.current.addEventListener('ended', () => {
        nextTrack();
      });
    }
    
    audioRef.current.play().then(() => {
      setIsPlaying(true);
    }).catch(console.error);
  };

  const pause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggle = () => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  };

  const nextTrack = () => {
    if (tracks.length === 0) return;
    const nextIndex = (currentTrackIndex + 1) % tracks.length;
    setCurrentTrackIndex(nextIndex);
    
    if (audioRef.current) {
      audioRef.current.src = tracks[nextIndex].fileUrl;
      if (isPlaying) {
        audioRef.current.play().catch(console.error);
      }
    }
  };

  const addTrack = async (title: string, fileUrl: string) => {
    const { error } = await supabase
      .from('music_tracks')
      .insert({ title, file_url: fileUrl, is_active: true });
    
    if (!error) {
      fetchTracks();
      return { success: true };
    }
    return { success: false, error };
  };

  const deleteTrack = async (id: string) => {
    const { error } = await supabase
      .from('music_tracks')
      .delete()
      .eq('id', id);
    
    if (!error) {
      fetchTracks();
      return { success: true };
    }
    return { success: false, error };
  };

  const toggleTrackStatus = async (id: string) => {
    const track = tracks.find(t => t.id === id);
    if (!track) return { success: false };
    
    const { error } = await supabase
      .from('music_tracks')
      .update({ is_active: !track.isActive })
      .eq('id', id);
    
    if (!error) {
      fetchTracks();
      return { success: true };
    }
    return { success: false, error };
  };

  return (
    <MusicContext.Provider value={{
      tracks,
      loading,
      isPlaying,
      currentTrack: tracks[currentTrackIndex],
      play,
      pause,
      toggle,
      nextTrack,
      addTrack,
      deleteTrack,
      toggleTrackStatus,
      fetchTracks,
    }}>
      {children}
    </MusicContext.Provider>
  );
};

export const useMusic = () => {
  const context = useContext(MusicContext);
  if (!context) {
    throw new Error('useMusic must be used within a MusicProvider');
  }
  return context;
};