const NazarFallingEffect = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {Array.from({ length: 5 }).map((_, i) => (
        <NazarStar key={i} index={i} />
      ))}
    </div>
  );
};

const NazarStar = ({ index }: { index: number }) => {
  const seed = (index * 3571 + 9281) % 100;
  const top = 5 + (seed % 35);
  const left = 10 + (seed % 70);
  const delay = 2 + index * 4.5;
  const duration = 1.2 + (seed % 3) * 0.3;
  const angle = 30 + (seed % 20);

  return (
    <span
      className="absolute text-2xl"
      style={{
        top: `${top}%`,
        left: `${left}%`,
        transform: `rotate(${angle}deg)`,
        opacity: 0,
        animation: `shootingStar ${duration}s ease-in ${delay}s infinite`,
      }}
    >
      🧿
    </span>
  );
};

export default NazarFallingEffect;
