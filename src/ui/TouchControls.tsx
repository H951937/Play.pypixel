import React, { useEffect, useRef, useState } from 'react';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { InputManager } from '../input/inputManager';
import { GameModeId } from '../types/game';

interface Props {
  lang: Language;
  mode: GameModeId;
  inputManager: InputManager;
  canInteractNpc: boolean;
  canOpenShop: boolean;
  canOpenChest?: boolean;
  canControlBooth?: boolean;
  nearbyBoothItem?: 'mic' | 'notebook' | 'screen' | null;
  nearbyKitRack?: 'A' | 'B' | null;
  nearbyRefRack?: boolean;
  nearbyFanStore?: boolean;
  nearbyRestaurant?: boolean;
  nearbyPyScreen?: 'corner' | 'exterior' | null;
  kitTeamName?: string;
  kitTeamColor?: string;
  isVoidWorld: boolean;
  showTouch: boolean;
  onOpenShop: () => void;
  onLootChest?: () => void;
  onOpenControlBooth?: () => void;
  onToggleBoothMic?: () => void;
  onOpenBoothNotebook?: () => void;
  onOpenBoothScreen?: () => void;
  onEquipKit?: (side: 'A' | 'B') => void;
  onOpenRefRack?: () => void;
  onOpenFanStore?: () => void;
  onOpenRestaurant?: () => void;
  onOpenPyScreen?: (screen: 'corner' | 'exterior') => void;
}

