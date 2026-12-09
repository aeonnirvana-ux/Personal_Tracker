import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Ruler } from 'lucide-react';
import { formatShortDate, type BodyMeasurement } from '../types/tracker';

interface BodyMeasurementDiagramProps {
  measurements: BodyMeasurement[];
  onLogCheckIn: () => void;
}

type BodyPartKey =
  | 'neck'
  | 'shoulders'
  | 'chest'
  | 'biceps'
  | 'waist'
  | 'thighs'
  | 'calves';

interface BodyPartConfig {
  key: BodyPartKey;
  label: string;
  side: 'left' | 'right';
  /** Vertical percentage on the 920x530 desktop stage */
  badgeTopPct: number;
  /** Pointer line from silhouette wrap to side callout card */
  bodyPoint: { x: number; y: number };
  elbowPoint: { x: number; y: number };
  badgePoint: { x: number; y: number };
  /** 3D curved circumferential wrap (back dashed arc + front arrowed arc) */
  backArcPath: string;
  frontArcPath: string;
  /** Generous interactive hitbox on the SVG */
  hitCenter: { x: number; y: number; rx: number; ry: number };
  siteHint: string;
  preferDecrease?: boolean;
}

const BODY_PARTS: BodyPartConfig[] = [
  {
    key: 'neck',
    label: 'Neck',
    side: 'left',
    badgeTopPct: 10.0,
    bodyPoint: { x: 441, y: 97 },
    elbowPoint: { x: 382, y: 53 },
    badgePoint: { x: 224, y: 53 },
    backArcPath: 'M 441 96 Q 460 88 479 96',
    frontArcPath: 'M 441 96 Q 460 107 479 96',
    hitCenter: { x: 460, y: 97, rx: 28, ry: 15 },
    siteHint: "Mid-neck circumference measured just below Adam's apple.",
  },
  {
    key: 'biceps',
    label: 'Biceps',
    side: 'left',
    badgeTopPct: 38.0,
    bodyPoint: { x: 348, y: 173 },
    elbowPoint: { x: 300, y: 201 },
    badgePoint: { x: 224, y: 201 },
    backArcPath: 'M 348 124 Q 361 148 348 172',
    frontArcPath: 'M 348 124 Q 334 148 348 172',
    hitCenter: { x: 348, y: 148, rx: 24, ry: 28 },
    siteHint: 'Peak circumference around the flexed biceps.',
  },
  {
    key: 'waist',
    label: 'Waist',
    side: 'left',
    badgeTopPct: 60.0,
    bodyPoint: { x: 407, y: 268 },
    elbowPoint: { x: 316, y: 318 },
    badgePoint: { x: 224, y: 318 },
    backArcPath: 'M 408 267 Q 460 254 512 267',
    frontArcPath: 'M 408 267 Q 460 282 512 267',
    hitCenter: { x: 460, y: 268, rx: 58, ry: 18 },
    siteHint: 'Measured horizontally at the navel, relaxed and fasted.',
    preferDecrease: true,
  },
  {
    key: 'thighs',
    label: 'Thighs',
    side: 'left',
    badgeTopPct: 82.0,
    bodyPoint: { x: 391, y: 360 },
    elbowPoint: { x: 308, y: 435 },
    badgePoint: { x: 224, y: 435 },
    backArcPath: 'M 392 359 Q 422 348 453 359',
    frontArcPath: 'M 392 359 Q 422 372 453 359',
    hitCenter: { x: 422, y: 360, rx: 35, ry: 18 },
    siteHint: 'Mid-thigh circumference across quadriceps and hamstrings.',
  },
  {
    key: 'shoulders',
    label: 'Shoulders',
    side: 'right',
    badgeTopPct: 10.0,
    bodyPoint: { x: 534, y: 129 },
    elbowPoint: { x: 554, y: 53 },
    badgePoint: { x: 696, y: 53 },
    backArcPath: 'M 374 136 Q 460 118 546 136',
    frontArcPath: 'M 374 136 Q 460 155 546 136',
    hitCenter: { x: 460, y: 136, rx: 92, ry: 16 },
    siteHint: 'Widest circumference wrapping across both deltoids.',
  },
  {
    key: 'chest',
    label: 'Chest',
    side: 'right',
    badgeTopPct: 44.0,
    bodyPoint: { x: 536, y: 184 },
    elbowPoint: { x: 616, y: 233 },
    badgePoint: { x: 696, y: 233 },
    backArcPath: 'M 384 183 Q 460 168 536 183',
    frontArcPath: 'M 384 183 Q 460 201 536 183',
    hitCenter: { x: 460, y: 184, rx: 78, ry: 18 },
    siteHint: 'Measured level across the fullest part of the chest.',
  },
  {
    key: 'calves',
    label: 'Calves',
    side: 'right',
    badgeTopPct: 82.0,
    bodyPoint: { x: 519, y: 446 },
    elbowPoint: { x: 606, y: 435 },
    badgePoint: { x: 696, y: 435 },
    backArcPath: 'M 477 446 Q 498 437 519 446',
    frontArcPath: 'M 477 446 Q 498 457 519 446',
    hitCenter: { x: 498, y: 446, rx: 26, ry: 16 },
    siteHint: 'Widest circumference around the standing gastrocnemius.',
  },
];

