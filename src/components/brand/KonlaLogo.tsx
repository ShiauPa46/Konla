import { cn } from '@/lib/cn';

export type KonlaLogoVariant =
  | 'spine-cyme'
  | 'folio-blossom'
  | 'index-petal'
  | 'stele-imprint';

export interface KonlaLogoMeta {
  id: KonlaLogoVariant;
  name: string;
  subtitle: string;
  description: string;
  official?: boolean;
}

export const KONLA_LOGO_VARIANTS: KonlaLogoMeta[] = [
  {
    id: 'spine-cyme',
    name: '书脊花序 · Spine Cyme',
    subtitle: '正式选定 Logo',
    description:
      '词典精装书脊与分栏检字刻度线之上，舒展一缕勿忘草卷尾花序弧线并缀以双瓣与籽点，兼顾辞书工具精确感与植物志温润识别度。',
    official: true,
  },
  {
    id: 'folio-blossom',
    name: '书帖花心 · Folio Blossom',
    subtitle: '候选归档',
    description:
      '微张的词典双页弧线书托承接不对称五瓣勿忘草与负空间花心。',
  },
  {
    id: 'index-petal',
    name: '检字折页 · Index Petal',
    subtitle: '候选归档',
    description:
      '圆角词典书页轮廓搭配右侧拇指检字凹槽，切口处嵌合勿忘草主瓣与雾蓝侧瓣。',
  },
  {
    id: 'stele-imprint',
    name: '字母花印 · Stele Imprint',
    subtitle: '候选归档',
    description:
      '以抽象首字母 K 为书脊立轴，上下倾斜有机花瓣与坐标籽点构成双色印章。',
  },
];

export interface KonlaLogoProps {
  variant?: KonlaLogoVariant;
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
  layout?: 'inline' | 'stacked';
  className?: string;
}

