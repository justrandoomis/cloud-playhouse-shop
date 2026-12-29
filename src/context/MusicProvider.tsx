import { useState, useEffect, useRef, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { MusicContext, type MusicTrack } from '@/hooks/useMusic';

export const MusicProvider = ({ children }: { children: ReactNode }) => {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // A user gesture starts audio. Let the catalog make its requests first.
    const timer = window.setTimeout(() => void fetchTracks(), 1800);
    return () => {
      window.clearTimeout(timer);
      audioRef.current?.pause();
    };
  }, []);

  const fetchTracks = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('music_tracks')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (!error && data) {
      setTracks(data.map(t => ({
        id: t.id,
        title: t.title,
        fileUrl: t.file_url,
        isActive: t.is_active ?? false,
        sortOrder: t.sort_order ?? 0,
      })));
    }
    setLoading(false);
  };

  const play = () => {
    if (tracks.length === 0) return;

    if (!audioRef.current) {
      audioRef.current = new Audio((tracks[currentTrackIndex] ?? tracks[0]).fileUrl);

    }

    if (audioRef.current.src !== tracks[currentTrackIndex]?.fileUrl && tracks[currentTrackIndex]) {
      audioRef.current.src = tracks[currentTrackIndex].fileUrl;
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

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isPlaying) return;
    if (!tracks.length || !tracks[currentTrackIndex]) {
      audio.pause();
      setIsPlaying(false);
      setCurrentTrackIndex(0);
      return;
    }
    const advance = () => {
      const next = (currentTrackIndex + 1) % tracks.length;
      setCurrentTrackIndex(next);
      audio.src = tracks[next].fileUrl;
      void audio.play().catch(() => setIsPlaying(false));
    };
    audio.addEventListener('ended', advance);
    return () => audio.removeEventListener('ended', advance);
  }, [tracks, currentTrackIndex, isPlaying]);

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
