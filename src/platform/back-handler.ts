import { isCapacitorNative } from './env';

export type BackHandlerFn = () => boolean | Promise<boolean>;

interface RegisteredBackHandler {
  id: number;
  priority: number;
  handler: BackHandlerFn;
}

const handlers: RegisteredBackHandler[] = [];
let nextId = 1;
let nativeListenerBound = false;
let nativeListenerCleanup: (() => void) | null = null;

/**
 * 注册层级返回处理器（优先级数值越高越先执行，同优先级后注册先执行 LIFO）。
 * 返回 true 表示已消费本次返回事件，不再向下传递。
 */
export function registerBackHandler(priority: number, handler: BackHandlerFn): () => void {
  const entry: RegisteredBackHandler = { id: nextId++, priority, handler };
  handlers.push(entry);
  return () => {
    const idx = handlers.findIndex((item) => item.id === entry.id);
    if (idx !== -1) handlers.splice(idx, 1);
  };
}

/**
 * 按优先级依次派发返回事件（也可供单元测试直接调用）。
 */
export async function dispatchBackPress(): Promise<boolean> {
  const ordered = [...handlers].sort((a, b) =>
    b.priority !== a.priority ? b.priority - a.priority : b.id - a.id
  );
  for (const entry of ordered) {
    const consumed = await entry.handler();
    if (consumed) return true;
  }
  return false;
}

/**
 * 绑定 Capacitor 原生 Android 返回键 / 侧滑返回手势监听。
 */
export function bindNativeBackButtonListener(onUnhandled?: () => void): () => void {
  if (!isCapacitorNative() || nativeListenerBound) {
    return () => {};
  }
  nativeListenerBound = true;

  void import('@capacitor/app')
    .then(async ({ App }) => {
      const handle = await App.addListener('backButton', async () => {
        const consumed = await dispatchBackPress();
        if (!consumed) {
          onUnhandled?.();
        }
      });
      nativeListenerCleanup = () => {
        void handle.remove();
      };
    })
    .catch(() => {
      nativeListenerBound = false;
    });

  return () => {
    nativeListenerCleanup?.();
    nativeListenerCleanup = null;
    nativeListenerBound = false;
  };
}

export async function minimizeOrExitNativeApp(): Promise<void> {
  if (!isCapacitorNative()) return;
  try {
    const { App } = await import('@capacitor/app');
    if (typeof App.minimizeApp === 'function') {
      await App.minimizeApp();
    } else {
      await App.exitApp();
    }
  } catch {
    // Ignore on unsupported runtime
  }
}
