import { useEffect, useState } from 'react';

const PHONE_UA_PATTERN =
  /Android.+Mobile|iPhone|iPod|Windows Phone|HarmonyOS.+Mobile|Mobile Safari|BlackBerry|IEMobile|Opera Mini/i;

/**
 * 判断当前 UA 是否为 Android 设备（含手机与平板，用于网页端推荐 APK）。
 */
export function isAndroidUserAgent(
  ua: string = typeof navigator !== 'undefined' ? navigator.userAgent : ''
): boolean {
  return /Android/i.test(ua);
}

/**
 * 判断当前 UA / Client Hints 是否为手机端（排除 iPad 与桌面端）。
 */
export function isMobilePhoneUserAgent(
  ua: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  uaDataMobile: boolean | undefined = typeof navigator !== 'undefined'
    ? (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile
    : undefined
): boolean {
  if (uaDataMobile === true) {
    return true;
  }
  return PHONE_UA_PATTERN.test(ua);
}

/**
 * 响应窗口/设备模拟切换的手机 UA 检测 Hook。
 */
export function useIsMobilePhoneUA(): boolean {
  const [isPhone, setIsPhone] = useState<boolean>(() => isMobilePhoneUserAgent());

  useEffect(() => {
    const sync = () => setIsPhone(isMobilePhoneUserAgent());
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  return isPhone;
}
