import { useTheme } from '@/hooks/useTheme';

const CloudBackground = () => {
  const { theme } = useTheme();

  if (theme === 'dark') {
    return <NightBackground />;
  }
  return <DayBackground />;
};

// ── Night: stars + crescent moon ──
const NightBackground = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {/* Deep night sky gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, hsl(220 60% 6%) 0%, hsl(230 50% 12%) 40%, hsl(240 40% 16%) 100%)',
        }}
      />

      {/* Stars layer - small twinkling dots */}
      {Array.from({ length: 60 }).map((_, i) => (
        <Star key={i} index={i} />
      ))}

      {/* Shooting stars */}
      {Array.from({ length: 4 }).map((_, i) => (
        <ShootingStar key={`shoot-${i}`} index={i} />
      ))}

      {/* Crescent Moon */}
      <div
        className="absolute"
        style={{
          top: '8%',
          right: '12%',
          width: 60,
          height: 60,
          borderRadius: '50%',
          boxShadow: `
            inset -18px 2px 0 0 hsl(45 90% 85%),
            0 0 30px 8px hsl(45 80% 70% / 0.2),
            0 0 60px 20px hsl(45 80% 70% / 0.1)
          `,
          animation: 'moonGlow 4s ease-in-out infinite',
        }}
      />

      {/* Subtle nebula glow */}
      <div
        className="absolute opacity-20"
        style={{
          top: '20%',
          left: '10%',
          width: 300,
          height: 200,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, hsl(260 60% 40% / 0.3) 0%, transparent 70%)',
          filter: 'blur(40px)',
        }}
      />
      <div
        className="absolute opacity-15"
        style={{
          bottom: '30%',
          right: '15%',
          width: 250,
          height: 180,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, hsl(200 70% 35% / 0.25) 0%, transparent 70%)',
          filter: 'blur(50px)',
        }}
      />
    </div>
  );
};

// Individual star component with random positioning and animation
const Star = ({ index }: { index: number }) => {
  // Deterministic pseudo-random values based on index
  const seed = (index * 7919 + 104729) % 100;
  const seed2 = (index * 6271 + 73757) % 100;
  const top = seed;
  const left = seed2;
  const size = 1 + (seed % 3);
  const delay = (index * 0.3) % 5;
  const duration = 2 + (seed % 3);
  const opacity = 0.3 + (seed % 7) * 0.1;

  return (
    <div
      className="absolute rounded-full"
      style={{
        top: `${top}%`,
        left: `${left}%`,
        width: size,
        height: size,
        backgroundColor: `hsl(${200 + (seed % 60)} ${40 + (seed % 30)}% ${80 + (seed % 20)}%)`,
        opacity,
        animation: `twinkle ${duration}s ease-in-out ${delay}s infinite`,
      }}
    />
  );
};

// Shooting star with tail
const ShootingStar = ({ index }: { index: number }) => {
  const seed = (index * 3571 + 9281) % 100;
  const top = 5 + (seed % 35);
  const left = 10 + (seed % 70);
  const delay = 2 + index * 4.5;
  const duration = 1.2 + (seed % 3) * 0.3;
  const angle = 30 + (seed % 20);

  return (
    <div
      className="absolute"
      style={{
        top: `${top}%`,
        left: `${left}%`,
        width: 80,
        height: 2,
        borderRadius: '2px',
        background: `linear-gradient(90deg, transparent 0%, hsl(200 80% 90% / 0.8) 50%, hsl(0 0% 100%) 100%)`,
        transform: `rotate(${angle}deg)`,
        opacity: 0,
        animation: `shootingStar ${duration}s ease-in ${delay}s infinite`,
      }}
    />
  );
};

