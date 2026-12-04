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
  /** Percentage vertical position on the 520px desktop stage */
  badgeTopPct: number;
  /** Pointer line from body anchor to badge anchor in 840x520 SVG space */
  bodyPoint: { x: number; y: number };
  elbowPoint: { x: number; y: number };
  badgePoint: { x: number; y: number };
  /** Curved circumferential back (dashed) & front (solid arrowed) paths */
  backArcPath: string;
  frontArcPath: string;
  /** Hitbox center & radii for generous hover/tap target on the SVG */
  hitCenter: { x: number; y: number; rx: number; ry: number };
  /** Anatomical placement hint shown in the footer inspector */
  siteHint: string;
  /** Whether decrease is generally favorable (true for waist) */
  preferDecrease?: boolean;
}

const BODY_PARTS: BodyPartConfig[] = [
  {
    key: 'neck',
    label: 'Neck',
    side: 'left',
    badgeTopPct: 17.5,
    bodyPoint: { x: 400, y: 105 },
    elbowPoint: { x: 318, y: 91 },
    badgePoint: { x: 238, y: 91 },
    backArcPath: 'M 402 104 Q 420 97 438 104',
    frontArcPath: 'M 402 104 Q 420 113 438 104',
    hitCenter: { x: 420, y: 105, rx: 28, ry: 14 },
    siteHint: "Mid-neck circumference measured just below Adam's apple.",
  },
  {
    key: 'chest',
    label: 'Chest',
    side: 'left',
    badgeTopPct: 37.0,
    bodyPoint: { x: 350, y: 192 },
    elbowPoint: { x: 292, y: 192 },
    badgePoint: { x: 238, y: 192 },
    backArcPath: 'M 351 190 Q 420 176 489 190',
    frontArcPath: 'M 351 190 Q 420 207 489 190',
    hitCenter: { x: 420, y: 192, rx: 72, ry: 18 },
    siteHint: 'Measured level across the fullest part of the chest.',
  },
  {
    key: 'waist',
    label: 'Waist',
    side: 'left',
    badgeTopPct: 56.5,
    bodyPoint: { x: 367, y: 270 },
    elbowPoint: { x: 300, y: 294 },
    badgePoint: { x: 238, y: 294 },
    backArcPath: 'M 368 269 Q 420 257 472 269',
    frontArcPath: 'M 368 269 Q 420 283 472 269',
    hitCenter: { x: 420, y: 270, rx: 56, ry: 16 },
    siteHint: 'Measured horizontally at the navel, relaxed and fasted.',
    preferDecrease: true,
  },
  {
    key: 'thighs',
    label: 'Thighs',
    side: 'left',
    badgeTopPct: 76.0,
    bodyPoint: { x: 352, y: 360 },
    elbowPoint: { x: 294, y: 395 },
    badgePoint: { x: 238, y: 395 },
    backArcPath: 'M 353 358 Q 379 349 406 358',
    frontArcPath: 'M 353 358 Q 379 370 406 358',
    hitCenter: { x: 379, y: 360, rx: 32, ry: 16 },
    siteHint: 'Mid-thigh circumference across quadriceps and hamstrings.',
  },
  {
    key: 'shoulders',
    label: 'Shoulders',
    side: 'right',
    badgeTopPct: 24.5,
    bodyPoint: { x: 514, y: 148 },
    elbowPoint: { x: 560, y: 127 },
    badgePoint: { x: 602, y: 127 },
    backArcPath: 'M 326 148 Q 420 131 514 148',
    frontArcPath: 'M 326 148 Q 420 166 514 148',
    hitCenter: { x: 420, y: 148, rx: 98, ry: 18 },
    siteHint: 'Widest circumference wrapping around both deltoids.',
  },
  {
    key: 'biceps',
    label: 'Biceps',
    side: 'right',
    badgeTopPct: 46.5,
    bodyPoint: { x: 525, y: 218 },
    elbowPoint: { x: 562, y: 242 },
    badgePoint: { x: 602, y: 242 },
    backArcPath: 'M 493 213 Q 511 206 524 218',
    frontArcPath: 'M 493 213 Q 507 227 524 218',
    hitCenter: { x: 509, y: 217, rx: 22, ry: 15 },
    siteHint: 'Peak circumference around the flexed biceps.',
  },
  {
    key: 'calves',
    label: 'Calves',
    side: 'right',
    badgeTopPct: 83.5,
    bodyPoint: { x: 486, y: 446 },
    elbowPoint: { x: 544, y: 434 },
    badgePoint: { x: 602, y: 434 },
    backArcPath: 'M 449 446 Q 467 438 485 446',
    frontArcPath: 'M 449 446 Q 467 456 485 446',
    hitCenter: { x: 467, y: 446, rx: 24, ry: 14 },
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
            : 'bg-white/88 hover:bg-white border-[#CBE0D4] text-[#0E1F18] shadow-xs'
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

  /**
   * Renders the minimalist muscular forward-facing silhouette + 7 circumferential wrap arrows.
   * `showPointers` draws the left/right leader lines to desktop side callouts.
   */
  const renderSilhouetteSvg = (showPointers: boolean) => (
    <svg
      viewBox={showPointers ? '0 0 840 520' : '270 12 300 506'}
      className={showPointers ? 'w-full h-auto block select-none' : 'w-full max-w-[260px] mx-auto h-auto block select-none'}
      role="img"
      aria-label="Interactive visual body measurement silhouette highlighting neck, shoulders, chest, biceps, waist, thighs, and calves"
    >
      <defs>
        <linearGradient id="bodySilhouetteFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DCECE3" stopOpacity="0.92" />
          <stop offset="52%" stopColor="#CEE4D7" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#DCECE3" stopOpacity="0.84" />
        </linearGradient>

        <radialGradient id="bodyBackdropHalo" cx="50%" cy="46%" r="48%">
          <stop offset="0%" stopColor="#1b4d3e" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#1b4d3e" stopOpacity="0" />
        </radialGradient>

        {/* Compact arrowheads for circumferential arrows (default & active) */}
        <marker
          id="wrapArrowDefault"
          viewBox="0 0 8 8"
          refX="5.5"
          refY="4"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.4 L 6.8 4 L 1 6.6 z" fill="#1b4d3e" />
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
          <path d="M 1 1.2 L 7 4 L 1 6.8 z" fill="#0F7A54" />
        </marker>
      </defs>

      {/* Subtle architectural halo behind the silhouette */}
      <ellipse cx="420" cy="262" rx="145" ry="225" fill="url(#bodyBackdropHalo)" />

      {/* Center vertical posture guide */}
      <line
        x1="420"
        y1="26"
        x2="420"
        y2="508"
        stroke="#1b4d3e"
        strokeOpacity="0.09"
        strokeWidth="1"
        strokeDasharray="3 5"
      />

      {/* BACK ARCS (rendered behind silhouette for authentic 3D wrap feel) */}
      {BODY_PARTS.map((part) => {
        const isActive = activePart === part.key;
        const isDimmed = activePart !== null && !isActive;
        return (
          <path
            key={`${part.key}-back`}
            d={part.backArcPath}
            fill="none"
            stroke={isActive ? '#0F7A54' : '#1b4d3e'}
            strokeWidth={isActive ? 2.2 : 1.4}
            strokeDasharray="3 3"
            strokeOpacity={isActive ? 0.85 : isDimmed ? 0.16 : 0.38}
            className="transition-all duration-200"
          />
        );
      })}

      {/* MINIMALIST MUSCULAR ATHLETIC SILHOUETTE (Forward-facing, centered at x=420) */}
      <g>
        {/* Head */}
        <path
          d="M 420 26
             C 437 26, 444 40, 443 56
             C 443 68, 439 78, 432 85
             C 427 90, 424 92, 420 92
             C 416 92, 413 90, 408 85
             C 401 78, 397 68, 397 56
             C 396 40, 403 26, 420 26 Z"
          fill="url(#bodySilhouetteFill)"
          stroke="#1b4d3e"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />

        {/* Neck, Shoulders, Muscular Arms, V-Taper Torso, Quads & Calves */}
        <path
          d="M 406 86
             L 405 108
             C 404 118, 382 122, 358 131
             C 339 138, 329 149, 327 166
             C 325 182, 322 199, 317 216
             C 312 232, 310 245, 306 258
             C 300 278, 294 297, 289 315
             C 286 324, 287 334, 293 336
             C 299 337, 303 329, 306 320
             C 313 301, 321 281, 328 263
             C 334 248, 341 232, 348 214
             C 351 205, 353 197, 354 191
             C 356 208, 359 224, 363 238
             C 367 253, 370 266, 369 278
             C 368 292, 361 304, 358 320
             C 354 339, 353 358, 356 378
             C 358 393, 363 404, 363 416
             C 362 429, 355 442, 356 456
             C 357 471, 364 484, 366 497
             C 363 503, 354 507, 358 511
             C 365 513, 381 512, 388 509
             C 391 507, 389 501, 387 495
             C 387 481, 393 465, 394 449
             C 395 435, 392 422, 393 411
             C 395 398, 403 383, 407 363
             C 411 344, 415 327, 420 321
             C 425 327, 429 344, 433 363
             C 437 383, 445 398, 447 411
             C 448 422, 445 435, 446 449
             C 447 465, 453 481, 453 495
             C 451 501, 449 507, 452 509
             C 459 512, 475 513, 482 511
             C 486 507, 477 503, 474 497
             C 476 484, 483 471, 484 456
             C 485 442, 478 429, 477 416
             C 477 404, 482 393, 484 378
             C 487 358, 486 339, 482 320
             C 479 304, 472 292, 471 278
             C 470 266, 473 253, 477 238
             C 481 224, 484 208, 486 191
             C 487 197, 489 205, 492 214
             C 499 232, 506 248, 512 263
             C 519 281, 527 301, 534 320
             C 537 329, 541 337, 547 336
             C 553 334, 554 324, 551 315
             C 546 297, 540 278, 534 258
             C 530 245, 528 232, 523 216
             C 518 199, 515 182, 513 166
             C 511 149, 501 138, 482 131
             C 458 122, 436 118, 435 108
             L 434 86 Z"
          fill="url(#bodySilhouetteFill)"
          stroke="#1b4d3e"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />

        {/* Minimalist anatomical contour accents (collarbones, pecs, core, quads) */}
        <g
          fill="none"
          stroke="#1b4d3e"
          strokeOpacity="0.24"
          strokeWidth="1.2"
          strokeLinecap="round"
        >
          {/* Clavicles */}
          <path d="M 380 138 Q 402 142 416 146" />
          <path d="M 460 138 Q 438 142 424 146" />
          {/* Pectorals */}
          <path d="M 366 198 Q 391 206 416 196" />
          <path d="M 474 198 Q 449 206 424 196" />
          {/* Core / Linea Alba & Abs */}
          <path d="M 420 198 L 420 276" strokeOpacity="0.16" />
          <path d="M 392 224 Q 406 228 416 225" strokeOpacity="0.18" />
          <path d="M 448 224 Q 434 228 424 225" strokeOpacity="0.18" />
          <path d="M 394 248 Q 406 252 416 249" strokeOpacity="0.18" />
          <path d="M 446 248 Q 434 252 424 249" strokeOpacity="0.18" />
          {/* Knee contours */}
          <path d="M 369 406 Q 379 412 389 406" strokeOpacity="0.22" />
          <path d="M 451 406 Q 461 412 471 406" strokeOpacity="0.22" />
        </g>
      </g>

      {/* FRONT CIRCUMFERENTIAL ARROWS, POINTER LINES & INTERACTIVE HIT ZONES */}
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
            {/* Soft highlight glow behind active circumferential arrow */}
            {isActive && (
              <path
                d={part.frontArcPath}
                fill="none"
                stroke="#15804A"
                strokeWidth="7"
                strokeOpacity="0.22"
                strokeLinecap="round"
              />
            )}

            {/* Front curved circumferential arrow */}
            <path
              d={part.frontArcPath}
              fill="none"
              stroke={isActive ? '#0F7A54' : '#1b4d3e'}
              strokeWidth={isActive ? 2.6 : 1.75}
              strokeDasharray={isActive ? 'none' : '5 3'}
              strokeOpacity={isActive ? 1 : isDimmed ? 0.28 : 0.85}
              strokeLinecap="round"
              markerStart={isActive ? 'url(#wrapArrowActive)' : 'url(#wrapArrowDefault)'}
              markerEnd={isActive ? 'url(#wrapArrowActive)' : 'url(#wrapArrowDefault)'}
              className="transition-all duration-200"
            />

            {/* Clean pointer lines to left/right data badges (desktop only) */}
            {showPointers && (
              <g className="transition-opacity duration-200" opacity={isDimmed ? 0.25 : 1}>
                <polyline
                  points={`${part.bodyPoint.x},${part.bodyPoint.y} ${part.elbowPoint.x},${part.elbowPoint.y} ${part.badgePoint.x},${part.badgePoint.y}`}
                  fill="none"
                  stroke={isActive ? '#0F7A54' : '#1b4d3e'}
                  strokeWidth={isActive ? 2 : 1.25}
                  strokeDasharray={isActive ? 'none' : '3 3'}
                  strokeOpacity={isActive ? 0.95 : 0.55}
                />
                <circle
                  cx={part.bodyPoint.x}
                  cy={part.bodyPoint.y}
                  r={isActive ? 4.5 : 3}
                  fill={isActive ? '#0F7A54' : '#1b4d3e'}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <circle
                  cx={part.badgePoint.x}
                  cy={part.badgePoint.y}
                  r={isActive ? 3.5 : 2.5}
                  fill={isActive ? '#0F7A54' : '#1b4d3e'}
                />
              </g>
            )}

            {/* Mobile anchor dot directly on the silhouette wrap */}
            {!showPointers && (
              <circle
                cx={part.bodyPoint.x}
                cy={part.bodyPoint.y}
                r={isActive ? 5 : 3.5}
                fill={isActive ? '#0F7A54' : '#1b4d3e'}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            )}

            {/* Generous invisible hitbox for effortless hover & tap */}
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
          <div className="relative max-w-[840px] mx-auto">
            {renderSilhouetteSvg(true)}

            {/* Left Column Callout Badges aligned to SVG pointer endpoints */}
            {leftParts.map((part) => (
              <div
                key={part.key}
                style={{ top: `${part.badgeTopPct}%` }}
                className="absolute left-0 -translate-y-1/2 w-[27.5%] max-w-[228px]"
              >
                {renderBadgeCard(part)}
              </div>
            ))}

            {/* Right Column Callout Badges aligned to SVG pointer endpoints */}
            {rightParts.map((part) => (
              <div
                key={part.key}
                style={{ top: `${part.badgeTopPct}%` }}
                className="absolute right-0 -translate-y-1/2 w-[27.5%] max-w-[228px]"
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