const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.85,
};

function formatDelta(delta: number | null): string {
  if (delta === null) return 'Baseline';
  if (delta === 0) return '0.0 in';
  return `${delta > 0 ? '+' : ''}${delta.toFixed(1)} in`;
}

function getDeltaColorClass(delta: number | null, preferDecrease?: boolean): string {
  if (delta === null || delta === 0) {
    return 'text-[#546E62]';
  }
  const favorable = preferDecrease ? delta < 0 : delta > 0;
  return favorable ? 'text-[#15804A]' : 'text-amber-700';
}

/**
 * Half-body sculptural double-biceps path & anatomical muscle linework (viewer's left, x <= 460).
 * Mirrored symmetrically across x = 460 so both sides are razor-sharp and balanced.
 */
const MuscularHalfSilhouette: React.FC = () => (
  <g>
    {/* Base frosted silhouette fill for left half */}
    <path
      d="M 460 90
         C 451 90, 444 82, 439 68
         C 442 84, 441 98, 434 106
         C 424 114, 404 112, 384 121
         C 374 125, 368 128, 362 126
         C 352 122, 336 122, 326 131
         C 322 114, 323 99, 328 89
         C 336 92, 350 92, 354 83
         C 356 75, 348 67, 333 67
         C 316 67, 304 74, 297 89
         C 289 107, 280 132, 283 151
         C 286 167, 314 176, 344 173
         C 357 172, 368 166, 375 162
         C 378 179, 388 197, 398 214
         C 406 229, 410 247, 408 266
         C 406 283, 396 301, 393 326
         C 390 352, 393 379, 404 401
         C 406 413, 401 428, 401 446
         C 401 469, 410 492, 421 516
         C 424 494, 439 469, 441 446
         C 442 430, 436 416, 439 401
         C 449 380, 456 352, 460 322
         Z"
      fill="url(#bodySculptFill)"
    />

    {/* Bold sculptural outer ink & muscular shadow framing (inspired by graphic athletic vector art) */}
    <path
      d="M 460 93
         C 449 93, 442 84, 438 66
         C 443 82, 446 95, 437 107
         C 429 116, 410 113, 388 120
         C 377 124, 370 128, 365 133
         C 365 128, 361 124, 349 123
         C 338 122, 330 126, 326 132
         C 324 120, 324 103, 330 91
         C 337 94, 352 94, 356 84
         C 358 75, 349 66, 332 66
         C 314 66, 302 74, 295 90
         C 286 109, 277 135, 281 153
         C 285 170, 315 181, 347 177
         C 359 175, 367 169, 373 166
         C 376 184, 386 203, 396 221
         C 404 236, 407 254, 405 272
         C 402 290, 392 308, 390 334
         C 388 359, 392 384, 402 405
         C 404 416, 398 430, 398 448
         C 399 472, 408 494, 421 518
         C 417 494, 407 472, 407 449
         C 407 433, 414 420, 413 406
         C 403 386, 398 362, 400 337
         C 402 315, 412 299, 414 282
         C 416 263, 414 242, 405 224
         C 396 205, 386 188, 382 169
         C 377 162, 369 162, 361 165
         C 344 172, 318 172, 299 162
         C 289 157, 286 149, 288 136
         C 290 120, 297 101, 304 88
         C 310 77, 320 71, 333 71
         C 345 71, 352 76, 350 83
         C 348 89, 337 89, 329 85
         C 325 83, 321 89, 319 98
         C 316 111, 318 128, 322 140
         C 329 131, 338 127, 349 128
         C 358 129, 364 133, 368 140
         C 371 132, 378 127, 389 124
         C 407 119, 424 123, 439 116
         C 444 109, 447 99, 446 88
         C 451 94, 456 97, 460 97 Z"
      fill="#1b4d3e"
    />

    {/* Fist knuckle & finger line accents */}
    <g stroke="#1b4d3e" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.85">
      <path d="M 326 74 C 327 79, 328 83, 330 86" />
      <path d="M 334 74 C 335 79, 336 84, 338 87" />
      <path d="M 342 75 C 343 80, 343 84, 344 87" />
      {/* Forearm tendon highlight */}
      <path d="M 312 103 C 308 118, 307 132, 311 143" strokeWidth="1.8" opacity="0.6" />
    </g>

    {/* Flexed Bicep peak & lower bicep separation shadow */}
    <path
      d="M 322 149 C 334 155, 350 155, 366 147 C 354 159, 336 161, 322 149 Z"
      fill="#1b4d3e"
      opacity="0.85"
    />

    {/* Neck clavicle / sternocleidomastoid sculptural accents */}
    <path
      d="M 443 96 C 446 105, 450 112, 456 116 C 449 114, 444 108, 440 101 Z"
      fill="#1b4d3e"
      opacity="0.72"
    />
    <path
      d="M 455 117 Q 460 120 465 117"
      fill="none"
      stroke="#1b4d3e"
      strokeWidth="1.5"
      strokeLinecap="round"
      opacity="0.7"
    />

    {/* Sculpted Pectoral sweep (strong athletic chest curve) */}
    <path
      d="M 374 154
         C 386 173, 405 186, 429 185
         C 444 184, 453 176, 458 164
         C 455 181, 444 192, 427 193
         C 404 194, 384 181, 374 154 Z"
      fill="#1b4d3e"
      opacity="0.92"
    />

    {/* Lateral Serratus / Oblique V-taper strokes */}
    <path
      d="M 387 188 C 397 196, 406 206, 412 218 C 403 211, 394 202, 387 188 Z"
      fill="#1b4d3e"
      opacity="0.72"
    />
    <path
      d="M 397 210 C 405 218, 411 228, 415 240 C 407 232, 401 222, 397 210 Z"
      fill="#1b4d3e"
      opacity="0.62"
    />

    {/* Sculpted 6-Pack Abdominals (left column) */}
    <g fill="#1b4d3e" opacity="0.78">
      {/* Upper ab */}
      <path d="M 426 200 C 435 196, 448 197, 456 203 C 455 212, 455 218, 455 223 C 446 225, 434 225, 426 221 C 423 214, 423 206, 426 200 Z" fill="none" stroke="#1b4d3e" strokeWidth="2.1" />
      {/* Middle ab */}
      <path d="M 427 228 C 436 225, 447 226, 455 230 C 455 239, 455 245, 455 250 C 446 253, 435 252, 428 248 C 425 242, 425 234, 427 228 Z" fill="none" stroke="#1b4d3e" strokeWidth="2.1" />
      {/* Lower ab / oblique edge */}
      <path d="M 429 256 C 437 254, 447 255, 455 259 C 456 267, 456 274, 454 280 C 446 282, 436 279, 430 272 C 427 266, 427 261, 429 256 Z" fill="none" stroke="#1b4d3e" strokeWidth="1.9" />
    </g>

    {/* Sculptural Athletic Brief / Hip V-Cut (frames waist & upper quads cleanly) */}
    <path
      d="M 412 271
         C 424 282, 442 287, 460 287
         L 460 325
         C 448 313, 438 302, 424 295
         C 415 291, 409 294, 404 303
         C 406 290, 409 280, 412 271 Z"
      fill="#1b4d3e"
      opacity="0.92"
    />

    {/* Muscular Quadriceps (outer vastus sweep, rectus femoris, teardrop) */}
    <path
      d="M 407 314
         C 401 334, 401 358, 410 378
         C 414 387, 419 393, 424 397
         C 414 393, 407 385, 402 372
         C 396 353, 398 331, 407 314 Z"
      fill="#1b4d3e"
      opacity="0.72"
    />
    <path
      d="M 436 306
         C 440 326, 440 347, 434 366
         C 433 347, 433 328, 431 310 Z"
      fill="#1b4d3e"
      opacity="0.65"
    />
    {/* Inner thigh / adductor contour down to inner knee & calf */}
    <path
      d="M 460 322
         C 457 352, 449 380, 440 403
         C 437 416, 444 431, 443 449
         C 441 473, 429 496, 427 517
         C 427 497, 434 474, 436 450
         C 436 434, 430 421, 432 407
         C 439 385, 450 356, 454 323 Z"
      fill="#1b4d3e"
    />

    {/* Knee & Gastrocnemius Calf Definition */}
    <path
      d="M 412 406 C 419 411, 427 411, 433 405 C 427 414, 418 415, 412 406 Z"
      fill="#1b4d3e"
      opacity="0.65"
    />
    <path
      d="M 426 426 C 433 437, 434 453, 428 469 C 430 454, 428 439, 423 429 Z"
      fill="#1b4d3e"
      opacity="0.65"
    />
  </g>
);

