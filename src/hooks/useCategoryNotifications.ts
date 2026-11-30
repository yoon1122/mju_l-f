import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CategoryNotificationSubscription,
  CategoryType,
  LostFoundItem,
  RealTimeNotificationEntry,
  SubscriptionTargetType,
} from '../types';
import { getAnonymousClientId } from '../utils/clientIdentity';

const PREFS_STORAGE_KEY = 'mju-lf-push-prefs';
const ALERTS_STORAGE_KEY = 'mju-lf-matched-alerts';

export type BrowserPermissionState = NotificationPermission | 'unsupported';

interface StoredLocalPrefs {
  categories: CategoryType[];
  itemType: SubscriptionTargetType;
  enabled: boolean;
}

function getOrCreateClientId(): string {
  return getAnonymousClientId();
}

function readLocalPrefs(): StoredLocalPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { categories: [], itemType: 'all', enabled: false };
    const parsed = JSON.parse(raw) as Partial<StoredLocalPrefs>;
    return {
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      itemType:
        parsed.itemType === 'lost' || parsed.itemType === 'found' ? parsed.itemType : 'all',
      enabled: Boolean(parsed.enabled),
    };
  } catch {
    return { categories: [], itemType: 'all', enabled: false };
  }
}

function writeLocalPrefs(prefs: StoredLocalPrefs): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function readStoredAlerts(): RealTimeNotificationEntry[] {
  try {
    const raw = localStorage.getItem(ALERTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

function writeStoredAlerts(alerts: RealTimeNotificationEntry[]): void {
  try {
    localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts.slice(0, 20)));
  } catch {
    // Ignore storage errors
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function showBrowserNotificationForItem(item: LostFoundItem): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const typeLabel = item.type === 'found' ? '습득물' : '분실물';
  const shortBuilding = item.building.split(' (')[0];
  const title = `[${typeLabel} · ${item.category}] ${item.title}`;
  const body = `${shortBuilding} · ${item.detailLocation}\n${item.description}`;
  const tag = `mju-item-${item.id}`;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/assets/aistudio/image_2707fb28.png',
          badge: '/assets/aistudio/image_2707fb28.png',
          tag,
          data: {
            itemId: item.id,
            url: `/?item=${encodeURIComponent(item.id)}`,
          },
        });
        return true;
      }
    }
  } catch {
    // Fall back to direct window Notification below
  }

  try {
    const notification = new Notification(title, {
      body,
      icon: '/assets/aistudio/image_2707fb28.png',
      tag,
    });
    notification.onclick = () => {
      window.focus();
      window.dispatchEvent(new CustomEvent('mju-open-item', { detail: { itemId: item.id } }));
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function useCategoryNotifications() {
  const clientIdRef = useRef<string>(getOrCreateClientId());
  const initialPrefs = useRef<StoredLocalPrefs>(readLocalPrefs());

  const [permission, setPermission] = useState<BrowserPermissionState>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const [subscribedCategories, setSubscribedCategories] = useState<CategoryType[]>(
    initialPrefs.current.categories
  );
  const [itemType, setItemType] = useState<SubscriptionTargetType>(initialPrefs.current.itemType);
  const [enabled, setEnabled] = useState<boolean>(initialPrefs.current.enabled);
  const [hasPushEndpoint, setHasPushEndpoint] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<RealTimeNotificationEntry[]>(() => readStoredAlerts());

  const supportsBrowserNotifications =
    typeof window !== 'undefined' && 'Notification' in window;
  const supportsServiceWorkerPush =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window;

  // Sync subscription state from backend on mount
  useEffect(() => {
    let cancelled = false;
    const syncFromServer = async () => {
      try {
        const res = await fetch(
          `/api/push/subscription?clientId=${encodeURIComponent(clientIdRef.current)}`
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          subscription: CategoryNotificationSubscription | null;
        };
        if (cancelled || !data.subscription) return;
        setSubscribedCategories(data.subscription.categories);
        setItemType(data.subscription.itemType);
        setEnabled(data.subscription.enabled);
        setHasPushEndpoint(data.subscription.hasPushEndpoint);
        writeLocalPrefs({
          categories: data.subscription.categories,
          itemType: data.subscription.itemType,
          enabled: data.subscription.enabled,
        });
      } catch {
        // Keep local prefs if offline
      }
    };
    syncFromServer();
    return () => {
      cancelled = true;
    };
  }, []);

  // Register Service Worker proactively if supported so notification clicks work smoothly
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Non-fatal in environments that restrict SW
    });
  }, []);

  const ensureWebPushSubscription = useCallback(async (): Promise<PushSubscriptionJSON | null> => {
    if (!supportsServiceWorkerPush) return null;
    if (Notification.permission !== 'granted') return null;

    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      if (!registration.pushManager) return null;

      let pushSub = await registration.pushManager.getSubscription();
      if (!pushSub) {
        const keyRes = await fetch('/api/push/vapid-public-key');
        if (!keyRes.ok) return null;
        const { publicKey } = (await keyRes.json()) as { publicKey?: string };
        if (!publicKey) return null;
        pushSub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }
      return pushSub.toJSON();
    } catch {
      return null;
    }
  }, [supportsServiceWorkerPush]);

  const saveSubscription = useCallback(
    async (
      nextCategories: CategoryType[],
      nextItemType: SubscriptionTargetType,
      nextEnabled: boolean,
      options?: { requestBrowserPermission?: boolean }
    ) => {
      setSaving(true);
      setStatusMessage(null);

      try {
        let currentPermission: BrowserPermissionState =
          typeof window !== 'undefined' && 'Notification' in window
            ? Notification.permission
            : 'unsupported';

        if (
          options?.requestBrowserPermission &&
          nextEnabled &&
          nextCategories.length > 0 &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'default'
        ) {
          try {
            currentPermission = await Notification.requestPermission();
            setPermission(currentPermission);
          } catch {
            // Ignore permission prompt errors inside restricted contexts
          }
        } else if (typeof window !== 'undefined' && 'Notification' in window) {
          setPermission(Notification.permission);
        }

        let pushJson: PushSubscriptionJSON | null | undefined = undefined;
        if (nextEnabled && nextCategories.length > 0 && currentPermission === 'granted') {
          pushJson = await ensureWebPushSubscription();
        }

        const effectiveEnabled = nextEnabled && nextCategories.length > 0;

        const res = await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: clientIdRef.current,
            categories: nextCategories,
            itemType: nextItemType,
            enabled: effectiveEnabled,
            ...(pushJson !== undefined ? { subscription: pushJson } : {}),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || '알림 구독 설정 저장에 실패했습니다.');
        }

        const saved = data.subscription as CategoryNotificationSubscription;
        setSubscribedCategories(saved.categories);
        setItemType(saved.itemType);
        setEnabled(saved.enabled);
        setHasPushEndpoint(saved.hasPushEndpoint);
        writeLocalPrefs({
          categories: saved.categories,
          itemType: saved.itemType,
          enabled: saved.enabled,
        });

        if (!saved.enabled) {
          setStatusMessage('카테고리 알림 구독이 해제되었습니다.');
        } else if (currentPermission === 'granted') {
          setStatusMessage(
            saved.hasPushEndpoint
              ? '브라우저 푸시 알림 구독이 활성화되었습니다.'
              : '브라우저 알림이 활성화되었습니다.'
          );
        } else if (currentPermission === 'denied') {
          setStatusMessage('구독이 저장되었습니다. 브라우저 알림이 차단되어 앱 내 실시간 알림으로 전달됩니다.');
        } else {
          setStatusMessage('구독 설정이 저장되었습니다.');
        }

        return saved;
      } finally {
        setSaving(false);
      }
    },
    [ensureWebPushSubscription]
  );

  const unsubscribeAll = useCallback(async () => {
    setSaving(true);
    setStatusMessage(null);
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration('/sw.js');
        const sub = await reg?.pushManager?.getSubscription();
        if (sub) {
          await sub.unsubscribe().catch(() => undefined);
        }
      }

      await fetch('/api/push/subscription', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: clientIdRef.current }),
      });

      setSubscribedCategories([]);
      setEnabled(false);
      setHasPushEndpoint(false);
      writeLocalPrefs({ categories: [], itemType, enabled: false });
      setStatusMessage('모든 카테고리 알림 구독이 해제되었습니다.');
    } finally {
      setSaving(false);
    }
  }, [itemType]);

  const sendTestPush = useCallback(
    async (sampleCategory?: CategoryType): Promise<{ ok: boolean; message: string }> => {
      const targetCategory = sampleCategory ?? subscribedCategories[0] ?? '전자기기';
      const testTitle = `[테스트 알림 · ${targetCategory}] 새 분실물 등록 안내`;
      const testBody = `선택하신 '${targetCategory}' 카테고리 알림이 정상적으로 작동하고 있습니다.`;

      let browserShown = false;
      if (typeof window !== 'undefined' && 'Notification' in window) {
        let perm = Notification.permission;
        if (perm === 'default') {
          try {
            perm = await Notification.requestPermission();
            setPermission(perm);
          } catch {
            // Ignore
          }
        }
        if (perm === 'granted') {
          try {
            if ('serviceWorker' in navigator) {
              const reg = await navigator.serviceWorker.getRegistration('/sw.js');
              if (reg && typeof reg.showNotification === 'function') {
                await reg.showNotification(testTitle, {
                  body: testBody,
                  icon: '/assets/aistudio/image_2707fb28.png',
                  tag: 'mju-test-notification',
                });
                browserShown = true;
              }
            }
            if (!browserShown) {
              new Notification(testTitle, {
                body: testBody,
                icon: '/assets/aistudio/image_2707fb28.png',
                tag: 'mju-test-notification',
              });
              browserShown = true;
            }
          } catch {
            browserShown = false;
          }
        }
      }

      if (hasPushEndpoint) {
        await fetch('/api/push/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: clientIdRef.current,
            category: targetCategory,
          }),
        }).catch(() => undefined);
      }

      return {
        ok: true,
        message: browserShown
          ? `'${targetCategory}' 테스트 브라우저 알림을 전송했습니다.`
          : '테스트 알림을 실행했습니다. (브라우저 알림이 차단된 환경에서는 앱 내 배너로 표시됩니다.)',
      };
    },
    [hasPushEndpoint, subscribedCategories]
  );

  const doesItemMatchSubscription = useCallback(
    (item: LostFoundItem): boolean => {
      if (!enabled || subscribedCategories.length === 0) return false;
      if (!subscribedCategories.includes(item.category)) return false;
      if (itemType !== 'all' && item.type !== itemType) return false;
      return true;
    },
    [enabled, subscribedCategories, itemType]
  );

  const recordMatchedAlert = useCallback((item: LostFoundItem) => {
    setAlerts((prev) => {
      if (prev.some((entry) => entry.item.id === item.id)) {
        return prev;
      }
      const next: RealTimeNotificationEntry[] = [
        {
          id: `alert-${item.id}`,
          item,
          matchedCategory: item.category,
          receivedAt: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ].slice(0, 20);
      writeStoredAlerts(next);
      return next;
    });
  }, []);

  const markAllAlertsRead = useCallback(() => {
    setAlerts((prev) => {
      if (prev.every((a) => a.read)) return prev;
      const next = prev.map((a) => ({ ...a, read: true }));
      writeStoredAlerts(next);
      return next;
    });
  }, []);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
    writeStoredAlerts([]);
  }, []);

  const unreadAlertCount = alerts.filter((a) => !a.read).length;

  return {
    clientId: clientIdRef.current,
    permission,
    supportsBrowserNotifications,
    supportsServiceWorkerPush,
    subscribedCategories,
    itemType,
    enabled,
    hasPushEndpoint,
    saving,
    statusMessage,
    alerts,
    unreadAlertCount,
    saveSubscription,
    unsubscribeAll,
    sendTestPush,
    doesItemMatchSubscription,
    recordMatchedAlert,
    markAllAlertsRead,
    clearAlerts,
  };
}
