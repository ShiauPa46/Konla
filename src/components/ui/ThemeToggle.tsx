import { Monitor, Moon, Sun } from 'lucide-react';
import { useThemeStore, type ThemeMode } from '@/stores/useThemeStore';
import { cn } from '@/lib/utils';
import { Tooltip } from './Overlays';

export function ThemeToggle({
  variant = 'compact',
  className,
}: {
  variant?: 'compact' | 'segmented';
  className?: string;
}) {
  const mode = useThemeStore((s) => s.mode);
  const resolved = useThemeStore((s) => s.resolved);
  const setMode = useThemeStore((s) => s.setMode);
  const toggleLightDark = useThemeStore((s) => s.toggleLightDark);

  if (variant === 'segmented') {
    const options: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
      { value: 'system', label: `跟随系统 (${resolved === 'dark' ? '暮色' : '晨光'})`, icon: Monitor },
      { value: 'light', label: '晨光浅色', icon: Sun },
      { value: 'dark', label: '暮色暗色', icon: Moon },
    ];
    return (
      <div
        role="group"
        aria-label="界面主题模式"
        className={cn(
          'inline-flex flex-wrap items-center gap-1 rounded-md border border-divider bg-surface p-1',
          className
        )}
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = mode === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => setMode(opt.value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs transition-colors duration-fast',
                active
                  ? 'bg-primary text-primary-foreground font-medium'
                  : 'text-ink-secondary hover:bg-state-hover hover:text-ink'
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const nextLabel = resolved === 'dark' ? '切换为晨光浅色主题' : '切换为暮色暗色主题';

  return (
    <Tooltip content={nextLabel}>
      <button
        type="button"
        onClick={toggleLightDark}
        aria-label={nextLabel}
        className={cn(
          'inline-flex h-9 w-9 items-center justify-center rounded-md border border-divider bg-surface text-ink-secondary',
          'hover:bg-state-hover hover:text-ink transition-colors duration-fast',
          className
        )}
      >
        {resolved === 'dark' ? (
          <Sun className="h-4 w-4 text-warning" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-primary-text" aria-hidden="true" />
        )}
      </button>
    </Tooltip>
  );
}
