import confetti from 'canvas-confetti';

export function fireCelebrationConfetti(): () => void {
  if (typeof window === 'undefined') return () => {};
  const duration = 2.5 * 1000;
  const animationEnd = Date.now() + duration;

  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

  function randomInRange(min: number, max: number) {
    return Math.random() * (max - min) + min;
  }

  const interval: ReturnType<typeof setInterval> = setInterval(() => {
    const timeLeft = animationEnd - Date.now();
    if (timeLeft <= 0) {
      clearInterval(interval);
      return;
    }

    try {
      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        colors: ['#FF319F', '#FFC48A', '#3D172D', '#FF70BA', '#FFE2C7'],
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        colors: ['#FF319F', '#FFC48A', '#3D172D', '#FF70BA', '#FFE2C7'],
      });
    } catch {
      clearInterval(interval);
    }
  }, 250);

  return () => clearInterval(interval);
}
