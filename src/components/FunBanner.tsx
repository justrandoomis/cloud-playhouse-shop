import { useState, useEffect } from 'react';

const FunBanner = () => {
  const [phase, setPhase] = useState<'enter' | 'visible' | 'exit'>('enter');

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const cycle = () => {
      setPhase('enter');
      timers.push(setTimeout(() => setPhase('visible'), 600));
      timers.push(setTimeout(() => setPhase('exit'), 2400));
      timers.push(setTimeout(() => {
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
    <>
      {/* Top banner */}
      <div className="w-full overflow-hidden bg-gradient-to-r from-primary/90 via-primary to-primary/90 py-2 relative select-none">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent animate-[shimmer_2s_infinite] pointer-events-none" />
        <div className="flex items-center justify-center min-h-[28px]">
          <span className={`text-primary-foreground font-bold text-sm sm:text-base whitespace-nowrap ${animClass}`}>
            🎉 ياعلي يلي يلي 🎉
          </span>
        </div>
      </div>

      {/* Floating scattered texts */}
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden" aria-hidden="true">
        {/* Center */}
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary/10 dark:text-primary/5 font-bold text-6xl sm:text-8xl whitespace-nowrap animate-fun-pulse select-none">
          ياعلي يلي يلي
        </span>

        {/* Top-left */}
        <span className="absolute top-[10%] left-[5%] text-primary/15 dark:text-primary/8 font-bold text-lg sm:text-xl animate-float select-none rotate-[-12deg]">
          ياعلي يلي يلي ✨
        </span>

        {/* Top-right */}
        <span className="absolute top-[8%] right-[6%] text-primary/12 dark:text-primary/6 font-bold text-base sm:text-lg animate-float-slow select-none rotate-[8deg]">
          🎊 ياعلي يلي يلي
        </span>

        {/* Bottom-left */}
        <span className="absolute bottom-[15%] left-[8%] text-primary/10 dark:text-primary/5 font-bold text-xl sm:text-2xl animate-float-fast select-none rotate-[6deg]">
          ياعلي يلي يلي 🎉
        </span>

        {/* Bottom-right */}
        <span className="absolute bottom-[12%] right-[4%] text-primary/15 dark:text-primary/8 font-bold text-sm sm:text-base animate-float select-none rotate-[-5deg]">
          💫 ياعلي يلي يلي
        </span>

        {/* Mid-left */}
        <span className="absolute top-[45%] left-[2%] text-primary/8 dark:text-primary/4 font-bold text-2xl sm:text-3xl animate-float-slow select-none rotate-[90deg] origin-center">
          ياعلي
        </span>

        {/* Mid-right */}
        <span className="absolute top-[40%] right-[2%] text-primary/8 dark:text-primary/4 font-bold text-2xl sm:text-3xl animate-float-fast select-none rotate-[-90deg] origin-center">
          يلي يلي
        </span>

        {/* Extra scattered small */}
        <span className="absolute top-[25%] left-[30%] text-primary/6 dark:text-primary/3 font-bold text-xs animate-wiggle select-none">
          ياعلي ✨
        </span>
        <span className="absolute top-[70%] right-[25%] text-primary/6 dark:text-primary/3 font-bold text-xs animate-wiggle select-none" style={{ animationDelay: '0.5s' }}>
          يلي يلي 🎉
        </span>
        <span className="absolute top-[60%] left-[50%] text-primary/5 dark:text-primary/3 font-bold text-sm animate-float select-none" style={{ animationDelay: '1s' }}>
          🎊
        </span>
      </div>
    </>
  );
};

export default FunBanner;