// ── Day: sun + professional clouds ──
const DayBackground = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {/* Sky gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, hsl(205 85% 75%) 0%, hsl(200 70% 88%) 50%, hsl(195 50% 95%) 100%)',
        }}
      />

      {/* Sun */}
      <div
        className="absolute"
        style={{
          top: '6%',
          left: '15%',
          width: 70,
          height: 70,
          borderRadius: '50%',
          background: 'radial-gradient(circle, hsl(45 95% 70%) 30%, hsl(40 90% 60%) 100%)',
          boxShadow: `
            0 0 40px 15px hsl(45 90% 70% / 0.4),
            0 0 80px 30px hsl(45 80% 65% / 0.2),
            0 0 120px 50px hsl(45 70% 60% / 0.1)
          `,
          animation: 'sunPulse 6s ease-in-out infinite',
        }}
      />

      {/* Sun rays */}
      <div
        className="absolute"
        style={{
          top: '2%',
          left: '11%',
          width: 100,
          height: 100,
          animation: 'rotateSlow 20s linear infinite',
        }}
      >
        {[0, 45, 90, 135].map((deg) => (
          <div
            key={deg}
            className="absolute"
            style={{
              top: '50%',
              left: '50%',
              width: 2,
              height: 30,
              background: 'linear-gradient(180deg, hsl(45 90% 75% / 0.5) 0%, transparent 100%)',
              transformOrigin: '50% 0%',
              transform: `translate(-50%, 0) rotate(${deg}deg)`,
            }}
          />
        ))}
      </div>

      {/* Cloud 1 - Large fluffy */}
      <CloudShape top="12%" right="8%" scale={1.2} speed={50} delay={0} />

      {/* Cloud 2 - Medium */}
      <CloudShape top="25%" left="5%" scale={0.9} speed={65} delay={3} />

      {/* Cloud 3 - Small */}
      <CloudShape top="8%" left="40%" scale={0.6} speed={45} delay={7} />

      {/* Cloud 4 - Bottom */}
      <CloudShape top="50%" right="20%" scale={0.75} speed={55} delay={10} />

      {/* Cloud 5 - Far */}
      <CloudShape top="38%" left="25%" scale={0.5} speed={70} delay={5} opacity={0.5} />
    </div>
  );
};

// Professional CSS-only cloud shape
const CloudShape = ({
  top,
  left,
  right,
  scale = 1,
  speed = 50,
  delay = 0,
  opacity = 0.85,
}: {
  top: string;
  left?: string;
  right?: string;
  scale?: number;
  speed?: number;
  delay?: number;
  opacity?: number;
}) => {
  const baseWidth = 120 * scale;
  const baseHeight = 50 * scale;

  return (
    <div
      className="absolute"
      style={{
        top,
        left,
        right,
        opacity,
        animation: `floatCloud ${speed}s linear ${delay}s infinite`,
      }}
    >
      <div style={{ position: 'relative', width: baseWidth, height: baseHeight }}>
        {/* Main body */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: '10%',
            width: '80%',
            height: '60%',
            borderRadius: '30px',
            background: 'linear-gradient(180deg, hsl(0 0% 100% / 0.95) 0%, hsl(200 30% 96% / 0.9) 100%)',
            boxShadow: '0 4px 20px -4px hsl(200 40% 80% / 0.3)',
          }}
        />
        {/* Left bump */}
        <div
          style={{
            position: 'absolute',
            bottom: '30%',
            left: '15%',
            width: baseHeight * 0.8,
            height: baseHeight * 0.8,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, hsl(0 0% 100%) 0%, hsl(200 20% 95%) 100%)',
          }}
        />
        {/* Center bump (tallest) */}
        <div
          style={{
            position: 'absolute',
            bottom: '30%',
            left: '35%',
            width: baseHeight * 1.1,
            height: baseHeight * 1.1,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, hsl(0 0% 100%) 0%, hsl(200 25% 94%) 100%)',
          }}
        />
        {/* Right bump */}
        <div
          style={{
            position: 'absolute',
            bottom: '30%',
            right: '12%',
            width: baseHeight * 0.7,
            height: baseHeight * 0.7,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, hsl(0 0% 100%) 0%, hsl(200 20% 96%) 100%)',
          }}
        />
      </div>
    </div>
  );
};

export default CloudBackground;
