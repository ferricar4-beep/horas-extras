import React, { useEffect, useRef } from 'react';

interface HolidayAtmosphereProps {
  enabled?: boolean;
  variant?: 'dark' | 'light';
  showTopLights?: boolean;
}

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  isCrystal: boolean;
  rotation: number;
  rotSpeed: number;
  colorIndex: number;
}

/**
 * Capa visual atmosférica navideña (nieve + cristales de hielo en Canvas 60fps + guirnalda sutil).
 * Totalmente no-intrusiva (pointer-events: none) y respetuosa con prefers-reduced-motion.
 */
export const HolidayAtmosphere: React.FC<HolidayAtmosphereProps> = ({
  enabled = true,
  variant = 'dark',
  showTopLights = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const count = width < 640 ? 34 : 58;
    const darkColors = [
      '241, 245, 255', // frost white
      '186, 230, 253', // sky ice
      '199, 210, 254', // indigo frost
    ];
    const lightColors = [
      '96, 165, 250',  // crisp ice blue
      '56, 189, 248',  // cyan frost
      '129, 140, 248', // brand indigo ice
    ];
    const palette = variant === 'dark' ? darkColors : lightColors;

    const createFlake = (randomY: boolean): Flake => {
      const depth = Math.random();
      const isCrystal = depth > 0.72;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -16 - Math.random() * 40,
        radius: isCrystal ? 4.5 + Math.random() * 4.5 : 1.4 + depth * 2.8,
        speedY: 0.45 + depth * 1.05,
        speedX: (Math.random() - 0.5) * 0.25,
        swayAmp: 0.35 + Math.random() * 0.75,
        swayFreq: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        opacity: variant === 'dark'
          ? 0.25 + depth * 0.55
          : 0.22 + depth * 0.38,
        isCrystal,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.015,
        colorIndex: Math.floor(Math.random() * palette.length),
      };
    };

    const flakes: Flake[] = Array.from({ length: count }, () => createFlake(true));

    const drawCrystal = (f: Flake, rgb: string) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rotation);
      ctx.strokeStyle = `rgba(${rgb}, ${f.opacity})`;
      ctx.lineWidth = variant === 'dark' ? 1.1 : 1.25;
      ctx.lineCap = 'round';

      const r = f.radius;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        // Pequeñas ramificaciones de cristal de hielo
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(-r * 0.26, -r * 0.78);
        ctx.moveTo(0, -r * 0.55);
        ctx.lineTo(r * 0.26, -r * 0.78);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawFrame = (tick: number) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const rgb = palette[f.colorIndex];

        if (!prefersReduced) {
          f.y += f.speedY;
          f.x += f.speedX + Math.sin(tick * f.swayFreq + f.phase) * f.swayAmp;
          f.rotation += f.rotSpeed;

          if (f.y > height + 20) {
            flakes[i] = createFlake(false);
            continue;
          }
          if (f.x > width + 20) f.x = -20;
          if (f.x < -20) f.x = width + 20;
        }

        if (f.isCrystal) {
          drawCrystal(f, rgb);
        } else {
          ctx.beginPath();
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 1.4);
          grad.addColorStop(0, `rgba(${rgb}, ${f.opacity})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.arc(f.x, f.y, f.radius * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (prefersReduced) {
      drawFrame(0);
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    let tick = 0;
    const render = () => {
      if (!document.hidden) {
        tick++;
        drawFrame(tick);
      }
      animationFrameId = window.requestAnimationFrame(render);
    };

    animationFrameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, variant]);

  if (!enabled) return null;

  const bulbs = [
    { left: '4%', color: '#F59E0B', delay: '0s' },
    { left: '12%', color: '#38BDF8', delay: '0.6s' },
    { left: '20%', color: '#10B981', delay: '1.2s' },
    { left: '28%', color: '#F43F5E', delay: '0.3s' },
    { left: '36%', color: '#818CF8', delay: '0.9s' },
    { left: '44%', color: '#F59E0B', delay: '1.5s' },
    { left: '52%', color: '#38BDF8', delay: '0.4s' },
    { left: '60%', color: '#10B981', delay: '1.1s' },
    { left: '68%', color: '#F43F5E', delay: '0.7s' },
    { left: '76%', color: '#818CF8', delay: '1.4s' },
    { left: '84%', color: '#F59E0B', delay: '0.2s' },
    { left: '92%', color: '#38BDF8', delay: '1.0s' },
  ];

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40"
      />

      {showTopLights && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-40 h-7 overflow-hidden"
        >
          <svg
            viewBox="0 0 1200 24"
            preserveAspectRatio="none"
            className="w-full h-4 opacity-50"
          >
            <path
              d="M0,2 Q75,16 150,2 T300,2 T450,2 T600,2 T750,2 T900,2 T1050,2 T1200,2"
              fill="none"
              stroke={variant === 'dark' ? 'rgba(241,245,255,0.22)' : 'rgba(100,116,139,0.25)'}
              strokeWidth="1.2"
            />
          </svg>
          {bulbs.map((b, idx) => (
            <span
              key={idx}
              className="holiday-bulb absolute top-1.5 w-1.5 h-2.5 rounded-full"
              style={{
                left: b.left,
                backgroundColor: b.color,
                boxShadow: `0 0 8px 1px ${b.color}`,
                animationDelay: b.delay,
              }}
            />
          ))}
        </div>
      )}
    </>
  );
};

/**
 * Pequeño gorro navideño vectorial para posar sutilmente sobre el ícono de marca.
 */
export const SantaHatAccent: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 36 28"
    aria-hidden="true"
    className={`pointer-events-none ${className}`}
  >
    {/* Cuerpo rojo del gorro */}
    <path
      d="M5 20 C6 9, 17 3, 28 7 C25 11, 26 16, 26 20 Z"
      fill="#DC2626"
    />
    {/* Sombra sutil */}
    <path
      d="M17 6 C21 6, 25 8, 27 10 C24 12, 23 16, 23 20 L19 20 C20 14, 19 9, 17 6 Z"
      fill="#B91C1C"
      opacity="0.6"
    />
    {/* Pompón blanco */}
    <circle cx="30" cy="8.5" r="3.4" fill="#F8FAFC" />
    {/* Borde de felpa blanca */}
    <rect x="3" y="18" width="25" height="6" rx="3" fill="#F8FAFC" />
  </svg>
);

/**
 * Borde sutil de carámbanos/hielo translúcido para cabeceras o tarjetas.
 */
export const FrostIciclesRim: React.FC<{ className?: string; tone?: 'dark' | 'light' }> = ({
  className = '',
  tone = 'dark',
}) => {
  const fillColor = tone === 'dark' ? 'rgba(224, 242, 254, 0.34)' : 'rgba(186, 230, 253, 0.55)';
  const strokeColor = tone === 'dark' ? 'rgba(255, 255, 255, 0.35)' : 'rgba(125, 211, 252, 0.45)';

  return (
    <svg
      viewBox="0 0 400 18"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none holiday-frost ${className}`}
    >
      <path
        d="M0,0 L400,0 L400,4 Q390,11 384,3 Q374,15 365,4 Q352,9 343,3 Q328,16 318,4 Q306,10 296,3 Q282,14 270,4 Q256,8 245,3 Q230,17 216,4 Q202,9 190,3 Q175,13 164,4 Q148,10 136,3 Q120,16 108,4 Q94,9 82,3 Q66,14 54,4 Q38,10 28,3 Q14,13 0,4 Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="0.8"
      />
    </svg>
  );
};
