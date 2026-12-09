import React, { useMemo, useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { Minus, Plus } from 'lucide-react';

export const IOS_SPRING = {
  type: 'spring' as const,
  stiffness: 480,
  damping: 34,
  mass: 0.82,
};

export const IOS_GENTLE_SPRING = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 30,
  mass: 0.9,
};

export const IOS_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Generates an inline SVG radial lens normal map so CSS `backdrop-filter: url(#ios27-liquid-lens)`
 * optically bends and refracts content passing behind floating Liquid Glass surfaces.
 */
export const LiquidGlassDefs: React.FC = () => {
  const lensDataUri = useMemo(() => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      <defs>
        <radialGradient id="g" cx="50%" cy="50%" r="54%">
          <stop offset="0%" stop-color="rgb(128,128,128)" />
          <stop offset="72%" stop-color="rgb(128,128,128)" />
          <stop offset="92%" stop-color="rgb(168,94,128)" />
          <stop offset="100%" stop-color="rgb(90,164,128)" />
        </radialGradient>
        <linearGradient id="x" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="rgb(156,156,128)" stop-opacity="0.45"/>
          <stop offset="50%" stop-color="rgb(128,128,128)" stop-opacity="0"/>
          <stop offset="100%" stop-color="rgb(100,100,128)" stop-opacity="0.45"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" rx="48" fill="url(#g)" />
      <rect width="256" height="256" rx="48" fill="url(#x)" />
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }, []);

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed w-0 h-0 opacity-0"
       focusable="false"
    >
      <defs>
        <filter
          id="ios27-liquid-lens"
          x="-8%"
          y="-8%"
          width="116%"
          height="116%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={lensDataUri}
            result="lensMap"
            preserveAspectRatio="none"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="14"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
        </filter>

        <filter
          id="ios27-header-lens"
          x="-4%"
          y="-4%"
          width="108%"
          height="108%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={lensDataUri}
            result="headerMap"
            preserveAspectRatio="none"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="headerMap"
            scale="7"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
};

interface ParallaxCardProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  glare?: boolean;
  as?: 'div' | 'section' | 'article';
}

/**
 * 3D Spatial Parallax Surface with spring-damped pointer tilt and counter-shifting specular glare.
 * Uses MotionValues directly so pointer tracking triggers zero React re-renders.
 */
export const ParallaxCard: React.FC<ParallaxCardProps> = ({
  children,
  className = '',
  intensity = 5.5,
  glare = true,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(0);
  const glareOpacity = useMotionValue(0);

  const springConfig = { stiffness: 280, damping: 26, mass: 0.6 };
  const rotateX = useSpring(useTransform(normY, [-0.5, 0.5], [intensity, -intensity]), springConfig);
  const rotateY = useSpring(useTransform(normX, [-0.5, 0.5], [-intensity, intensity]), springConfig);
  const smoothGlareOpacity = useSpring(glareOpacity, { stiffness: 240, damping: 28 });

  const glareBg = useMotionTemplate`radial-gradient(380px circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0) 68%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    normX.set(px - 0.5);
    normY.set(py - 0.5);
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacity.set(1);
  };

  const handlePointerLeave = () => {
    normX.set(0);
    normY.set(0);
    glareOpacity.set(0);
  };

  return (
    <div style={{ perspective: 1100 }} className="relative">
      <motion.div
        ref={ref}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={`relative ${className}`}
      >
        {glare && (
          <motion.div
            aria-hidden="true"
            style={{
              background: glareBg,
              opacity: smoothGlareOpacity,
            }}
            className="pointer-events-none absolute inset-0 rounded-[inherit] z-20 mix-blend-overlay"
          />
        )}
        {children}
      </motion.div>
    </div>
  );
};

export const ParallaxDepth: React.FC<{
  depth?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ depth = 18, className = '', children }) => (
  <div
    style={{ transform: `translateZ(${depth}px)`, transformStyle: 'preserve-3d' }}
    className={className}
  >
    {children}
  </div>
);

interface ActivityRingProps {
  progress: number; // 0 to 100+
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  children?: React.ReactNode;
}

/**
 * Continuous Apple Fitness / Health Activity Ring with spring stroke animation.
 */
export const ActivityRing: React.FC<ActivityRingProps> = ({
  progress,
  size = 42,
  strokeWidth = 4.5,
  color = '#20C478',
  trackColor = 'rgba(20, 150, 96, 0.15)',
  children,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, progress));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center shrink-0"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 overflow-visible"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.75, ease: IOS_EASE }}
          style={{
            filter: clamped >= 100 ? `drop-shadow(0 0 4px ${color}66)` : undefined,
          }}
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
};

interface AppleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  id?: string;
  label?: string;
}

/**
 * Authentic iOS 27 50x30px Capsule Toggle Switch with tactile spring physics.
 */
export const AppleSwitch: React.FC<AppleSwitchProps> = ({
  checked,
  onChange,
  id,
  label,
}) => {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[30px] w-[50px] shrink-0 cursor-pointer items-center rounded-full p-[2px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20C478] ${
        checked
          ? 'bg-[#30D158] shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]'
          : 'bg-[var(--bg-inset-hover)] border border-[var(--glass-border-subtle)]'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 560, damping: 34, mass: 0.7 }}
        style={{
          marginLeft: checked ? 'auto' : 0,
        }}
        className="h-[26px] w-[26px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.22),0_0_0_0.5px_rgba(0,0,0,0.06)]"
      />
    </button>
  );
};

interface SegmentedOption<T extends string> {
  id: T;
  label: string;
}

export function SegmentedGlass<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center p-1 rounded-[16px] ios-inset backdrop-blur-md"
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <motion.button
            key={opt.id}
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={IOS_SPRING}
            onClick={() => onChange(opt.id)}
            className={`relative px-3.5 py-1.5 min-h-[34px] rounded-[12px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              active
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={IOS_SPRING}
                aria-hidden="true"
                className="absolute inset-0 rounded-[12px] bg-[var(--bg-pill-selected)] border border-[var(--glass-border)] shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

/**
 * Official iOS 27 dual-button tactile Stepper.
 */
export const TactileStepper: React.FC<{
  onDecrement: () => void;
  onIncrement: () => void;
  decLabel: string;
  incLabel: string;
  incText?: string;
}> = ({ onDecrement, onIncrement, decLabel, incLabel, incText }) => (
  <div className="inline-flex items-center rounded-[14px] ios-inset p-0.5 shrink-0">
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      transition={IOS_SPRING}
      onClick={onDecrement}
      aria-label={decLabel}
      className="h-9 w-10 rounded-[11px] hover:bg-[var(--bg-elevated-strong)] flex items-center justify-center text-[var(--text-primary)] transition-colors cursor-pointer"
    >
      <Minus className="w-4 h-4" />
    </motion.button>
    <span aria-hidden="true" className="w-[1px] h-4 bg-[var(--glass-border-subtle)]" />
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      transition={IOS_SPRING}
      onClick={onIncrement}
      aria-label={incLabel}
      className="h-9 min-w-[40px] px-2.5 rounded-[11px] hover:bg-[var(--bg-elevated-strong)] flex items-center justify-center text-[var(--text-accent)] font-semibold text-xs sf-rounded transition-colors cursor-pointer"
    >
      {incText ? incText : <Plus className="w-4 h-4" />}
    </motion.button>
  </div>
);
