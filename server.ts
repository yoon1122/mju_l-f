import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import * as webpush from 'web-push';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface StoredItem {
  id: string;
  type: 'found' | 'lost';
  status: 'active' | 'resolved';
  title: string;
  category: '전자기기' | '지갑/카드' | '의류/잡화' | '도서/문구' | '기타';
  campus: '자연캠퍼스' | '인문캠퍼스';
  building: string;
  detailLocation: string;
  description: string;
  contactType: 'chat' | 'openchat' | 'phone' | 'kakao';
  contactValue: string;
  imageUrl: string | null;
  pinHash: string;
  authorClientId?: string;
  viewCount: number;
  createdAt: string;
  resolvedAt: string | null;
}

type CategoryUnion = '전자기기' | '지갑/카드' | '의류/잡화' | '도서/문구' | '기타';
type SubscriptionTargetType = 'all' | 'lost' | 'found';

interface StoredPushSubscription {
  clientId: string;
  categories: CategoryUnion[];
  itemType: SubscriptionTargetType;
  enabled: boolean;
  subscription: webpush.PushSubscription | null;
  updatedAt: string;
}

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

interface StoredChatMessage {
  id: string;
  senderRole: 'author' | 'inquirer';
  text: string;
  createdAt: string;
}

interface StoredChatRoom {
  id: string;
  itemId: string;
  inquirerClientId: string;
  inquirerNumber: number;
  authorUnread: number;
  inquirerUnread: number;
  createdAt: string;
  updatedAt: string;
  messages: StoredChatMessage[];
}

interface StoreSchema {
  items: StoredItem[];
  keywords: Record<string, number>;
  vapidKeys: VapidKeys;
  subscriptions: StoredPushSubscription[];
  chatRooms: StoredChatRoom[];
}

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(`mju-lf-salt:${pin}`).digest('hex');
}

function sanitizeItem(item: StoredItem) {
  const { pinHash: _ignoredPin, authorClientId: _ignoredAuthor, ...publicFields } = item;
  return {
    ...publicFields,
    viewCount:
      typeof publicFields.viewCount === 'number' && Number.isFinite(publicFields.viewCount)
        ? publicFields.viewCount
        : 0,
  };
}

function formatChatMessageForViewer(
  msg: StoredChatMessage,
  room: StoredChatRoom,
  viewerRole: 'author' | 'inquirer'
) {
  const senderLabel =
    msg.senderRole === 'author' ? '작성자 (익명)' : `익명 ${room.inquirerNumber}`;
  return {
    id: msg.id,
    roomId: room.id,
    senderRole: msg.senderRole,
    senderLabel,
    isMine: msg.senderRole === viewerRole,
    text: msg.text,
    createdAt: msg.createdAt,
  };
}

function formatChatRoomForViewer(
  room: StoredChatRoom,
  item: StoredItem,
  viewerRole: 'author' | 'inquirer'
) {
  const lastMsg = room.messages.length > 0 ? room.messages[room.messages.length - 1] : null;
  return {
    id: room.id,
    itemId: room.itemId,
    itemTitle: item.title,
    itemType: item.type,
    itemBuilding: item.building,
    itemStatus: item.status,
    inquirerNumber: room.inquirerNumber,
    peerLabel: viewerRole === 'author' ? `익명 ${room.inquirerNumber}` : '작성자 (익명)',
    myRole: viewerRole,
    unreadCount: viewerRole === 'author' ? room.authorUnread : room.inquirerUnread,
    lastMessageText: lastMsg ? lastMsg.text : null,
    lastMessageAt: lastMsg ? lastMsg.createdAt : null,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    messages: room.messages.map((msg) => formatChatMessageForViewer(msg, room, viewerRole)),
  };
}

function sanitizeSubscription(sub: StoredPushSubscription) {
  return {
    clientId: sub.clientId,
    categories: sub.categories,
    itemType: sub.itemType,
    enabled: sub.enabled,
    hasPushEndpoint: Boolean(sub.subscription && sub.subscription.endpoint),
    updatedAt: sub.updatedAt,
  };
}

function generateFreshVapidKeys(): VapidKeys {
  return webpush.generateVAPIDKeys();
}

function buildSeedStore(): StoreSchema {
  return {
    items: [],
    keywords: {},
    vapidKeys: generateFreshVapidKeys(),
    subscriptions: [],
    chatRooms: [],
  };
}