export const BodyMeasurementDiagram: React.FC<BodyMeasurementDiagramProps> = ({
  measurements,
  onLogCheckIn,
}) => {
  const [hoveredPart, setHoveredPart] = useState<BodyPartKey | null>(null);
  const [pinnedPart, setPinnedPart] = useState<BodyPartKey | null>(null);

  const activePart = hoveredPart ?? pinnedPart;

  const { latest, previous } = useMemo(() => {
    const sortedAsc = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
    return {
      latest: sortedAsc.length > 0 ? sortedAsc[sortedAsc.length - 1] : null,
      previous: sortedAsc.length >= 2 ? sortedAsc[sortedAsc.length - 2] : null,
    };
  }, [measurements]);

  const leftParts = useMemo(() => BODY_PARTS.filter((p) => p.side === 'left'), []);
  const rightParts = useMemo(() => BODY_PARTS.filter((p) => p.side === 'right'), []);

  const activeConfig = useMemo(
    () => (activePart ? BODY_PARTS.find((p) => p.key === activePart) ?? null : null),
    [activePart]
  );

  const getValue = (key: BodyPartKey): number | null => {
    if (!latest) return null;
    return latest[key];
  };

  const getDelta = (key: BodyPartKey): number | null => {
    if (!latest || !previous) return null;
    return Math.round((latest[key] - previous[key]) * 10) / 10;
  };

  const handleTogglePin = (key: BodyPartKey) => {
    setPinnedPart((prev) => (prev === key ? null : key));
  };

  const renderBadgeCard = (part: BodyPartConfig, compact = false) => {
    const value = getValue(part.key);
    const delta = getDelta(part.key);
    const isActive = activePart === part.key;
    const isDimmed = activePart !== null && !isActive;

    return (
      <motion.button
        key={part.key}
        type="button"
        onMouseEnter={() => setHoveredPart(part.key)}
        onMouseLeave={() => setHoveredPart(null)}
        onFocus={() => setHoveredPart(part.key)}
        onBlur={() => setHoveredPart(null)}
        onClick={() => handleTogglePin(part.key)}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={APPLE_SPRING}
        aria-pressed={pinnedPart === part.key}
        className={`w-full text-left rounded-2xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1b4d3e] ${
          compact ? 'px-3.5 py-3' : 'px-4 py-3'
        } ${
          isActive
            ? 'bg-[#1b4d3e] border-[#1b4d3e] text-white shadow-lg shadow-[#1b4d3e]/20'
            : 'bg-white/90 hover:bg-white border-[#CBE0D4] text-[#0E1F18] shadow-xs'
        } ${isDimmed ? 'opacity-65' : 'opacity-100'}`}
      >
        <div className="flex items-baseline justify-between gap-2">
          <span
            className={`text-xs font-semibold tracking-tight ${
              isActive ? 'text-[#CBE6D8]' : 'text-[#1b4d3e]'
            }`}
          >
            {part.label}
          </span>
          <span
            className={`text-[11px] font-mono font-medium tabular-nums whitespace-nowrap ${
              isActive
                ? 'text-[#D6EFE2]'
                : getDeltaColorClass(delta, part.preferDecrease)
            }`}
          >
            {formatDelta(delta)}
          </span>
        </div>

        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span
            className={`text-base sm:text-lg font-bold font-mono tabular-nums leading-none ${
              isActive ? 'text-white' : 'text-[#0C2218]'
            }`}
          >
            {value !== null ? `${value.toFixed(1)} in` : '—'}
          </span>
          {previous && value !== null && (
            <span
              className={`text-[10.5px] font-mono tabular-nums whitespace-nowrap ${
                isActive ? 'text-white/75' : 'text-[#668074]'
              }`}
            >
              prev {previous[part.key].toFixed(1)}
            </span>
          )}
        </div>
      </motion.button>
    );
  };

  const renderSilhouetteSvg = (showPointers: boolean) => (
    <svg
      viewBox={showPointers ? '0 0 920 530' : '262 50 396 476'}
      className={
        showPointers
          ? 'w-full h-auto block select-none'
          : 'w-full max-w-[320px] mx-auto h-auto block select-none'
      }
      role="img"
      aria-label="Interactive double-biceps visual body measurement silhouette highlighting neck, shoulders, chest, biceps, waist, thighs, and calves"
    >
      <defs>
        <linearGradient id="bodySculptFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="55%" stopColor="#EEF6F1" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#E1EFE7" stopOpacity="0.92" />
        </linearGradient>

        <radialGradient id="bodyBackdropHalo" cx="50%" cy="48%" r="46%">
          <stop offset="0%" stopColor="#1b4d3e" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#1b4d3e" stopOpacity="0" />
        </radialGradient>

        <marker
          id="wrapArrowDefault"
          viewBox="0 0 8 8"
          refX="5.5"
          refY="4"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.3 L 6.8 4 L 1 6.7 z" fill="#1b4d3e" />
        </marker>
        <marker
          id="wrapArrowActive"
          viewBox="0 0 8 8"
          refX="5.5"
          refY="4"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.1 L 7 4 L 1 6.9 z" fill="#0F8259" />
        </marker>
      </defs>

      {/* Soft luminous emerald halo behind the double-biceps physique */}
      <ellipse cx="460" cy="268" rx="185" ry="220" fill="url(#bodyBackdropHalo)" />

      {/* BACK ARCS (rendered behind silhouette for authentic 3D wraparound depth) */}
      {BODY_PARTS.map((part) => {
        const isActive = activePart === part.key;
        const isDimmed = activePart !== null && !isActive;
        return (
          <path
            key={`${part.key}-back`}
            d={part.backArcPath}
            fill="none"
            stroke={isActive ? '#0F8259' : '#1b4d3e'}
            strokeWidth={isActive ? 2.4 : 1.5}
            strokeDasharray="3 3"
            strokeOpacity={isActive ? 0.9 : isDimmed ? 0.16 : 0.42}
            className="transition-all duration-200"
          />
        );
      })}

      {/* SYMMETRICALLY MIRRORED SCULPTURAL DOUBLE-BICEPS SILHOUETTE */}
      <g>
        <MuscularHalfSilhouette />
        <g transform="translate(920, 0) scale(-1, 1)">
          <MuscularHalfSilhouette />
        </g>
        {/* Subtle navel accent dot on center axis */}
        <circle cx="460" cy="256" r="2.1" fill="#1b4d3e" opacity="0.72" />
      </g>

      {/* FRONT CIRCUMFERENTIAL ARROWS, LEADER LINES & INTERACTIVE HIT ZONES */}
      {BODY_PARTS.map((part) => {
        const isActive = activePart === part.key;
        const isDimmed = activePart !== null && !isActive;

        return (
          <g
            key={part.key}
            className="cursor-pointer"
            onMouseEnter={() => setHoveredPart(part.key)}
            onMouseLeave={() => setHoveredPart(null)}
            onClick={() => handleTogglePin(part.key)}
          >
            {/* Active emerald luminous glow behind the circumferential arrow */}
            {isActive && (
              <path
                d={part.frontArcPath}
                fill="none"
                stroke="#15804A"
                strokeWidth="7.5"
                strokeOpacity="0.24"
                strokeLinecap="round"
              />
            )}

            {/* Front curved circumferential arrow */}
            <path
              d={part.frontArcPath}
              fill="none"
              stroke={isActive ? '#0F8259' : '#1b4d3e'}
              strokeWidth={isActive ? 2.75 : 1.9}
              strokeDasharray={isActive ? 'none' : '5 3'}
              strokeOpacity={isActive ? 1 : isDimmed ? 0.28 : 0.9}
              strokeLinecap="round"
              markerStart={isActive ? 'url(#wrapArrowActive)' : 'url(#wrapArrowDefault)'}
              markerEnd={isActive ? 'url(#wrapArrowActive)' : 'url(#wrapArrowDefault)'}
              className="transition-all duration-200"
            />

            {/* Clean non-crossing leader lines to side badges (desktop) */}
            {showPointers && (
              <g className="transition-opacity duration-200" opacity={isDimmed ? 0.25 : 1}>
                <polyline
                  points={`${part.bodyPoint.x},${part.bodyPoint.y} ${part.elbowPoint.x},${part.elbowPoint.y} ${part.badgePoint.x},${part.badgePoint.y}`}
                  fill="none"
                  stroke={isActive ? '#0F8259' : '#1b4d3e'}
                  strokeWidth={isActive ? 2 : 1.3}
                  strokeDasharray={isActive ? 'none' : '3 3'}
                  strokeOpacity={isActive ? 0.95 : 0.58}
                />
                <circle
                  cx={part.bodyPoint.x}
                  cy={part.bodyPoint.y}
                  r={isActive ? 4.5 : 3.1}
                  fill={isActive ? '#0F8259' : '#1b4d3e'}
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                />
                <circle
                  cx={part.badgePoint.x}
                  cy={part.badgePoint.y}
                  r={isActive ? 3.5 : 2.6}
                  fill={isActive ? '#0F8259' : '#1b4d3e'}
                />
              </g>
            )}

            {/* Mobile wrap anchor dot */}
            {!showPointers && (
              <circle
                cx={part.bodyPoint.x}
                cy={part.bodyPoint.y}
                r={isActive ? 5 : 3.5}
                fill={isActive ? '#0F8259' : '#1b4d3e'}
                stroke="#FFFFFF"
                strokeWidth="1.6"
              />
            )}

            {/* Generous invisible hitbox */}
            <ellipse
              cx={part.hitCenter.x}
              cy={part.hitCenter.y}
              rx={part.hitCenter.rx}
              ry={part.hitCenter.ry}
              fill="transparent"
            />
          </g>
        );
      })}
    </svg>
  );

  return (
    <section
      aria-label="Visual Body Measurement Diagram"
      className="liquid-glass rounded-[26px] overflow-hidden"
    >
      {/* Card Header */}
      <div className="px-5 py-4 border-b border-[#1b4d3e]/12 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#1b4d3e]">
            Visual Body Measurement Diagram
          </h3>
          <p className="text-xs text-[#4B665A] mt-0.5 tabular-nums">
            {latest
              ? `Latest Check-In #${latest.checkInNumber} · ${formatShortDate(latest.date)}${
                  previous ? ` · Delta vs ${formatShortDate(previous.date)}` : ' · Baseline check-in'
                }`
              : 'Log a bi-weekly check-in to populate all 7 anatomical callouts.'}
          </p>
        </div>

        {latest ? (
          <div className="flex items-center gap-3 text-xs text-[#375346] font-mono tabular-nums">
            <span>
              Weight: <strong className="text-[#0E1F18]">{latest.bodyWeight.toFixed(1)} kg</strong>
            </span>
            <span aria-hidden="true" className="text-[#1b4d3e]/30">
              |
            </span>
            <span>
              Waist: <strong className="text-[#0E1F18]">{latest.waist.toFixed(1)} in</strong>
            </span>
          </div>
        ) : (
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={APPLE_SPRING}
            onClick={onLogCheckIn}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl liquid-btn-primary text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add First Check-In</span>
          </motion.button>
        )}
      </div>

      {/* Interactive Diagram Body */}
      <div className="p-5 sm:p-6">
        {/* Desktop & Tablet Unified Callout Stage (md+) */}
        <div className="hidden md:block">
          <div className="relative max-w-[900px] mx-auto">
            {renderSilhouetteSvg(true)}

            {/* Left Column Callout Badges aligned to SVG pointer endpoints */}
            {leftParts.map((part) => (
              <div
                key={part.key}
                style={{ top: `${part.badgeTopPct}%` }}
                className="absolute left-0 -translate-y-1/2 w-[23.5%] max-w-[214px]"
              >
                {renderBadgeCard(part)}
              </div>
            ))}

            {/* Right Column Callout Badges aligned to SVG pointer endpoints */}
            {rightParts.map((part) => (
              <div
                key={part.key}
                style={{ top: `${part.badgeTopPct}%` }}
                className="absolute right-0 -translate-y-1/2 w-[23.5%] max-w-[214px]"
              >
                {renderBadgeCard(part)}
              </div>
            ))}
          </div>
        </div>

        {/* Mobile Stacked Layout (< md) */}
        <div className="md:hidden space-y-5">
          <div className="rounded-2xl bg-[#F3F8F5]/75 border border-white/85 py-4 px-2">
            {renderSilhouetteSvg(false)}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {BODY_PARTS.map((part, idx) => (
              <div
                key={part.key}
                className={idx === BODY_PARTS.length - 1 ? 'col-span-2' : ''}
              >
                {renderBadgeCard(part, true)}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Subtle Site Inspector Footer */}
      <div className="px-5 py-3 border-t border-[#1b4d3e]/10 bg-white/50 flex flex-wrap items-center justify-between gap-2 text-xs text-[#3C564A]">
        <div className="flex items-center gap-2 min-w-0">
          <Ruler className="w-3.5 h-3.5 text-[#1b4d3e] shrink-0" />
          {activeConfig ? (
            <span className="truncate">
              <strong className="text-[#1b4d3e]">{activeConfig.label}:</strong>{' '}
              {activeConfig.siteHint}
            </span>
          ) : (
            <span>
              Hover or tap any body part or badge to highlight its circumference and placement guide.
            </span>
          )}
        </div>

        {pinnedPart && (
          <button
            type="button"
            onClick={() => setPinnedPart(null)}
            className="text-xs font-semibold text-[#1b4d3e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear selection
          </button>
        )}
      </div>
    </section>
  );
};
