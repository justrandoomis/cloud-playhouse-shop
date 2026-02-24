import { useState, useEffect } from 'react';

const phrases = [
  'ياعلي يلي يلي 🎉',
  '✨ أحلى العروض ✨',
  '🔥 خصومات خيالية 🔥',
  '💫 تسوق الآن 💫',
  'ياعلي يلي يلي 🎊',
];

const FunBanner = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState<'enter' | 'visible' | 'exit'>('enter');

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    const cycle = () => {
      setPhase('enter');
      timers.push(setTimeout(() => setPhase('visible'), 600));
      timers.push(setTimeout(() => setPhase('exit'), 2400));
      timers.push(setTimeout(() => {
        setCurrentIndex(prev => (prev + 1) % phrases.length);
        cycle();
      }, 3000));
    };

    cycle();
    return () => timers.forEach(clearTimeout);
  }, []);

  const animClass =
    phase === 'enter'
      ? 'animate-fun-enter'
      : phase === 'exit'
        ? 'animate-fun-exit'
        : 'animate-fun-pulse';

  return (
    <div className="w-full overflow-hidden bg-gradient-to-r from-primary/90 via-primary to-primary/90 py-2 relative select-none">
      {/* shimmer overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent animate-[shimmer_2s_infinite] pointer-events-none" />

      <div className="flex items-center justify-center min-h-[28px]">
        <span
          key={currentIndex}
          className={`text-primary-foreground font-bold text-sm sm:text-base whitespace-nowrap ${animClass}`}
        >
          {phrases[currentIndex]}
        </span>
      </div>
    </div>
  );
};

export default FunBanner;