function readStore(): StoreSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = buildSeedStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    const hasValidVapid =
      parsed.vapidKeys &&
      typeof parsed.vapidKeys.publicKey === 'string' &&
      parsed.vapidKeys.publicKey.length > 0 &&
      typeof parsed.vapidKeys.privateKey === 'string' &&
      parsed.vapidKeys.privateKey.length > 0;

    const normalized: StoreSchema = {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      keywords: parsed.keywords && typeof parsed.keywords === 'object' ? parsed.keywords : {},
      vapidKeys: hasValidVapid ? (parsed.vapidKeys as VapidKeys) : generateFreshVapidKeys(),
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
      chatRooms: Array.isArray(parsed.chatRooms) ? parsed.chatRooms : [],
    };

    if (!hasValidVapid) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(normalized, null, 2), 'utf-8');
    }
    return normalized;
  } catch {
    const fallback = buildSeedStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function writeStore(store: StoreSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

function isValidPin(pin: unknown): pin is string {
  return typeof pin === 'string' && /^\d{4}$/.test(pin);
}

const VALID_TYPES = new Set(['found', 'lost']);
const VALID_CATEGORIES = new Set(['전자기기', '지갑/카드', '의류/잡화', '도서/문구', '기타']);
const VALID_CAMPUSES = new Set(['자연캠퍼스', '인문캠퍼스']);
const VALID_CONTACTS = new Set(['chat', 'openchat', 'phone', 'kakao']);

const VALID_SUBSCRIPTION_TARGETS = new Set(['all', 'lost', 'found']);

function isValidPushSubscription(sub: unknown): sub is webpush.PushSubscription {
  if (!sub || typeof sub !== 'object') return false;
  const candidate = sub as Partial<webpush.PushSubscription>;
  return (
    typeof candidate.endpoint === 'string' &&
    candidate.endpoint.startsWith('https://') &&
    Boolean(candidate.keys && typeof candidate.keys.p256dh === 'string' && typeof candidate.keys.auth === 'string')
  );
}

function resolveListenPort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    } else if (arg === '--port' && i + 1 < args.length) {
      const parsed = Number(args[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    }
  }
  const envPort = Number(process.env.PORT);
  return Number.isInteger(envPort) && envPort > 0 ? envPort : 3000;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = resolveListenPort();

  interface ChatWsMeta {
    clientId: string;
    verifiedItems: Set<string>;
  }

  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const wsMetaMap = new Map<WebSocket, ChatWsMeta>();

  wss.on('connection', (ws, req) => {
    let initialClientId = '';
    try {
      const parsedUrl = new URL(req.url || '/', `http://localhost:${port}`);
      initialClientId = (parsedUrl.searchParams.get('clientId') || '').trim();
    } catch {
      initialClientId = '';
    }

    const meta: ChatWsMeta = {
      clientId: initialClientId,
      verifiedItems: new Set<string>(),
    };
    wsMetaMap.set(ws, meta);

    ws.send(JSON.stringify({ type: 'ws:connected', ok: true }));

    ws.on('message', (rawData) => {
      try {
        const msg = JSON.parse(String(rawData)) as {
          type?: string;
          clientId?: string;
          itemId?: string;
          pin?: string;
        };
        if (msg.type === 'auth' && typeof msg.clientId === 'string' && msg.clientId.trim()) {
          meta.clientId = msg.clientId.trim();
        } else if (
          msg.type === 'auth:pin' &&
          typeof msg.itemId === 'string' &&
          isValidPin(msg.pin)
        ) {
          const store = readStore();
          const item = store.items.find((entry) => entry.id === msg.itemId);
          if (item && item.pinHash === hashPin(msg.pin)) {
            meta.verifiedItems.add(item.id);
          }
        }
      } catch {
        // Ignore malformed client WS messages
      }
    });

    ws.on('close', () => {
      wsMetaMap.delete(ws);
    });
  });

  function broadcastChatUpdate(room: StoredChatRoom, item: StoredItem, newMessage?: StoredChatMessage) {
    for (const [socket, meta] of wsMetaMap.entries()) {
      if (socket.readyState !== WebSocket.OPEN) continue;

      const isAuthorSocket =
        (Boolean(item.authorClientId) && meta.clientId === item.authorClientId) ||
        meta.verifiedItems.has(item.id);
      const isInquirerSocket = Boolean(meta.clientId) && meta.clientId === room.inquirerClientId;

      if (!isAuthorSocket && !isInquirerSocket) continue;

      const viewerRole: 'author' | 'inquirer' = isAuthorSocket ? 'author' : 'inquirer';
      const formattedRoom = formatChatRoomForViewer(room, item, viewerRole);
      const formattedMessage = newMessage
        ? formatChatMessageForViewer(newMessage, room, viewerRole)
        : null;

      try {
        socket.send(
          JSON.stringify({
            type: newMessage ? 'chat:message' : 'chat:room_updated',
            room: formattedRoom,
            message: formattedMessage,
          })
        );
      } catch {
        // Ignore individual broken socket
      }
    }
  }

  // Ensure store and VAPID keys exist at boot
  const bootStore = readStore();
  webpush.setVapidDetails(
    'mailto:lostfound@mju.ac.kr',
    bootStore.vapidKeys.publicKey,
    bootStore.vapidKeys.privateKey
  );

  // Connected SSE clients for real-time item updates & category notifications
  const sseClients = new Set<express.Response>();

  function broadcastSseEvent(eventName: string, payload: unknown) {
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(frame);
      } catch {
        sseClients.delete(client);
      }
    }
  }

  async function dispatchWebPushForNewItem(item: StoredItem) {
    const store = readStore();
    webpush.setVapidDetails(
      'mailto:lostfound@mju.ac.kr',
      store.vapidKeys.publicKey,
      store.vapidKeys.privateKey
    );

    const targets = store.subscriptions.filter(
      (sub) =>
        sub.enabled &&
        sub.subscription &&
        sub.categories.includes(item.category) &&
        (sub.itemType === 'all' || sub.itemType === item.type)
    );
    if (targets.length === 0) return;

    const typeLabel = item.type === 'found' ? '습득물' : '분실물';
    const shortBuilding = item.building.split(' (')[0];
    const payload = JSON.stringify({
      title: `[${typeLabel} · ${item.category}] ${item.title}`,
      body: `${item.campus} ${shortBuilding} · ${item.detailLocation}`,
      tag: `mju-item-${item.id}`,
      itemId: item.id,
      category: item.category,
      type: item.type,
      url: `/?item=${encodeURIComponent(item.id)}`,
    });

    const expiredEndpoints = new Set<string>();
    await Promise.all(
      targets.map(async (sub) => {
        if (!sub.subscription) return;
        try {
          await webpush.sendNotification(sub.subscription, payload);
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            expiredEndpoints.add(sub.subscription.endpoint);
          }
        }
      })
    );

    if (expiredEndpoints.size > 0) {
      const latest = readStore();
      latest.subscriptions = latest.subscriptions.map((sub) =>
        sub.subscription && expiredEndpoints.has(sub.subscription.endpoint)
          ? { ...sub, subscription: null }
          : sub
      );
      writeStore(latest);
    }
  }

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  app.get('/api/push/vapid-public-key', (_req, res) => {
    const store = readStore();
    res.json({ publicKey: store.vapidKeys.publicKey });
  });

  app.get('/api/push/subscription', (req, res) => {
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId.trim() : '';
    if (!clientId) {
      res.status(400).json({ error: 'clientId가 필요합니다.' });
      return;
    }
    const store = readStore();
    const found = store.subscriptions.find((s) => s.clientId === clientId);
    res.json({ subscription: found ? sanitizeSubscription(found) : null });
  });

  app.post('/api/push/subscribe', (req, res) => {
    const body = req.body ?? {};
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    if (!clientId || clientId.length > 120) {
      res.status(400).json({ error: '유효한 클라이언트 식별자가 필요합니다.' });
      return;
    }

    const rawCategories: unknown[] = Array.isArray(body.categories) ? body.categories : [];
    const filteredCategories = rawCategories.filter(
      (cat): cat is CategoryUnion => typeof cat === 'string' && VALID_CATEGORIES.has(cat)
    );
    const categories: CategoryUnion[] = Array.from(new Set<CategoryUnion>(filteredCategories));
    const itemType: SubscriptionTargetType = VALID_SUBSCRIPTION_TARGETS.has(body.itemType)
      ? body.itemType
      : 'all';
    const enabled = Boolean(body.enabled) && categories.length > 0;

    const store = readStore();
    const existingIndex = store.subscriptions.findIndex((s) => s.clientId === clientId);
    const existing = existingIndex >= 0 ? store.subscriptions[existingIndex] : null;

    let nextPushSub: webpush.PushSubscription | null = existing?.subscription ?? null;
    if (body.subscription === null) {
      nextPushSub = null;
    } else if (body.subscription !== undefined) {
      if (!isValidPushSubscription(body.subscription)) {
        res.status(400).json({ error: '유효하지 않은 브라우저 푸시 구독 정보입니다.' });
        return;
      }
      nextPushSub = body.subscription;
    }

    const updated: StoredPushSubscription = {
      clientId,
      categories,
      itemType,
      enabled,
      subscription: nextPushSub,
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      store.subscriptions[existingIndex] = updated;
    } else {
      store.subscriptions.push(updated);
    }
    writeStore(store);

    res.json({ subscription: sanitizeSubscription(updated) });
  });

  app.delete('/api/push/subscription', (req, res) => {
    const clientId = typeof req.body?.clientId === 'string' ? req.body.clientId.trim() : '';
    if (!clientId) {
      res.status(400).json({ error: 'clientId가 필요합니다.' });
      return;
    }
    const store = readStore();
    store.subscriptions = store.subscriptions.filter((s) => s.clientId !== clientId);
    writeStore(store);
    res.json({ deleted: true });
  });

  app.post('/api/push/test', async (req, res) => {
    const clientId = typeof req.body?.clientId === 'string' ? req.body.clientId.trim() : '';
    const category =
      typeof req.body?.category === 'string' && VALID_CATEGORIES.has(req.body.category)
        ? req.body.category
        : '전자기기';

    if (!clientId) {
      res.status(400).json({ error: 'clientId가 필요합니다.' });
      return;
    }

    const store = readStore();
    const sub = store.subscriptions.find((s) => s.clientId === clientId);
    if (!sub || !sub.subscription) {
      res.json({ pushed: false, message: '브라우저 Web Push 엔드포인트가 등록되지 않았습니다.' });
      return;
    }

    webpush.setVapidDetails(
      'mailto:lostfound@mju.ac.kr',
      store.vapidKeys.publicKey,
      store.vapidKeys.privateKey
    );

    try {
      await webpush.sendNotification(
        sub.subscription,
        JSON.stringify({
          title: `[테스트 알림 · ${category}] 명지대 분실물`,
          body: `선택하신 '${category}' 카테고리 푸시 알림이 정상 작동합니다.`,
          tag: 'mju-test-notification',
          url: '/',
        })
      );
      res.json({ pushed: true, message: '테스트 Web Push를 발송했습니다.' });
    } catch (err: unknown) {
      const statusCode =
        typeof err === 'object' && err !== null && 'statusCode' in err
          ? Number((err as { statusCode?: number }).statusCode)
          : 0;
      if (statusCode === 404 || statusCode === 410) {
        sub.subscription = null;
        writeStore(store);
      }
      res.json({ pushed: false, message: '브라우저 푸시 엔드포인트 전송에 실패했습니다.' });
    }
  });

  app.get('/api/items', (_req, res) => {
    const store = readStore();
    const sorted = [...store.items].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({ items: sorted.map(sanitizeItem) });
  });

  app.post('/api/items', (req, res) => {
    const body = req.body ?? {};
    const type = body.type;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const category = body.category;
    const campus = body.campus;
    const building = typeof body.building === 'string' ? body.building.trim() : '';
    const detailLocation = typeof body.detailLocation === 'string' ? body.detailLocation.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const contactType = body.contactType;
    const rawContactValue = typeof body.contactValue === 'string' ? body.contactValue.trim() : '';
    const contactValue =
      contactType === 'chat' ? rawContactValue || '앱 내 익명 1:1 채팅' : rawContactValue;
    const authorClientId =
      typeof body.authorClientId === 'string' && body.authorClientId.trim()
        ? body.authorClientId.trim().slice(0, 120)
        : undefined;
    const pin = body.pin;
    const imageUrl = typeof body.imageUrl === 'string' && body.imageUrl.trim() ? body.imageUrl.trim() : null;

    if (!VALID_TYPES.has(type)) {
      res.status(400).json({ error: '물품 구분(분실/습득)을 선택해 주세요.' });
      return;
    }
    if (title.length < 2 || title.length > 80) {
      res.status(400).json({ error: '물품명은 2자 이상 80자 이하로 입력해 주세요.' });
      return;
    }
    if (!VALID_CATEGORIES.has(category)) {
      res.status(400).json({ error: '카테고리를 선택해 주세요.' });
      return;
    }
    if (!VALID_CAMPUSES.has(campus) || !building) {
      res.status(400).json({ error: '캠퍼스와 건물 위치를 선택해 주세요.' });
      return;
    }
    if (!detailLocation) {
      res.status(400).json({ error: '상세 위치를 입력해 주세요.' });
      return;
    }
    if (!description) {
      res.status(400).json({ error: '상세 설명을 입력해 주세요.' });
      return;
    }
    if (!VALID_CONTACTS.has(contactType) || !contactValue) {
      res.status(400).json({ error: '연락 수단과 연락처를 입력해 주세요.' });
      return;
    }
    if (!isValidPin(pin)) {
      res.status(400).json({ error: '비밀번호는 숫자 4자리로 입력해 주세요.' });
      return;
    }
    if (imageUrl && imageUrl.length > 3_000_000) {
      res.status(400).json({ error: '이미지 용량이 너무 큽니다. 더 작은 사진을 선택해 주세요.' });
      return;
    }

    const store = readStore();
    const newItem: StoredItem = {
      id: `mju-${crypto.randomUUID().slice(0, 8)}`,
      type,
      status: 'active',
      title,
      category,
      campus,
      building,
      detailLocation,
      description,
      contactType,
      contactValue,
      imageUrl,
      pinHash: hashPin(pin),
      authorClientId,
      viewCount: 0,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };

    store.items.unshift(newItem);
    writeStore(store);

    const publicItem = sanitizeItem(newItem);
    broadcastSseEvent('item:created', { item: publicItem });
    dispatchWebPushForNewItem(newItem).catch(() => undefined);

    res.status(201).json({ item: publicItem });
  });

  app.post('/api/items/:id/view', (req, res) => {
    const { id } = req.params;
    const store = readStore();
    const index = store.items.findIndex((entry) => entry.id === id);
    if (index === -1) {
      res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
      return;
    }

    const target = store.items[index];
    const currentCount =
      typeof target.viewCount === 'number' && Number.isFinite(target.viewCount) ? target.viewCount : 0;
    target.viewCount = currentCount + 1;
    store.items[index] = target;
    writeStore(store);

    const publicItem = sanitizeItem(target);
    broadcastSseEvent('item:viewed', { item: publicItem });
    res.json({ item: publicItem });
  });

  app.post('/api/items/:id/verify-pin', (req, res) => {
    const { id } = req.params;
    const { pin } = req.body ?? {};
    if (!isValidPin(pin)) {
      res.status(400).json({ error: '비밀번호 4자리 숫자를 입력해 주세요.' });
      return;
    }

    const store = readStore();
    const item = store.items.find((entry) => entry.id === id);
    if (!item) {
      res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
      return;
    }

    if (item.pinHash !== hashPin(pin)) {
      res.status(403).json({ error: '비밀번호가 일치하지 않습니다.' });
      return;
    }

    res.json({ verified: true });
  });

  app.post('/api/items/:id/resolve', (req, res) => {
    const { id } = req.params;
    const { pin, action } = req.body ?? {};
    if (!isValidPin(pin)) {
      res.status(400).json({ error: '비밀번호 4자리 숫자를 입력해 주세요.' });
      return;
    }

    const store = readStore();
    const index = store.items.findIndex((entry) => entry.id === id);
    if (index === -1) {
      res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
      return;
    }

    const target = store.items[index];
    if (target.pinHash !== hashPin(pin)) {
      res.status(403).json({ error: '비밀번호가 일치하지 않습니다.' });
      return;
    }

    const reopen = action === 'reopen';
    target.status = reopen ? 'active' : 'resolved';
    target.resolvedAt = reopen ? null : new Date().toISOString();
    store.items[index] = target;
    writeStore(store);

    const publicItem = sanitizeItem(target);
    broadcastSseEvent('item:resolved', { item: publicItem });
    res.json({ item: publicItem });
  });

  app.patch('/api/items/:id', (req, res) => {
    const { id } = req.params;
    const body = req.body ?? {};
    const pin = body.pin;

    if (!isValidPin(pin)) {
      res.status(400).json({ error: '비밀번호 4자리 숫자를 입력해 주세요.' });
      return;
    }

    const store = readStore();
    const index = store.items.findIndex((entry) => entry.id === id);
    if (index === -1) {
      res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
      return;
    }

    const target = store.items[index];
    if (target.pinHash !== hashPin(pin)) {
      res.status(403).json({ error: '비밀번호가 일치하지 않습니다.' });
      return;
    }

    const title = typeof body.title === 'string' ? body.title.trim() : target.title;
    const category = VALID_CATEGORIES.has(body.category) ? body.category : target.category;
    const campus = VALID_CAMPUSES.has(body.campus) ? body.campus : target.campus;
    const building = typeof body.building === 'string' && body.building.trim() ? body.building.trim() : target.building;
    const detailLocation =
      typeof body.detailLocation === 'string' && body.detailLocation.trim()
        ? body.detailLocation.trim()
        : target.detailLocation;
    const description =
      typeof body.description === 'string' && body.description.trim() ? body.description.trim() : target.description;
    const contactType = VALID_CONTACTS.has(body.contactType) ? body.contactType : target.contactType;
    const contactValue =
      typeof body.contactValue === 'string' && body.contactValue.trim()
        ? body.contactValue.trim()
        : target.contactValue;
    const imageUrl =
      body.imageUrl === null
        ? null
        : typeof body.imageUrl === 'string' && body.imageUrl.trim()
          ? body.imageUrl.trim()
          : target.imageUrl;

    store.items[index] = {
      ...target,
      title,
      category,
      campus,
      building,
      detailLocation,
      description,
      contactType,
      contactValue,
      imageUrl,
    };

    writeStore(store);
    const publicItem = sanitizeItem(store.items[index]);
    broadcastSseEvent('item:updated', { item: publicItem });
    res.json({ item: publicItem });
  });

  app.delete('/api/items/:id', (req, res) => {
    const { id } = req.params;
    const { pin } = req.body ?? {};
    if (!isValidPin(pin)) {
      res.status(400).json({ error: '비밀번호 4자리 숫자를 입력해 주세요.' });
      return;
    }

    const store = readStore();
    const index = store.items.findIndex((entry) => entry.id === id);
    if (index === -1) {
      res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
      return;
    }

    if (store.items[index].pinHash !== hashPin(pin)) {
      res.status(403).json({ error: '비밀번호가 일치하지 않습니다.' });
      return;
    }

    store.items.splice(index, 1);
    store.chatRooms = store.chatRooms.filter((room) => room.itemId !== id);
    writeStore(store);
    broadcastSseEvent('item:deleted', { id });
    res.json({ deleted: true, id });
  });

  // Anonymous 1:1 Chat Endpoints
  app.get('/api/chats/my', (req, res) => {
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId.trim() : '';
    if (!clientId) {
      res.status(400).json({ error: '익명 식별자가 필요합니다.' });
      return;
    }

    const store = readStore();
    const itemsById = new Map(store.items.map((item) => [item.id, item]));
    const myRooms = [];

    for (const room of store.chatRooms) {
      const item = itemsById.get(room.itemId);
      if (!item) continue;

      const isAuthor = Boolean(item.authorClientId) && item.authorClientId === clientId;
      const isInquirer = room.inquirerClientId === clientId;

      if (isAuthor) {
        myRooms.push(formatChatRoomForViewer(room, item, 'author'));
      } else if (isInquirer) {
        myRooms.push(formatChatRoomForViewer(room, item, 'inquirer'));
      }
    }

    myRooms.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    const unreadTotal = myRooms.reduce((sum, r) => sum + r.unreadCount, 0);
    res.json({ rooms: myRooms, unreadTotal });
  });

  app.post('/api/items/:id/chats/join', (req, res) => {
    const { id } = req.params;
    const body = req.body ?? {};
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    const pin = body.pin;

    if (!clientId || clientId.length > 120) {
      res.status(400).json({ error: '유효한 익명 식별자가 필요합니다.' });
      return;
    }

    const store = readStore();
    const item = store.items.find((entry) => entry.id === id);
    if (!item) {
      res.status(404).json({ error: '게시글을 찾을 수 없습니다.' });
      return;
    }

    if (pin !== undefined && pin !== '') {
      if (!isValidPin(pin) || item.pinHash !== hashPin(pin)) {
        res.status(403).json({ error: '작성자 비밀번호가 일치하지 않습니다.' });
        return;
      }
    }

    const isAuthorByPin = isValidPin(pin) && item.pinHash === hashPin(pin);
    const isAuthorByClient = Boolean(item.authorClientId) && item.authorClientId === clientId;
    const isAuthor = isAuthorByPin || isAuthorByClient;

    if (isAuthor) {
      const roomsForItem = store.chatRooms
        .filter((room) => room.itemId === id)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .map((room) => formatChatRoomForViewer(room, item, 'author'));
      res.json({ isAuthor: true, rooms: roomsForItem });
      return;
    }

    let room = store.chatRooms.find(
      (entry) => entry.itemId === id && entry.inquirerClientId === clientId
    );

    if (!room) {
      const existingForItem = store.chatRooms.filter((entry) => entry.itemId === id);
      const nextNum =
        existingForItem.reduce((max, entry) => Math.max(max, entry.inquirerNumber), 0) + 1;
      const now = new Date().toISOString();
      room = {
        id: `chat-${crypto.randomUUID().slice(0, 10)}`,
        itemId: id,
        inquirerClientId: clientId,
        inquirerNumber: nextNum,
        authorUnread: 0,
        inquirerUnread: 0,
        createdAt: now,
        updatedAt: now,
        messages: [],
      };
      store.chatRooms.push(room);
      writeStore(store);
    }

    res.json({
      isAuthor: false,
      room: formatChatRoomForViewer(room, item, 'inquirer'),
    });
  });

  app.get('/api/chats/:roomId', (req, res) => {
    const { roomId } = req.params;
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId.trim() : '';
    const pin = typeof req.header('x-author-pin') === 'string' ? req.header('x-author-pin') : undefined;

    if (!clientId) {
      res.status(400).json({ error: '익명 식별자가 필요합니다.' });
      return;
    }

    const store = readStore();
    const room = store.chatRooms.find((entry) => entry.id === roomId);
    if (!room) {
      res.status(404).json({ error: '채팅방을 찾을 수 없습니다.' });
      return;
    }
    const item = store.items.find((entry) => entry.id === room.itemId);
    if (!item) {
      res.status(404).json({ error: '관련 게시글을 찾을 수 없습니다.' });
      return;
    }

    const isAuthor =
      (Boolean(item.authorClientId) && item.authorClientId === clientId) ||
      (isValidPin(pin) && item.pinHash === hashPin(pin));
    const isInquirer = room.inquirerClientId === clientId;

    if (!isAuthor && !isInquirer) {
      res.status(403).json({ error: '이 익명 채팅방에 접근할 권한이 없습니다.' });
      return;
    }

    res.json({ room: formatChatRoomForViewer(room, item, isAuthor ? 'author' : 'inquirer') });
  });

  app.post('/api/chats/:roomId/messages', (req, res) => {
    const { roomId } = req.params;
    const body = req.body ?? {};
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const pin = body.pin;

    if (!clientId) {
      res.status(400).json({ error: '익명 식별자가 필요합니다.' });
      return;
    }
    if (!text || text.length > 1000) {
      res.status(400).json({ error: '메시지는 1자 이상 1,000자 이하로 입력해 주세요.' });
      return;
    }

    const store = readStore();
    const roomIndex = store.chatRooms.findIndex((entry) => entry.id === roomId);
    if (roomIndex === -1) {
      res.status(404).json({ error: '채팅방을 찾을 수 없습니다.' });
      return;
    }
    const room = store.chatRooms[roomIndex];
    const item = store.items.find((entry) => entry.id === room.itemId);
    if (!item) {
      res.status(404).json({ error: '관련 게시글을 찾을 수 없습니다.' });
      return;
    }

    const isAuthor =
      (Boolean(item.authorClientId) && item.authorClientId === clientId) ||
      (isValidPin(pin) && item.pinHash === hashPin(pin));
    const isInquirer = room.inquirerClientId === clientId;

    if (!isAuthor && !isInquirer) {
      res.status(403).json({ error: '이 채팅방에 메시지를 보낼 권한이 없습니다.' });
      return;
    }

    const senderRole: 'author' | 'inquirer' = isAuthor ? 'author' : 'inquirer';
    const now = new Date().toISOString();
    const newMessage: StoredChatMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 10)}`,
      senderRole,
      text,
      createdAt: now,
    };

    room.messages.push(newMessage);
    room.updatedAt = now;
    if (senderRole === 'author') {
      room.inquirerUnread += 1;
      room.authorUnread = 0;
    } else {
      room.authorUnread += 1;
      room.inquirerUnread = 0;
    }

    store.chatRooms[roomIndex] = room;
    writeStore(store);

    broadcastChatUpdate(room, item, newMessage);

    res.status(201).json({
      message: formatChatMessageForViewer(newMessage, room, senderRole),
      room: formatChatRoomForViewer(room, item, senderRole),
    });
  });

  app.post('/api/chats/:roomId/read', (req, res) => {
    const { roomId } = req.params;
    const body = req.body ?? {};
    const clientId = typeof body.clientId === 'string' ? body.clientId.trim() : '';
    const pin = body.pin;

    if (!clientId) {
      res.status(400).json({ error: '익명 식별자가 필요합니다.' });
      return;
    }

    const store = readStore();
    const roomIndex = store.chatRooms.findIndex((entry) => entry.id === roomId);
    if (roomIndex === -1) {
      res.status(404).json({ error: '채팅방을 찾을 수 없습니다.' });
      return;
    }

    const room = store.chatRooms[roomIndex];
    const item = store.items.find((entry) => entry.id === room.itemId);
    if (!item) {
      res.status(404).json({ error: '관련 게시글을 찾을 수 없습니다.' });
      return;
    }

    const isAuthor =
      (Boolean(item.authorClientId) && item.authorClientId === clientId) ||
      (isValidPin(pin) && item.pinHash === hashPin(pin));
    const isInquirer = room.inquirerClientId === clientId;

    if (!isAuthor && !isInquirer) {
      res.status(403).json({ error: '접근 권한이 없습니다.' });
      return;
    }

    const viewerRole: 'author' | 'inquirer' = isAuthor ? 'author' : 'inquirer';
    if (viewerRole === 'author') {
      room.authorUnread = 0;
    } else {
      room.inquirerUnread = 0;
    }
    store.chatRooms[roomIndex] = room;
    writeStore(store);

    res.json({ room: formatChatRoomForViewer(room, item, viewerRole) });
  });

  app.get('/api/keywords', (_req, res) => {
    const store = readStore();
    const sorted = Object.entries(store.keywords)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([keyword, count]) => ({ keyword, count }));
    res.json({ keywords: sorted });
  });

  app.post('/api/keywords', (req, res) => {
    const raw = typeof req.body?.keyword === 'string' ? req.body.keyword.trim() : '';
    if (raw.length < 2 || raw.length > 24) {
      res.status(400).json({ error: '검색어는 2~24자여야 합니다.' });
      return;
    }

    const store = readStore();
    store.keywords[raw] = (store.keywords[raw] ?? 0) + 1;
    writeStore(store);

    const sorted = Object.entries(store.keywords)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([keyword, count]) => ({ keyword, count }));

    res.json({ keywords: sorted });
  });

  let viteReady: Promise<void> | null = null;

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    type ViteDevServer = Awaited<ReturnType<(typeof import('vite'))['createServer']>>;
    let viteInstance: ViteDevServer | null = null;

    app.use(async (req, res, next) => {
      try {
        if (!viteInstance && viteReady) {
          await viteReady;
        }
        if (viteInstance) {
          viteInstance.middlewares(req, res, next);
        } else {
          next();
        }
      } catch (err) {
        next(err);
      }
    });

    const disableHmr = process.env.DISABLE_HMR === 'true';
    viteReady = import('vite')
      .then(({ createServer: createViteServer }) =>
        createViteServer({
          server: {
            middlewareMode: true,
            hmr: !disableHmr,
            ws: disableHmr ? false : { server: httpServer, path: '/vite-hmr' },
          },
          appType: 'spa',
        })
      )
      .then((vite) => {
        viteInstance = vite;
      });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Myongji Lost & Found server running on http://0.0.0.0:${port}`);
  });

  if (viteReady) {
    viteReady.catch((err) => {
      console.error('Failed to initialize Vite middleware:', err);
    });
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
