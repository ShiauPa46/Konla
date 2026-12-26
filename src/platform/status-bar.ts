import type { ResolvedTheme } from '@/stores/theme-store';
import { isCapacitorNative } from './env';

/**
 * 将 Konla 的 Daylight (#F8F7F2) / Twilight (#16202A) 主题同步到原生系统状态栏图标与底色。
 */
export function syncNativeStatusBar(resolvedTheme: ResolvedTheme): void {
  if (!isCapacitorNative()) return;

  void import('@capacitor/status-bar')
    .then(async ({ StatusBar, Style }) => {
      await StatusBar.setStyle({
        style: resolvedTheme === 'dark' ? Style.Dark : Style.Light,
      });
      await StatusBar.setBackgroundColor({
        color: resolvedTheme === 'dark' ? '#16202A' : '#F8F7F2',
      });
    })
    .catch(() => {
      // Ignore on environments where StatusBar plugin is unavailable
    });
}
