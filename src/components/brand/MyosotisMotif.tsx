import { cn } from '@/lib/utils';

export type MotifVariant = 'hero' | 'mark' | 'petal' | 'stem';

export interface MyosotisMotifProps {
  variant: MotifVariant;
  className?: string;
  decorative?: boolean;
  label?: string;
}

/**
 * Myosotis Geometry (Forget-Me-Not) SVG Motif System
 * Uses theme-aware CSS variables (--fmn-*) so light and twilight modes stay harmonized.
 */
export function MyosotisMotif({
  variant,
  className,
  decorative = true,
  label = 'Konla 勿忘草几何徽记',
}: MyosotisMotifProps) {
  const a11yProps = decorative
    ? ({ 'aria-hidden': true } as const)
    : ({ role: 'img', 'aria-label': label } as const);

  if (variant === 'mark') {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className={cn(
          'inline-block shrink-0 transition-transform duration-base ease-quiet group-hover:rotate-12',
          className
        )}
        {...a11yProps}
      >
        <g transform="translate(16 16)">
          <ellipse
            cx="0"
            cy="-7.4"
            rx="4.3"
            ry="6.1"
            transform="rotate(-8)"
            fill="var(--fmn-petal-main)"
            opacity="0.96"
          />
          <ellipse
            cx="7.0"
            cy="-2.3"
            rx="4.3"
            ry="6.1"
            transform="rotate(64 7.0 -2.3)"
            fill="var(--fmn-petal-main)"
            opacity="0.88"
          />
          <ellipse
            cx="4.4"
            cy="6.0"
            rx="4.3"
            ry="6.1"
            transform="rotate(138 4.4 6.0)"
            fill="var(--fmn-petal-main)"
            opacity="0.92"
          />
          <ellipse
            cx="-4.4"
            cy="6.0"
            rx="4.3"
            ry="6.1"
            transform="rotate(-140 -4.4 6.0)"
            fill="var(--fmn-petal-soft)"
            opacity="0.98"
          />
          <ellipse
            cx="-7.0"
            cy="-2.3"
            rx="4.3"
            ry="6.1"
            transform="rotate(-68 -7.0 -2.3)"
            fill="var(--fmn-petal-main)"
            opacity="0.86"
          />
          <circle cx="0" cy="0" r="3.2" fill="var(--fmn-core-bg)" />
          <circle cx="0" cy="0" r="2.1" stroke="var(--fmn-petal-main)" strokeWidth="0.9" />
          <circle cx="0" cy="0" r="1.05" fill="var(--fmn-stem-ink)" />
        </g>
      </svg>
    );
  }

  if (variant === 'petal') {
    return (
      <svg
        viewBox="0 0 64 42"
        fill="none"
        className={cn('inline-block shrink-0', className)}
        {...a11yProps}
      >
        <path
          d="M8 31C21 27 36 19 53 9"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.32"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <ellipse
          cx="26"
          cy="18"
          rx="6.2"
          ry="9.4"
          transform="rotate(-34 26 18)"
          fill="var(--fmn-petal-main)"
          opacity="0.88"
        />
        <ellipse
          cx="39"
          cy="24"
          rx="5.4"
          ry="8.2"
          transform="rotate(28 39 24)"
          fill="var(--fmn-petal-soft)"
          opacity="0.95"
        />
        <circle cx="53" cy="9" r="2.1" fill="var(--fmn-petal-main)" />
        <circle cx="13" cy="29.5" r="1.4" fill="var(--fmn-stem-ink)" fillOpacity="0.45" />
      </svg>
    );
  }

  if (variant === 'stem') {
    return (
      <svg
        viewBox="0 0 120 24"
        fill="none"
        className={cn('inline-block shrink-0', className)}
        {...a11yProps}
      >
        <path
          d="M4 17C28 19 54 11 82 8C95 6.5 106 7.5 115 10"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.32"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <circle cx="24" cy="16.2" r="2.1" fill="var(--fmn-petal-soft)" />
        <ellipse
          cx="54"
          cy="11.5"
          rx="3.4"
          ry="5.2"
          transform="rotate(-52 54 11.5)"
          fill="var(--fmn-petal-main)"
          opacity="0.85"
        />
        <circle cx="83" cy="8" r="3" fill="var(--fmn-petal-main)" opacity="0.9" />
        <circle cx="83" cy="8" r="1.1" fill="var(--fmn-core-bg)" />
        <circle cx="101" cy="7.6" r="2.2" fill="var(--fmn-petal-soft)" />
        <circle cx="114.5" cy="9.9" r="1.5" fill="var(--fmn-stem-ink)" fillOpacity="0.5" />
      </svg>
    );
  }

  // hero variant (viewBox="0 0 420 420")
  return (
    <svg
      viewBox="0 0 420 420"
      fill="none"
      className={cn('block shrink-0 select-none', className)}
      {...a11yProps}
    >
      {/* Large cropped sky backdrop */}
      <circle cx="236" cy="188" r="142" fill="var(--fmn-backdrop)" />
      {/* Overlapping mist-blue organic oval */}
      <ellipse
        cx="166"
        cy="252"
        rx="88"
        ry="62"
        transform="rotate(-22 166 252)"
        fill="var(--fmn-petal-soft)"
        opacity="0.55"
      />
      {/* Dashed registration arc */}
      <circle
        cx="228"
        cy="196"
        r="116"
        stroke="var(--fmn-stem-ink)"
        strokeOpacity="0.16"
        strokeWidth="1.1"
        strokeDasharray="4 6"
      />
      {/* Scorpioid cyme arc */}
      <path
        d="M84 346C124 316 158 266 198 220C226 188 268 148 334 114"
        stroke="var(--fmn-stem-ink)"
        strokeOpacity="0.34"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {/* Graduated drifting buds */}
      <circle cx="116" cy="318" r="3.5" fill="var(--fmn-stem-ink)" fillOpacity="0.38" />
      <ellipse
        cx="316"
        cy="126"
        rx="8"
        ry="12"
        transform="rotate(38 316 126)"
        fill="var(--fmn-petal-soft)"
      />
      <circle cx="338" cy="112" r="4.5" fill="var(--fmn-petal-main)" opacity="0.85" />

      {/* Asymmetric 5-petal organic blossom that rotates gently on group hover */}
      <g
        transform="translate(228 196)"
        className="origin-center transition-transform duration-slow ease-quiet group-hover:rotate-[4deg]"
      >
        <ellipse
          cx="0"
          cy="-54"
          rx="32"
          ry="46"
          transform="rotate(-6)"
          fill="var(--fmn-petal-main)"
          opacity="0.96"
        />
        <ellipse
          cx="52"
          cy="-17"
          rx="31"
          ry="45"
          transform="rotate(66 52 -17)"
          fill="var(--fmn-petal-main)"
          opacity="0.88"
        />
        <ellipse
          cx="32"
          cy="44"
          rx="32"
          ry="45"
          transform="rotate(140 32 44)"
          fill="var(--fmn-petal-main)"
          opacity="0.93"
        />
        <ellipse
          cx="-33"
          cy="43"
          rx="30"
          ry="44"
          transform="rotate(-138 -33 43)"
          fill="var(--fmn-petal-soft)"
          opacity="0.96"
        />
        <ellipse
          cx="-51"
          cy="-18"
          rx="31"
          ry="45"
          transform="rotate(-66 -51 -18)"
          fill="var(--fmn-petal-main)"
          opacity="0.86"
        />
        {/* Negative-space corolla core */}
        <circle cx="0" cy="0" r="21" fill="var(--fmn-core-bg)" />
        <circle
          cx="0"
          cy="0"
          r="14"
          stroke="var(--fmn-petal-main)"
          strokeWidth="1.5"
          fill="none"
        />
        <circle cx="0" cy="0" r="6" fill="var(--fmn-stem-ink)" />
      </g>
    </svg>
  );
}