export function TouchControls({
  lang,
  mode,
  inputManager,
  canInteractNpc,
  canOpenShop,
  canOpenChest,
  canControlBooth,
  nearbyBoothItem,
  nearbyKitRack,
  nearbyRefRack,
  nearbyFanStore,
  nearbyRestaurant,
  nearbyPyScreen,
  kitTeamName,
  kitTeamColor,
  isVoidWorld,
  showTouch,
  onOpenShop,
  onLootChest,
  onOpenControlBooth,
  onToggleBoothMic,
  onOpenBoothNotebook,
  onOpenBoothScreen,
  onEquipKit,
  onOpenRefRack,
  onOpenFanStore,
  onOpenRestaurant,
  onOpenPyScreen,
}: Props) {
  const t = TRANSLATIONS[lang];
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const chargeBarRef = useRef<HTMLDivElement | null>(null);
  const activeTouchId = useRef<number | null>(null);
  const [sprinting, setSprinting] = useState(false);
  const [chargingKick, setChargingKick] = useState(false);

  useEffect(() => {
    if (!chargingKick || isVoidWorld) {
      if (chargeBarRef.current) chargeBarRef.current.style.width = '0%';
      return;
    }
    let raf = 0;
    const step = () => {
      const ratio = inputManager.getShotChargeRatio();
      if (chargeBarRef.current) {
        chargeBarRef.current.style.width = `${Math.round(ratio * 100)}%`;
      }
      if (inputManager.isChargingAction()) {
        raf = requestAnimationFrame(step);
      } else {
        setChargingKick(false);
        if (chargeBarRef.current) chargeBarRef.current.style.width = '0%';
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [chargingKick, isVoidWorld, inputManager]);

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${Math.round(dx)}px, ${Math.round(dy)}px, 0)`;
    }
    inputManager.joyX = dx / maxR;
    inputManager.joyY = dy / maxR;
  };

  const resetStick = () => {
    activeTouchId.current = null;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    inputManager.joyX = 0;
    inputManager.joyY = 0;
  };

  if (!showTouch) return null;

  return (
    <div
      dir="ltr"
      className="fixed inset-x-0 bottom-0 z-30 pointer-events-none flex items-end justify-between p-3 sm:p-5"
    >
      {/* Left Circular Virtual Joystick (Cool Cyan / Ocean Blue) */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          activeTouchId.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activeTouchId.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (activeTouchId.current === e.pointerId) resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#0c1628]/88 border-2 border-cyan-300/40 shadow-[0_8px_24px_rgba(2,6,23,0.5),inset_0_0_20px_rgba(34,211,238,0.14)] touch-none flex items-center justify-center"
      >
        <div className="absolute inset-3 rounded-full border border-cyan-200/15 pointer-events-none" />
        <div
          ref={knobRef}
          style={{ transform: 'translate3d(0px, 0px, 0)' }}
          className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-300 via-sky-400 to-blue-500 border-2 border-white/85 shadow-[0_4px_14px_rgba(56,189,248,0.55)]"
        />
      </div>

      {/* Right Circular Action Buttons (varied cool harmonious colors) */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        <div className="flex items-center gap-2">
          {canInteractNpc && mode === 'LOBBY' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                inputManager.triggerInteract();
              }}
              className="rounded-full bg-gradient-to-r from-cyan-500 to-teal-500 border border-white/40 min-w-[68px] h-11 px-4 text-xs font-bold text-slate-950 shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {t.interactBtn}
            </button>
          )}

          {canOpenShop && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenShop();
              }}
              className="rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 border border-white/40 min-w-[68px] h-11 px-4 text-xs font-bold text-white shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {t.shopBtn}
            </button>
          )}

          {canOpenChest && isVoidWorld && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onLootChest?.();
              }}
              className="rounded-full bg-gradient-to-r from-cyan-500 to-sky-500 border border-white/40 min-w-[76px] h-11 px-4 text-xs font-bold text-slate-950 shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {t.lootChestBtn}
            </button>
          )}

          {canControlBooth && mode === 'POTATOLIGA_PYARENA' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenControlBooth?.();
              }}
              className="rounded-full bg-gradient-to-r from-teal-500 to-cyan-600 border border-white/40 min-w-[68px] h-11 px-4 text-xs font-bold text-white shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {t.controlRoomBtn}
            </button>
          )}

          {nearbyBoothItem && mode === 'POTATOLIGA_PYARENA' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (nearbyBoothItem === 'mic') onToggleBoothMic?.();
                else if (nearbyBoothItem === 'notebook') onOpenBoothNotebook?.();
                else onOpenBoothScreen?.();
              }}
              className="rounded-full bg-gradient-to-r from-sky-400 to-cyan-500 border border-white/50 min-w-[78px] h-11 px-4 text-xs font-bold text-slate-950 shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {nearbyBoothItem === 'mic'
                ? `${t.interactBtn} · ${t.commentaryMicBtn}`
                : nearbyBoothItem === 'notebook'
                ? `${t.interactBtn} · ${t.commentaryNotesBtn}`
                : `${t.interactBtn} · ${t.commentaryScreenBtn}`}
            </button>
          )}

          {nearbyKitRack && mode === 'POTATOLIGA_PYARENA' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onEquipKit?.(nearbyKitRack);
              }}
              style={{ borderColor: kitTeamColor || '#38bdf8' }}
              className="rounded-full bg-slate-900/90 border-2 min-w-[84px] h-11 px-4 text-xs font-bold text-white shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {lang === 'ar'
                ? `${t.interactBtn} · طقم ${kitTeamName || ''}`
                : `${t.interactBtn} · ${kitTeamName || 'Kit'}`}
            </button>
          )}

          {nearbyRefRack && mode === 'POTATOLIGA_PYARENA' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenRefRack?.();
              }}
              className="rounded-full bg-gradient-to-r from-indigo-500 to-sky-500 border border-white/40 min-w-[84px] h-11 px-4 text-xs font-bold text-white shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {`${t.interactBtn} · ${t.refInteractHint}`}
            </button>
          )}

          {nearbyFanStore && mode === 'POTATOLIGA_PYARENA' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenFanStore?.();
              }}
              className="rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 border border-white/40 min-w-[84px] h-11 px-4 text-xs font-bold text-slate-950 shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {`${t.interactBtn} · ${t.fanStoreBtn}`}
            </button>
          )}

          {nearbyRestaurant && mode === 'POTATOLIGA_PYARENA' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenRestaurant?.();
              }}
              className="rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 border border-white/40 min-w-[84px] h-11 px-4 text-xs font-bold text-white shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {`${t.interactBtn} · ${t.restaurantBtn}`}
            </button>
          )}

          {nearbyPyScreen && mode === 'POTATOLIGA_PYARENA' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenPyScreen?.(nearbyPyScreen);
              }}
              className="rounded-full bg-gradient-to-r from-sky-400 to-teal-400 border border-white/50 min-w-[84px] h-11 px-4 text-xs font-bold text-slate-950 shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {`${t.interactBtn} · ${t.screenInteractBtn}`}
            </button>
          )}

          {isVoidWorld && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                inputManager.triggerPlace();
              }}
              className="rounded-full bg-slate-800/90 border-2 border-sky-300/50 w-14 h-14 text-[11px] font-bold text-sky-100 shadow-lg cursor-pointer active:scale-95 transition-transform"
            >
              {t.placeBtn}
            </button>
          )}
        </div>

        {/* Live Shot Power Gauge above Kick Circle while holding */}
        {!isVoidWorld && chargingKick && (
          <div className="w-32 rounded-full bg-[#091220]/90 border border-cyan-300/35 p-1 shadow-lg">
            <div className="w-full h-2.5 rounded-full bg-[#132033] overflow-hidden">
              <div
                ref={chargeBarRef}
                style={{
                  width: '0%',
                  background: 'linear-gradient(90deg, #2dd4bf 0%, #38bdf8 50%, #818cf8 100%)',
                }}
                className="h-full rounded-full"
              />
            </div>
          </div>
        )}

        <div className="flex items-end gap-3">
          {/* Circular Sprint Button (Cool Indigo -> Sky Cyan when held) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSprinting(true);
              inputManager.touchSprint = true;
            }}
            onPointerUp={() => {
              setSprinting(false);
              inputManager.touchSprint = false;
            }}
            onPointerCancel={() => {
              setSprinting(false);
              inputManager.touchSprint = false;
            }}
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 text-[11px] font-bold flex items-center justify-center shadow-lg cursor-pointer touch-none transition-transform duration-100 ${
              sprinting
                ? 'bg-gradient-to-br from-sky-300 to-cyan-500 border-white text-slate-950 scale-95 shadow-[0_0_18px_rgba(56,189,248,0.65)]'
                : 'bg-gradient-to-br from-indigo-500/90 to-violet-600/90 border-indigo-200/75 text-white shadow-[0_6px_16px_rgba(79,70,229,0.4)]'
            }`}
          >
            {t.sprintBtn}
          </button>

          {/* Circular Primary Shoot / Attack Button (Cool Teal-Emerald -> Violet-Cyan Charge) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const isInstant =
                isVoidWorld ||
                mode === 'AHLAM_ALASR' ||
                mode === 'ROCKET_GHALABA' ||
                mode === 'SHROOM_RUSH' ||
                mode === 'HOT_POTATO_SPORE';
              if (isInstant) {
                inputManager.triggerAction();
              } else {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                inputManager.startActionCharge();
                setChargingKick(true);
              }
            }}
            onPointerUp={() => {
              if (!isVoidWorld && chargingKick) {
                inputManager.releaseActionCharge();
                setChargingKick(false);
              }
            }}
            onPointerCancel={() => {
              if (!isVoidWorld && chargingKick) {
                inputManager.releaseActionCharge();
                setChargingKick(false);
              }
            }}
            className={`w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-full border-2 text-xs sm:text-sm font-black flex items-center justify-center cursor-pointer touch-none transition-transform duration-100 ${
              chargingKick
                ? 'bg-gradient-to-br from-sky-400 via-indigo-400 to-violet-500 border-white text-white scale-95 shadow-[0_0_22px_rgba(129,140,248,0.75)]'
                : 'bg-gradient-to-br from-teal-400 via-emerald-500 to-cyan-600 border-teal-100/85 text-slate-950 shadow-[0_8px_20px_rgba(20,184,166,0.45)]'
            }`}
          >
            {mode === 'AHLAM_ALASR'
              ? lang === 'ar'
                ? 'إطلاق'
                : 'FIRE'
              : mode === 'ROCKET_GHALABA'
              ? lang === 'ar'
                ? 'دفعة'
                : 'FLIP'
              : mode === 'SHROOM_RUSH'
              ? lang === 'ar'
                ? 'انقضاض'
                : 'DASH'
              : mode === 'HOT_POTATO_SPORE'
              ? lang === 'ar'
                ? 'تمرير'
                : 'TAG'
              : isVoidWorld
              ? t.attackBtn
              : t.kickBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
