import React, { useEffect, useState } from 'react';
import { X, Upload, Trash2, AlertCircle, Lock, Trees, Landmark } from 'lucide-react';
import {
  CAMPUS_BUILDINGS,
  CATEGORIES,
  type CampusType,
  type CategoryType,
  type ContactType,
  type CreateItemPayload,
  type ItemType,
  type LostFoundItem,
  type UpdateItemPayload,
} from '../types';
import { compressImageFile } from '../utils/format';
import { getAnonymousClientId } from '../utils/clientIdentity';

interface ItemFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialType?: ItemType;
  initialCampus?: CampusType;
  initialBuilding?: string;
  editingItem?: LostFoundItem | null;
  verifiedPin?: string;
  onClose: () => void;
  onCreate: (payload: CreateItemPayload) => Promise<void>;
  onUpdate: (id: string, payload: UpdateItemPayload) => Promise<void>;
}

export const ItemFormModal: React.FC<ItemFormModalProps> = ({
  isOpen,
  mode,
  initialType = 'lost',
  initialCampus = '자연캠퍼스',
  initialBuilding,
  editingItem,
  verifiedPin = '',
  onClose,
  onCreate,
  onUpdate,
}) => {
  const [type, setType] = useState<ItemType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryType>('전자기기');
  const [campus, setCampus] = useState<CampusType>(initialCampus);
  const [building, setBuilding] = useState(CAMPUS_BUILDINGS[initialCampus][0]);
  const [detailLocation, setDetailLocation] = useState('');
  const [description, setDescription] = useState('');
  const [contactType, setContactType] = useState<ContactType>('chat');
  const [contactValue, setContactValue] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (mode === 'edit' && editingItem) {
      const targetCampus: CampusType =
        editingItem.campus === '인문캠퍼스' ? '인문캠퍼스' : '자연캠퍼스';
      setType(editingItem.type);
      setTitle(editingItem.title);
      setCategory(editingItem.category);
      setCampus(targetCampus);
      setBuilding(
        CAMPUS_BUILDINGS[targetCampus].includes(editingItem.building)
          ? editingItem.building
          : CAMPUS_BUILDINGS[targetCampus][0]
      );
      setDetailLocation(editingItem.detailLocation);
      setDescription(editingItem.description);
      setContactType(editingItem.contactType);
      setContactValue(editingItem.contactValue);
      setImageUrl(editingItem.imageUrl);
      setPin(verifiedPin);
    } else {
      const targetCampus: CampusType =
        initialCampus === '인문캠퍼스' ? '인문캠퍼스' : '자연캠퍼스';
      setType(initialType);
      setTitle('');
      setCategory('전자기기');
      setCampus(targetCampus);
      setBuilding(
        initialBuilding && CAMPUS_BUILDINGS[targetCampus].includes(initialBuilding)
          ? initialBuilding
          : CAMPUS_BUILDINGS[targetCampus][0]
      );
      setDetailLocation('');
      setDescription('');
      setContactType('chat');
      setContactValue('');
      setImageUrl(null);
      setPin('');
    }
  }, [isOpen, mode, initialType, initialCampus, initialBuilding, editingItem, verifiedPin]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const buildingsForCampus = CAMPUS_BUILDINGS[campus];

  const handleSelectCampus = (nextCampus: CampusType) => {
    setCampus(nextCampus);
    if (!CAMPUS_BUILDINGS[nextCampus].includes(building)) {
      setBuilding(CAMPUS_BUILDINGS[nextCampus][0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : '이미지 처리 중 오류가 발생했습니다.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError('물품명을 2자 이상 입력해 주세요.');
      return;
    }
    if (!detailLocation.trim()) {
      setError('상세 위치(층수, 강의실 등)를 입력해 주세요.');
      return;
    }
    if (!description.trim()) {
      setError('특징이나 보관 상태를 입력해 주세요.');
      return;
    }
    if (contactType !== 'chat' && !contactValue.trim()) {
      setError('연락 가능한 오픈채팅 URL 또는 연락처를 입력해 주세요.');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError('수정·완료 처리용 비밀번호를 숫자 4자리로 입력해 주세요.');
      return;
    }

    const resolvedContactValue =
      contactType === 'chat' ? '앱 내 익명 1:1 채팅' : contactValue.trim();

    setSubmitting(true);
    try {
      if (mode === 'edit' && editingItem) {
        await onUpdate(editingItem.id, {
          title: title.trim(),
          category,
          campus,
          building,
          detailLocation: detailLocation.trim(),
          description: description.trim(),
          contactType,
          contactValue: resolvedContactValue,
          imageUrl,
          pin,
        });
      } else {
        await onCreate({
          type,
          title: title.trim(),
          category,
          campus,
          building,
          detailLocation: detailLocation.trim(),
          description: description.trim(),
          contactType,
          contactValue: resolvedContactValue,
          imageUrl,
          pin,
          authorClientId: getAnonymousClientId(),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '등록 중 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#001b3f]/45 dark:bg-black/70 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-xl max-h-[92dvh] flex flex-col bg-white dark:bg-[#131b2e] rounded-t-3xl sm:rounded-2xl border border-[#e2e8f0] dark:border-[#334155] shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mt-3 shrink-0" />

        <div className="px-5 sm:px-6 py-4 border-b border-[#e2e8f0] dark:border-[#334155] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="form-modal-title" className="text-lg font-bold text-[#181c20] dark:text-[#f8fafc]">
              {mode === 'edit' ? '게시글 수정하기' : '분실·습득물 등록하기'}
            </h2>
            <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
              로그인 없이 1분 만에 등록하고 4자리 비밀번호로 관리하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'create' && (
            <div>
              <span className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-2">
                등록 구분
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#f1f4f9] dark:bg-[#0b111e]">
                <button
                  type="button"
                  onClick={() => setType('lost')}
                  className={`min-h-[44px] rounded-lg text-sm font-bold transition-all ${
                    type === 'lost'
                      ? 'bg-[#dc2626] text-white shadow-xs'
                      : 'text-[#434750] dark:text-[#94a3b8] hover:text-[#181c20] dark:hover:text-white'
                  }`}
                >
                  잃어버렸어요 (분실)
                </button>
                <button
                  type="button"
                  onClick={() => setType('found')}
                  className={`min-h-[44px] rounded-lg text-sm font-bold transition-all ${
                    type === 'found'
                      ? 'bg-[#003876] dark:bg-[#2563eb] text-white shadow-xs'
                      : 'text-[#434750] dark:text-[#94a3b8] hover:text-[#181c20] dark:hover:text-white'
                  }`}
                >
                  주웠어요 (습득)
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="item-title"
                className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5"
              >
                물품명
              </label>
              <input
                id="item-title"
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 에어팟 프로 2세대, 명지대 학생증"
                className="w-full h-11 px-3.5 rounded-lg bg-[#f1f4f9] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-700 text-sm text-[#181c20] dark:text-[#f8fafc] placeholder-[#737781] dark:placeholder-[#64748b] focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
              />
            </div>

            <div>
              <label
                htmlFor="item-category"
                className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5"
              >
                카테고리
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryType)}
                className="w-full h-11 px-3 rounded-lg bg-[#f1f4f9] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-700 text-sm text-[#181c20] dark:text-[#f8fafc] focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5">
                캠퍼스 선택
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#eef2f7] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-700">
                {(
                  [
                    {
                      id: '자연캠퍼스',
                      label: '자연 (용인)',
                      icon: Trees,
                      activeClass:
                        'bg-white dark:bg-[#1e293b] text-[#0f766e] dark:text-[#34d399] shadow-sm border border-emerald-500/25 dark:border-emerald-400/30',
                    },
                    {
                      id: '인문캠퍼스',
                      label: '인문 (서울)',
                      icon: Landmark,
                      activeClass:
                        'bg-white dark:bg-[#1e293b] text-[#4338ca] dark:text-[#818cf8] shadow-sm border border-indigo-500/25 dark:border-indigo-400/30',
                    },
                  ] as const
                ).map((c) => {
                  const active = campus === c.id;
                  const Icon = c.icon;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCampus(c.id)}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-[36px] rounded-full text-xs font-bold transition-all ${
                        active
                          ? c.activeClass
                          : 'text-[#434750] dark:text-[#94a3b8] hover:text-[#181c20] dark:hover:text-white border border-transparent'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="item-building"
                className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5"
              >
                {campus} 건물 위치
              </label>
              <select
                id="item-building"
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="w-full h-11 px-3 rounded-lg bg-[#f1f4f9] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-700 text-sm text-[#181c20] dark:text-[#f8fafc] focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
              >
                {buildingsForCampus.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="item-detail-location"
              className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5"
            >
              상세 위치
            </label>
            <input
              id="item-detail-location"
              type="text"
              required
              value={detailLocation}
              onChange={(e) => setDetailLocation(e.target.value)}
              placeholder={
                campus === '인문캠퍼스'
                  ? type === 'found'
                    ? '예: 종합관 S1304 앞쪽 책상 (현재 경비실 보관 중)'
                    : '예: 방목학술정보관 3층 열람실 24번 좌석 근처'
                  : type === 'found'
                    ? '예: 제1공학관 304호 앞쪽 책상 (현재 경비실 보관 중)'
                    : '예: 명진당 2층 창가 열람실 42번 좌석 근처'
              }
              className="w-full h-11 px-3.5 rounded-lg bg-[#f1f4f9] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-700 text-sm text-[#181c20] dark:text-[#f8fafc] placeholder-[#737781] dark:placeholder-[#64748b] focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
            />
          </div>

          <div>
            <label
              htmlFor="item-description"
              className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5"
            >
              상세 설명 및 특징
            </label>
            <textarea
              id="item-description"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="색상, 케이스 유무, 스티커 등 물품을 구분할 수 있는 특징을 적어 주세요."
              className="w-full p-3.5 rounded-lg bg-[#f1f4f9] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-700 text-sm text-[#181c20] dark:text-[#f8fafc] placeholder-[#737781] dark:placeholder-[#64748b] focus:outline-none focus:ring-2 focus:ring-[#2563eb] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="item-contact-type"
                className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5"
              >
                연락 수단
              </label>
              <select
                id="item-contact-type"
                value={contactType}
                onChange={(e) => setContactType(e.target.value as ContactType)}
                className="w-full h-11 px-3 rounded-lg bg-[#f1f4f9] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-700 text-sm text-[#181c20] dark:text-[#f8fafc] focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
              >
                <option value="chat">앱 내 익명 채팅 (추천)</option>
                <option value="openchat">오픈채팅 링크</option>
                <option value="phone">휴대폰 번호</option>
                <option value="kakao">카카오톡 ID</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              {contactType === 'chat' ? (
                <div className="h-full flex flex-col justify-end">
                  <span className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5">
                    익명 채팅 안내
                  </span>
                  <div className="min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#e8f0fe]/70 dark:bg-[#1e293b] border border-[#2563eb]/20 text-xs text-[#003876] dark:text-[#93c5fd] flex items-center">
                    연락처를 노출하지 않고 앱 내 1:1 익명 채팅으로 바로 대화를 나눌 수 있습니다.
                  </div>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="item-contact-value"
                    className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5"
                  >
                    연락처 / URL
                  </label>
                  <input
                    id="item-contact-value"
                    type="text"
                    required
                    value={contactValue}
                    onChange={(e) => setContactValue(e.target.value)}
                    placeholder={
                      contactType === 'openchat'
                        ? 'https://open.kakao.com/o/...'
                        : contactType === 'phone'
                          ? '010-1234-5678'
                          : '카카오톡 아이디 입력'
                    }
                    className="w-full h-11 px-3.5 rounded-lg bg-[#f1f4f9] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-700 text-sm text-[#181c20] dark:text-[#f8fafc] placeholder-[#737781] dark:placeholder-[#64748b] focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                  />
                </>
              )}
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5">
              사진 첨부 (선택)
            </span>
            {imageUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0b111e] aspect-[16/9]">
                <img
                  src={imageUrl}
                  alt="업로드 미리보기"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl(null)}
                  className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/70 hover:bg-black/85 text-white text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  사진 삭제
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 py-6 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-[#f9f9ff] dark:bg-[#0b111e]/70 hover:border-[#2563eb] transition-colors cursor-pointer">
                <Upload className="w-5 h-5 text-[#2563eb] dark:text-[#60a5fa]" aria-hidden="true" />
                <span className="text-sm font-medium text-[#434750] dark:text-[#94a3b8]">
                  {compressing ? '사진을 최적화하고 있습니다...' : '클릭하여 물품 사진 업로드 (JPG, PNG)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          {mode === 'create' && (
            <div>
              <label
                htmlFor="item-pin"
                className="flex items-center gap-1.5 text-sm font-semibold text-[#181c20] dark:text-[#f8fafc] mb-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-[#003876] dark:text-[#60a5fa]" aria-hidden="true" />
                <span>관리용 4자리 비밀번호</span>
              </label>
              <input
                id="item-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="숫자 4자리 (해결완료 처리 · 수정 · 삭제 시 필요)"
                className="w-full h-11 px-3.5 rounded-lg bg-[#f1f4f9] dark:bg-[#0b111e] border border-slate-200 dark:border-slate-700 text-sm text-[#181c20] dark:text-[#f8fafc] placeholder-[#737781] dark:placeholder-[#64748b] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
              />
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold text-[#434750] dark:text-[#94a3b8] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="min-h-[44px] px-6 py-2 rounded-lg text-sm font-bold text-white bg-[#003876] hover:bg-[#0b4a94] dark:bg-[#2563eb] dark:hover:bg-[#3b82f6] disabled:opacity-50 active:scale-[0.98] transition-all"
            >
              {submitting ? '저장 중...' : mode === 'edit' ? '수정 완료' : '지금 등록하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
