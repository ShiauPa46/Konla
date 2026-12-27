import { Monitor, Moon, Sun } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { useThemeStore, type ThemePreference } from '@/stores/theme-store';
import { Button } from './Button';

export interface ThemeSwitcherProps {
  variant?: 'tri-state' | 'compact' | 'icon';
  className?: string;
}

/**
 * 主题切换控件：
 * - tri-state（设置/个性化面板）：手机端采用三等分网格与精简短标签，桌面端展示完整说明，避免换行压缩
 * - compact（带文字胶囊）：图标 + 文案快速切换
 * - icon（极简顶栏图标）：纯日间/夜间图标开关
 */
export function ThemeSwitcher({ variant = 'tri-state', className }: ThemeSwitcherProps) {
  const { messages } = useI18n();
  const { preference, systemTheme, resolvedTheme, setPreference, toggleTwoState } =
    useThemeStore();

  if (variant === 'icon') {
    const isDark = resolvedTheme === 'dark';
    const nextLabel = isDark ? messages.theme.toggleToLight : messages.theme.toggleToDark;
    return (
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTwoState}
        aria-label={nextLabel}
        title={nextLabel}
        className={cn('size-8 rounded-[var(--radius-sm)]', className)}
      >
        {isDark ? (
          <Sun className="size-4 text-[var(--color-forget-me-not)]" aria-hidden="true" />
        ) : (
          <Moon className="size-4 text-[var(--color-primary)]" aria-hidden="true" />
        )}
      </Button>
    );
  }

  if (variant === 'compact') {
    const isDark = resolvedTheme === 'dark';
    const nextLabel = isDark ? messages.theme.toggleToLight : messages.theme.toggleToDark;
    return (
      <Button
        variant="outlined"
        size="sm"
        onClick={toggleTwoState}
        aria-label={nextLabel}
        title={nextLabel}
        leadingIcon={
          isDark ? (
            <Sun className="size-3.5 text-[var(--color-forget-me-not)]" aria-hidden="true" />
          ) : (
            <Moon className="size-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          )
        }
        className={className}
      >
        <span className="hidden sm:inline">
          {isDark ? messages.theme.darkShort : messages.theme.lightShort}
        </span>
      </Button>
    );
  }

  const systemHint =
    systemTheme === 'dark' ? messages.theme.systemDarkHint : messages.theme.systemLightHint;

  const options: Array<{
    value: ThemePreference;
    fullLabel: string;
    shortLabel: string;
    icon: typeof Monitor;
  }> = [
    {
      value: 'system',
      fullLabel: `${messages.theme.system} (${systemHint})`,
      shortLabel: messages.theme.systemShort,
      icon: Monitor,
    },
    { value: 'light', fullLabel: messages.theme.light, shortLabel: messages.theme.lightShort, icon: Sun },
    { value: 'dark', fullLabel: messages.theme.dark, shortLabel: messages.theme.darkShort, icon: Moon },
  ];

  return (
    <div
      role="group"
      aria-label={messages.theme.label}
      className={cn(
        'grid w-full grid-cols-3 gap-1 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)] p-1 sm:inline-flex sm:w-auto sm:items-center',
        className
      )}
    >
      {options.map(({ value, fullLabel, shortLabel, icon: Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            title={fullLabel}
            onClick={() => setPreference(value)}
            className={cn(
              'inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-[0.7813rem] font-medium whitespace-nowrap transition-all duration-[var(--duration-fast)] sm:min-h-[30px] sm:py-1',
              active
                ? 'bg-[var(--surface-card)] text-[var(--color-primary)] shadow-[var(--shadow-xs)]'
                : 'text-ink-secondary hover:text-ink',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-focus-ring)]'
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{shortLabel}</span>
            <span className="hidden sm:inline">{fullLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
