import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  MessageCircle,
  Send,
  ShieldCheck,
  Lock,
  ArrowLeft,
  ChevronRight,
  UserCheck,
  AlertCircle,
} from 'lucide-react';
import type { AnonymousChatRoom, LostFoundItem } from '../types';
import { formatRelativeTime } from '../utils/format';

interface AnonymousChatModalProps {
  isOpen: boolean;
  targetItem: LostFoundItem | null;
  myRooms: AnonymousChatRoom[];
  wsConnected: boolean;
  onClose: () => void;
  onSetActiveRoomId: (roomId: string | null) => void;
  onJoinItemChat: (
    itemId: string,
    pin?: string
  ) => Promise<
    | { isAuthor: true; rooms: AnonymousChatRoom[] }
    | { isAuthor: false; room: AnonymousChatRoom }
  >;
  onSendMessage: (roomId: string, itemId: string, text: string) => Promise<AnonymousChatRoom>;
  onMarkRoomRead: (roomId: string, itemId: string) => Promise<void>;
  onRefreshRooms: () => Promise<void>;
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AnonymousChatModal: React.FC<AnonymousChatModalProps> = ({
  isOpen,
  targetItem,
  myRooms,
  wsConnected,
  onClose,
  onSetActiveRoomId,
  onJoinItemChat,
  onSendMessage,
  onMarkRoomRead,
  onRefreshRooms,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthorMode, setIsAuthorMode] = useState(false);
  const [itemRooms, setItemRooms] = useState<AnonymousChatRoom[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);

  const [showPinForm, setShowPinForm] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifyingPin, setVerifyingPin] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  // Sync active room from live myRooms whenever new WebSocket messages arrive
  const activeRoom: AnonymousChatRoom | null =
    (selectedRoomId ? myRooms.find((r) => r.id === selectedRoomId) : null) ??
    (selectedRoomId ? itemRooms.find((r) => r.id === selectedRoomId) : null) ??
    null;