function LogoGlyph({ variant, size }: { variant: KonlaLogoVariant; size: number }) {
  if (variant === 'spine-cyme') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 overflow-visible"
        aria-hidden="true"
      >
        <rect
          x="6.5"
          y="6"
          width="25"
          height="28"
          rx="5"
          fill="var(--fmn-backdrop)"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.48"
          strokeWidth="1.6"
        />
        <line
          x1="12.5"
          y1="6.5"
          x2="12.5"
          y2="33.5"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.36"
          strokeWidth="1.4"
        />
        <line
          x1="16.5"
          y1="24"
          x2="25.5"
          y2="24"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.24"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <line
          x1="16.5"
          y1="27.5"
          x2="22.5"
          y2="27.5"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.18"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M12.5 23 C17.5 19, 22.5 15.5, 31 12"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.58"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <g className="fmn-mark-group" style={{ transformOrigin: '25px 14px' }}>
          <ellipse
            cx="22"
            cy="14.5"
            rx="5.4"
            ry="3.6"
            transform="rotate(-24 22 14.5)"
            fill="var(--fmn-petal-main)"
          />
          <ellipse
            cx="28.8"
            cy="11.2"
            rx="4"
            ry="2.7"
            transform="rotate(14 28.8 11.2)"
            fill="var(--fmn-petal-soft)"
            stroke="var(--fmn-stem-ink)"
            strokeOpacity="0.22"
            strokeWidth="0.8"
          />
          <circle cx="33.5" cy="9.5" r="1.7" fill="var(--fmn-petal-main)" />
        </g>
      </svg>
    );
  }

  if (variant === 'index-petal') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 overflow-visible"
        aria-hidden="true"
      >
        <path
          d="M9 7.5 H26.5 C29 7.5 31 9.5 31 12 V14.5 C27.8 14.5 25.5 17 25.5 20 C25.5 23 27.8 25.5 31 25.5 V28 C31 30.5 29 32.5 26.5 32.5 H9 C7.6 32.5 6.5 31.4 6.5 30 V10 C6.5 8.6 7.6 7.5 9 7.5 Z"
          fill="var(--fmn-backdrop)"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.46"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <line
          x1="11"
          y1="14"
          x2="21.5"
          y2="14"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.34"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="11"
          y1="19"
          x2="19.5"
          y2="19"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.24"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="11"
          y1="24"
          x2="17"
          y2="24"
          stroke="var(--fmn-stem-ink)"
          strokeOpacity="0.18"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <g className="fmn-mark-group" style={{ transformOrigin: '30px 20px' }}>
          <ellipse
            cx="30.5"
            cy="17"
            rx="4.6"
            ry="3.1"
            transform="rotate(-26 30.5 17)"
            fill="var(--fmn-petal-main)"
          />
          <ellipse
            cx="31.5"
            cy="22.8"
            rx="4.2"
            ry="2.8"
            transform="rotate(24 31.5 22.8)"
            fill="var(--fmn-petal-soft)"
            stroke="var(--fmn-stem-ink)"
            strokeOpacity="0.25"
            strokeWidth="0.9"
          />
          <circle cx="27.2" cy="20" r="1.6" fill="var(--fmn-stem-ink)" fillOpacity="0.6" />
        </g>
      </svg>
    );
  }

  if (variant === 'stele-imprint') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 overflow-visible"
        aria-hidden="true"
      >
        <rect
          x="5.5"
          y="5.5"
          width="29"
          height="29"
          rx="8"
          fill="var(--fmn-backdrop)"
          stroke="var(--fmn-petal-main)"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <rect
          x="11.5"
          y="10.5"
          width="3.2"
          height="19"
          rx="1.6"
          fill="var(--fmn-stem-ink)"
          fillOpacity="0.82"
        />
        <g className="fmn-mark-group" style={{ transformOrigin: '21px 20px' }}>
          <ellipse
            cx="23.5"
            cy="14.5"
            rx="6.6"
            ry="3.9"
            transform="rotate(-34 23.5 14.5)"
            fill="var(--fmn-petal-main)"
          />
          <ellipse
            cx="24.2"
            cy="25.2"
            rx="6.6"
            ry="3.9"
            transform="rotate(34 24.2 25.2)"
            fill="var(--fmn-petal-soft)"
            stroke="var(--fmn-stem-ink)"
            strokeOpacity="0.28"
            strokeWidth="0.9"
          />
          <circle cx="17.5" cy="20" r="2.2" fill="var(--fmn-core-bg)" />
          <circle cx="17.5" cy="20" r="1.15" fill="var(--fmn-stem-ink)" fillOpacity="0.65" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <path
        d="M6.5 29.5 C10.5 26.8, 15.8 27, 20 30.2 C24.2 27, 29.5 26.8, 33.5 29.5"
        stroke="var(--fmn-stem-ink)"
        strokeOpacity="0.68"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 33 C12.5 31, 16.5 31.2, 20 33.6 C23.5 31.2, 27.5 31, 31 33"
        stroke="var(--fmn-petal-main)"
        strokeOpacity="0.65"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <g transform="translate(20, 16.2)">
        <g className="fmn-mark-group">
          <ellipse
            cx="-0.3"
            cy="-6.4"
            rx="3.7"
            ry="5.1"
            transform="rotate(-5 -0.3 -6.4)"
            fill="var(--fmn-petal-main)"
          />
          <ellipse
            cx="6.2"
            cy="-1.8"
            rx="3.6"
            ry="4.9"
            transform="rotate(66 6.2 -1.8)"
            fill="var(--fmn-petal-main)"
            opacity="0.92"
          />
          <ellipse
            cx="3.8"
            cy="5.4"
            rx="3.7"
            ry="5.0"
            transform="rotate(142 3.8 5.4)"
            fill="var(--fmn-petal-main)"
            opacity="0.86"
          />
          <ellipse
            cx="-4.0"
            cy="5.2"
            rx="3.5"
            ry="4.9"
            transform="rotate(-144 -4.0 5.2)"
            fill="var(--fmn-petal-main)"
            opacity="0.9"
          />
          <ellipse
            cx="-6.2"
            cy="-2.1"
            rx="3.6"
            ry="4.8"
            transform="rotate(-72 -6.2 -2.1)"
            fill="var(--fmn-petal-soft)"
            stroke="var(--fmn-stem-ink)"
            strokeOpacity="0.18"
            strokeWidth="0.7"
          />
          <circle cx="0" cy="0" r="2.5" fill="var(--fmn-core-bg)" />
          <circle cx="0" cy="0" r="1.05" fill="var(--fmn-stem-ink)" fillOpacity="0.68" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Konla 品牌标识（默认采用已选定的「书脊花序 · Spine Cyme」）
 */
export function KonlaLogo({
  variant = 'spine-cyme',
  size = 28,
  showWordmark = true,
  subtitle,
  layout = 'inline',
  className,
}: KonlaLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <LogoGlyph variant={variant} size={size} />
      {showWordmark ? (
        layout === 'stacked' ? (
          <span className="flex flex-col leading-none">
            <span className="font-serif text-[1.1875rem] font-bold tracking-tight text-ink">
              Konla
            </span>
            {subtitle ? (
              <span className="mt-1 text-[0.7188rem] font-medium text-ink-muted">
                {subtitle}
              </span>
            ) : null}
          </span>
        ) : (
          <span className="inline-flex items-baseline gap-2 leading-none">
            <span className="font-serif text-[1.0625rem] font-bold tracking-tight text-ink">
              Konla
            </span>
            {subtitle ? (
              <span className="text-[0.7188rem] font-medium text-ink-muted">
                {subtitle}
              </span>
            ) : null}
          </span>
        )
      ) : null}
    </span>
  );
}
