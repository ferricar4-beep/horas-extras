import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface FerricarRobotMascotProps {
  isHovered?: boolean;
  holidayMode?: boolean;
}

export const FerricarRobotMascot: React.FC<FerricarRobotMascotProps> = ({
  isHovered = false,
  holidayMode = false,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 120 138"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full overflow-visible drop-shadow-[0_10px_18px_rgba(11,16,32,0.45)]"
      aria-hidden="true"
      animate={
        prefersReduced
          ? undefined
          : isHovered
          ? {
              y: [0, -6, 0, -4, 0],
              rotate: [-3, 3.5, -2.5, 2, 0],
            }
          : {
              y: [0, -3.5, 0, -2, 0],
              rotate: [-1.8, 1.8, -1.8],
            }
      }
      transition={
        prefersReduced
          ? undefined
          : {
              duration: isHovered ? 1.1 : 2.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }
      }
    >
      <defs>
        <linearGradient id="frb-white-3d" x1="25" y1="15" x2="95" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#EEF2F9" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>

        <linearGradient id="frb-red-3d" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF4B5C" />
          <stop offset="55%" stopColor="#E11D2E" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>

        <linearGradient id="frb-visor" x1="34" y1="28" x2="84" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="60%" stopColor="#090D1A" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>

        <linearGradient id="frb-dark-joint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>

        <linearGradient id="frb-clipboard" x1="72" y1="68" x2="108" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>

        <filter id="frb-cyan-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Sombra de piso suave debajo de las botas */}
      <motion.ellipse
        cx="58"
        cy="128"
        rx="24"
        ry="5"
        fill="rgba(2, 6, 23, 0.42)"
        animate={
          prefersReduced
            ? undefined
            : {
                scaleX: [1, 0.86, 1, 0.9, 1],
                opacity: [0.42, 0.28, 0.42, 0.32, 0.42],
              }
        }
        transition={{ duration: isHovered ? 1.1 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* PIERNAS Y BOTAS ROJAS */}
      <motion.g
        style={{ transformOrigin: '48px 104px' }}
        animate={
          prefersReduced
            ? undefined
            : {
                y: [0, -2, 0, 0, 0],
                rotate: [0, -4, 0, 2, 0],
              }
        }
        transition={{ duration: isHovered ? 0.9 : 2.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="44" y="100" width="8" height="12" rx="4" fill="url(#frb-dark-joint)" />
        <rect x="39" y="110" width="16" height="11" rx="5.5" fill="url(#frb-white-3d)" />
        <path d="M37 119C37 116.5 39 115 42 115H53C55.5 115 57 117 57 119.5V122C57 123.5 55.8 124.5 54 124.5H40C38 124.5 37 123.2 37 121.5V119Z" fill="url(#frb-red-3d)" />
        <rect x="41" y="117" width="8" height="1.8" rx="0.9" fill="#FCA5A5" opacity="0.6" />
      </motion.g>

      <motion.g
        style={{ transformOrigin: '70px 104px' }}
        animate={
          prefersReduced
            ? undefined
            : {
                y: [0, 0, -2.5, 0, 0],
                rotate: [0, 2, 0, 4, 0],
              }
        }
        transition={{ duration: isHovered ? 0.9 : 2.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="64" y="100" width="8" height="12" rx="4" fill="url(#frb-dark-joint)" />
        <rect x="61" y="110" width="16" height="11" rx="5.5" fill="url(#frb-white-3d)" />
        <path d="M59 119C59 116.5 61 115 64 115H75C77.5 115 79 117 79 119.5V122C79 123.5 77.8 124.5 76 124.5H62C60 124.5 59 123.2 59 121.5V119Z" fill="url(#frb-red-3d)" />
        <rect x="63" y="117" width="8" height="1.8" rx="0.9" fill="#FCA5A5" opacity="0.6" />
      </motion.g>

      {/* BRAZO DERECHO SALUDANDO (izquierda del espectador) */}
      <motion.g
        style={{ transformOrigin: '34px 72px' }}
        animate={
          prefersReduced
            ? undefined
            : isHovered
            ? { rotate: [-8, -32, 4, -28, -8] }
            : { rotate: [0, -18, 4, -12, 0] }
        }
        transition={{
          duration: isHovered ? 0.85 : 2.4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        {/* Hombro */}
        <circle cx="33" cy="73" r="5" fill="url(#frb-dark-joint)" />
        {/* Antebrazo */}
        <path
          d="M31 74C23 76 19 68 18 61"
          stroke="url(#frb-white-3d)"
          strokeWidth="9"
          strokeLinecap="round"
        />
        {/* Puño / mano */}
        <circle cx="17.5" cy="59.5" r="5.5" fill="url(#frb-white-3d)" stroke="#CBD5E1" strokeWidth="1" />
        <circle cx="17.5" cy="59.5" r="2.2" fill="url(#frb-red-3d)" />
      </motion.g>

      {/* TORSO */}
      <g>
        {/* Cadera oscura */}
        <rect x="42" y="93" width="32" height="10" rx="5" fill="url(#frb-dark-joint)" />
        {/* Cuerpo blanco 3D */}
        <rect x="35" y="64" width="46" height="33" rx="14" fill="url(#frb-white-3d)" stroke="#E2E8F0" strokeWidth="1" />
        {/* Brillo superior izquierdo */}
        <path d="M42 68C48 66 56 66 64 67" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
        {/* Emblema rojo Ferricar en el pecho */}
        <path
          d="M48 73.5C48 72.1 49.1 71 50.5 71H65.5C66.9 71 68 72.1 68 73.5V80.5C68 85 62.5 88.5 58 89.5C53.5 88.5 48 85 48 80.5V73.5Z"
          fill="url(#frb-red-3d)"
        />
        {/* Swoosh blanco miniatura dentro del escudo */}
        <path
          d="M52 80C54.5 76.5 60.5 75.5 64 76.5C60.5 77.8 56.5 79.2 54.5 82.5"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.95"
        />
        <circle cx="59.5" cy="80.2" r="1.4" fill="#FFFFFF" opacity="0.95" />
      </g>

      {/* BRAZO IZQUIERDO + CLIPBOARD DE DATOS (derecha del espectador) */}
      <motion.g
        style={{ transformOrigin: '82px 73px' }}
        animate={
          prefersReduced
            ? undefined
            : { rotate: [0, 3.5, -2.5, 0], y: [0, -1.5, 0] }
        }
        transition={{ duration: isHovered ? 1.1 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="83" cy="73" r="5" fill="url(#frb-dark-joint)" />
        <path
          d="M84 74C91 77 93 84 91 89"
          stroke="url(#frb-white-3d)"
          strokeWidth="8.5"
          strokeLinecap="round"
        />

        {/* Clipboard / Planilla de turnos */}
        <g transform="rotate(-11 91 84)">
          <rect
            x="76"
            y="64"
            width="28"
            height="36"
            rx="5"
            fill="#1E293B"
            stroke="#475569"
            strokeWidth="1.2"
          />
          <rect x="79" y="68" width="22" height="29" rx="3" fill="url(#frb-clipboard)" />
          {/* Clip metálico arriba */}
          <rect x="85" y="61.5" width="10" height="4.5" rx="2" fill="#94A3B8" />
          {/* Líneas de datos en el clipboard */}
          <path d="M82.5 75L84.5 77L88 73.5" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="90.5" y1="75.5" x2="97.5" y2="75.5" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M82.5 82L84.5 84L88 80.5" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="90.5" y1="82.5" x2="97.5" y2="82.5" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="82.5" y1="89.5" x2="95.5" y2="89.5" stroke="#7DD3FC" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* Mano sosteniendo el clipboard */}
        <circle cx="98" cy="85" r="4.8" fill="url(#frb-white-3d)" stroke="#CBD5E1" strokeWidth="1" />
      </motion.g>

      {/* CABEZA + ANTENAS + VISOR CON OJOS QUE PARPADEAN */}
      <motion.g
        style={{ transformOrigin: '58px 60px' }}
        animate={
          prefersReduced
            ? undefined
            : isHovered
            ? { rotate: [-3, 4, -2, 0] }
            : { rotate: [-1.5, 2.2, -1.5] }
        }
        transition={{ duration: isHovered ? 1.2 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Cuello */}
        <rect x="52" y="57" width="12" height="9" rx="3" fill="url(#frb-dark-joint)" />

        {/* Antenas gemelas rojas */}
        <line x1="34" y1="30" x2="28" y2="16" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        <motion.circle
          cx="27.5"
          cy="14.5"
          r="3.8"
          fill="url(#frb-red-3d)"
          animate={prefersReduced ? undefined : { scale: [1, 1.28, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />

        <line x1="82" y1="30" x2="88" y2="16" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        <motion.circle
          cx="88.5"
          cy="14.5"
          r="3.8"
          fill="url(#frb-red-3d)"
          animate={prefersReduced ? undefined : { scale: [1, 1.28, 1] }}
          transition={{ duration: 1.6, delay: 0.8, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Orejeras rojas laterales */}
        <rect x="23" y="34" width="9" height="18" rx="4.5" fill="url(#frb-red-3d)" />
        <rect x="84" y="34" width="9" height="18" rx="4.5" fill="url(#frb-red-3d)" />

        {/* Casco / cabeza blanca redondeada */}
        <rect x="28" y="18" width="60" height="44" rx="20" fill="url(#frb-white-3d)" stroke="#E2E8F0" strokeWidth="1" />
        {/* Brillo superior del casco */}
        <path d="M40 23C50 20 66 20 76 23" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.95" />

        {/* Visor oscuro brillante */}
        <rect x="34" y="25" width="48" height="31" rx="13" fill="url(#frb-visor)" stroke="#334155" strokeWidth="1" />
        {/* Reflejo diagonal en el visor */}
        <path d="M39 29.5C44 27 52 27 57 27.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.22" />

        {/* Ojos cyan luminosos con parpadeo natural */}
        <motion.g
          filter="url(#frb-cyan-glow)"
          style={{ transformOrigin: '58px 39px' }}
          animate={
            prefersReduced
              ? undefined
              : {
                  scaleY: [1, 1, 1, 0.08, 1, 1, 1],
                }
          }
          transition={{
            duration: 4.2,
            times: [0, 0.45, 0.48, 0.51, 0.54, 0.9, 1],
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <rect x="43" y="33.5" width="8.5" height="11" rx="4.25" fill="#67E8F9" />
          <rect x="64.5" y="33.5" width="8.5" height="11" rx="4.25" fill="#67E8F9" />
          {/* Chispita blanca dentro de cada ojo */}
          <circle cx="45.8" cy="36.5" r="1.5" fill="#FFFFFF" opacity="0.9" />
          <circle cx="67.3" cy="36.5" r="1.5" fill="#FFFFFF" opacity="0.9" />
        </motion.g>

        {/* Sonrisa cyan */}
        <path
          d="M53.5 48.2C55.5 50.6 60.5 50.6 62.5 48.2"
          stroke="#67E8F9"
          strokeWidth="2.2"
          strokeLinecap="round"
          filter="url(#frb-cyan-glow)"
        />

        {/* Detalle navideño sutil si holidayMode está activo */}
        {holidayMode && (
          <g transform="translate(45, 1) rotate(-10)">
            <path d="M2 16C5 6 15 1 25 6L23 17H2Z" fill="#E11D2E" />
            <rect x="0" y="14" width="25" height="5" rx="2.5" fill="#FFFFFF" />
            <circle cx="26" cy="6" r="3.5" fill="#FFFFFF" />
          </g>
        )}
      </motion.g>

      {/* Destellos 4 puntas alrededor del robot */}
      <motion.path
        d="M14 82L15.5 85.5L19 87L15.5 88.5L14 92L12.5 88.5L9 87L12.5 85.5Z"
        fill="#BAE6FD"
        animate={prefersReduced ? undefined : { opacity: [0.35, 1, 0.35], scale: [0.8, 1.15, 0.8] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.path
        d="M96 42L97.3 45L100.3 46.3L97.3 47.6L96 50.6L94.7 47.6L91.7 46.3L94.7 45Z"
        fill="#FDE68A"
        animate={prefersReduced ? undefined : { opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
        transition={{ duration: 2.3, delay: 0.7, repeat: Infinity, ease: 'easeInOut' }}
      />
    </motion.svg>
  );
};
