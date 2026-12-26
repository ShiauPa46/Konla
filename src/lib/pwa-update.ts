import { create } from 'zustand';
import { isCapacitorNative } from '@/platform/env';

export type PwaUpdateStatus = 'idle' | 'checking' | 'available' | 'up-to-date' | 'unsupported';

interface PwaUpdateState {
  needRefresh: boolean;
  offlineReady: boolean;
  checking: boolean;
  status: PwaUpdateStatus;
  init: () => void;
  checkForUpdate: () => Promise<void>;
  applyUpdate: () => Promise<void>;
  dismissUpdate: () => void;
}

let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let registrationRef: ServiceWorkerRegistration | null = null;
let initialized = false;
let lastAutoCheckAt = 0;

export const usePwaUpdateStore = create<PwaUpdateState>((set, get) => ({
  needRefresh: false,
  offlineReady: false,
  checking: false,
  status: 'idle',

  init: () => {
    if (initialized || typeof window === 'undefined') return;
    initialized = true;

    if (import.meta.env.MODE === 'test' || isCapacitorNative() || !('serviceWorker' in navigator)) {
      set({ status: 'unsupported' });
      return;
    }

    void import('virtual:pwa-register')
      .then(({ registerSW }) => {
        updateSWFn = registerSW({
          immediate: true,
          onNeedRefresh() {
            set({ needRefresh: true, status: 'available', checking: false });
          },
          onOfflineReady() {
            set({ offlineReady: true });
          },
          onRegisteredSW(_swUrl, registration) {
            registrationRef = registration ?? null;
          },
        });

        const autoCheck = () => {
          const now = Date.now();
          if (now - lastAutoCheckAt < 60_000) return;
          lastAutoCheckAt = now;
          void registrationRef?.update();
        };

        window.addEventListener('focus', autoCheck);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            autoCheck();
          }
        });
      })
      .catch(() => {
        set({ status: 'unsupported' });
      });
  },

  checkForUpdate: async () => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      set({ status: 'unsupported', checking: false });
      return;
    }
    set({ checking: true, status: 'checking' });
    try {
      const reg =
        registrationRef ?? (await navigator.serviceWorker.getRegistration()) ?? null;
      if (!reg) {
        set({ checking: false, status: 'up-to-date' });
        return;
      }
      registrationRef = reg;
      await reg.update();
      // Give the newly discovered worker a short moment to transition to installed/waiting
      await new Promise((resolve) => window.setTimeout(resolve, 600));
      if (reg.waiting || get().needRefresh) {
        set({ needRefresh: true, checking: false, status: 'available' });
      } else {
        set({ checking: false, status: 'up-to-date' });
      }
    } catch {
      set({ checking: false, status: 'idle' });
    }
  },

  applyUpdate: async () => {
    if (updateSWFn) {
      await updateSWFn(true);
      return;
    }
    if (registrationRef?.waiting) {
      registrationRef.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  },

  dismissUpdate: () => {
    set({ needRefresh: false, status: 'idle' });
  },
}));
