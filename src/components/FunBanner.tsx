import { useState, useEffect } from 'react';

const FunBanner = () => {
  const [phase, setPhase] = useState<'enter' | 'visible' | 'exit'>('enter');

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

      {/* Floating scattered texts */}
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden" aria-hidden="true">
        {/* Center - large watermark with slow pulse */}
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary/[0.07] dark:text-primary/[0.04] font-bold text-6xl sm:text-8xl whitespace-nowrap animate-fun-pulse select-none blur-[0.5px]">
          ياعلي يلي يلي
        </span>

        {/* Top-left - tilted float */}
        <span className="absolute top-[10%] left-[5%] text-primary/[0.12] dark:text-primary/[0.06] font-bold text-lg sm:text-xl animate-float select-none rotate-[-12deg]">
          ياعلي يلي يلي
        </span>

        {/* Top-right - slow drift */}
        <span className="absolute top-[8%] right-[6%] text-primary/[0.10] dark:text-primary/[0.05] font-bold text-base sm:text-lg animate-float-slow select-none rotate-[8deg]">
          ياعلي يلي يلي
        </span>

        {/* Bottom-left - fast bob */}
        <span className="absolute bottom-[15%] left-[8%] text-primary/[0.09] dark:text-primary/[0.04] font-bold text-xl sm:text-2xl animate-float-fast select-none rotate-[6deg]">
          ياعلي يلي يلي
        </span>

        {/* Bottom-right */}
        <span className="absolute bottom-[12%] right-[4%] text-primary/[0.13] dark:text-primary/[0.06] font-bold text-sm sm:text-base animate-float select-none rotate-[-5deg]">
          ياعلي يلي يلي
        </span>

        {/* Mid-left vertical */}
        <span className="absolute top-[45%] left-[2%] text-primary/[0.06] dark:text-primary/[0.03] font-bold text-2xl sm:text-3xl animate-float-slow select-none [writing-mode:vertical-rl]">
          ياعلي يلي يلي
        </span>

        {/* Mid-right vertical */}
        <span className="absolute top-[40%] right-[2%] text-primary/[0.06] dark:text-primary/[0.03] font-bold text-2xl sm:text-3xl animate-float-fast select-none [writing-mode:vertical-rl] rotate-180">
          ياعلي يلي يلي
        </span>

        {/* Extra scattered - wiggle */}
        <span className="absolute top-[25%] left-[30%] text-primary/[0.05] dark:text-primary/[0.03] font-bold text-xs animate-wiggle select-none">
          ياعلي
        </span>
        <span className="absolute top-[70%] right-[25%] text-primary/[0.05] dark:text-primary/[0.03] font-bold text-xs animate-wiggle select-none" style={{ animationDelay: '0.5s' }}>
          يلي يلي
        </span>

        {/* Diagonal top-center */}
        <span className="absolute top-[18%] left-[55%] text-primary/[0.07] dark:text-primary/[0.04] font-bold text-sm animate-float select-none rotate-[20deg]" style={{ animationDelay: '2s' }}>
          ياعلي يلي يلي
        </span>

        {/* Lower center-left with blur */}
        <span className="absolute bottom-[35%] left-[20%] text-primary/[0.08] dark:text-primary/[0.04] font-bold text-2xl animate-float-slow select-none blur-[1px] rotate-[-3deg]" style={{ animationDelay: '1.5s' }}>
          ياعلي يلي يلي
        </span>

        {/* Upper center-right */}
        <span className="absolute top-[30%] right-[15%] text-primary/[0.06] dark:text-primary/[0.03] font-bold text-lg animate-float-fast select-none rotate-[15deg]" style={{ animationDelay: '0.8s' }}>
          ياعلي
        </span>

        {/* Bottom center */}
        <span className="absolute bottom-[8%] left-[40%] text-primary/[0.05] dark:text-primary/[0.03] font-bold text-xl animate-fun-pulse select-none" style={{ animationDelay: '1s' }}>
          يلي يلي
        </span>
      </div>
    </>
  );
};

export default FunBanner;