  const syncedItemRooms: AnonymousChatRoom[] = targetItem
    ? isAuthorMode
      ? myRooms
          .filter((r) => r.itemId === targetItem.id && r.myRole === 'author')
          .sort(
            (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          )
      : itemRooms
    : [];

  useEffect(() => {
    onSetActiveRoomId(isOpen ? selectedRoomId : null);
    return () => {
      onSetActiveRoomId(null);
    };
  }, [isOpen, selectedRoomId, onSetActiveRoomId]);

  useEffect(() => {
    if (!isOpen) {
      setSelectedRoomId(null);
      setItemRooms([]);
      setIsAuthorMode(false);
      setError(null);
      setShowPinForm(false);
      setPinInput('');
      setPinError(null);
      setDraftText('');
      return;
    }

    if (!targetItem) {
      onRefreshRooms();
      return;
    }

    let cancelled = false;
    const initChat = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await onJoinItemChat(targetItem.id);
        if (cancelled) return;
        if (result.isAuthor) {
          setIsAuthorMode(true);
          setItemRooms(result.rooms);
          if (result.rooms.length > 0) {
            const firstId = result.rooms[0].id;
            setSelectedRoomId(firstId);
            onMarkRoomRead(firstId, targetItem.id);
          } else {
            setSelectedRoomId(null);
          }
        } else {
          setIsAuthorMode(false);
          setItemRooms([result.room]);
          setSelectedRoomId(result.room.id);
          onMarkRoomRead(result.room.id, targetItem.id);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '익명 채팅을 시작하지 못했습니다.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    initChat();
    return () => {
      cancelled = true;
    };
  }, [isOpen, targetItem?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen || !selectedRoomId || !activeRoom) return;
    if (activeRoom.unreadCount > 0) {
      onMarkRoomRead(activeRoom.id, activeRoom.itemId);
    }
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [isOpen, selectedRoomId, activeRoom?.messages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSend = async (textToSend?: string) => {
    const content = (textToSend ?? draftText).trim();
    if (!content || !activeRoom || sending) return;

    setSending(true);
    setError(null);
    if (!textToSend) setDraftText('');

    try {
      const updated = await onSendMessage(activeRoom.id, activeRoom.itemId, content);
      setItemRooms((prev) => {
        const exists = prev.some((r) => r.id === updated.id);
        return exists ? prev.map((r) => (r.id === updated.id ? updated : r)) : [updated, ...prev];
      });
    } catch (err) {
      if (!textToSend) setDraftText(content);
      setError(err instanceof Error ? err.message : '메시지 전송에 실패했습니다.');
    } finally {
      setSending(false);
    }
  };

  const handleUnlockAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetItem) return;
    setPinError(null);

    if (!/^\d{4}$/.test(pinInput)) {
      setPinError('숫자 4자리 비밀번호를 입력해 주세요.');
      return;
    }

    setVerifyingPin(true);
    try {
      const result = await onJoinItemChat(targetItem.id, pinInput);
      if (result.isAuthor) {
        setIsAuthorMode(true);
        setItemRooms(result.rooms);
        setShowPinForm(false);
        setPinInput('');
        if (result.rooms.length > 0) {
          setSelectedRoomId(result.rooms[0].id);
          onMarkRoomRead(result.rooms[0].id, targetItem.id);
        } else {
          setSelectedRoomId(null);
        }
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : '비밀번호가 일치하지 않습니다.');
    } finally {
      setVerifyingPin(false);
    }
  };

  const quickReplies =
    activeRoom?.myRole === 'author'
      ? [
          '물건 특징(색상·스티커·소지품)을 말씀해 주실래요?',
          '현재 건물 경비실에 맡겨두었습니다.',
          '오늘 캠퍼스에서 직접 전달해 드릴 수 있어요.',
        ]
      : [
          '안녕하세요! 잃어버린 물건 주인입니다.',
          '물건 특징 말씀드릴게요 확인 부탁드려요!',
          '지금 캠퍼스 어디서 받을 수 있을까요?',
        ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#001b3f]/50 dark:bg-black/75 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="anonymous-chat-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg h-[88dvh] sm:h-[620px] max-h-[92dvh] flex flex-col bg-white dark:bg-[#131b2e] rounded-t-3xl sm:rounded-2xl border border-[#e2e8f0] dark:border-[#334155] shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mt-3 shrink-0" />

        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e2e8f0] dark:border-[#334155] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {!targetItem && activeRoom && (
              <button
                type="button"
                onClick={() => setSelectedRoomId(null)}
                aria-label="채팅 목록으로 돌아가기"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#0f172a] dark:text-[#f8fafc] hover:bg-[#f1f4f9] dark:hover:bg-[#1e293b] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-9 h-9 rounded-xl bg-[#e8f0fe] dark:bg-[#1e293b] text-[#003876] dark:text-[#60a5fa] flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2
                  id="anonymous-chat-title"
                  className="text-base font-bold text-[#0f172a] dark:text-[#f8fafc] truncate"
                >
                  {activeRoom
                    ? `${activeRoom.peerLabel}와 익명 채팅`
                    : targetItem
                      ? '익명 1:1 채팅'
                      : '내 익명 채팅함'}
                </h2>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                    wsConnected
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {wsConnected ? '실시간' : '연결중'}
                </span>
              </div>
              <p className="text-[11px] text-[#64748b] dark:text-[#94a3b8] truncate">
                {targetItem
                  ? `${targetItem.title} · ${targetItem.building.split(' (')[0]}`
                  : activeRoom
                    ? `${activeRoom.itemTitle} · ${activeRoom.itemBuilding.split(' (')[0]}`
                    : '모든 대화 참여자는 익명으로 보호됩니다'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="익명 채팅 닫기"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#64748b] dark:text-[#94a3b8] hover:bg-[#f1f4f9] dark:hover:bg-[#1e293b] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Privacy Banner */}
        <div className="px-4 sm:px-5 py-2 bg-[#f8f9ff] dark:bg-[#0b111e] border-b border-[#e2e8f0] dark:border-[#334155]/70 flex items-center justify-between gap-2 text-[11px] text-[#475569] dark:text-[#94a3b8] shrink-0">
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <ShieldCheck className="w-3.5 h-3.5 text-[#003876] dark:text-[#60a5fa] shrink-0" aria-hidden="true" />
            <span className="truncate">
              이름·학번·연락처 없이 100% 익명 1:1 대화가 진행됩니다
            </span>
          </span>

          {targetItem && !isAuthorMode && (
            <button
              type="button"
              onClick={() => {
                setShowPinForm((prev) => !prev);
                setPinError(null);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#003876] dark:text-[#60a5fa] hover:underline whitespace-nowrap shrink-0"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>작성자 인증</span>
            </button>
          )}
        </div>

        {/* Author PIN Unlock Form (for replying from another browser/device) */}
        {targetItem && showPinForm && !isAuthorMode && (
          <form
            onSubmit={handleUnlockAuthor}
            className="px-4 sm:px-5 py-3 bg-[#e8f0fe]/60 dark:bg-[#1e293b]/70 border-b border-[#2563eb]/20 space-y-2 shrink-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc]">
                글 작성자 4자리 비밀번호로 수신된 문의 확인
              </span>
              <button
                type="button"
                onClick={() => setShowPinForm(false)}
                className="text-xs text-[#64748b] hover:text-[#0f172a] dark:hover:text-white"
              >
                닫기
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="등록 시 설정한 숫자 4자리"
                className="flex-1 h-10 px-3 rounded-lg bg-white dark:bg-[#0b111e] border border-[#cbd5e1] dark:border-[#334155] text-xs text-[#0f172a] dark:text-[#f8fafc] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
              />
              <button
                type="submit"
                disabled={verifyingPin}
                className="h-10 px-4 rounded-lg bg-[#003876] dark:bg-[#2563eb] text-white text-xs font-bold whitespace-nowrap disabled:opacity-50"
              >
                {verifyingPin ? '확인 중...' : '확인'}
              </button>
            </div>
            {pinError && (
              <p role="alert" className="text-xs font-semibold text-[#dc2626] dark:text-[#f87171]">
                {pinError}
              </p>
            )}
          </form>
        )}

        {/* Author Thread Switcher (when author has inquiries on this item) */}
        {targetItem && isAuthorMode && syncedItemRooms.length > 0 && (
          <div className="px-4 sm:px-5 py-2.5 bg-white dark:bg-[#131b2e] border-b border-[#e2e8f0] dark:border-[#334155]/70 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#64748b] dark:text-[#94a3b8] whitespace-nowrap shrink-0">
              <UserCheck className="w-3.5 h-3.5 text-[#003876] dark:text-[#60a5fa]" aria-hidden="true" />
              문의 목록:
            </span>
            {syncedItemRooms.map((room) => {
              const selected = selectedRoomId === room.id;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => {
                    setSelectedRoomId(room.id);
                    onMarkRoomRead(room.id, room.itemId);
                  }}
                  className={`inline-flex items-center gap-1.5 min-h-[32px] px-3 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border transition-all ${
                    selected
                      ? 'bg-[#003876] dark:bg-[#2563eb] text-white border-transparent'
                      : 'bg-[#f8f9ff] dark:bg-[#0b111e] text-[#0f172a] dark:text-[#e2e8f0] border-[#e2e8f0] dark:border-[#334155]'
                  }`}
                >
                  <span>{room.peerLabel}</span>
                  {room.unreadCount > 0 && !selected && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#ef4444] text-white text-[10px] font-extrabold tabular-nums">
                      {room.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-sm text-[#64748b] dark:text-[#94a3b8]">
            익명 채팅방을 준비하고 있습니다...
          </div>
        ) : !targetItem && !activeRoom ? (
          /* Global Inbox View */
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
            {myRooms.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#f1f4f9] dark:bg-[#1e293b] text-[#003876] dark:text-[#60a5fa] flex items-center justify-center">
                  <MessageCircle className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc]">
                    진행 중인 익명 채팅이 없습니다
                  </p>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
                    분실물 또는 습득물 게시글에서 &lsquo;익명 채팅으로 연락하기&rsquo;를 누르면 이곳에서 실시간 대화를 이어갈 수 있습니다.
                  </p>
                </div>
              </div>
            ) : (
              myRooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => {
                    setSelectedRoomId(room.id);
                    onMarkRoomRead(room.id, room.itemId);
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#f8f9ff] dark:bg-[#0b111e] border border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb] transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748b] dark:text-[#94a3b8]">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          room.myRole === 'author'
                            ? 'bg-blue-100 text-[#003876] dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-slate-200 text-[#0f172a] dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {room.myRole === 'author' ? '내 게시글 문의' : '내가 보낸 문의'}
                      </span>
                      <span className="font-bold text-[#0f172a] dark:text-[#f8fafc]">
                        {room.peerLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatRelativeTime(room.lastMessageAt || room.updatedAt)}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc] truncate">
                      {room.itemTitle}
                    </p>
                    <p className="text-xs text-[#64748b] dark:text-[#94a3b8] truncate">
                      {room.lastMessageText || '대화를 시작해 보세요.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {room.unreadCount > 0 && (
                      <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#ef4444] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                        {room.unreadCount}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-[#64748b]" aria-hidden="true" />
                  </div>
                </button>
              ))
            )}
          </div>
        ) : targetItem && isAuthorMode && syncedItemRooms.length === 0 ? (
          /* Author opened their item chat, no inquiries yet */
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-10 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#f1f4f9] dark:bg-[#1e293b] text-[#003876] dark:text-[#60a5fa] flex items-center justify-center">
              <MessageCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-xs">
              <p className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc]">
                아직 도착한 익명 문의가 없어요
              </p>
              <p className="text-xs text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
                물건을 잃어버린 학우가 채팅을 보내면 &lsquo;익명 1&rsquo;, &lsquo;익명 2&rsquo; 형태로 이곳에 실시간 표시됩니다.
              </p>
            </div>
          </div>
        ) : activeRoom ? (
          <>
            {/* Message Thread */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3 bg-[#f8f9ff] dark:bg-[#0b111e]/70">
              {activeRoom.messages.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-xs font-medium text-[#64748b] dark:text-[#94a3b8] leading-relaxed">
                    {activeRoom.peerLabel}님과의 익명 1:1 대화방이 열렸습니다.
                    <br />
                    개인정보 없이 물건 확인과 전달 장소를 편하게 상의해 보세요.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    {quickReplies.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleSend(preset)}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#131b2e] border border-[#e2e8f0] dark:border-[#334155] hover:border-[#2563eb] text-xs font-semibold text-[#003876] dark:text-[#60a5fa] transition-colors"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeRoom.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.isMine ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[10px] font-semibold text-[#64748b] dark:text-[#94a3b8] mb-1 px-1">
                      {msg.isMine ? '나 (익명)' : msg.senderLabel}
                    </span>
                    <div
                      className={`flex items-end gap-1.5 max-w-[82%] ${
                        msg.isMine ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                          msg.isMine
                            ? 'bg-[#003876] dark:bg-[#2563eb] text-white rounded-br-md'
                            : 'bg-white dark:bg-[#131b2e] text-[#0f172a] dark:text-[#f8fafc] border border-[#e2e8f0] dark:border-[#334155] rounded-bl-md shadow-2xs'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="text-[10px] text-[#94a3b8] tabular-nums shrink-0 pb-0.5">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                    </div>
                  </div>
                ))
              )}
              <div ref={scrollEndRef} />
            </div>

            {error && (
              <div
                role="alert"
                className="px-4 py-2 bg-red-50 dark:bg-red-950/50 border-t border-red-200 dark:border-red-900/60 flex items-center gap-1.5 text-xs font-semibold text-[#dc2626] dark:text-[#f87171]"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 sm:p-4 border-t border-[#e2e8f0] dark:border-[#334155] bg-white dark:bg-[#131b2e] flex items-end gap-2 shrink-0"
            >
              <textarea
                rows={1}
                maxLength={1000}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="익명으로 메시지를 입력하세요 (Enter 전송)"
                className="flex-1 min-h-[44px] max-h-28 py-2.5 px-3.5 rounded-xl bg-[#f1f4f9] dark:bg-[#0b111e] border border-[#e2e8f0] dark:border-[#334155] text-sm text-[#0f172a] dark:text-[#f8fafc] placeholder-[#64748b] focus:outline-none focus:ring-2 focus:ring-[#2563eb] resize-none"
              />
              <button
                type="submit"
                disabled={!draftText.trim() || sending}
                aria-label="메시지 전송"
                className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[#003876] hover:bg-[#0056b3] dark:bg-[#2563eb] dark:hover:bg-[#3b82f6] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-45 active:scale-95 transition-all shrink-0"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">전송</span>
              </button>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
};
