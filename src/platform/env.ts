import { Capacitor } from '@capacitor/core';

export function isCapacitorNative(): boolean {
  try {
    return typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isNativeAndroid(): boolean {
  try {
    return isCapacitorNative() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function getPlatformName(): 'android' | 'ios' | 'web' {
  try {
    if (isCapacitorNative()) {
      const p = Capacitor.getPlatform();
      if (p === 'android') return 'android';
      if (p === 'ios') return 'ios';
    }
  } catch {
    // Fallback to web
  }
  return 'web';
}
