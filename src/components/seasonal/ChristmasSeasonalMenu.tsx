import { Snowflake } from 'lucide-react';
import { useMemo, type CSSProperties } from 'react';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { Switch } from '@/components/ui/Switch';
import { isChristmasSeason } from '@/data/greetings';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { useUiStore } from '@/stores/ui-store';

export interface ChristmasMenuButtonProps {
  className?: string;
}

/**
 * 圣诞节彩蛋与菜单按钮：仅在圣诞节前后一周（12/18–1/1）显示，可随时开关飘雪、节日问候或彻底关闭。
 */
export function ChristmasMenuButton({ className }: ChristmasMenuButtonProps) {
  const { messages } = useI18n();
  const {
    christmasEnabled,
    christmasSnowEnabled,
    christmasGreetingEnabled,
    setChristmasEnabled,
    setChristmasSnowEnabled,
    setChristmasGreetingEnabled,
  } = useUiStore();

  if (!isChristmasSeason()) {
    return null;
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={christmasEnabled ? 'tonal' : 'ghost'}
          size="icon"
          aria-label={messages.seasonal.menuAria}
          title={messages.seasonal.menuTitle}
          className={cn(
            'size-8 rounded-[var(--radius-sm)]',
            christmasEnabled && 'text-[var(--color-primary)]',
            className
          )}
        >
          <Snowflake className="size-4" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3 p-4">
        <div className="space-y-0.5 border-b border-[var(--line-subtle)] pb-2.5">
          <div className="flex items-center gap-2 text-[0.875rem] font-semibold text-ink">
            <Snowflake className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{messages.seasonal.menuTitle}</span>
          </div>
          <p className="m-0 text-[0.75rem] text-ink-muted">{messages.seasonal.menuSubtitle}</p>
        </div>

        <div className="space-y-3 text-[0.8125rem]">
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-ink">{messages.seasonal.enableChristmas}</span>
            <Switch
              checked={christmasEnabled}
              aria-label={messages.seasonal.enableChristmas}
              onCheckedChange={setChristmasEnabled}
            />
          </div>

          <div
            className={cn(
              'flex items-center justify-between gap-3 transition-opacity',
              !christmasEnabled && 'pointer-events-none opacity-45'
            )}
          >
            <span className="text-ink-secondary">{messages.seasonal.enableSnow}</span>
            <Switch
              checked={christmasSnowEnabled}
              disabled={!christmasEnabled}
              aria-label={messages.seasonal.enableSnow}
              onCheckedChange={setChristmasSnowEnabled}
            />
          </div>

          <div
            className={cn(
              'flex items-center justify-between gap-3 transition-opacity',
              !christmasEnabled && 'pointer-events-none opacity-45'
            )}
          >
            <span className="text-ink-secondary">{messages.seasonal.enableGreeting}</span>
            <Switch
              checked={christmasGreetingEnabled}
              disabled={!christmasEnabled}
              aria-label={messages.seasonal.enableGreeting}
              onCheckedChange={setChristmasGreetingEnabled}
            />
          </div>
        </div>

        <div className="border-t border-[var(--line-subtle)] pt-2.5">
          <p className="m-0 text-[0.75rem] text-ink-muted">{messages.seasonal.seasonHint}</p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * 极克制的圣诞节飘雪覆盖层：pointer-events-none，仅在圣诞季且开启开关时渲染。
 */
export function ChristmasSnowOverlay() {
  const { christmasEnabled, christmasSnowEnabled } = useUiStore();
  const active = isChristmasSeason() && christmasEnabled && christmasSnowEnabled;

  const flakes = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, index) => ({
        id: index,
        left: `${(index * 7.3 + 4) % 96}%`,
        size: 3 + (index % 3) * 1.5,
        duration: 11 + (index % 5) * 2.5,
        delay: -(index * 1.7),
        drift: `${index % 2 === 0 ? 18 : -18}px`,
        opacity: 0.25 + (index % 4) * 0.09,
      })),
    []
  );

  if (!active) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden text-[var(--color-forget-me-not)]">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="konla-snowflake"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              '--flake-duration': `${flake.duration}s`,
              '--flake-delay': `${flake.delay}s`,
              '--flake-drift': flake.drift,
              '--flake-opacity': `${flake.opacity}`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
