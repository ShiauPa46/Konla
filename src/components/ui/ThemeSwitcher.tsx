import { Monitor, Moon, Sun } from 'lucide-react';
import { zhCN } from '@/i18n/zh-CN';
import { cn } from '@/lib/cn';
import { useThemeStore, type ThemePreference } from '@/stores/theme-store';
import { Button } from './Button';

export interface ThemeSwitcherProps {
  variant?: 'tri-state' | 'compact' | 'icon';
  className?: string;
}

/**
 * 主题切换控件：
 * - tri-state（设置/个性化面板）：显式展示 跟随系统（含当前解析结果）/ 日间 / 夜间
 * - compact（带文字胶囊）：图标 + 文案快速切换
 * - icon（极简顶栏图标）：纯日间/夜间图标开关，保持应用顶栏清爽
 */
export function ThemeSwitcher({ variant = 'tri-state', className }: ThemeSwitcherProps) {
  const { preference, systemTheme, resolvedTheme, setPreference, toggleTwoState } =
    useThemeStore();

  if (variant === 'icon') {
    const isDark = resolvedTheme === 'dark';
    const nextLabel = isDark ? zhCN.theme.toggleToLight : zhCN.theme.toggleToDark;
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
    const nextLabel = isDark ? zhCN.theme.toggleToLight : zhCN.theme.toggleToDark;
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
        <span className="hidden sm:inline">{isDark ? '夜间' : '日间'}</span>
      </Button>
    );
  }

  const systemHint =
    systemTheme === 'dark' ? zhCN.theme.systemDarkHint : zhCN.theme.systemLightHint;

  const options: Array<{
    value: ThemePreference;
    label: string;
    icon: typeof Monitor;
  }> = [
    { value: 'system', label: `${zhCN.theme.system} (${systemHint})`, icon: Monitor },
    { value: 'light', label: zhCN.theme.light, icon: Sun },
    { value: 'dark', label: zhCN.theme.dark, icon: Moon },
  ];

  return (
    <div
      role="group"
      aria-label={zhCN.theme.label}
      className={cn(
        'inline-flex flex-wrap items-center gap-0.5 rounded-[var(--radius-md)] border border-[var(--line-hairline)] bg-[var(--surface-subtle)] p-1',
        className
      )}
    >
      {options.map(({ value, label, icon: Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => setPreference(value)}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-[12px] font-medium transition-all duration-[var(--duration-fast)]',
              active
                ? 'bg-[var(--surface-card)] text-[var(--color-primary)] shadow-[var(--shadow-xs)]'
                : 'text-ink-secondary hover:text-ink',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-focus-ring)]'
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
