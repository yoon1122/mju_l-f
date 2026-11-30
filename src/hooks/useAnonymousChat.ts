import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnonymousChatMessage, AnonymousChatRoom } from '../types';
import { getAnonymousClientId } from '../utils/clientIdentity';

const AUTHOR_PINS_STORAGE_KEY = 'mju-lf-chat-author-pins';

function loadSavedPins(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(AUTHOR_PINS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveAuthorPin(itemId: string, pin: string): void {
  try {
    const current = loadSavedPins();
    current[itemId] = pin;
    sessionStorage.setItem(AUTHOR_PINS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
}

export function getSavedAuthorPin(itemId: string): string | undefined {
  return loadSavedPins()[itemId];
}

export function useAnonymousChat(onIncomingChatAlert?: (room: AnonymousChatRoom, message: AnonymousChatMessage) => void) {
  const clientIdRef = useRef<string>(getAnonymousClientId());
  const [myRooms, setMyRooms] = useState<AnonymousChatRoom[]>([]);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const wsRef = useRef<WebSocket | null>(null);
  const activeRoomIdRef = useRef<string | null>(null);
  const onIncomingRef = useRef(onIncomingChatAlert);
  onIncomingRef.current = onIncomingChatAlert;

  const refreshMyRooms = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/chats/my?clientId=${encodeURIComponent(clientIdRef.current)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as { rooms?: AnonymousChatRoom[] };
      if (Array.isArray(data.rooms)) {
        setMyRooms(data.rooms);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    refreshMyRooms();
  }, [refreshMyRooms]);

  // Real-time WebSocket connection for instant anonymous chat
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let disposed = false;
    let reconnectTimer: number | null = null;
    let retryMs = 1000;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?clientId=${encodeURIComponent(
        clientIdRef.current
      )}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        setWsConnected(true);
        retryMs = 1000;
        // Re-authenticate any PIN-unlocked items on reconnect
        const pins = loadSavedPins();
        for (const [itemId, pin] of Object.entries(pins)) {
          ws.send(JSON.stringify({ type: 'auth:pin', itemId, pin }));
        }
      };

      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(String(ev.data)) as {
            type?: string;
            room?: AnonymousChatRoom;
            message?: AnonymousChatMessage | null;
          };
          if (
            (data.type === 'chat:message' || data.type === 'chat:room_updated') &&
            data.room
          ) {
            const incomingRoom = data.room;
            const incomingMessage = data.message ?? null;

            setMyRooms((prev) => {
              const existingIdx = prev.findIndex((r) => r.id === incomingRoom.id);
              const adjustedRoom: AnonymousChatRoom =
                activeRoomIdRef.current === incomingRoom.id
                  ? { ...incomingRoom, unreadCount: 0 }
                  : incomingRoom;

              if (existingIdx === -1) {
                return [adjustedRoom, ...prev];
              }
              const copy = [...prev];
              copy[existingIdx] = adjustedRoom;
              copy.sort(
                (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
              );
              return copy;
            });

            if (
              data.type === 'chat:message' &&
              incomingMessage &&
              !incomingMessage.isMine &&
              activeRoomIdRef.current !== incomingRoom.id
            ) {
              onIncomingRef.current?.(incomingRoom, incomingMessage);
            }
          }
        } catch {
          // Ignore malformed WS frames
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, retryMs);
          retryMs = Math.min(retryMs * 2, 10000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, []);

  const setActiveRoomId = useCallback((roomId: string | null) => {
    activeRoomIdRef.current = roomId;
  }, []);

  const joinItemChat = useCallback(
    async (
      itemId: string,
      pin?: string
    ): Promise<
      | { isAuthor: true; rooms: AnonymousChatRoom[] }
      | { isAuthor: false; room: AnonymousChatRoom }
    > => {
      const effectivePin = pin ?? getSavedAuthorPin(itemId);
      const res = await fetch(`/api/items/${itemId}/chats/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: clientIdRef.current,
          ...(effectivePin ? { pin: effectivePin } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '익명 채팅방을 열지 못했습니다.');
      }

      if (effectivePin && data.isAuthor) {
        saveAuthorPin(itemId, effectivePin);
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({ type: 'auth:pin', itemId, pin: effectivePin })
          );
        }
      }

      if (data.isAuthor) {
        const rooms = Array.isArray(data.rooms) ? (data.rooms as AnonymousChatRoom[]) : [];
        setMyRooms((prev) => {
          const map = new Map(prev.map((r) => [r.id, r]));
          for (const r of rooms) map.set(r.id, r);
          return Array.from(map.values()).sort(
            (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          );
        });
        return { isAuthor: true, rooms };
      }

      const room = data.room as AnonymousChatRoom;
      setMyRooms((prev) => {
        if (prev.some((r) => r.id === room.id)) {
          return prev.map((r) => (r.id === room.id ? room : r));
        }
        return [room, ...prev];
      });
      return { isAuthor: false, room };
    },
    []
  );

  const sendMessage = useCallback(
    async (roomId: string, itemId: string, text: string): Promise<AnonymousChatRoom> => {
      const effectivePin = getSavedAuthorPin(itemId);
      const res = await fetch(`/api/chats/${roomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: clientIdRef.current,
          text,
          ...(effectivePin ? { pin: effectivePin } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '메시지 전송에 실패했습니다.');
      }

      const updatedRoom = data.room as AnonymousChatRoom;
      setMyRooms((prev) => {
        const idx = prev.findIndex((r) => r.id === updatedRoom.id);
        if (idx === -1) return [updatedRoom, ...prev];
        const next = [...prev];
        next[idx] = updatedRoom;
        next.sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
        return next;
      });
      return updatedRoom;
    },
    []
  );

  const markRoomRead = useCallback(async (roomId: string, itemId: string) => {
    setMyRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, unreadCount: 0 } : r))
    );
    const effectivePin = getSavedAuthorPin(itemId);
    try {
      await fetch(`/api/chats/${roomId}/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: clientIdRef.current,
          ...(effectivePin ? { pin: effectivePin } : {}),
        }),
      });
    } catch {
      // Non-blocking
    }
  }, []);

  const unreadChatTotal = myRooms.reduce((sum, r) => sum + (r.unreadCount || 0), 0);

  return {
    myRooms,
    unreadChatTotal,
    wsConnected,
    refreshMyRooms,
    setActiveRoomId,
    joinItemChat,
    sendMessage,
    markRoomRead,
  };
}
