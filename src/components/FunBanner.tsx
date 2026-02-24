import { useState, useEffect, useCallback } from 'react';

interface FloatingText {
  id: number;
  text: string;
  top: string;
  left: string;
  size: string;
  rotate: string;
  delay: number;
  visible: boolean;
}

const texts = ['ياعلي يلي يلي', 'ياعلي', 'يلي يلي', 'ياعلي يلي يلي'];

const generatePosition = (): Pick<FloatingText, 'top' | 'left' | 'rotate' | 'size'> => {
  const sizes = ['text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl'];
  return {
    top: `${5 + Math.random() * 85}%`,
    left: `${3 + Math.random() * 90}%`,
    rotate: `${-20 + Math.random() * 40}deg`,
    size: sizes[Math.floor(Math.random() * sizes.length)],
  };
};

const FunBanner = () => {
  const [phase, setPhase] = useState<'enter' | 'visible' | 'exit'>('enter');
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);

  // Banner cycle
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const cycle = () => {
      setPhase('enter');
      timers.push(setTimeout(() => setPhase('visible'), 600));
      timers.push(setTimeout(() => setPhase('exit'), 2400));
      timers.push(setTimeout(() => cycle(), 3000));
    };
    cycle();
    return () => timers.forEach(clearTimeout);
  }, []);

  // Random floating texts
  const spawnText = useCallback(() => {
    const id = Date.now() + Math.random();
    const pos = generatePosition();
    const text = texts[Math.floor(Math.random() * texts.length)];
    const newText: FloatingText = { id, text, ...pos, delay: 0, visible: true };

    setFloatingTexts(prev => {
      const updated = [...prev, newText];
      return updated.length > 12 ? updated.slice(-12) : updated;
    });

    // Fade out after 2-4s
    const duration = 2000 + Math.random() * 2000;
    setTimeout(() => {
      setFloatingTexts(prev => prev.map(t => t.id === id ? { ...t, visible: false } : t));
    }, duration);

    // Remove after fade out
    setTimeout(() => {
      setFloatingTexts(prev => prev.filter(t => t.id !== id));
    }, duration + 800);
  }, []);

  useEffect(() => {
    // Spawn initial batch
    for (let i = 0; i < 6; i++) {
      setTimeout(() => spawnText(), i * 300);
    }
    // Keep spawning
    const interval = setInterval(spawnText, 800 + Math.random() * 600);
    return () => clearInterval(interval);
  }, [spawnText]);

  const animClass =
    phase === 'enter'
      ? 'animate-fun-enter'
      : phase === 'exit'
        ? 'animate-fun-exit'
        : 'animate-fun-pulse';

  return (
    <>
      {/* Top banner */}
      <div className="w-full overflow-hidden bg-gradient-to-r from-primary/90 via-primary to-primary/90 py-2 relative select-none">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent animate-[shimmer_2s_infinite] pointer-events-none" />
        <div className="flex items-center justify-center min-h-[28px]">
          <span className={`text-primary-foreground font-bold text-sm sm:text-base whitespace-nowrap ${animClass}`}>
            ياعلي يلي يلي
          </span>
        </div>
      </div>

      {/* Floating random texts */}
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden" aria-hidden="true">
        {floatingTexts.map(ft => (
          <span
            key={ft.id}
            className={`absolute font-bold whitespace-nowrap select-none text-primary/30 dark:text-primary/20 ${ft.size} transition-all duration-700`}
            style={{
              top: ft.top,
              left: ft.left,
              transform: `rotate(${ft.rotate})`,
              opacity: ft.visible ? 1 : 0,
              scale: ft.visible ? '1' : '0.5',
            }}
          >
            {ft.text}
          </span>
        ))}
      </div>
    </>
  );
};

export default FunBanner;
