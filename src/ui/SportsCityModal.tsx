import React, { useState } from 'react';
import { Check, Coins, MapPin, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  CITY_NPCS,
  CITY_PITCHES,
  CITY_SHOP_ITEMS,
  type CityShopItem,
} from '../engine/sportsCityData';
import type { HatId, KitId, Language, PlayerProfile } from '../types/game';

interface SportsCityModalProps {
  npcId: string;
  lang: Language;
  profile: PlayerProfile;
  onClose: () => void;
  onSpendCoins: (amount: number) => void;
  onGrantCoins: (amount: number) => void;
  onEquipKit: (kitId: KitId) => void;
  onEquipHat: (hatId: HatId) => void;
  onCityBoost: () => void;
}

const DAILY_BANK_KEY = 'pypixels_city_bank_daily_v1';
const OWNED_KITS_KEY = 'pypixels_owned_city_kits_v1';
const OWNED_HATS_KEY = 'pypixels_owned_city_hats_v1';

function loadOwnedSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function saveOwnedSet(key: string, set: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage quota errors
  }
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export const SportsCityModal: React.FC<SportsCityModalProps> = ({
  npcId,
  lang,
  profile,
  onClose,
  onSpendCoins,
  onGrantCoins,
  onEquipKit,
  onEquipHat,
  onCityBoost,
}) => {
  const isAr = lang === 'ar';
  const npc = CITY_NPCS.find((n) => n.id === npcId);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [ownedKits, setOwnedKits] = useState<Set<string>>(() => loadOwnedSet(OWNED_KITS_KEY));
  const [ownedHats, setOwnedHats] = useState<Set<string>>(() => loadOwnedSet(OWNED_HATS_KEY));
  const [dailyClaimed, setDailyClaimed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DAILY_BANK_KEY) === getTodayKey();
    } catch {
      return false;
    }
  });

  if (!npc) return null;

  const flashMsg = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2200);
  };

  const handleClaimDaily = () => {
    if (dailyClaimed) return;
    try {
      localStorage.setItem(DAILY_BANK_KEY, getTodayKey());
    } catch {
      // ignore
    }
    setDailyClaimed(true);
    onGrantCoins(50);
    flashMsg(isAr ? 'تم استلام +50 كوينز مكافأة يومية!' : 'Claimed +50 daily bonus coins!');
  };

  const handleBuyItem = (item: CityShopItem) => {
    // Owned kit re-equip (free)
    if (item.kitId && (ownedKits.has(item.kitId) || profile.kit === item.kitId)) {
      onEquipKit(item.kitId);
      flashMsg(isAr ? `تم ارتداء ${item.nameAr}!` : `Equipped ${item.nameEn}!`);
      return;
    }
    // Owned hat re-equip (free)
    if (item.hatId && (ownedHats.has(item.hatId) || profile.hat === item.hatId)) {
      onEquipHat(item.hatId);
      flashMsg(isAr ? `تم ارتداء ${item.nameAr}!` : `Equipped ${item.nameEn}!`);
      return;
    }

    if (profile.coins < item.price) {
      flashMsg(isAr ? 'الكوينز غير كافية! زر البنك أو اربح من المباريات.' : 'Not enough coins!');
      return;
    }

    onSpendCoins(item.price);

    if (item.kitId) {
      const next = new Set(ownedKits);
      next.add(item.kitId);
      setOwnedKits(next);
      saveOwnedSet(OWNED_KITS_KEY, next);
      onEquipKit(item.kitId);
      flashMsg(isAr ? `تم شراء وارتداء ${item.nameAr}!` : `Bought & equipped ${item.nameEn}!`);
      return;
    }

    if (item.hatId) {
      const next = new Set(ownedHats);
      next.add(item.hatId);
      setOwnedHats(next);
      saveOwnedSet(OWNED_HATS_KEY, next);
      onEquipHat(item.hatId);
      flashMsg(isAr ? `تم شراء وارتداء ${item.nameAr}!` : `Bought & equipped ${item.nameEn}!`);
      return;
    }

    if (item.effect === 'speed' || item.effect === 'heal') {
      onCityBoost();
    }
    flashMsg(isAr ? `بالعافية! اشتريت ${item.nameAr}` : `Enjoy ${item.nameEn}!`);
  };

  const shopItems =
    npc.kind !== 'bank' && npc.kind !== 'tower' ? CITY_SHOP_ITEMS[npc.kind] : null;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-2xl flex-col gap-3 rounded-xl border-2 border-[#facc15] bg-[#0f172a]/96 p-4 shadow-2xl max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-[#334155] pb-2.5">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-black text-base font-black text-white shadow"
              style={{ backgroundColor: npc.color }}
            >
              {isAr ? npc.nameAr.slice(0, 1) : npc.nameEn.slice(0, 1)}
            </div>
            <div>
              <div className="text-sm sm:text-base font-black text-white">
                {isAr ? `${npc.nameAr} — ${npc.roleAr}` : `${npc.nameEn} — ${npc.roleEn}`}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-[#facc15]">
                <Coins className="h-3.5 w-3.5" />
                <span>{profile.coins}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#475569] bg-[#1e293b] p-1.5 text-[#e2e8f0] hover:bg-[#334155]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* NPC Speech Bubble */}
        <div className="rounded-lg border border-[#475569] bg-[#1e293b]/90 px-3.5 py-2.5 text-xs sm:text-sm font-medium leading-relaxed text-[#f8fafc]">
          “{isAr ? npc.dialogAr : npc.dialogEn}”
        </div>

        {feedback && (
          <div className="flex items-center justify-center gap-1.5 rounded-md border border-[#22c55e] bg-[#14532d]/85 px-3 py-1.5 text-xs font-black text-[#bbf7d0]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{feedback}</span>
          </div>
        )}

        {/* BANK VIEW */}
        {npc.kind === 'bank' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-[#eab308]/60 bg-[#422006]/40 p-3 text-center">
              <div className="text-[11px] font-bold text-[#fde68a]">
                {isAr ? 'رصيدك الحالي' : 'Your Balance'}
              </div>
              <div className="mt-1 font-mono text-2xl font-black text-[#facc15]">
                {profile.coins}
              </div>
            </div>
            <button
              type="button"
              disabled={dailyClaimed}
              onClick={handleClaimDaily}
              className="flex flex-col items-center justify-center rounded-lg border-2 border-[#facc15] bg-[#ca8a04] p-3 text-sm font-black text-[#0f172a] hover:bg-[#eab308] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>
                {dailyClaimed
                  ? isAr
                    ? 'تم استلام مكافأة اليوم ✓'
                    : 'Daily Bonus Claimed ✓'
                  : isAr
                  ? 'استلم +50 كوينز يومياً!'
                  : 'Claim +50 Daily Coins!'}
              </span>
            </button>
          </div>
        )}

        {/* TOWER / CITY GUIDE VIEW */}
        {npc.kind === 'tower' && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#38bdf8]">
              <MapPin className="h-4 w-4" />
              <span>{isAr ? 'دليل ملاعب المدينة الرياضية' : 'Sports City Pitch Guide'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CITY_PITCHES.map((p) => (
                <div
                  key={p.index}
                  className="flex items-center justify-between rounded-md border border-[#334155] bg-[#1e293b]/80 px-2.5 py-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-white">{isAr ? p.nameAr : p.nameEn}</div>
                    <div className="text-[10px] text-[#94a3b8]">
                      {p.surface === 'grass'
                        ? isAr
                          ? 'ملعب عشبي'
                          : 'Grass'
                        : p.surface === 'street'
                        ? isAr
                          ? 'ملعب شوارع'
                          : 'Street'
                        : p.surface === 'hara'
                        ? isAr
                          ? 'ملعب حارة رملي'
                          : 'Alley Sand'
                        : isAr
                        ? 'ملعب بجدران'
                        : 'Walled Cage'}
                    </div>
                  </div>
                  <span className="rounded bg-[#0284c7]/40 border border-[#38bdf8]/60 px-2 py-0.5 font-mono text-[11px] font-black text-[#bae6fd]">
                    {p.formatLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SHOP ITEMS (Grocery, Pizza, Restaurant, Sports Center 26/27 Kits, Souq) */}
        {shopItems && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#cbd5e1]">
              <ShoppingBag className="h-4 w-4 text-[#facc15]" />
              <span>
                {npc.kind === 'sports_center'
                  ? isAr
                    ? 'طقوم الأندية والمنتخبات الأصلية — موسم 26/27'
                    : 'Official 2026/27 Club & National Kits'
                  : isAr
                  ? 'المنتجات المتوفرة'
                  : 'Available Items'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {shopItems.map((item) => {
                const isEquipped =
                  (item.kitId && profile.kit === item.kitId) ||
                  (item.hatId && profile.hat === item.hatId);
                const isOwned =
                  (item.kitId && ownedKits.has(item.kitId)) ||
                  (item.hatId && ownedHats.has(item.hatId));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleBuyItem(item)}
                    className={`flex items-center justify-between gap-2 rounded-lg border-2 p-2.5 text-start transition ${
                      isEquipped
                        ? 'border-[#22c55e] bg-[#14532d]/45'
                        : 'border-[#334155] bg-[#1e293b]/85 hover:border-[#facc15]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {item.color && (
                        <span
                          className="h-7 w-7 shrink-0 rounded border-2 border-[#0f172a] shadow"
                          style={{ backgroundColor: item.color }}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-white">
                          {isAr ? item.nameAr : item.nameEn}
                        </div>
                        <div className="truncate text-[10px] text-[#94a3b8]">
                          {isAr ? item.descAr : item.descEn}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded px-2 py-1 text-[11px] font-black flex items-center gap-1 ${
                        isEquipped
                          ? 'bg-[#22c55e] text-[#052e16]'
                          : isOwned
                          ? 'bg-[#38bdf8] text-[#082f49]'
                          : 'bg-[#facc15] text-[#0f172a]'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="h-3 w-3" />
                          <span>{isAr ? 'مُرتدى' : 'On'}</span>
                        </>
                      ) : isOwned ? (
                        <span>{isAr ? 'ارتداء' : 'Equip'}</span>
                      ) : (
                        <span>{item.price} 🪙</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
