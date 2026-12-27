import { create } from 'zustand';
import { APP_VERSION } from '@/data/changelog';
import { isCapacitorNative } from '@/platform/env';

export const GITHUB_LATEST_RELEASE_URL = 'https://github.com/ShiauPa46/Konla/releases/latest';
export const GITHUB_RELEASES_API_URL =
  'https://api.github.com/repos/ShiauPa46/Konla/releases?per_page=5';

const NATIVE_UPDATE_CHECKED_KEY = 'konla-native-update-checked-at';
const NATIVE_AUTO_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

export type PwaUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up-to-date'
  | 'error'
  | 'unsupported';

interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

interface GitHubReleaseItem {
  tag_name?: string;
  html_url?: string;
  draft?: boolean;
  assets?: GitHubReleaseAsset[];
}

interface ParsedVersion {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
}

function parseSemverTag(raw: string): ParsedVersion | null {
  const cleaned = raw.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  };
}

/**
 * 比较两个语义化版本标签（支持 v 前缀与预发布标识）。
 * 返回 >0 表示 a 新于 b，<0 表示 a 旧于 b，0 表示相等。
 */
export function compareSemverTags(a: string, b: string): number {
  const pa = parseSemverTag(a);
  const pb = parseSemverTag(b);
  if (!pa || !pb) return a.localeCompare(b);

  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;

  if (pa.prerelease.length === 0 && pb.prerelease.length === 0) return 0;
  if (pa.prerelease.length === 0) return 1;
  if (pb.prerelease.length === 0) return -1;

  const len = Math.max(pa.prerelease.length, pb.prerelease.length);
  for (let i = 0; i < len; i += 1) {
    const idA = pa.prerelease[i];
    const idB = pb.prerelease[i];
    if (idA === undefined) return -1;
    if (idB === undefined) return 1;
    if (idA === idB) continue;
    const numA = /^\d+$/.test(idA) ? Number(idA) : null;
    const numB = /^\d+$/.test(idB) ? Number(idB) : null;
    if (numA !== null && numB !== null) return numA - numB;
    if (numA !== null) return -1;
    if (numB !== null) return 1;
    return idA.localeCompare(idB);
  }
  return 0;
}

interface PwaUpdateState {
  needRefresh: boolean;
  offlineReady: boolean;
  checking: boolean;
  status: PwaUpdateStatus;
  latestVersion: string | null;
  releaseUrl: string | null;
  apkDownloadUrl: string | null;
  init: () => void;
  checkForUpdate: () => Promise<void>;
  applyUpdate: () => Promise<void>;
  dismissUpdate: () => void;
}

let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let registrationRef: ServiceWorkerRegistration | null = null;
let initialized = false;
let lastAutoCheckAt = 0;

async function fetchLatestNativeRelease(): Promise<{
  tag: string;
  releaseUrl: string;
  apkDownloadUrl: string | null;
} | null> {
  const res = await fetch(GITHUB_RELEASES_API_URL, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const list = (await res.json()) as GitHubReleaseItem[];
  if (!Array.isArray(list)) return null;

  const valid = list.filter((item) => !item.draft && typeof item.tag_name === 'string');
  if (valid.length === 0) return null;

  valid.sort((a, b) => compareSemverTags(b.tag_name!, a.tag_name!));
  const best = valid[0]!;
  const apkAsset = (best.assets ?? []).find(
    (asset) =>
      typeof asset.browser_download_url === 'string' &&
      (asset.name ?? '').toLowerCase().endsWith('.apk')
  );
  return {
    tag: best.tag_name!,
    releaseUrl: best.html_url || GITHUB_LATEST_RELEASE_URL,
    apkDownloadUrl: apkAsset?.browser_download_url ?? null,
  };
}

function shouldRunNativeAutoCheck(): boolean {
  try {
    const raw = localStorage.getItem(NATIVE_UPDATE_CHECKED_KEY);
    if (!raw) return true;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return true;
    return Date.now() - ts >= NATIVE_AUTO_CHECK_INTERVAL_MS;
  } catch {
    return true;
  }
}

function markNativeAutoChecked(): void {
  try {
    localStorage.setItem(NATIVE_UPDATE_CHECKED_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors
  }
}

export const usePwaUpdateStore = create<PwaUpdateState>((set, get) => ({
  needRefresh: false,
  offlineReady: false,
  checking: false,
  status: 'idle',
  latestVersion: null,
  releaseUrl: null,
  apkDownloadUrl: null,

  init: () => {
    if (initialized || typeof window === 'undefined') return;
    initialized = true;

    if (import.meta.env.MODE === 'test') {
      set({ status: 'unsupported' });
      return;
    }

    if (isCapacitorNative()) {
      if (shouldRunNativeAutoCheck()) {
        markNativeAutoChecked();
        void fetchLatestNativeRelease()
          .then((latest) => {
            if (!latest) return;
            if (compareSemverTags(latest.tag, APP_VERSION) > 0) {
              set({
                needRefresh: true,
                status: 'available',
                latestVersion: latest.tag,
                releaseUrl: latest.releaseUrl,
                apkDownloadUrl: latest.apkDownloadUrl,
              });
            }
          })
          .catch(() => {
            // Silent failure for background check when offline
          });
      }
      return;
    }

    if (!('serviceWorker' in navigator)) {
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
    if (typeof window === 'undefined') {
      set({ status: 'unsupported', checking: false });
      return;
    }

    if (isCapacitorNative()) {
      set({ checking: true, status: 'checking' });
      try {
        const latest = await fetchLatestNativeRelease();
        markNativeAutoChecked();
        if (latest && compareSemverTags(latest.tag, APP_VERSION) > 0) {
          set({
            needRefresh: true,
            checking: false,
            status: 'available',
            latestVersion: latest.tag,
            releaseUrl: latest.releaseUrl,
            apkDownloadUrl: latest.apkDownloadUrl,
          });
        } else {
          set({
            needRefresh: false,
            checking: false,
            status: 'up-to-date',
            latestVersion: latest?.tag ?? null,
            releaseUrl: latest?.releaseUrl ?? null,
            apkDownloadUrl: latest?.apkDownloadUrl ?? null,
          });
        }
      } catch {
        set({ checking: false, status: 'error' });
      }
      return;
    }

    if (!('serviceWorker' in navigator)) {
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
      await new Promise((resolve) => window.setTimeout(resolve, 600));
      if (reg.waiting || get().needRefresh) {
        set({ needRefresh: true, checking: false, status: 'available' });
      } else {
        set({ checking: false, status: 'up-to-date' });
      }
    } catch {
      set({ checking: false, status: 'error' });
    }
  },

  applyUpdate: async () => {
    if (isCapacitorNative()) {
      const state = get();
      const targetUrl =
        state.apkDownloadUrl || state.releaseUrl || GITHUB_LATEST_RELEASE_URL;
      if (typeof window !== 'undefined') {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }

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
