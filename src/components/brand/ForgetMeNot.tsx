import type { SVGProps } from 'react';
import { cn } from '@/lib/cn';

export type ForgetMeNotVariant = 'hero' | 'mark' | 'petal' | 'stem';

export interface ForgetMeNotProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  variant?: ForgetMeNotVariant;
  size?: number;
  title?: string;
}

/**
 * ForgetMeNot — 勿忘草有机几何符号系统（直接承接 Myosotis Geometry 技能包并适配 React）
 * 严格使用 --fmn-* CSS 变量，自动同步 Daylight / Twilight 主题融色。
 */
export function ForgetMeNot({
  variant = 'mark',
  size,
  className,
  title,
  ...rest
}: ForgetMeNotProps) {
  const isDecorative = !title;
  const a11yProps = isDecorative
    ? ({ 'aria-hidden': true } as const)
    : ({ role: 'img', 'aria-label': title } as const);

  if (variant === 'hero') {
    const resolvedSize = size ?? 360;
    return (
      <svg
        width={resolvedSize}
        height={resolvedSize}
        viewBox="0 0 420 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn('fmn fmn-hero', className)}
        {...a11yProps}
        {...rest}
      >
        {title ? <title>{title}</title> : null}
        <path
          d="M118 356 C62 288, 70 162, 146 98 C218 38, 330 52, 386 126 C418 168, 420 242, 390 302 C354 374, 192 414, 118 356 Z"
          fill="var(--fmn-backdrop)"
        />
        <ellipse
          cx="292"
          cy="128"
          rx="92"
          ry="68"
          transform="rotate(-18 292 128)"
          fill="var(--fmn-petal-soft)"
          opacity="0.62"
        />
        <path
          d="M94 378 C134 316, 174 264, 214 218 C258 168, 296 106, 356 88"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.24"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M214 218 C176 210, 128 214, 96 184"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.18"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
        <ellipse
          cx="336"
          cy="98"
          rx="17"
          ry="11"
          transform="rotate(-28 336 98)"
          fill="var(--fmn-petal-main)"
          opacity="0.58"
        />
        <ellipse
          cx="362"
          cy="84"
          rx="9.5"
          ry="6.5"
          transform="rotate(-12 362 84)"
          fill="var(--fmn-petal-main)"
          opacity="0.82"
        />
        <circle cx="381" cy="79" r="3.2" fill="var(--fmn-stem-ink)" fillOpacity="0.34" />
        <path
          d="M94 184 C76 168, 76 144, 96 138 C114 132, 126 150, 118 168 C112 180, 102 186, 94 184 Z"
          fill="var(--fmn-petal-soft)"
        />
        <circle cx="72" cy="212" r="2.6" fill="var(--fmn-petal-main)" />
        <g transform="translate(216, 214)">
          <g className="fmn-blossom">
            <ellipse
              cx="-4"
              cy="-56"
              rx="34"
              ry="46"
              transform="rotate(-6 -4 -56)"
              fill="var(--fmn-petal-main)"
            />
            <ellipse
              cx="54"
              cy="-16"
              rx="33"
              ry="44"
              transform="rotate(66 54 -16)"
              fill="var(--fmn-petal-main)"
              opacity="0.92"
            />
            <ellipse
              cx="33"
              cy="47"
              rx="34"
              ry="45"
              transform="rotate(142 33 47)"
              fill="var(--fmn-petal-main)"
              opacity="0.86"
            />
            <ellipse
              cx="-36"
              cy="45"
              rx="32"
              ry="44"
              transform="rotate(-144 -36 45)"
              fill="var(--fmn-petal-main)"
              opacity="0.9"
            />
            <ellipse
              cx="-54"
              cy="-19"
              rx="33"
              ry="43"
              transform="rotate(-72 -54 -19)"
              fill="var(--fmn-petal-soft)"
            />
            <circle cx="0" cy="0" r="19" fill="var(--fmn-core-bg)" />
            <circle cx="0" cy="0" r="6.5" fill="var(--fmn-petal-main)" opacity="0.65" />
            <circle cx="0" cy="0" r="2.6" fill="var(--fmn-stem-ink)" fillOpacity="0.58" />
          </g>
        </g>
        <path
          d="M150 314 A118 118 0 0 0 326 266"
          stroke="var(--fmn-petal-main)"
          strokeWidth="1.2"
          strokeDasharray="2 7"
          strokeLinecap="round"
        />
        <circle cx="116" cy="346" r="2.5" fill="var(--fmn-stem-ink)" fillOpacity="0.3" />
        <circle cx="332" cy="256" r="3" fill="var(--fmn-petal-main)" />
      </svg>
    );
  }

  if (variant === 'petal') {
    const w = size ?? 44;
    const h = size ? Math.round(size * 0.65) : 28;
    return (
      <svg
        width={w}
        height={h}
        viewBox="0 0 64 42"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn('fmn fmn-petal-motif', className)}
        {...a11yProps}
        {...rest}
      >
        {title ? <title>{title}</title> : null}
        <path
          d="M8 32 C18 22, 34 15, 56 14"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.24"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <ellipse
          cx="27"
          cy="20"
          rx="11"
          ry="6.8"
          transform="rotate(-24 27 20)"
          fill="var(--fmn-petal-main)"
          opacity="0.82"
        />
        <ellipse
          cx="43"
          cy="17"
          rx="7.5"
          ry="4.8"
          transform="rotate(14 43 17)"
          fill="var(--fmn-petal-soft)"
        />
        <circle cx="56" cy="14" r="2" fill="var(--fmn-petal-main)" />
      </svg>
    );
  }

  if (variant === 'stem') {
    const w = size ?? 96;
    const h = size ? Math.round(size * 0.25) : 24;
    return (
      <svg
        width={w}
        height={h}
        viewBox="0 0 120 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn('fmn fmn-stem', className)}
        {...a11yProps}
        {...rest}
      >
        {title ? <title>{title}</title> : null}
        <path
          d="M4 16 C32 16, 48 8, 76 11 C92 13, 104 9, 114 7"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.24"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <circle cx="48" cy="11" r="2.2" fill="var(--fmn-petal-soft)" />
        <ellipse
          cx="78"
          cy="11"
          rx="5.5"
          ry="3.4"
          transform="rotate(-12 78 11)"
          fill="var(--fmn-petal-main)"
          opacity="0.78"
        />
        <circle cx="101" cy="9.5" r="2.4" fill="var(--fmn-petal-main)" opacity="0.65" />
        <circle cx="114" cy="7" r="1.5" fill="var(--fmn-stem-ink)" fillOpacity="0.38" />
      </svg>
    );
  }

  const markSize = size ?? 22;
  return (
    <svg
      width={markSize}
      height={markSize}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('fmn fmn-mark', className)}
      {...a11yProps}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <g transform="translate(16, 16)">
        <g className="fmn-mark-group">
          <ellipse
            cx="-0.4"
            cy="-7.6"
            rx="4.4"
            ry="6"
            transform="rotate(-4 -0.4 -7.6)"
            fill="var(--fmn-petal-main)"
          />
          <ellipse
            cx="7.4"
            cy="-2.2"
            rx="4.3"
            ry="5.8"
            transform="rotate(68 7.4 -2.2)"
            fill="var(--fmn-petal-main)"
            opacity="0.92"
          />
          <ellipse
            cx="4.5"
            cy="6.4"
            rx="4.4"
            ry="5.9"
            transform="rotate(142 4.5 6.4)"
            fill="var(--fmn-petal-main)"
            opacity="0.86"
          />
          <ellipse
            cx="-4.8"
            cy="6.1"
            rx="4.2"
            ry="5.8"
            transform="rotate(-144 -4.8 6.1)"
            fill="var(--fmn-petal-main)"
            opacity="0.9"
          />
          <ellipse
            cx="-7.3"
            cy="-2.5"
            rx="4.3"
            ry="5.6"
            transform="rotate(-72 -7.3 -2.5)"
            fill="var(--fmn-petal-soft)"
          />
          <circle cx="0" cy="0" r="2.8" fill="var(--fmn-core-bg)" />
          <circle cx="0" cy="0" r="1.1" fill="var(--fmn-stem-ink)" fillOpacity="0.65" />
        </g>
      </g>
    </svg>
  );
}
