import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  Compass,
  Copy,
  EyeOff,
  Film,
  Globe,
  HeadphoneOff,
  Headphones,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  Palette,
  Pause,
  Radio,
  ShieldAlert,
  Sliders,
  Smile,
  Square,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { VoiceChatManager } from './audio/voiceChatManager';
import { DEFAULT_CHEER_FLAG_ID, VALID_CHEER_FLAG_IDS } from './engine/cheerFlags';
import { CHEER_EMOTE_LIST, NORMAL_EMOTE_LIST } from './engine/emotes';
import { canAccessPyArenaControl, canAccessPyArenaVip } from './engine/pyArenaUtils';
import { BUILT_IN_RANKS, RankDefinition } from './engine/ranks';
import { GoalReplayRecorder } from './engine/replayRecorder';
import { CITY_NPCS } from './engine/sportsCityData';
import { InputManager } from './input/inputManager';
import { Language, TRANSLATIONS } from './i18n/translations';
import { NetworkAdapter, WebSocketNetworkAdapter } from './network/networkAdapter';
import { PixelRenderer } from './render/pixelRenderer';
import { authAdapter } from './storage/authAdapter';
import {
  ChatMessage,
  CheerFlagId,
  EmoteId,
  GameModeId,
  GameScreen,
  GoalReplayClip,
  HatId,
  HudSnapshot,
  KitId,
  LobbyNpc,
  NpcType,
  PlayerProfile,
} from './types/game';
import { ChatBox } from './ui/ChatBox';
import { CustomizeModal } from './ui/CustomizeModal';
import { EmoteCategoryTab, EmoteWheel } from './ui/EmoteWheel';
import { LaLigaScoreboard } from './ui/LaLigaScoreboard';
import { LoginScreen } from './ui/LoginScreen';
import { PPIntroSplash } from './ui/PPIntroSplash';
import {
  AhlamAlAsrHud,
  BallTagOverlay,
  BrainQuizOverlay,
  HotPotatoHud,
  RocketGhalabaHud,
  ShroomRushHud,
} from './ui/MiniGamesOverlays';
import { LogoBattleOverlay } from './ui/LogoBattleOverlay';
import {
  BedWarsShopModal,
  KeeperPickerModal,
  NpcMenuModal,
  StadiumDirectoryModal,
} from './ui/NpcMenuModals';
import {
  PyArenaBroadcastScoreboard,
  PyArenaControlModal,
  PyArenaExternalScreenModal,
  PyArenaFanStoreModal,
  PyArenaLineupOverlay,
  PyArenaMonitorModal,
  PyArenaMusicPlayer,
  PyArenaNotebookModal,
  PyArenaRefKitModal,
  PyArenaRestaurantModal,
  PyArenaVipBroadcastFrame,
  PyArenaWorldScreenVideos,
  PyArenaZoneModal,
} from './ui/PyArenaOverlays';
import { ReplayOverlay } from './ui/ReplayOverlay';
import { SportsCityModal } from './ui/SportsCityModal';
import { TouchControls } from './ui/TouchControls';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      return (localStorage.getItem('pypixel_lang') as Language) || 'en';
    } catch {
      return 'en';
    }
  });
  const [showIntro, setShowIntro] = useState(true);
  const handleIntroDone = useCallback(() => setShowIntro(false), []);
  const [muted, setMuted] = useState(false);
  const [screen, setScreen] = useState<GameScreen>('LOGIN');
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [kickedReason, setKickedReason] = useState<string | null>(null);
  const [ranksCatalog, setRanksCatalog] = useState<RankDefinition[]>(() =>
    BUILT_IN_RANKS.filter((r) => r.id !== 'player')
  );

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [activeNpcModal, setActiveNpcModal] = useState<NpcType | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [showStadiumModal, setShowStadiumModal] = useState(false);
  const [showControlModal, setShowControlModal] = useState(false);
  const [controlInitialTab, setControlInitialTab] = useState<'fx' | 'music' | 'scoreboard' | 'lineup' | 'gates' | 'screens'>('fx');
  const [showPyZoneModal, setShowPyZoneModal] = useState(false);
  const [showRefKitModal, setShowRefKitModal] = useState(false);
  const [refBarOpen, setRefBarOpen] = useState(true);
  const [showBoothNotebook, setShowBoothNotebook] = useState(false);
  const [showBoothScreen, setShowBoothScreen] = useState(false);
  const [showFanStoreModal, setShowFanStoreModal] = useState(false);
  const [showRestaurantModal, setShowRestaurantModal] = useState(false);
  const [activeCityNpcId, setActiveCityNpcId] = useState<string | null>(null);
  const [activePyScreen, setActivePyScreen] = useState<'corner' | 'exterior' | null>(null);
  const [ballCam, setBallCam] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [expandedFallback, setExpandedFallback] = useState(false);
  const [controlToastMsg, setControlToastMsg] = useState<string | null>(null);
  const [vipBroadcastOn, setVipBroadcastOn] = useState(false);
  const [dismissedLineupSeq, setDismissedLineupSeq] = useState<number>(0);
  const [queueStatus, setQueueStatus] = useState<{
    mode: GameModeId;
    inQueue: number;
    needed: number;
  } | null>(null);
  const [hotbarSlot, setHotbarSlot] = useState(1);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [unreadChat, setUnreadChat] = useState(0);
  const [micEnabled, setMicEnabled] = useState(false);
  const [voiceDeafened, setVoiceDeafened] = useState(false);
  const [micErrorMsg, setMicErrorMsg] = useState<string | null>(null);
  const [showVoiceRulesModal, setShowVoiceRulesModal] = useState(false);
  const [voiceRulesHidden, setVoiceRulesHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pypixel_voice_rules_hide') === '1';
    } catch {
      return false;
    }
  });
  const [goalReplays, setGoalReplays] = useState<GoalReplayClip[]>([]);
  const [activeReplayId, setActiveReplayId] = useState<string | null>(null);
  const [replayUiTime, setReplayUiTime] = useState(0);
  const [replayPlaying, setReplayPlaying] = useState(true);
  const [replaySpeed, setReplaySpeed] = useState(0.75);
  const [replayCameraFocus, setReplayCameraFocus] = useState<'BALL' | 'SCORER'>('BALL');
  const [goalToastClip, setGoalToastClip] = useState<GoalReplayClip | null>(null);
  const [emoteWheelOpen, setEmoteWheelOpen] = useState(false);
  const [emoteCategory, setEmoteCategory] = useState<EmoteCategoryTab>('normal');
  const [cheerFlagId, setCheerFlagId] = useState<CheerFlagId>(() => {
    try {
      const saved = localStorage.getItem('pypixel_cheer_flag');
      if (saved && VALID_CHEER_FLAG_IDS.has(saved)) return saved as CheerFlagId;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CHEER_FLAG_ID;
  });
  const [scoreboardHidden, setScoreboardHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pypixel_hide_sb') === '1';
    } catch {
      return false;
    }
  });
  const [showTouch, setShowTouch] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 768
      : false
  );

  const [cornerVideoInView, setCornerVideoInView] = useState(false);
  const [exteriorVideoInView, setExteriorVideoInView] = useState(false);
  const cornerVideoInViewRef = useRef(false);
  const exteriorVideoInViewRef = useRef(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cornerScreenDomRef = useRef<HTMLDivElement | null>(null);
  const exteriorScreenDomRef = useRef<HTMLDivElement | null>(null);
  const adapterRef = useRef<NetworkAdapter | null>(null);
  const rendererRef = useRef<PixelRenderer | null>(null);
  const inputRef = useRef<InputManager | null>(null);
  const voiceRef = useRef<VoiceChatManager | null>(null);
  const replayRecorderRef = useRef<GoalReplayRecorder | null>(null);
  const goalToastTimerRef = useRef<number | null>(null);
  const controlToastTimerRef = useRef<number | null>(null);
  const replayStateRef = useRef<{
    clip: GoalReplayClip | null;
    time: number;
    playing: boolean;
    speed: number;
    cameraFocus: 'BALL' | 'SCORER';
  }>({
    clip: null,
    time: 0,
    playing: true,
    speed: 0.75,
    cameraFocus: 'BALL',
  });
  const topBarRef = useRef<HTMLDivElement | null>(null);
  const topBarDragRef = useRef<{ active: boolean; startX: number; scrollLeft: number; dragged: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    dragged: false,
  });
  const profileRef = useRef<PlayerProfile | null>(null);
  profileRef.current = profile;
  const langRef = useRef<Language>(lang);
  langRef.current = lang;

  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
  }, [lang, isRtl]);

  const triggerControlToast = useCallback((msg: string) => {
    setControlToastMsg(msg);
    if (controlToastTimerRef.current) {
      window.clearTimeout(controlToastTimerRef.current);
    }
    controlToastTimerRef.current = window.setTimeout(() => {
      setControlToastMsg(null);
    }, 3600);
  }, []);

  const openControlRoomSafe = useCallback(
    (tab: 'fx' | 'music' | 'scoreboard' | 'lineup' | 'gates' | 'screens' = 'fx') => {
      const cur = profileRef.current;
      if (!canAccessPyArenaControl(cur?.rank, cur?.isOp)) {
        soundEngine.click();
        triggerControlToast(TRANSLATIONS[langRef.current].controlUnauthorized);
        return;
      }
      soundEngine.click();
      setControlInitialTab(tab);
      setShowControlModal(true);
    },
    [triggerControlToast]
  );

  const micEnabledRef = useRef(false);
  const setMicActiveRef = useRef<(enable: boolean) => Promise<void>>(async () => {});

  const handleToggleBoothMic = useCallback(() => {
    const adapter = adapterRef.current;
    const sim = adapter?.simulation;
    const human = sim?.getHuman();
    if (!adapter || !sim || sim.mode !== 'POTATOLIGA_PYARENA' || !human || !sim.isPlayerInCommentaryBooth(human)) {
      soundEngine.click();
      triggerControlToast(TRANSLATIONS[langRef.current].commentaryWalkInsideHint);
      return;
    }
    soundEngine.click();
    if (sim.pyArena?.commentatorId === human.id) {
      adapter.stopPyArenaCommentary();
    } else {
      adapter.togglePyArenaCommentary();
      voiceRef.current?.unlockAudio();
      if (!micEnabledRef.current) {
        void setMicActiveRef.current(true);
      }
    }
  }, [triggerControlToast]);

  const handleToggleBoothMicRef = useRef(handleToggleBoothMic);
  handleToggleBoothMicRef.current = handleToggleBoothMic;

  const npcNames = useMemo(
    () => ({
      SOCCER: t.npcSoccer,
      DUELS: t.npcDuels,
      ONE_NET: t.npcOneNet,
      OPEN_WORLD: t.npcOpenWorld,
      POTATOLIGA: t.npcPotatoliga,
      BEDWARS: t.npcBedWars,
      SKYWARS: t.npcSkyWars,
      BALL_TAG: t.npcBallTag,
      BRAIN_QUIZ: t.npcBrainQuiz,
      PY_BASKET: t.npcPyBasket,
      ROCKET_GHALABA: t.npcRocketGhalaba,
      AHLAM_ALASR: t.npcAhlamAlAsr,
      SHROOM_RUSH: t.npcShroomRush,
      HOT_POTATO_SPORE: t.npcHotPotato,
      LOGO_BATTLE: t.npcLogoBattle,
      _players: lang === 'ar' ? 'لاعب' : 'Online',
    }),
    [t, lang]
  );
  const npcNamesRef = useRef(npcNames);
  npcNamesRef.current = npcNames;

  // Auto-load saved session on first mount
  useEffect(() => {
    authAdapter.getSession().then((loaded) => {
      if (loaded) {
        setProfile(loaded);
        setScreen('PLAYING');
      }
    });
  }, []);

  // Synchronize touch controls visibility with Scoreboard vertical offset
  useEffect(() => {
    const check = () => {
      if (
        window.matchMedia('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 768
      ) {
        setShowTouch(true);
      }
    };
    const onTouch = () => setShowTouch(true);
    window.addEventListener('resize', check);
    window.addEventListener('touchstart', onTouch, { once: true, passive: true });
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('touchstart', onTouch);
    };
  }, []);

  const toggleScoreboard = useCallback(() => {
    soundEngine.click();
    setScoreboardHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('pypixel_hide_sb', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Language = prev === 'en' ? 'ar' : 'en';
      try {
        localStorage.setItem('pypixel_lang', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const syncFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const active = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      setIsFullscreen(active);
      if (active) setExpandedFallback(false);
    };
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const fullActive = isFullscreen || expandedFallback;

  const toggleFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const fsActive = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
    if (fsActive) {
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // ignore
      }
      setExpandedFallback(false);
      return;
    }
    try {
      if (rootEl.requestFullscreen) {
        await rootEl.requestFullscreen({ navigationUI: 'hide' });
        return;
      }
      if (rootEl.webkitRequestFullscreen) {
        await rootEl.webkitRequestFullscreen();
        return;
      }
    } catch {
      // Embedded preview iframe may block native Fullscreen API; use clean expanded viewport fallback
    }
    setExpandedFallback((prev) => !prev);
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const copyInviteLink = () => {
    soundEngine.click();
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
  };

  // Auth handlers
  const mapAuthErrorMessage = (msg: string): string => {
    if (msg === 'AUTH_EMPTY') return t.authErrorEmpty;
    if (msg === 'AUTH_INVALID_EMAIL') return t.authErrorInvalidEmail;
    if (msg === 'AUTH_WEAK_PASSWORD') return t.authErrorWeakPassword;
    if (msg === 'AUTH_TAKEN') return t.authErrorTaken;
    if (msg === 'AUTH_GOOGLE_CANCEL') return t.authErrorGoogleCancel;
    if (msg === 'AUTH_PROVIDER_DISABLED') return t.authErrorProviderDisabled;
    if (msg === 'AUTH_UNAUTHORIZED_DOMAIN') return t.authErrorUnauthorizedDomain;
    return t.authErrorInvalid;
  };

  const handleLogin = async (username: string, password: string) => {
    setAuthError(null);
    setKickedReason(null);
    try {
      const p = await authAdapter.signIn(username, password);
      setProfile(p);
      setScreen('PLAYING');
    } catch (err) {
      setAuthError(mapAuthErrorMessage((err as Error).message));
    }
  };

  const handleRegister = async (username: string, password: string) => {
    setAuthError(null);
    setKickedReason(null);
    try {
      const p = await authAdapter.register(username, password);
      setProfile(p);
      setScreen('CUSTOMIZE');
    } catch (err) {
      setAuthError(mapAuthErrorMessage((err as Error).message));
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setKickedReason(null);
    try {
      const { profile: p, isNew } = await authAdapter.signInWithGoogle();
      setProfile(p);
      setScreen(isNew ? 'CUSTOMIZE' : 'PLAYING');
    } catch (err) {
      setAuthError(mapAuthErrorMessage((err as Error).message));
    }
  };

  const handleGuest = async () => {
    setAuthError(null);
    setKickedReason(null);
    const p = await authAdapter.playAsGuest();
    setProfile(p);
    setScreen('CUSTOMIZE');
  };

  const handleSaveProfile = async (updated: PlayerProfile) => {
    const saved = await authAdapter.saveProfile(updated);
    setProfile(saved);
    adapterRef.current?.updateProfile(saved);
    setShowSettingsModal(false);
    setScreen('PLAYING');
  };

  const handleLogout = async () => {
    await authAdapter.signOut();
    setActiveNpcModal(null);
    setShowShopModal(false);
    setShowStadiumModal(false);
    setQueueStatus(null);
    setChatOpen(false);
    setChatMessages([]);
    setUnreadChat(0);
    setMicEnabled(false);
    setVoiceDeafened(false);
    setMicErrorMsg(null);
    setShowSettingsModal(false);
    setShowPauseModal(false);
    setShowControlModal(false);
    setShowPyZoneModal(false);
    setShowRefKitModal(false);
    setShowBoothNotebook(false);
    setShowBoothScreen(false);
    setShowFanStoreModal(false);
    setShowRestaurantModal(false);
    setActiveCityNpcId(null);
    setActivePyScreen(null);
    setBallCam(false);
    setControlToastMsg(null);
    setVipBroadcastOn(false);
    setGoalReplays([]);
    setActiveReplayId(null);
    setGoalToastClip(null);
    setEmoteWheelOpen(false);
    setProfile(null);
    setScreen('LOGIN');
  };

  // Initialize isolated 60FPS Game Loop + WebSocket Multiplayer Adapter when entering PLAYING
  useEffect(() => {
    if (screen !== 'PLAYING' || !profile) return;

    const input = new InputManager();
    const renderer = new PixelRenderer();
    let voice: VoiceChatManager | null = null;
    const replayRecorder = new GoalReplayRecorder({
      onClipReady: (clip, allClips) => {
        setGoalReplays(allClips);
        setGoalToastClip(clip);
        if (goalToastTimerRef.current) {
          window.clearTimeout(goalToastTimerRef.current);
        }
        goalToastTimerRef.current = window.setTimeout(() => {
          setGoalToastClip((cur) => (cur?.id === clip.id ? null : cur));
        }, 7000);
      },
      onClipsCleared: () => {
        setGoalReplays([]);
        setActiveReplayId(null);
        setGoalToastClip(null);
      },
    });
    replayRecorderRef.current = replayRecorder;
    const adapter = new WebSocketNetworkAdapter(profile, {
      onOpenNpc: (npc: LobbyNpc) => {
        setActiveNpcModal(npc.id);
      },
      onOpenShop: () => {
        setShowShopModal(true);
      },
      onOpenControlRoom: () => {
        openControlRoomSafe();
      },
      onOpenRefRack: () => {
        setShowRefKitModal(true);
      },
      onToggleBoothMic: () => {
        handleToggleBoothMicRef.current();
      },
      onOpenBoothNotebook: () => {
        setShowBoothNotebook(true);
      },
      onOpenBoothScreen: () => {
        setShowBoothScreen(true);
      },
      onOpenFanStore: () => {
        setShowFanStoreModal(true);
      },
      onOpenRestaurant: () => {
        setShowRestaurantModal(true);
      },
      onOpenPyScreen: (scr) => {
        soundEngine.click();
        setActivePyScreen(scr);
      },
      onControlDenied: (msg) => {
        triggerControlToast(msg);
      },
      onQueueStatus: (info) => {
        setQueueStatus(info);
      },
      onConnectionChange: (connected) => {
        setWsConnected(connected);
      },
      onChatHistory: (messages) => {
        setChatMessages(messages.slice(-35));
        setUnreadChat(0);
      },
      onChatMessage: (message) => {
        setChatMessages((prev) =>
          prev.some((m) => m.id === message.id) ? prev : [...prev.slice(-34), message]
        );
        if (!chatOpenRef.current) {
          setUnreadChat((u) => Math.min(99, u + 1));
        }
      },
      onAccountSync: (sync) => {
        const cur = profileRef.current;
        if (!cur) return;
        const next: PlayerProfile = {
          ...cur,
          rank: sync.rank,
          rankLabel: sync.rankLabel,
          rankColors: sync.rankColors,
          isOp: sync.isOp,
          ...(sync.coins !== undefined ? { coins: sync.coins } : {}),
        };
        profileRef.current = next;
        setProfile(next);
        void authAdapter.saveProfile(next);
      },
      onRanksCatalog: (ranks) => {
        setRanksCatalog(ranks);
      },
      onKicked: (reason) => {
        setKickedReason(reason);
        setScreen('LOGIN');
      },
      onVoicePeers: (peers) => {
        voice?.syncPeers(peers);
      },
      onVoicePeerJoined: (peerId) => {
        voice?.handlePeerJoined(peerId);
      },
      onVoicePeerLeft: (peerId) => {
        voice?.handlePeerLeft(peerId);
      },
      onVoiceSignal: (fromId, signalType, data) => {
        void voice?.handleSignal(fromId, signalType, data);
      },
      onMatchRewards: ({ coins, win, goals, kills }) => {
        const cur = profileRef.current;
        if (!cur) return;
        const next: PlayerProfile = {
          ...cur,
          coins: cur.coins + coins,
          wins: cur.wins + (win ? 1 : 0),
          goals: cur.goals + goals,
          kills: cur.kills + kills,
          matchesPlayed: cur.matchesPlayed + 1,
        };
        setProfile(next);
        authAdapter.saveProfile(next);
      },
    });
    voice = new VoiceChatManager(profile.id, (targetId, signalType, data) =>
      adapter.sendVoiceSignal(targetId, signalType, data)
    );

    inputRef.current = input;
    rendererRef.current = renderer;
    adapterRef.current = adapter;
    voiceRef.current = voice;

    setHud(adapter.simulation.buildHudSnapshot(1, profile));

    const handleEsc = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA';

      if (e.code === 'Escape') {
        if (replayStateRef.current.clip) {
          e.preventDefault();
          setActiveReplayId(null);
          return;
        }
        if (emoteWheelOpenRef.current) {
          e.preventDefault();
          setEmoteWheelOpen(false);
          return;
        }
        if (chatOpenRef.current) {
          setChatOpen(false);
          return;
        }
        if (activeCityNpcIdRef.current) {
          setActiveCityNpcId(null);
          return;
        }
        setActiveNpcModal((prevNpc) => {
          if (prevNpc) return null;
          setActivePyScreen((prevPyScr) => {
            if (prevPyScr) return null;
            setShowFanStoreModal((prevStore) => {
              if (prevStore) return false;
              setShowRestaurantModal((prevRest) => {
                if (prevRest) return false;
                setShowBoothNotebook((prevNb) => {
                  if (prevNb) return false;
                  setShowBoothScreen((prevScr) => {
                    if (prevScr) return false;
                    setShowPyZoneModal((prevZone) => {
                      if (prevZone) return false;
                      setShowRefKitModal((prevRef) => {
                        if (prevRef) return false;
                        setShowControlModal((prevCtrl) => {
                          if (prevCtrl) return false;
                          setShowShopModal((prevShop) => {
                            if (prevShop) return false;
                            setShowSettingsModal((prevSet) => {
                              if (prevSet) return false;
                              setShowStadiumModal((prevStad) => {
                                if (prevStad) return false;
                                setShowPauseModal((p) => !p);
                                return false;
                              });
                              return false;
                            });
                            return false;
                          });
                          return false;
                        });
                        return false;
                      });
                      return false;
                    });
                    return false;
                  });
                  return false;
                });
                return false;
              });
              return false;
            });
            return null;
          });
          return null;
        });
      }
      if (!inInput && emoteWheelOpenRef.current && e.code.startsWith('Digit')) {
        const idx = Number(e.code.slice(5)) - 1;
        const activeList = emoteCategoryRef.current === 'cheer' ? CHEER_EMOTE_LIST : NORMAL_EMOTE_LIST;
        if (idx >= 0 && idx < activeList.length) {
          e.preventDefault();
          soundEngine.pickup();
          adapter.sendEmote(
            activeList[idx].id,
            emoteCategoryRef.current === 'cheer' ? cheerFlagIdRef.current : undefined
          );
          setEmoteWheelOpen(false);
          return;
        }
      }
      if (
        !inInput &&
        !chatOpenRef.current &&
        !emoteWheelOpenRef.current &&
        !replayStateRef.current.clip &&
        adapter.simulation.mode === 'POTATOLIGA_PYARENA' &&
        adapter.simulation.getHuman()?.pyRefKit &&
        (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3')
      ) {
        const blocked =
          Boolean(activeNpcModalRef.current) ||
          showSettingsRef.current ||
          showPauseRef.current ||
          showShopRef.current ||
          showStadiumRef.current ||
          showControlRef.current ||
          showPyZoneRef.current ||
          showRefKitRef.current ||
          showBoothNotebookRef.current ||
          showBoothScreenRef.current ||
          showFanStoreRef.current ||
          showRestaurantRef.current ||
          Boolean(activePyScreenRef.current) ||
          Boolean(queueStatusRef.current);
        if (!blocked) {
          e.preventDefault();
          soundEngine.unlock();
          if (e.code === 'Digit1') adapter.triggerRefAction('yellow');
          else if (e.code === 'Digit2') adapter.triggerRefAction('red');
          else if (e.code === 'Digit3') adapter.triggerRefAction('whistle');
          return;
        }
      }
      if (!inInput && !chatOpenRef.current && !replayStateRef.current.clip && e.code === 'KeyG') {
        const blocked =
          Boolean(activeNpcModalRef.current) ||
          showSettingsRef.current ||
          showPauseRef.current ||
          showShopRef.current ||
          showStadiumRef.current ||
          showControlRef.current ||
          showPyZoneRef.current ||
          showRefKitRef.current ||
          showBoothNotebookRef.current ||
          showBoothScreenRef.current ||
          showFanStoreRef.current ||
          showRestaurantRef.current ||
          Boolean(activePyScreenRef.current) ||
          Boolean(queueStatusRef.current);
        if (!blocked) {
          e.preventDefault();
          setEmoteWheelOpen((prev) => !prev);
          return;
        }
      }
      if (!inInput && replayStateRef.current.clip) {
        if (e.code === 'Space') {
          e.preventDefault();
          setReplayPlaying((p) => {
            if (!p && replayStateRef.current.clip && replayStateRef.current.time >= replayStateRef.current.clip.duration - 0.02) {
              replayStateRef.current.time = 0;
              setReplayUiTime(0);
            }
            return !p;
          });
          return;
        }
        if (e.code === 'ArrowLeft') {
          e.preventDefault();
          const nextT = Math.max(0, replayStateRef.current.time - 0.5);
          replayStateRef.current.time = nextT;
          setReplayUiTime(nextT);
          return;
        }
        if (e.code === 'ArrowRight' && replayStateRef.current.clip) {
          e.preventDefault();
          const nextT = Math.min(replayStateRef.current.clip.duration, replayStateRef.current.time + 0.5);
          replayStateRef.current.time = nextT;
          setReplayUiTime(nextT);
          return;
        }
      }
      if (!inInput && !chatOpenRef.current && e.code === 'KeyR') {
        if (replayStateRef.current.clip) {
          e.preventDefault();
          setActiveReplayId(null);
          return;
        }
        const clips = replayRecorder.getClips();
        if (clips.length > 0) {
          e.preventDefault();
          const latest = clips[clips.length - 1];
          replayStateRef.current.time = 0;
          setReplayUiTime(0);
          setReplayPlaying(true);
          setActiveReplayId(latest.id);
          setGoalToastClip(null);
          return;
        }
      }
      if (!inInput && !chatOpenRef.current && !replayStateRef.current.clip && (e.code === 'KeyT' || e.code === 'Enter')) {
        const blocked =
          Boolean(activeNpcModalRef.current) ||
          showSettingsRef.current ||
          showPauseRef.current ||
          showShopRef.current ||
          showStadiumRef.current ||
          showControlRef.current ||
          showPyZoneRef.current ||
          showRefKitRef.current ||
          showBoothNotebookRef.current ||
          showBoothScreenRef.current ||
          showFanStoreRef.current ||
          showRestaurantRef.current ||
          Boolean(activePyScreenRef.current) ||
          Boolean(queueStatusRef.current);
        if (!blocked) {
          e.preventDefault();
          setUnreadChat(0);
          setChatOpen(true);
        }
      }
      if (!inInput && !replayStateRef.current.clip && e.code === 'KeyM' && adapter.simulation.mode === 'OPEN_WORLD') {
        setShowStadiumModal((s) => !s);
      }
      if (
        !inInput &&
        !chatOpenRef.current &&
        !emoteWheelOpenRef.current &&
        !replayStateRef.current.clip &&
        !adapter.simulation.world.isVoidWorld &&
        e.code === 'KeyC'
      ) {
        const blocked =
          Boolean(activeNpcModalRef.current) ||
          showSettingsRef.current ||
          showPauseRef.current ||
          showShopRef.current ||
          showStadiumRef.current ||
          showControlRef.current ||
          showPyZoneRef.current ||
          showRefKitRef.current ||
          showBoothNotebookRef.current ||
          showBoothScreenRef.current ||
          showFanStoreRef.current ||
          showRestaurantRef.current ||
          Boolean(activePyScreenRef.current) ||
          Boolean(queueStatusRef.current);
        if (!blocked) {
          e.preventDefault();
          soundEngine.click();
          setBallCam((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleEsc);

    const handleGlobalPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.button === 0) {
        input.releaseActionCharge();
      }
    };
    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('pointercancel', handleGlobalPointerUp);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAcc = 0;
    let replayUiSyncAcc = 0;
    let lastHudDigest = '';
    let cachedCanvas: HTMLCanvasElement | null = null;
    let cachedCtx: CanvasRenderingContext2D | null = null;

    let cachedViewW = Math.max(1, Math.round(window.innerWidth));
    let cachedViewH = Math.max(1, Math.round(window.innerHeight));
    const broadcastSpeakerSet = new Set<string>();
    const syncCanvasSize = () => {
      const c = canvasRef.current;
      cachedViewW = Math.max(1, Math.round(c?.clientWidth || window.innerWidth));
      cachedViewH = Math.max(1, Math.round(c?.clientHeight || window.innerHeight));
      if (c && (c.width !== cachedViewW || c.height !== cachedViewH)) {
        c.width = cachedViewW;
        c.height = cachedViewH;
      }
    };
    window.addEventListener('resize', syncCanvasSize);
    syncCanvasSize();

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0.001, Math.min(rawDt, 0.05));

      const canvas = canvasRef.current;
      if (canvas) {
        if (canvas !== cachedCanvas) {
          cachedCanvas = canvas;
          cachedCtx = canvas.getContext('2d', { alpha: false });
          syncCanvasSize();
        } else if (canvas.width !== cachedViewW || canvas.height !== cachedViewH) {
          canvas.width = cachedViewW;
          canvas.height = cachedViewH;
        }

        input.setHoldToShoot(!adapter.simulation.world.isVoidWorld);

        const activeReplay = replayStateRef.current.clip;
        const modalOpen =
          Boolean(activeNpcModalRef.current) ||
          showSettingsRef.current ||
          showPauseRef.current ||
          showShopRef.current ||
          showStadiumRef.current ||
          showControlRef.current ||
          showPyZoneRef.current ||
          showRefKitRef.current ||
          showBoothNotebookRef.current ||
          showBoothScreenRef.current ||
          showFanStoreRef.current ||
          showRestaurantRef.current ||
          Boolean(activeReplay) ||
          emoteWheelOpenRef.current ||
          Boolean(queueStatusRef.current) ||
          chatOpenRef.current;

        const consumed = modalOpen
          ? {
              moveX: 0,
              moveY: 0,
              sprint: false,
              actionJustPressed: false,
              placeJustPressed: false,
              interactJustPressed: false,
              hotbarSlot: hotbarSlotRef.current,
            }
          : input.consumeInput();

        if (!modalOpen && adapter.simulation.mode === 'AHLAM_ALASR' && aimAngleRef.current !== null) {
          consumed.aimAngle = aimAngleRef.current;
        }

        if (!modalOpen && consumed.hotbarSlot !== hotbarSlotRef.current) {
          setHotbarSlot(consumed.hotbarSlot);
        }

        adapter.sendInput(consumed, dt);
        replayRecorder.step(adapter.simulation, dt);

        const humanEntity = adapter.simulation.getHuman();
        let broadcastSpeakerIds: Set<string> | undefined;
        const commentatorId =
          adapter.simulation.mode === 'POTATOLIGA_PYARENA'
            ? adapter.simulation.pyArena?.commentatorId
            : null;
        if (commentatorId) {
          broadcastSpeakerSet.clear();
          broadcastSpeakerSet.add(commentatorId);
          broadcastSpeakerIds = broadcastSpeakerSet;
        }
        const voiceLevels =
          voice && humanEntity
            ? voice.updateSpatialPositions(
                humanEntity.x,
                humanEntity.y,
                adapter.simulation.players,
                broadcastSpeakerIds
              )
            : undefined;

        const shotChargeRatio =
          !modalOpen && !adapter.simulation.world.isVoidWorld ? input.getShotChargeRatio() : 0;

        if (cachedCtx) {
          if (activeReplay) {
            if (replayStateRef.current.playing) {
              const nextT = replayStateRef.current.time + dt * replayStateRef.current.speed;
              if (nextT >= activeReplay.duration) {
                replayStateRef.current.time = activeReplay.duration;
                replayStateRef.current.playing = false;
                setReplayPlaying(false);
                setReplayUiTime(activeReplay.duration);
              } else {
                replayStateRef.current.time = nextT;
              }
            }
            replayUiSyncAcc += dt;
            if (replayUiSyncAcc >= 0.05) {
              replayUiSyncAcc = 0;
              setReplayUiTime(replayStateRef.current.time);
            }
            renderer.renderReplay(
              cachedCtx,
              canvas.width,
              canvas.height,
              adapter.simulation,
              activeReplay,
              replayStateRef.current.time,
              replayStateRef.current.cameraFocus,
              npcNamesRef.current,
              dt
            );
          } else {
            renderer.render(
              cachedCtx,
              canvas.width,
              canvas.height,
              adapter.simulation,
              npcNamesRef.current,
              voiceLevels,
              dt,
              shotChargeRatio,
              ballCamRef.current
            );
          }

          // Sync live YouTube LED screen DOM overlays 1:1 with stadium screen world coordinates using integer pixels & wide hysteresis
          const syncWorldVideo = (
            el: HTMLDivElement | null,
            wx: number,
            wy: number,
            w: number,
            h: number,
            shouldShow: boolean,
            inViewRef: React.MutableRefObject<boolean>,
            setInView: React.Dispatch<React.SetStateAction<boolean>>
          ) => {
            const sx = Math.round(wx + renderer.renderOffsetX);
            const sy = Math.round(wy + renderer.renderOffsetY);
            const enterMargin = 160;
            const exitMargin = 460;
            const margin = inViewRef.current ? exitMargin : enterMargin;
            const onScreen =
              shouldShow &&
              sx + w > -margin &&
              sx < canvas.width + margin &&
              sy + h > -margin &&
              sy < canvas.height + margin;
            if (inViewRef.current !== onScreen) {
              inViewRef.current = onScreen;
              setInView(onScreen);
            }
            if (!el) return;
            const strictlyVisible =
              onScreen &&
              sx + w > -24 &&
              sx < canvas.width + 24 &&
              sy + h > -24 &&
              sy < canvas.height + 24;
            if (strictlyVisible) {
              const lastX = el.dataset.lx;
              const lastY = el.dataset.ly;
              const sxStr = String(sx);
              const syStr = String(sy);
              if (lastX !== sxStr || lastY !== syStr) {
                el.dataset.lx = sxStr;
                el.dataset.ly = syStr;
                el.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
              }
              if (el.dataset.vis !== '1') {
                el.dataset.vis = '1';
                el.style.visibility = 'visible';
              }
            } else if (el.dataset.vis !== '0') {
              el.dataset.vis = '0';
              el.style.visibility = 'hidden';
            }
          };

          const paState = adapter.simulation.mode === 'POTATOLIGA_PYARENA' ? adapter.simulation.pyArena : undefined;
          const nowEpochMs = Date.now();
          const hideWorldScreens = Boolean(activeReplay) || Boolean(activePyScreenRef.current);
          const cornerGoalActive = Boolean(
            paState?.cornerScreen && nowEpochMs < (paState.cornerScreen.goalAnimUntil || 0)
          );
          syncWorldVideo(
            cornerScreenDomRef.current,
            2630,
            640,
            288,
            162,
            Boolean(!hideWorldScreens && paState?.cornerScreen?.mode === 'youtube' && paState.cornerScreen.youtubeVideoId && !cornerGoalActive),
            cornerVideoInViewRef,
            setCornerVideoInView
          );
          syncWorldVideo(
            exteriorScreenDomRef.current,
            1500,
            2024,
            240,
            135,
            Boolean(!hideWorldScreens && paState?.exteriorScreen?.mode === 'youtube' && paState.exteriorScreen.youtubeVideoId),
            exteriorVideoInViewRef,
            setExteriorVideoInView
          );
        }

        hudSyncAcc += dt;
        if (hudSyncAcc >= 0.14 && profileRef.current) {
          hudSyncAcc = 0;
          const digest = adapter.simulation.buildHudDigest(consumed.hotbarSlot, profileRef.current);
          if (digest !== lastHudDigest) {
            lastHudDigest = digest;
            setHud(adapter.simulation.buildHudSnapshot(consumed.hotbarSlot, profileRef.current));
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncCanvasSize);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('pointercancel', handleGlobalPointerUp);
      if (goalToastTimerRef.current) {
        window.clearTimeout(goalToastTimerRef.current);
      }
      if (controlToastTimerRef.current) {
        window.clearTimeout(controlToastTimerRef.current);
      }
      replayRecorderRef.current = null;
      input.destroy();
      adapter.destroy();
      voice?.destroy();
      voiceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const activeNpcModalRef = useRef(activeNpcModal);
  activeNpcModalRef.current = activeNpcModal;
  const showSettingsRef = useRef(showSettingsModal);
  showSettingsRef.current = showSettingsModal;
  const showPauseRef = useRef(showPauseModal);
  showPauseRef.current = showPauseModal;
  const showShopRef = useRef(showShopModal);
  showShopRef.current = showShopModal;
  const showStadiumRef = useRef(showStadiumModal);
  showStadiumRef.current = showStadiumModal;
  const showControlRef = useRef(showControlModal);
  showControlRef.current = showControlModal;
  const showPyZoneRef = useRef(showPyZoneModal);
  showPyZoneRef.current = showPyZoneModal;
  const showRefKitRef = useRef(showRefKitModal);
  showRefKitRef.current = showRefKitModal;
  const showBoothNotebookRef = useRef(showBoothNotebook);
  showBoothNotebookRef.current = showBoothNotebook;
  const showBoothScreenRef = useRef(showBoothScreen);
  showBoothScreenRef.current = showBoothScreen;
  const showFanStoreRef = useRef(showFanStoreModal);
  showFanStoreRef.current = showFanStoreModal;
  const showRestaurantRef = useRef(showRestaurantModal);
  showRestaurantRef.current = showRestaurantModal;
  const activeCityNpcIdRef = useRef(activeCityNpcId);
  activeCityNpcIdRef.current = activeCityNpcId;
  const activePyScreenRef = useRef(activePyScreen);
  activePyScreenRef.current = activePyScreen;
  const ballCamRef = useRef(ballCam);
  ballCamRef.current = ballCam;
  const queueStatusRef = useRef(queueStatus);
  queueStatusRef.current = queueStatus;
  const chatOpenRef = useRef(chatOpen);
  chatOpenRef.current = chatOpen;
  const emoteWheelOpenRef = useRef(emoteWheelOpen);
  emoteWheelOpenRef.current = emoteWheelOpen;
  const emoteCategoryRef = useRef(emoteCategory);
  emoteCategoryRef.current = emoteCategory;
  const cheerFlagIdRef = useRef(cheerFlagId);
  cheerFlagIdRef.current = cheerFlagId;
  const hotbarSlotRef = useRef(hotbarSlot);
  hotbarSlotRef.current = hotbarSlot;
  const aimAngleRef = useRef<number | null>(null);

  const activeReplayClip = useMemo(
    () => goalReplays.find((c) => c.id === activeReplayId) || null,
    [goalReplays, activeReplayId]
  );

  replayStateRef.current.clip = activeReplayClip;
  replayStateRef.current.playing = replayPlaying;
  replayStateRef.current.speed = replaySpeed;
  replayStateRef.current.cameraFocus = replayCameraFocus;

  const openReplayClip = useCallback((clip: GoalReplayClip) => {
    replayStateRef.current.time = 0;
    setReplayUiTime(0);
    setReplayPlaying(true);
    setEmoteWheelOpen(false);
    setActiveReplayId(clip.id);
    setGoalToastClip(null);
  }, []);

  const isAnyModalOpen =
    Boolean(activeNpcModal) ||
    showSettingsModal ||
    showPauseModal ||
    showShopModal ||
    showStadiumModal ||
    showControlModal ||
    showPyZoneModal ||
    showRefKitModal ||
    showBoothNotebook ||
    showBoothScreen ||
    showFanStoreModal ||
    showRestaurantModal ||
    Boolean(activeCityNpcId) ||
    Boolean(activePyScreen) ||
    showVoiceRulesModal ||
    emoteWheelOpen ||
    Boolean(activeReplayClip) ||
    Boolean(queueStatus) ||
    chatOpen;

  const isAnyModalOpenRef = useRef(isAnyModalOpen);
  isAnyModalOpenRef.current = isAnyModalOpen;

  useEffect(() => {
    inputRef.current?.clear();
  }, [isAnyModalOpen]);

  // Close Sports City NPC dialog when leaving OPEN_WORLD
  useEffect(() => {
    if (hud?.mode !== 'OPEN_WORLD' && activeCityNpcId) {
      setActiveCityNpcId(null);
    }
  }, [hud?.mode, activeCityNpcId]);

  // Talk to nearby Sports City NPC with [E]
  useEffect(() => {
    const onCityKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'KeyE' || e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (hud?.mode === 'OPEN_WORLD' && hud.nearbyCityNpcId && !isAnyModalOpenRef.current) {
        e.preventDefault();
        soundEngine.click();
        setActiveCityNpcId(hud.nearbyCityNpcId);
      }
    };
    window.addEventListener('keydown', onCityKeyDown);
    return () => window.removeEventListener('keydown', onCityKeyDown);
  }, [hud?.mode, hud?.nearbyCityNpcId]);

  const applyCityProfileUpdate = useCallback((patch: (cur: PlayerProfile) => PlayerProfile) => {
    const cur = profileRef.current;
    if (!cur) return;
    const next = patch(cur);
    profileRef.current = next;
    setProfile(next);
    void authAdapter.saveProfile(next);
    adapterRef.current?.updateProfile(next);
  }, []);

  micEnabledRef.current = micEnabled;

  const setMicActive = useCallback(
    async (enable: boolean) => {
      const v = voiceRef.current;
      if (!v) return;
      v.unlockAudio();
      const res = await v.setMicEnabled(enable);
      if (!res.ok) {
        setMicEnabled(false);
        setMicErrorMsg(t.micError);
        window.setTimeout(() => setMicErrorMsg(null), 3500);
      } else {
        setMicEnabled(enable);
        setMicErrorMsg(null);
      }
    },
    [t.micError]
  );
  setMicActiveRef.current = setMicActive;

  const handleSelectMode = (mode: GameModeId, stadiumIndex?: number) => {
    setActiveNpcModal(null);
    adapterRef.current?.joinMode(mode, stadiumIndex);
  };

  const cancelQueue = () => {
    soundEngine.click();
    adapterRef.current?.cancelQueue();
  };

  if (screen === 'LOGIN') {
    return (
      <>
        <LoginScreen
          lang={lang}
          muted={muted}
          onToggleLang={toggleLang}
          onToggleMute={toggleMute}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onGoogleLogin={handleGoogleLogin}
          onGuest={handleGuest}
          errorMsg={authError || kickedReason}
        />
        {showIntro && <PPIntroSplash onDone={handleIntroDone} />}
      </>
    );
  }

  if (screen === 'CUSTOMIZE' && profile) {
    return (
      <>
        <CustomizeModal
          lang={lang}
          profile={profile}
          onSave={handleSaveProfile}
          onLogout={handleLogout}
        />
        {showIntro && <PPIntroSplash onDone={handleIntroDone} />}
      </>
    );
  }

  const isVoidWorld = Boolean(adapterRef.current?.simulation.world.isVoidWorld);
  const isLobby = hud?.mode === 'LOBBY';

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 w-full h-full overflow-hidden bg-[#0e141b]">
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          if (isAnyModalOpen || !inputRef.current) return;
          if (
            (e.button === 0 || e.pointerType === 'touch') &&
            adapterRef.current?.simulation.mode === 'POTATOLIGA_PYARENA' &&
            rendererRef.current &&
            canvasRef.current
          ) {
            const { x: wx, y: wy } = rendererRef.current.screenToWorld(
              canvasRef.current,
              e.clientX,
              e.clientY
            );
            const isHomeKitClick =
              (wx >= 1630 && wx <= 1776 && wy >= 80 && wy <= 176) ||
              (wx >= 1492 && wx <= 1800 && wy >= 34 && wy <= 106) ||
              (wx >= 1756 && wx <= 1806 && wy >= 106 && wy <= 312);
            if (isHomeKitClick) {
              adapterRef.current.equipPyArenaKit('A');
              return;
            }
            const isAwayKitClick =
              (wx >= 2064 && wx <= 2210 && wy >= 80 && wy <= 176) ||
              (wx >= 2042 && wx <= 2348 && wy >= 34 && wy <= 106) ||
              (wx >= 2034 && wx <= 2088 && wy >= 106 && wy <= 312);
            if (isAwayKitClick) {
              adapterRef.current.equipPyArenaKit('B');
              return;
            }
            const isRefRackClick = wx >= 880 && wx <= 1020 && wy >= 72 && wy <= 160;
            if (isRefRackClick) {
              soundEngine.click();
              setShowRefKitModal(true);
              return;
            }
            const isBoothMicClick = wx >= 972 && wx <= 1020 && wy >= 644 && wy <= 694;
            const isBoothScreenClick = wx >= 1026 && wx <= 1094 && wy >= 640 && wy <= 692;
            const isBoothNotebookClick = wx >= 1104 && wx <= 1152 && wy >= 644 && wy <= 694;
            if (isBoothMicClick || isBoothScreenClick || isBoothNotebookClick) {
              const human = adapterRef.current.simulation.getHuman();
              if (!human || !adapterRef.current.simulation.isPlayerInCommentaryBooth(human)) {
                soundEngine.click();
                triggerControlToast(t.commentaryWalkInsideHint);
                return;
              }
              if (isBoothMicClick) {
                handleToggleBoothMic();
              } else if (isBoothScreenClick) {
                soundEngine.click();
                setShowBoothScreen(true);
              } else {
                soundEngine.click();
                setShowBoothNotebook(true);
              }
              return;
            }
            const isFanStoreClick =
              (wx >= 2344 && wx <= 2566 && wy >= 2100 && wy <= 2255) ||
              (wx >= 1616 && wx <= 1744 && wy >= 2596 && wy <= 2680);
            if (isFanStoreClick) {
              soundEngine.click();
              setShowFanStoreModal(true);
              return;
            }
            const isRestaurantClick = wx >= 2430 && wx <= 2770 && wy >= 2515 && wy <= 2625;
            if (isRestaurantClick) {
              soundEngine.click();
              setShowRestaurantModal(true);
              return;
            }
            const isCornerScreenClick = wx >= 2622 && wx <= 2926 && wy >= 632 && wy <= 822;
            if (isCornerScreenClick) {
              soundEngine.click();
              setActivePyScreen('corner');
              return;
            }
            const isExteriorScreenClick = wx >= 1492 && wx <= 1748 && wy >= 2012 && wy <= 2208;
            if (isExteriorScreenClick) {
              soundEngine.click();
              setActivePyScreen('exterior');
              return;
            }
          }
          if (e.pointerType === 'touch') return;
          if (e.button === 0) {
            const curMode = adapterRef.current?.simulation.mode;
            if (
              adapterRef.current?.simulation.world.isVoidWorld ||
              curMode === 'AHLAM_ALASR' ||
              curMode === 'ROCKET_GHALABA' ||
              curMode === 'SHROOM_RUSH' ||
              curMode === 'HOT_POTATO_SPORE'
            ) {
              inputRef.current.triggerAction();
            } else {
              inputRef.current.startActionCharge();
            }
          }
          if (e.button === 2) inputRef.current.triggerPlace();
        }}
        onPointerMove={(e) => {
          if (
            adapterRef.current?.simulation.mode === 'AHLAM_ALASR' &&
            rendererRef.current &&
            canvasRef.current
          ) {
            const human = adapterRef.current.simulation.getHuman();
            if (human) {
              const { x: wx, y: wy } = rendererRef.current.screenToWorld(
                canvasRef.current,
                e.clientX,
                e.clientY
              );
              aimAngleRef.current = Math.atan2(wy - human.y, wx - human.x);
            }
          }
        }}
        onPointerUp={(e) => {
          if (e.pointerType !== 'touch' && e.button === 0) {
            inputRef.current?.releaseActionCharge();
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full block"
      />

      {hud?.mode === 'POTATOLIGA_PYARENA' && hud.pyArena && (
        <PyArenaWorldScreenVideos
          lang={lang}
          pyArena={hud.pyArena}
          cornerVisible={cornerVideoInView}
          exteriorVisible={exteriorVideoInView}
          cornerElRef={cornerScreenDomRef}
          exteriorElRef={exteriorScreenDomRef}
          onOpenScreen={(scr) => {
            soundEngine.click();
            setActivePyScreen(scr);
          }}
        />
      )}

      {/* Simplified Cool-Toned Top Controls Dock (horizontally swipeable & draggable) */}
      <div
        ref={topBarRef}
        onPointerDown={(e) => {
          if (e.pointerType === 'touch') return;
          const el = topBarRef.current;
          if (!el) return;
          topBarDragRef.current = {
            active: true,
            startX: e.clientX,
            scrollLeft: el.scrollLeft,
            dragged: false,
          };
        }}
        onPointerMove={(e) => {
          const st = topBarDragRef.current;
          const el = topBarRef.current;
          if (!st.active || !el) return;
          const dx = e.clientX - st.startX;
          if (Math.abs(dx) > 6) {
            st.dragged = true;
            el.scrollLeft = st.scrollLeft - dx;
          }
        }}
        onPointerUp={() => {
          topBarDragRef.current.active = false;
        }}
        onPointerCancel={() => {
          topBarDragRef.current.active = false;
        }}
        onClickCapture={(e) => {
          if (topBarDragRef.current.dragged) {
            e.preventDefault();
            e.stopPropagation();
            topBarDragRef.current.dragged = false;
          }
        }}
        onWheel={(e) => {
          const el = topBarRef.current;
          if (el && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            el.scrollLeft += e.deltaY;
          }
        }}
        className={`fixed top-2.5 inset-x-2.5 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:max-w-[96vw] z-20 items-center gap-1.5 overflow-x-auto flex-nowrap touch-pan-x no-scrollbar bg-[#0b1322]/94 border border-cyan-300/20 rounded-xl px-1.5 py-1 shadow-[0_8px_24px_rgba(2,6,23,0.45)] pointer-events-auto ${
          activeReplayClip ? 'hidden' : 'flex'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            setShowPauseModal(true);
          }}
          className="h-8 w-8 rounded-lg bg-slate-800/85 hover:bg-slate-700 border border-slate-600/45 shrink-0 flex items-center justify-center text-sky-200 transition-colors cursor-pointer"
          aria-label="Menu"
        >
          <Pause className="w-3.5 h-3.5" />
        </button>

        {isLobby && (
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              setShowSettingsModal(true);
            }}
            className="h-8 px-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 shrink-0 flex items-center gap-1.5 text-[11px] font-bold text-sky-100 transition-colors cursor-pointer"
            title={t.customizeBtn}
          >
            <Palette className="w-3.5 h-3.5 text-cyan-300" />
            <span className="whitespace-nowrap">{t.customizeBtn}</span>
          </button>
        )}

        {hud?.mode === 'OPEN_WORLD' && (
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              setShowStadiumModal(true);
            }}
            className="h-8 px-2.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 shrink-0 flex items-center gap-1.5 text-[11px] font-bold text-teal-100 transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-teal-300" />
            <span className="whitespace-nowrap">
              {t.stadiumLabel} #{hud.activeStadiumIndex + 1}/20
            </span>
          </button>
        )}

        {hud?.mode === 'POTATOLIGA_PYARENA' && (
          <>
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                setShowPyZoneModal(true);
              }}
              className="h-8 px-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 shrink-0 flex items-center gap-1.5 text-[11px] font-bold text-sky-100 transition-colors cursor-pointer"
              title={lang === 'ar' ? 'مناطق الملعب' : 'Arena Zones'}
            >
              <Compass className="w-3.5 h-3.5 text-cyan-300" />
              <span className="whitespace-nowrap">
                {lang === 'ar' ? 'المناطق' : 'Zones'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openControlRoomSafe('fx')}
              className="h-8 px-2.5 rounded-lg bg-teal-500/25 hover:bg-teal-500/35 border border-teal-400/45 shrink-0 flex items-center gap-1.5 text-[11px] font-bold text-teal-100 transition-colors cursor-pointer"
              title={t.controlRoomTitle}
            >
              <Sliders className="w-3.5 h-3.5 text-teal-300" />
              <span className="whitespace-nowrap">{t.controlRoomBtn}</span>
            </button>

            {canAccessPyArenaVip(profile?.rank, profile?.isOp) && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  setVipBroadcastOn((v) => !v);
                }}
                className={`h-8 px-2.5 rounded-lg border shrink-0 flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  vipBroadcastOn
                    ? 'bg-indigo-400 border-indigo-200 text-slate-950'
                    : 'bg-indigo-500/20 hover:bg-indigo-500/30 border-indigo-400/40 text-indigo-100'
                }`}
                title={t.vipBroadcastBtn}
              >
                <Tv className="w-3.5 h-3.5" />
                <span className="whitespace-nowrap">{t.vipBroadcastBtn}</span>
              </button>
            )}
          </>
        )}

        {!isVoidWorld && hud && (
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              setBallCam((prev) => !prev);
            }}
            title={`${t.ballCamBtn} [C]`}
            className={`h-8 px-2 rounded-lg border shrink-0 flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
              ballCam
                ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/45 text-sky-100'
            }`}
          >
            <Camera className={`w-3.5 h-3.5 ${ballCam ? 'text-slate-950' : 'text-cyan-300'}`} />
            <span className="hidden sm:inline whitespace-nowrap">{t.ballCamBtn}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            voiceRef.current?.unlockAudio();
            setChatOpen((prev) => {
              const next = !prev;
              if (next) setUnreadChat(0);
              return next;
            });
          }}
          className={`relative h-8 px-2.5 rounded-lg border shrink-0 flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            chatOpen
              ? 'bg-sky-400 border-sky-200 text-slate-950'
              : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/45 text-sky-100'
          }`}
          aria-label={t.chatBtn}
        >
          <MessageSquare className={`w-3.5 h-3.5 ${chatOpen ? 'text-slate-950' : 'text-sky-300'}`} />
          <span className="whitespace-nowrap">{t.chatBtn}</span>
          {!chatOpen && unreadChat > 0 && (
            <span className="font-mono-num rounded-full bg-cyan-400 text-slate-950 text-[10px] font-bold px-1.5 leading-tight">
              {unreadChat}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            setEmoteWheelOpen((prev) => !prev);
          }}
          title={`${t.emotesBtn} [G]`}
          className={`h-8 px-2.5 rounded-lg border shrink-0 flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            emoteWheelOpen
              ? 'bg-indigo-400 border-indigo-200 text-slate-950'
              : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/45 text-sky-100'
          }`}
          aria-label={t.emotesBtn}
        >
          <Smile className={`w-3.5 h-3.5 ${emoteWheelOpen ? 'text-slate-950' : 'text-indigo-300'}`} />
          <span className="whitespace-nowrap">{t.emotesBtn}</span>
        </button>

        {hud?.humanEmoteId && (
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              adapterRef.current?.stopEmote();
            }}
            title={t.stopEmoteBtn}
            className="h-8 px-2.5 rounded-lg bg-rose-500/85 hover:bg-rose-500 border border-rose-300/70 shrink-0 flex items-center gap-1.5 text-[11px] font-bold text-white cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            <span className="whitespace-nowrap">{t.stopEmoteBtn}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            if (!micEnabled && !voiceRulesHidden) {
              voiceRef.current?.unlockAudio();
              setShowVoiceRulesModal(true);
              return;
            }
            void setMicActive(!micEnabled);
          }}
          title={micEnabled ? t.micOn : t.micOff}
          className={`h-8 px-2.5 rounded-lg border shrink-0 flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            micEnabled
              ? 'bg-teal-400 border-teal-200 text-slate-950'
              : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/45 text-sky-100'
          }`}
          aria-label={micEnabled ? t.micOn : t.micOff}
        >
          {micEnabled ? <Mic className="w-3.5 h-3.5 text-slate-950" /> : <MicOff className="w-3.5 h-3.5 text-slate-300" />}
          <span className="hidden sm:inline whitespace-nowrap">{micEnabled ? t.micOn : t.micOff}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            const v = voiceRef.current;
            if (!v) return;
            v.unlockAudio();
            const next = !voiceDeafened;
            v.setDeafened(next);
            setVoiceDeafened(next);
          }}
          title={voiceDeafened ? t.voiceOff : t.voiceOn}
          className={`h-8 w-8 rounded-lg border shrink-0 flex items-center justify-center transition-colors cursor-pointer ${
            voiceDeafened
              ? 'bg-slate-800/85 border-rose-400/50 text-rose-300'
              : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/45 text-teal-300'
          }`}
          aria-label={voiceDeafened ? t.voiceOff : t.voiceOn}
        >
          {voiceDeafened ? <HeadphoneOff className="w-3.5 h-3.5" /> : <Headphones className="w-3.5 h-3.5" />}
        </button>

        {!isLobby && goalReplays.length > 0 && (
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              openReplayClip(goalReplays[goalReplays.length - 1]);
            }}
            className="h-8 px-2.5 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/45 shrink-0 flex items-center gap-1.5 text-[11px] font-bold text-indigo-100 transition-colors cursor-pointer"
            title={t.reviewGoals}
          >
            <Film className="w-3.5 h-3.5 text-indigo-300" />
            <span className="whitespace-nowrap">
              {t.replaysBtn} ({goalReplays.length})
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={copyInviteLink}
          className="h-8 px-2.5 rounded-lg bg-teal-500/25 hover:bg-teal-500/35 border border-teal-400/45 shrink-0 flex items-center gap-1.5 text-[11px] font-bold text-teal-100 transition-colors cursor-pointer"
        >
          {copiedInvite ? <Check className="w-3.5 h-3.5 text-teal-300" /> : <Copy className="w-3.5 h-3.5 text-teal-300" />}
          <span className="whitespace-nowrap">
            {copiedInvite
              ? lang === 'ar'
                ? 'تم'
                : 'Copied'
              : lang === 'ar'
              ? 'دعوة'
              : 'Invite'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            toggleMute();
          }}
          className="h-8 w-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-600/45 shrink-0 flex items-center justify-center text-sky-200 transition-colors cursor-pointer"
          aria-label="Mute"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-300" />}
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            toggleFullscreen();
          }}
          title={fullActive ? t.exitFullscreenBtn : t.fullscreenBtn}
          aria-label={fullActive ? t.exitFullscreenBtn : t.fullscreenBtn}
          className={`h-8 px-2 rounded-lg border shrink-0 flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            fullActive
              ? 'bg-cyan-400 border-cyan-200 text-slate-950'
              : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600/45 text-sky-100'
          }`}
        >
          {fullActive ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5 text-cyan-300" />}
          <span className="hidden sm:inline whitespace-nowrap">
            {fullActive ? t.exitFullscreenBtn : t.fullscreenBtn}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            toggleLang();
          }}
          className="h-8 px-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-600/45 shrink-0 flex items-center gap-1 text-[11px] font-bold text-sky-100 transition-colors cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-sky-300" />
          <span>{lang === 'en' ? 'AR' : 'EN'}</span>
        </button>
      </div>

      {/* Instant Replay Ready Toast when a Goal is Scored */}
      {!activeReplayClip && goalToastClip && !isLobby && hud?.phase !== 'ENDED' && (
        <div className="fixed top-[106px] left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
          <div className="bg-[#0d1118]/95 border-2 border-amber-400 px-3 py-2 flex items-center gap-2.5 shadow-lg">
            <Film className="w-4 h-4 text-amber-300 shrink-0" />
            <div className="text-xs leading-tight">
              <div className="font-bold text-amber-300">
                {t.replayGoalLabel} #{goalToastClip.goalIndex} · {goalToastClip.scorerName}
              </div>
              <div className="text-[10px] text-slate-300">{t.replayGoalBanner}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                openReplayClip(goalToastClip);
              }}
              className="mc-btn px-2.5 py-1.5 text-xs font-bold text-white shrink-0 cursor-pointer"
            >
              {t.watchReplay} {t.replayShortcutHint}
            </button>
            <button
              type="button"
              onClick={() => setGoalToastClip(null)}
              className="text-slate-400 hover:text-white p-1 cursor-pointer"
              aria-label={t.cancel}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Real-Time Room Chat Feed & Input Drawer */}
      {hud && (
        <ChatBox
          lang={lang}
          isLobby={isLobby}
          open={chatOpen}
          messages={chatMessages}
          isOp={Boolean(profile?.isOp || profile?.rank === 'owner')}
          ranksCatalog={ranksCatalog}
          onlineNames={adapterRef.current?.simulation.players.map((p) => p.name) || []}
          onClose={() => setChatOpen(false)}
          onSend={(msgText) => adapterRef.current?.sendChat(msgText)}
        />
      )}

      {/* Horizontal LaLiga-Style Broadcast Scoreboard (replaces old vertical sidebar) */}
      {hud && !activeReplayClip && !expandedFallback && (
        hud.mode === 'POTATOLIGA_PYARENA' && hud.pyArena ? (
          <PyArenaBroadcastScoreboard lang={lang} pyArena={hud.pyArena} />
        ) : (
          <LaLigaScoreboard
            lang={lang}
            hud={hud}
            profile={profile}
            wsConnected={wsConnected}
            hidden={scoreboardHidden}
            copiedInvite={copiedInvite}
            onToggleHidden={toggleScoreboard}
            onCopyInvite={copyInviteLink}
          />
        )
      )}

      {hud && hud.humanIsKeeper && hud.phase === 'PLAYING' && !activeReplayClip && (
        <div className="fixed top-[102px] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="bg-[#0b0e14]/90 border border-amber-400/70 px-3 py-1 text-[11px] font-bold text-amber-300">
            {t.keeperSaving}
          </div>
        </div>
      )}

      {/* Always-accessible floating Stop Emote button whenever a continuous emote is active */}
      {hud?.humanEmoteId && !activeReplayClip && !emoteWheelOpen && (
        <div className="fixed top-[104px] end-3 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              adapterRef.current?.stopEmote();
            }}
            className="bg-rose-700/95 hover:bg-rose-600 border-2 border-rose-300 px-3 py-1.5 text-xs font-bold text-white shadow-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>{t.stopEmoteBtn}</span>
          </button>
        </div>
      )}

      {/* Live Commentary ON AIR Banner in PyArena */}
      {hud?.mode === 'POTATOLIGA_PYARENA' && hud.pyArena?.commentatorId && !activeReplayClip && (
        <div className="fixed top-[104px] start-3 z-20 pointer-events-auto flex items-center gap-2 bg-[#0d1118]/95 border-2 border-red-500 px-2.5 py-1 shadow-lg">
          <Radio className="w-3.5 h-3.5 text-red-400 animate-pulse shrink-0" />
          <span className="text-[11px] font-bold text-red-200 whitespace-nowrap">
            ON AIR · {t.commentaryOnAirBanner}: {hud.pyArena.commentatorName || ''}
          </span>
          {hud.pyArena.commentatorId === profile?.id && (
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                adapterRef.current?.stopPyArenaCommentary();
              }}
              className="bg-red-700 hover:bg-red-600 border border-red-300 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer whitespace-nowrap"
            >
              {t.commentaryMicOff}
            </button>
          )}
        </div>
      )}

      {/* Center Action / Goal / Elimination / Interact Banner */}
      {hud?.bannerText && !activeReplayClip && (
        <div className="fixed top-[108px] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div
            style={{ color: hud.bannerColor }}
            className="font-pixel text-lg sm:text-2xl bg-[#0b0e14]/90 border-2 border-[#05070a] px-5 py-2 drop-shadow-md"
          >
            {hud.bannerText}
          </div>
        </div>
      )}

      {micErrorMsg && (
        <div className="fixed top-[108px] left-1/2 -translate-x-1/2 z-40 pointer-events-none">
          <div className="bg-red-950/95 border-2 border-red-500 px-4 py-2 text-xs font-bold text-red-200">
            {micErrorMsg}
          </div>
        </div>
      )}

      {controlToastMsg && (
        <div className="fixed top-[108px] left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className="bg-red-950/95 border-2 border-red-400 px-5 py-2.5 text-xs sm:text-sm font-bold text-red-100 shadow-xl">
            {controlToastMsg}
          </div>
        </div>
      )}

      {hud?.nearbyNpc && isLobby && !activeNpcModal && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => inputRef.current?.triggerInteract()}
            className="bg-[#0d1118]/95 border-2 border-amber-400 px-4 py-2 text-xs font-bold text-amber-200 shadow-lg cursor-pointer hover:brightness-110"
          >
            {npcNames[hud.nearbyNpc.id]} · {t.interactPrompt}
          </button>
        </div>
      )}

      {hud?.mode === 'OPEN_WORLD' && hud.nearbyCityNpcId && !isAnyModalOpen && (() => {
        const cityNpc = CITY_NPCS.find((n) => n.id === hud.nearbyCityNpcId);
        if (!cityNpc) return null;
        return (
          <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                setActiveCityNpcId(cityNpc.id);
              }}
              className="bg-[#0f172a]/95 border-2 border-amber-400 px-5 py-2.5 text-xs sm:text-sm font-black text-amber-200 shadow-xl cursor-pointer hover:brightness-110"
            >
              {lang === 'ar'
                ? `[E] تكلّم مع ${cityNpc.nameAr} · ${cityNpc.roleAr}`
                : `[E] Talk to ${cityNpc.nameEn} · ${cityNpc.roleEn}`}
            </button>
          </div>
        );
      })()}

      {hud?.mode === 'OPEN_WORLD' && hud.humanTeam && (
        <div className="fixed top-[68px] left-3 z-20 pointer-events-none">
          <div
            className={`px-3 py-1 border-2 text-[11px] font-black shadow-lg ${
              hud.humanTeam === 'red'
                ? 'bg-red-950/90 border-red-500 text-red-200'
                : 'bg-blue-950/90 border-blue-500 text-blue-200'
            }`}
          >
            {lang === 'ar'
              ? hud.humanTeam === 'red'
                ? 'فريقك: الأحمر'
                : 'فريقك: الأزرق'
              : hud.humanTeam === 'red'
              ? 'Team: RED'
              : 'Team: BLUE'}
          </div>
        </div>
      )}

      {hud?.mode === 'POTATOLIGA_PYARENA' && hud.nearbyControlBooth && !isAnyModalOpen && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => openControlRoomSafe('fx')}
            className="bg-[#0d1118]/95 border-2 border-emerald-400 px-5 py-2 text-xs sm:text-sm font-bold text-emerald-200 shadow-lg cursor-pointer hover:brightness-110"
          >
            [E] · {t.controlRoomBtn}
          </button>
        </div>
      )}

      {hud?.mode === 'POTATOLIGA_PYARENA' && hud.nearbyKitRack && hud.pyArena && !isAnyModalOpen && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => adapterRef.current?.equipPyArenaKit(hud.nearbyKitRack!)}
            className="bg-[#0d1118]/95 border-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xl cursor-pointer hover:brightness-110"
            style={{
              borderColor:
                hud.nearbyKitRack === 'A'
                  ? hud.pyArena.teamA.color || '#22c55e'
                  : hud.pyArena.teamB.color || '#e2e8f0',
            }}
          >
            {lang === 'ar'
              ? `[E] تفاعل · ارتداء طقم ${
                  hud.nearbyKitRack === 'A' ? hud.pyArena.teamA.name : hud.pyArena.teamB.name
                }`
              : `[E] Interact · Equip ${
                  hud.nearbyKitRack === 'A' ? hud.pyArena.teamA.name : hud.pyArena.teamB.name
                } Kit`}
          </button>
        </div>
      )}

      {hud?.mode === 'POTATOLIGA_PYARENA' && hud.nearbyRefRack && !showTouch && !isAnyModalOpen && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              setShowRefKitModal(true);
            }}
            className="bg-[#0d1118]/95 border-2 border-amber-400 px-5 py-2.5 text-xs sm:text-sm font-bold text-amber-200 shadow-xl cursor-pointer hover:brightness-110"
          >
            [E] · {t.refInteractHint}
          </button>
        </div>
      )}

      {hud?.mode === 'POTATOLIGA_PYARENA' && hud.nearbyBoothItem && !isAnyModalOpen && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              if (hud.nearbyBoothItem === 'mic') {
                handleToggleBoothMic();
              } else if (hud.nearbyBoothItem === 'notebook') {
                soundEngine.click();
                setShowBoothNotebook(true);
              } else {
                soundEngine.click();
                setShowBoothScreen(true);
              }
            }}
            className={`bg-[#0d1118]/95 border-2 px-5 py-2.5 text-xs sm:text-sm font-bold shadow-xl flex items-center gap-2 cursor-pointer hover:brightness-110 ${
              hud.nearbyBoothItem === 'mic'
                ? hud.pyArena?.commentatorId === profile?.id
                  ? 'border-red-400 text-red-200'
                  : 'border-emerald-400 text-emerald-200'
                : hud.nearbyBoothItem === 'notebook'
                ? 'border-amber-400 text-amber-200'
                : 'border-sky-400 text-sky-200'
            }`}
          >
            {hud.nearbyBoothItem === 'mic' ? (
              <>
                <Mic className="w-4 h-4" />
                <span>
                  [E] ·{' '}
                  {hud.pyArena?.commentatorId === profile?.id
                    ? t.commentaryMicOff
                    : t.commentaryMicOn}
                </span>
              </>
            ) : hud.nearbyBoothItem === 'notebook' ? (
              <>
                <BookOpen className="w-4 h-4" />
                <span>[E] · {t.commentaryNotebookTitle}</span>
              </>
            ) : (
              <>
                <Monitor className="w-4 h-4" />
                <span>[E] · {t.commentaryScreenTitle}</span>
              </>
            )}
          </button>
        </div>
      )}

      {hud?.mode === 'POTATOLIGA_PYARENA' && hud.nearbyFanStore && !isAnyModalOpen && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              setShowFanStoreModal(true);
            }}
            className="bg-[#0d1118]/95 border-2 border-emerald-400 px-5 py-2.5 text-xs sm:text-sm font-bold text-emerald-200 shadow-xl cursor-pointer hover:brightness-110"
          >
            [E] · {t.fanStoreBtn}
          </button>
        </div>
      )}

      {hud?.mode === 'POTATOLIGA_PYARENA' && hud.nearbyRestaurant && !isAnyModalOpen && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              setShowRestaurantModal(true);
            }}
            className="bg-[#0d1118]/95 border-2 border-amber-400 px-5 py-2.5 text-xs sm:text-sm font-bold text-amber-200 shadow-xl cursor-pointer hover:brightness-110"
          >
            [E] · {t.restaurantBtn}
          </button>
        </div>
      )}

      {hud?.mode === 'POTATOLIGA_PYARENA' && hud.nearbyPyScreen && !isAnyModalOpen && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              setActivePyScreen(hud.nearbyPyScreen!);
            }}
            className="bg-[#0d1118]/95 border-2 border-emerald-400 px-5 py-2.5 text-xs sm:text-sm font-bold text-emerald-200 shadow-xl flex items-center gap-2 cursor-pointer hover:brightness-110"
          >
            <Monitor className="w-4 h-4" />
            <span>
              [E] ·{' '}
              {hud.nearbyPyScreen === 'corner' ? t.cornerScreenTitle : t.exteriorScreenTitle}
            </span>
          </button>
        </div>
      )}

      {hud?.mode === 'POTATOLIGA_PYARENA' &&
        (hud.humanResources?.speedBoost ?? 0) > 0 &&
        !activeReplayClip && (
          <div className="fixed bottom-4 start-4 z-20 pointer-events-none bg-[#0b0e14]/92 border-2 border-sky-400 px-3 py-1.5 text-xs font-mono-num font-bold text-sky-300 shadow-lg">
            ⚡ {hud.humanResources.speedBoost}s
          </div>
        )}

      {/* Referee 3-Slot Action Bar (edge-docked so it never blocks the center pitch or player) */}
      {hud?.mode === 'POTATOLIGA_PYARENA' &&
        !activeReplayClip &&
        adapterRef.current?.simulation.getHuman()?.pyRefKit && (
          <div
            dir="ltr"
            className={`fixed z-20 pointer-events-auto select-none flex items-center gap-1.5 ${
              showTouch
                ? 'top-[52px] left-3 max-w-[calc(100vw-210px)]'
                : 'bottom-3 right-3'
            }`}
          >
            {refBarOpen ? (
              <div className="flex items-center gap-1 bg-[#0b0e14]/92 border-2 border-amber-400/90 p-1 shadow-xl">
                <button
                  type="button"
                  title={t.refYellowCard}
                  aria-label={t.refYellowCard}
                  onClick={() => {
                    soundEngine.unlock();
                    adapterRef.current?.triggerRefAction('yellow');
                  }}
                  className={`relative bg-[#1a202c] border border-yellow-400/75 hover:border-yellow-300 flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                    showTouch ? 'w-8 h-8' : 'h-9 px-2.5'
                  }`}
                >
                  {!showTouch && (
                    <span className="font-mono-num text-[9px] text-slate-400 leading-none">1</span>
                  )}
                  <span className="w-3 h-[18px] bg-yellow-400 border border-black block shadow-sm shrink-0" />
                  {!showTouch && (
                    <span className="text-[10px] font-bold text-yellow-200 leading-none whitespace-nowrap">
                      {t.refYellowCard}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  title={t.refRedCard}
                  aria-label={t.refRedCard}
                  onClick={() => {
                    soundEngine.unlock();
                    adapterRef.current?.triggerRefAction('red');
                  }}
                  className={`relative bg-[#1a202c] border border-red-500/75 hover:border-red-400 flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                    showTouch ? 'w-8 h-8' : 'h-9 px-2.5'
                  }`}
                >
                  {!showTouch && (
                    <span className="font-mono-num text-[9px] text-slate-400 leading-none">2</span>
                  )}
                  <span className="w-3 h-[18px] bg-red-500 border border-black block shadow-sm shrink-0" />
                  {!showTouch && (
                    <span className="text-[10px] font-bold text-red-200 leading-none whitespace-nowrap">
                      {t.refRedCard}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  title={t.refWhistle}
                  aria-label={t.refWhistle}
                  onClick={() => {
                    soundEngine.unlock();
                    adapterRef.current?.triggerRefAction('whistle');
                  }}
                  className={`relative bg-[#1a202c] border border-slate-400/75 hover:border-white flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                    showTouch ? 'w-8 h-8' : 'h-9 px-2.5'
                  }`}
                >
                  {!showTouch && (
                    <span className="font-mono-num text-[9px] text-slate-400 leading-none">3</span>
                  )}
                  <svg width="16" height="11" viewBox="0 0 12 8" shapeRendering="crispEdges" aria-hidden="true">
                    <rect x="1" y="2" width="4" height="2" fill="#cbd5e1" />
                    <rect x="4" y="1" width="6" height="6" fill="#e2e8f0" />
                    <rect x="5" y="2" width="4" height="4" fill="#94a3b8" />
                    <rect x="7" y="3" width="2" height="2" fill="#0f172a" />
                  </svg>
                  {!showTouch && (
                    <span className="text-[10px] font-bold text-slate-100 leading-none whitespace-nowrap">
                      {t.refWhistle}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  title={t.refKitRemove}
                  aria-label={t.refKitRemove}
                  onClick={() => {
                    soundEngine.click();
                    adapterRef.current?.equipPyArenaRefKit(null);
                  }}
                  className={`bg-red-800/95 hover:bg-red-700 border border-red-400 text-white font-bold flex items-center justify-center cursor-pointer active:scale-95 whitespace-nowrap ${
                    showTouch ? 'w-8 h-8 text-[11px]' : 'h-9 px-2.5 text-[10px]'
                  }`}
                >
                  {showTouch ? <X className="w-3.5 h-3.5" /> : t.refKitRemove}
                </button>

                <button
                  type="button"
                  title={lang === 'ar' ? 'إخفاء أدوات الحكم' : 'Hide Ref Tools'}
                  aria-label={lang === 'ar' ? 'إخفاء أدوات الحكم' : 'Hide Ref Tools'}
                  onClick={() => {
                    soundEngine.click();
                    setRefBarOpen(false);
                  }}
                  className="w-6 h-8 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                title={lang === 'ar' ? 'إظهار أدوات الحكم' : 'Show Ref Tools'}
                aria-label={lang === 'ar' ? 'إظهار أدوات الحكم' : 'Show Ref Tools'}
                onClick={() => {
                  soundEngine.click();
                  setRefBarOpen(true);
                }}
                className="h-9 px-2.5 bg-[#0b0e14]/92 border-2 border-amber-400/90 flex items-center gap-1.5 text-[10px] font-bold text-amber-200 shadow-xl cursor-pointer hover:brightness-110"
              >
                <svg width="14" height="10" viewBox="0 0 12 8" shapeRendering="crispEdges" aria-hidden="true">
                  <rect x="1" y="2" width="4" height="2" fill="#cbd5e1" />
                  <rect x="4" y="1" width="6" height="6" fill="#facc15" />
                  <rect x="7" y="3" width="2" height="2" fill="#0f172a" />
                </svg>
                <span>{lang === 'ar' ? 'الحكم' : 'REF'}</span>
              </button>
            )}
          </div>
        )}

      {/* «سمكة» (BALL_TAG) 20-Shot Final Showdown Alert */}
      {hud?.mode === 'BALL_TAG' && !activeReplayClip && (
        <div className="fixed top-[98px] left-1/2 -translate-x-1/2 z-20">
          <BallTagOverlay hud={hud} lang={lang} />
        </div>
      )}

      {/* «مخ» (BRAIN_QUIZ) 30-Round Football Trivia Arena */}
      {hud?.mode === 'BRAIN_QUIZ' && profile && !activeReplayClip && (
        <BrainQuizOverlay
          hud={hud}
          lang={lang}
          localPlayerId={profile.id}
          onAnswer={(choiceIndex) => adapterRef.current?.submitQuizAnswer(choiceIndex)}
        />
      )}

      {/* «روكت ليج الغلابه» (ROCKET_GHALABA) Scoreboard + Boost Gauge */}
      {hud?.mode === 'ROCKET_GHALABA' && !activeReplayClip && (
        <RocketGhalabaHud hud={hud} lang={lang} />
      )}

      {/* «احلام العصر» (AHLAM_ALASR) FFA Leaderboard + Killfeed + Weird Weapon Card */}
      {hud?.mode === 'AHLAM_ALASR' && !activeReplayClip && (
        <AhlamAlAsrHud hud={hud} lang={lang} />
      )}

      {/* «سباق الفطر» (SHROOM_RUSH) */}
      {hud?.mode === 'SHROOM_RUSH' && !activeReplayClip && (
        <ShroomRushHud hud={hud} lang={lang} />
      )}

      {/* «البطاطا الحارة» (HOT_POTATO_SPORE) */}
      {hud?.mode === 'HOT_POTATO_SPORE' && !activeReplayClip && (
        <HotPotatoHud hud={hud} lang={lang} />
      )}

      {/* «تحدّي الشعارات» (LOGO_BATTLE) — 16x16 Build-Battle Drawing & Voting */}
      {hud?.mode === 'LOGO_BATTLE' && profile && !activeReplayClip && (
        <LogoBattleOverlay
          hud={hud}
          lang={lang}
          localPlayerId={profile.id}
          onSubmitDrawing={(grid, ready) => adapterRef.current?.submitLogoDrawing(grid, ready)}
          onVote={(targetId, rating) => adapterRef.current?.submitLogoVote(targetId, rating)}
        />
      )}

      {hud && !hud.humanAlive && hud.phase === 'PLAYING' && !activeReplayClip && (
        <div className="fixed top-1/3 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="bg-[#0d1118]/90 border-2 border-red-500 px-5 py-3 text-center">
            <div className="font-pixel text-base text-red-400">{t.youEliminated}</div>
            {hud.humanRespawnTimer > 0 && (
              <div className="text-xs font-mono-num text-slate-200 mt-1">
                {t.respawningIn} {hud.humanRespawnTimer}s
              </div>
            )}
          </div>
        </div>
      )}

      {/* «PY-basket» ultra-compact bottom rules hint */}
      {hud?.mode === 'PY_BASKET' && hud.phase === 'PLAYING' && !activeReplayClip && !isAnyModalOpen && (
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="fixed bottom-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none"
        >
          <div className="bg-[#0b1322]/90 border border-orange-400/40 rounded-lg px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-orange-100 whitespace-nowrap shadow">
            {lang === 'ar'
              ? '+2 داخل القوس · +3 خارجه · أول فريق إلى 21'
              : '+2 Inside Arc · +3 Outside · First to 21'}
          </div>
        </div>
      )}

      {/* BedWars Shop & SkyWars Chest Desktop Prompts (clear of compact bottom Hotbar) */}
      {hud && isVoidWorld && !showTouch && !isAnyModalOpen && hud.phase === 'PLAYING' && (hud.nearbyShop || hud.nearbyChest) && (
        <div className="fixed bottom-[96px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex items-center gap-2">
          {hud.nearbyShop && (
            <button
              type="button"
              onClick={() => setShowShopModal(true)}
              className="bg-[#0b0e14]/95 border-2 border-amber-400 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-lg cursor-pointer hover:brightness-110"
            >
              [E] · {t.shopBtn}
            </button>
          )}
          {hud.nearbyChest && (
            <button
              type="button"
              onClick={() => inputRef.current?.triggerInteract()}
              className="bg-[#0b0e14]/95 border-2 border-amber-400 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-lg cursor-pointer hover:brightness-110"
            >
              [E] · {t.lootChestBtn}
            </button>
          )}
        </div>
      )}

      {/* VoidWorld Inventory Dock: Health Bar + BedWars Currencies + 4-Slot Hotbar (lifted above TouchControls) */}
      {hud && isVoidWorld && hud.phase === 'PLAYING' && !activeReplayClip && (() => {
        const isBedWarsMode = hud.mode.startsWith('BEDWARS') || hud.mode === 'DUEL_BEDWARS_1V1';
        const hpPct = Math.max(
          0,
          Math.min(100, Math.round((hud.humanHp / Math.max(1, hud.humanMaxHp)) * 100))
        );
        const hpFillColor = hpPct > 55 ? '#22c55e' : hpPct > 28 ? '#f59e0b' : '#ef4444';
        const swordTierColor =
          hud.humanResources.swordTier >= 3
            ? '#38bdf8'
            : hud.humanResources.swordTier === 2
            ? '#e2e8f0'
            : hud.humanResources.swordTier === 1
            ? '#94a3b8'
            : '#a16207';

        const hotbarItems = [
          {
            idx: 0,
            label: t.hotbarBlocks,
            val: String(hud.humanResources.blocks),
            icon: (
              <svg width="16" height="16" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
                <rect x="1" y="1" width="10" height="10" fill="#e2e8f0" />
                <rect x="2" y="2" width="8" height="3" fill="#f8fafc" />
                <rect x="1" y="9" width="10" height="2" fill="#94a3b8" />
                <rect x="2" y="5" width="4" height="4" fill="#cbd5e1" />
              </svg>
            ),
          },
          {
            idx: 1,
            label: t.hotbarSword,
            val:
              hud.humanResources.swordTier >= 3
                ? 'III'
                : hud.humanResources.swordTier === 2
                ? 'II'
                : hud.humanResources.swordTier === 1
                ? 'I'
                : '0',
            icon: (
              <svg width="16" height="16" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
                <rect x="9" y="1" width="2" height="2" fill={swordTierColor} />
                <rect x="7" y="3" width="2" height="2" fill={swordTierColor} />
                <rect x="5" y="5" width="2" height="2" fill={swordTierColor} />
                <rect x="3" y="6" width="3" height="1" fill="#78350f" />
                <rect x="5" y="7" width="1" height="3" fill="#78350f" />
                <rect x="2" y="9" width="2" height="2" fill="#b45309" />
              </svg>
            ),
          },
          {
            idx: 2,
            label: t.hotbarKick,
            val: hud.humanResources.hasKbStick ? 'KB' : '1x',
            icon: (
              <svg width="16" height="16" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
                <rect x="2" y="9" width="2" height="2" fill="#92400e" />
                <rect x="4" y="7" width="2" height="2" fill="#b45309" />
                <rect x="6" y="5" width="2" height="2" fill="#b45309" />
                <rect
                  x="8"
                  y="2"
                  width="3"
                  height="3"
                  fill={hud.humanResources.hasKbStick ? '#c084fc' : '#d97706'}
                />
              </svg>
            ),
          },
          {
            idx: 3,
            label: t.hotbarApple,
            val: String(hud.humanResources.apples),
            icon: (
              <svg width="16" height="16" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
                <rect x="5" y="1" width="2" height="2" fill="#78350f" />
                <rect x="7" y="2" width="2" height="1" fill="#22c55e" />
                <rect x="2" y="3" width="8" height="7" fill="#facc15" />
                <rect x="3" y="4" width="2" height="2" fill="#fef08a" />
                <rect x="3" y="10" width="6" height="1" fill="#ca8a04" />
              </svg>
            ),
          },
        ];

        return (
          <div className="fixed bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 pointer-events-none select-none max-w-[54vw] sm:max-w-[94vw]">
            {/* Compact Status Strip: HP Bar + Speed Surge + BedWars-Only Resources */}
            <div className="pointer-events-auto bg-[#0b1322]/92 border border-white/20 rounded-md px-2 py-0.5 flex items-center gap-1.5 sm:gap-2 text-[10px] shadow-md max-w-full overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-red-400 font-bold leading-none" aria-hidden="true">
                  ♥
                </span>
                <div className="w-12 sm:w-20 h-2 bg-[#1a202c] border border-black overflow-hidden">
                  <div
                    style={{ width: `${hpPct}%`, backgroundColor: hpFillColor }}
                    className="h-full transition-[width] duration-150"
                  />
                </div>
                <span className="font-mono-num font-bold text-white leading-none">
                  {Math.max(0, Math.ceil(hud.humanHp))}
                </span>
              </div>

              {hud.humanResources.speedBoost > 0 && (
                <span className="font-mono-num font-bold text-sky-300 shrink-0">
                  ⚡{hud.humanResources.speedBoost}s
                </span>
              )}

              {isBedWarsMode && (
                <div className="flex items-center gap-2 border-s border-white/15 ps-2 font-mono-num font-bold shrink-0">
                  <span className="flex items-center gap-1 text-slate-200" title={t.iron}>
                    <span className="w-2 h-2 bg-slate-300 border border-black" />
                    <span>{hud.humanResources.iron}</span>
                  </span>
                  <span className="flex items-center gap-1 text-amber-300" title={t.gold}>
                    <span className="w-2 h-2 bg-amber-400 border border-black" />
                    <span>{hud.humanResources.gold}</span>
                  </span>
                  <span className="flex items-center gap-1 text-sky-300" title={t.diamond}>
                    <span className="w-2 h-2 bg-sky-400 border border-black" />
                    <span>{hud.humanResources.diamond}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Compact 4-Slot Minecraft-Style Hotbar */}
            <div
              dir="ltr"
              className="pointer-events-auto flex items-center gap-1 bg-[#0b1322]/94 border border-[#05070a] rounded-md p-1 shadow-xl"
            >
              {hotbarItems.map((slot) => (
                <button
                  key={slot.idx}
                  type="button"
                  onClick={() => {
                    soundEngine.click();
                    setHotbarSlot(slot.idx);
                    inputRef.current?.setHotbarSlot(slot.idx);
                    if (
                      slot.idx === 3 &&
                      hud.humanResources.apples > 0 &&
                      hud.humanHp < hud.humanMaxHp
                    ) {
                      inputRef.current?.triggerAction();
                    }
                  }}
                  className={`relative w-[40px] sm:w-[48px] h-[38px] sm:h-[44px] flex flex-col items-center justify-center rounded border cursor-pointer transition-colors ${
                    hotbarSlot === slot.idx
                      ? 'bg-[#2a2210] border-amber-300 text-amber-200'
                      : 'bg-[#1a202c] border-[#0f131b] text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <span className="absolute top-0.5 start-1 font-mono-num text-[7px] text-slate-400 leading-none">
                    {slot.idx + 1}
                  </span>
                  <div className="scale-90 sm:scale-100 leading-none">{slot.icon}</div>
                  <span className="font-mono-num text-[9px] sm:text-[10px] font-black text-white leading-none mt-0.5">
                    {slot.val}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Touch & Mobile Virtual Joystick + Action Buttons */}
      {inputRef.current &&
        hud &&
        !isAnyModalOpen &&
        !(hud.mode === 'LOGO_BATTLE' && hud.phase === 'PLAYING') && (
        <TouchControls
          lang={lang}
          mode={hud.mode}
          inputManager={inputRef.current}
          canInteractNpc={Boolean(hud.nearbyNpc)}
          canOpenShop={hud.nearbyShop}
          canOpenChest={hud.nearbyChest}
          canControlBooth={hud.nearbyControlBooth}
          nearbyBoothItem={hud.nearbyBoothItem}
          nearbyKitRack={hud.nearbyKitRack}
          nearbyRefRack={hud.nearbyRefRack}
          nearbyFanStore={hud.nearbyFanStore}
          nearbyRestaurant={hud.nearbyRestaurant}
          nearbyPyScreen={hud.nearbyPyScreen}
          kitTeamName={
            hud.nearbyKitRack === 'A'
              ? hud.pyArena?.teamA.name
              : hud.nearbyKitRack === 'B'
              ? hud.pyArena?.teamB.name
              : undefined
          }
          kitTeamColor={
            hud.nearbyKitRack === 'A'
              ? hud.pyArena?.teamA.color
              : hud.nearbyKitRack === 'B'
              ? hud.pyArena?.teamB.color
              : undefined
          }
          isVoidWorld={isVoidWorld}
          showTouch={showTouch}
          onOpenShop={() => setShowShopModal(true)}
          onLootChest={() => inputRef.current?.triggerInteract()}
          onOpenControlBooth={() => openControlRoomSafe('fx')}
          onToggleBoothMic={handleToggleBoothMic}
          onOpenBoothNotebook={() => {
            soundEngine.click();
            setShowBoothNotebook(true);
          }}
          onOpenBoothScreen={() => {
            soundEngine.click();
            setShowBoothScreen(true);
          }}
          onEquipKit={(side) => adapterRef.current?.equipPyArenaKit(side)}
          onOpenRefRack={() => setShowRefKitModal(true)}
          onOpenFanStore={() => {
            soundEngine.click();
            setShowFanStoreModal(true);
          }}
          onOpenRestaurant={() => {
            soundEngine.click();
            setShowRestaurantModal(true);
          }}
          onOpenPyScreen={(scr) => {
            soundEngine.click();
            setActivePyScreen(scr);
          }}
        />
      )}

      {/* NPC Interaction Menus */}
      {activeNpcModal && hud && (
        <NpcMenuModal
          lang={lang}
          npcType={activeNpcModal}
          population={hud.population}
          onClose={() => setActiveNpcModal(null)}
          onSelectMode={handleSelectMode}
        />
      )}

      {/* Real-Player Matchmaking Queue Overlay */}
      {queueStatus && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="mc-panel w-full max-w-sm p-6 text-center space-y-4">
            <div className="font-pixel text-base text-amber-300">{t.searchingOpponent}</div>
            <div className="text-xs font-mono-num text-slate-200">
              {queueStatus.mode.replace(/_/g, ' ')} · {queueStatus.inQueue} / {queueStatus.needed}{' '}
              {t.playersCount}
            </div>
            <div className="w-full h-3 bg-[#10141c] border border-slate-700 overflow-hidden">
              <div
                style={{
                  width: `${Math.min(100, Math.round((queueStatus.inQueue / queueStatus.needed) * 100))}%`,
                }}
                className="h-full bg-amber-400 transition-all duration-300"
              />
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={copyInviteLink}
                className="mc-btn px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {copiedInvite
                  ? lang === 'ar'
                    ? 'تم النسخ'
                    : 'Copied!'
                  : lang === 'ar'
                  ? 'دعوة صديق'
                  : 'Invite Friend'}
              </button>
              <button
                type="button"
                onClick={cancelQueue}
                className="mc-btn-secondary px-4 py-2 text-xs font-bold text-slate-100 cursor-pointer"
              >
                {t.leaveQueue}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BedWars Shop Modal */}
      {showShopModal && hud && (
        <BedWarsShopModal
          lang={lang}
          hud={hud}
          onBuy={(itemId) => adapterRef.current?.buyShopItem(itemId)}
          onClose={() => setShowShopModal(false)}
        />
      )}

      {/* Open World 20-Stadium Directory */}
      {showStadiumModal && adapterRef.current && hud && (
        <StadiumDirectoryModal
          lang={lang}
          stadiums={adapterRef.current.simulation.stadiums}
          activeIndex={hud.activeStadiumIndex}
          onWarp={(idx) => adapterRef.current?.warpToStadium(idx)}
          onClose={() => setShowStadiumModal(false)}
        />
      )}

      {/* PyArena VIP Broadcast HUD, Stadium Music, Animated Lineup & Control Modal */}
      {hud?.mode === 'POTATOLIGA_PYARENA' &&
        hud.pyArena &&
        vipBroadcastOn &&
        canAccessPyArenaVip(profile?.rank, profile?.isOp) && (
          <PyArenaVipBroadcastFrame lang={lang} pyArena={hud.pyArena} />
        )}

      {hud?.mode === 'POTATOLIGA_PYARENA' && (
        <PyArenaMusicPlayer lang={lang} videoId={hud.pyArena?.youtubeVideoId ?? null} />
      )}

      {hud?.mode === 'POTATOLIGA_PYARENA' &&
        hud.pyArena?.lineupVisible &&
        hud.pyArena.lineupSeq !== dismissedLineupSeq &&
        !activeReplayClip && (
          <PyArenaLineupOverlay
            lang={lang}
            pyArena={hud.pyArena}
            onDismissLocal={() => setDismissedLineupSeq(hud.pyArena!.lineupSeq)}
          />
        )}

      {showControlModal && hud?.mode === 'POTATOLIGA_PYARENA' && hud.pyArena && (
        <PyArenaControlModal
          lang={lang}
          pyArena={hud.pyArena}
          activePlayers={adapterRef.current?.simulation.players || []}
          initialTab={controlInitialTab}
          errorMsg={controlToastMsg}
          onSendAction={(act) => adapterRef.current?.sendPyArenaControl(act)}
          onClose={() => setShowControlModal(false)}
        />
      )}

      {showPyZoneModal && hud?.mode === 'POTATOLIGA_PYARENA' && (
        <PyArenaZoneModal
          lang={lang}
          rank={profile?.rank}
          isOp={profile?.isOp}
          onSelectZone={(zone) => adapterRef.current?.warpPyArenaZone(zone)}
          onUnauthorizedControl={() => triggerControlToast(t.controlUnauthorized)}
          onClose={() => setShowPyZoneModal(false)}
        />
      )}

      {showRefKitModal && hud?.mode === 'POTATOLIGA_PYARENA' && (
        <PyArenaRefKitModal
          lang={lang}
          currentRefKit={adapterRef.current?.simulation.getHuman()?.pyRefKit ?? null}
          onSelectRefKit={(colorId) => adapterRef.current?.equipPyArenaRefKit(colorId)}
          onClose={() => setShowRefKitModal(false)}
        />
      )}

      {showBoothNotebook && hud?.mode === 'POTATOLIGA_PYARENA' && (
        <PyArenaNotebookModal
          lang={lang}
          pyArena={hud.pyArena}
          onClose={() => setShowBoothNotebook(false)}
        />
      )}

      {showBoothScreen && hud?.mode === 'POTATOLIGA_PYARENA' && (
        <PyArenaMonitorModal
          lang={lang}
          pyArena={hud.pyArena}
          getPitchSnapshot={() => ({
            pitchBounds: adapterRef.current?.simulation.world.pitchBounds,
            players: adapterRef.current?.simulation.players || [],
            ball: adapterRef.current?.simulation.balls[0],
          })}
          onClose={() => setShowBoothScreen(false)}
        />
      )}

      {showFanStoreModal && hud?.mode === 'POTATOLIGA_PYARENA' && hud.pyArena && (
        <PyArenaFanStoreModal
          lang={lang}
          pyArena={hud.pyArena}
          activeKitSide={adapterRef.current?.simulation.getHuman()?.pyKitSide ?? null}
          activeScarfSide={adapterRef.current?.simulation.getHuman()?.pyScarfSide ?? null}
          activeHatSide={adapterRef.current?.simulation.getHuman()?.pyFanHatSide ?? null}
          onEquipStore={(kind, side) => adapterRef.current?.equipPyArenaStoreItem(kind, side)}
          onClose={() => setShowFanStoreModal(false)}
        />
      )}

      {showRestaurantModal && hud?.mode === 'POTATOLIGA_PYARENA' && (
        <PyArenaRestaurantModal
          lang={lang}
          speedBoostSeconds={hud.humanResources?.speedBoost ?? 0}
          onOrderFood={(itemId) => adapterRef.current?.orderPyArenaFood(itemId)}
          onClose={() => setShowRestaurantModal(false)}
        />
      )}

      {activeCityNpcId && profile && hud?.mode === 'OPEN_WORLD' && (
        <SportsCityModal
          npcId={activeCityNpcId}
          lang={lang}
          profile={profile}
          onClose={() => setActiveCityNpcId(null)}
          onSpendCoins={(amount) =>
            applyCityProfileUpdate((cur) => ({ ...cur, coins: Math.max(0, cur.coins - amount) }))
          }
          onGrantCoins={(amount) =>
            applyCityProfileUpdate((cur) => ({ ...cur, coins: cur.coins + amount }))
          }
          onEquipKit={(kitId: KitId) =>
            applyCityProfileUpdate((cur) => ({ ...cur, kit: kitId }))
          }
          onEquipHat={(hatId: HatId) =>
            applyCityProfileUpdate((cur) => ({ ...cur, hat: hatId }))
          }
          onCityBoost={() => {
            adapterRef.current?.simulation.applyCityBoost(profile.id, 14);
          }}
        />
      )}

      {activePyScreen && hud?.mode === 'POTATOLIGA_PYARENA' && hud.pyArena && (
        <PyArenaExternalScreenModal
          lang={lang}
          screen={activePyScreen}
          pyArena={hud.pyArena}
          canEdit={canAccessPyArenaControl(profile?.rank, profile?.isOp)}
          onOpenControlScreens={() => {
            setActivePyScreen(null);
            openControlRoomSafe('screens');
          }}
          onClose={() => setActivePyScreen(null)}
        />
      )}

      {/* One Net Winner Goalkeeper Selector (strictly shown only to the winner) */}
      {hud?.phase === 'PICK_KEEPER' && hud.winnerId === profile?.id && (
        <KeeperPickerModal
          lang={lang}
          candidates={hud.keeperPickCandidates}
          onPick={(pid) => adapterRef.current?.selectNextKeeper(pid)}
        />
      )}
      {hud?.phase === 'PICK_KEEPER' && hud.winnerId !== profile?.id && !activeReplayClip && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="bg-[#0d1118]/95 border-2 border-amber-400 px-5 py-3 text-center shadow-lg">
            <div className="font-pixel text-xs sm:text-sm text-amber-300">
              {t.waitingWinnerKeeper}
            </div>
            {hud.winnerName && (
              <div className="text-xs font-bold text-emerald-300 mt-1">{hud.winnerName}</div>
            )}
          </div>
        </div>
      )}

      {/* Match Ended Modal */}
      {hud?.phase === 'ENDED' && !activeReplayClip && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="mc-panel w-full max-w-sm p-6 text-center space-y-4">
            <h2
              className={`font-pixel text-2xl ${
                hud.didHumanWin
                  ? 'text-emerald-400'
                  : hud.winnerTeam === null
                  ? 'text-amber-300'
                  : 'text-red-400'
              }`}
            >
              {hud.didHumanWin ? t.victory : hud.winnerTeam === null ? t.draw : t.defeat}
            </h2>
            <p className="text-xs text-slate-300">{t.matchOver}</p>
            <div className="bg-[#121620] border border-slate-700 p-3 space-y-1.5 text-xs">
              {hud.scoreboardRows.map((r, i) => {
                const labelMap: Record<string, string> = {
                  RED: t.teamRed,
                  BLUE: t.teamBlue,
                  GREEN: t.teamGreen,
                  YELLOW: t.teamYellow,
                  Kills: t.sbKills,
                };
                const displayLabel = labelMap[r.label] || r.label;
                if (r.bedStatus) {
                  const eliminated = r.bedStatus === 'eliminated';
                  const bedCol = eliminated ? '#64748b' : r.teamColor || r.color || '#ef4444';
                  const statusCol =
                    r.bedStatus === 'alive'
                      ? '#34d399'
                      : r.bedStatus === 'broken'
                      ? '#f87171'
                      : '#64748b';
                  return (
                    <div key={i} className="flex items-center justify-between font-mono-num">
                      <div className="flex items-center gap-2">
                        <svg
                          width="18"
                          height="12"
                          viewBox="0 0 12 8"
                          shapeRendering="crispEdges"
                          aria-hidden="true"
                        >
                          <rect x="0" y="2" width="1" height="6" fill={eliminated ? '#475569' : '#78350f'} />
                          <rect x="11" y="3" width="1" height="5" fill={eliminated ? '#475569' : '#78350f'} />
                          <rect x="1" y="5" width="10" height="2" fill={eliminated ? '#475569' : '#92400e'} />
                          <rect x="1" y="2" width="3" height="3" fill={eliminated ? '#94a3b8' : '#f8fafc'} />
                          <rect x="4" y="2" width="7" height="3" fill={bedCol} />
                        </svg>
                        <span
                          className={eliminated ? 'line-through opacity-75' : ''}
                          style={{ color: eliminated ? '#64748b' : r.color || '#cbd5e1' }}
                        >
                          {displayLabel}
                        </span>
                      </div>
                      <span className="font-black text-sm leading-none" style={{ color: statusCol }}>
                        {r.value}
                      </span>
                    </div>
                  );
                }
                return (
                  <div key={i} className="flex justify-between font-mono-num">
                    <span style={{ color: r.color || '#cbd5e1' }}>{displayLabel}</span>
                    <span className="font-bold text-white">{r.value}</span>
                  </div>
                );
              })}
            </div>
            {goalReplays.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  openReplayClip(goalReplays[goalReplays.length - 1]);
                }}
                className="mc-btn-gold w-full py-2.5 text-xs font-bold text-slate-950 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Film className="w-4 h-4" />
                <span>
                  {t.reviewGoals} ({goalReplays.length})
                </span>
              </button>
            )}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  adapterRef.current?.playAgain();
                }}
                className="mc-btn py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                {t.playAgain}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  adapterRef.current?.leaveToLobby();
                }}
                className="mc-btn-secondary py-2.5 text-xs font-bold text-slate-100 cursor-pointer"
              >
                {t.returnLobby}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lobby Settings / Customization Modal */}
      {showSettingsModal && profile && (
        <CustomizeModal
          lang={lang}
          profile={profile}
          isModal
          onSave={handleSaveProfile}
          onCancel={() => setShowSettingsModal(false)}
          onLogout={handleLogout}
        />
      )}

      {/* Pause Modal */}
      {showPauseModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="mc-panel w-full max-w-xs p-5 space-y-3 text-center">
            <h2 className="font-pixel text-lg text-amber-300">{t.paused}</h2>
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                setShowPauseModal(false);
              }}
              className="mc-btn w-full py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              {t.resume}
            </button>
            {!isLobby && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  setShowPauseModal(false);
                  adapterRef.current?.leaveToLobby();
                }}
                className="mc-btn-gold w-full py-2.5 text-sm font-bold text-slate-950 cursor-pointer"
              >
                {t.returnLobby}
              </button>
            )}
            {isLobby && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  setShowPauseModal(false);
                  setShowSettingsModal(true);
                }}
                className="mc-btn-secondary w-full py-2.5 text-sm font-bold text-slate-100 cursor-pointer"
              >
                {t.settings}
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="mc-btn-secondary w-full py-2.5 text-sm font-bold text-red-300 cursor-pointer"
            >
              {t.logout}
            </button>
          </div>
        </div>
      )}

      {/* Voice Chat Rules Modal */}
      {showVoiceRulesModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShowVoiceRulesModal(false)}
        >
          <div
            className="mc-panel w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                soundEngine.click();
                setShowVoiceRulesModal(false);
              }}
              className="mc-btn-secondary w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white absolute top-3 end-3 cursor-pointer"
              aria-label={t.cancel}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 pe-8">
              <div className="w-9 h-9 bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2 className="font-pixel text-base text-amber-300">{t.voiceRulesTitle}</h2>
                <p className="text-xs text-slate-300 mt-0.5">{t.voiceRulesSubtitle}</p>
              </div>
            </div>

            <ul className="bg-[#10141c] border-2 border-[#05070a] p-3.5 space-y-2.5 text-xs text-slate-100">
              {[t.voiceRule1, t.voiceRule2, t.voiceRule3, t.voiceRule4].map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono-num text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/40 px-1.5 py-0.5 shrink-0">
                    {idx + 1}
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  setShowVoiceRulesModal(false);
                  void setMicActive(true);
                }}
                className="mc-btn py-2.5 px-3 text-xs font-bold text-white cursor-pointer"
              >
                {t.voiceRulesOk}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.click();
                  setVoiceRulesHidden(true);
                  try {
                    localStorage.setItem('pypixel_voice_rules_hide', '1');
                  } catch {
                    // ignore
                  }
                  setShowVoiceRulesModal(false);
                  void setMicActive(true);
                }}
                className="mc-btn-secondary py-2.5 px-3 text-xs font-bold text-slate-100 cursor-pointer"
              >
                {t.voiceRulesDontShow}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instant Replay Broadcast Player Overlay */}
      {activeReplayClip && (
        <ReplayOverlay
          lang={lang}
          clips={goalReplays}
          activeClip={activeReplayClip}
          playbackTime={replayUiTime}
          playing={replayPlaying}
          speed={replaySpeed}
          cameraFocus={replayCameraFocus}
          onSelectClip={(id) => {
            const found = goalReplays.find((c) => c.id === id);
            if (found) openReplayClip(found);
          }}
          onSeek={(timeSec) => {
            const clamped = Math.max(0, Math.min(activeReplayClip.duration, timeSec));
            replayStateRef.current.time = clamped;
            setReplayUiTime(clamped);
          }}
          onTogglePlay={() => {
            setReplayPlaying((prev) => {
              if (!prev && replayStateRef.current.time >= activeReplayClip.duration - 0.02) {
                replayStateRef.current.time = 0;
                setReplayUiTime(0);
              }
              return !prev;
            });
          }}
          onStep={(delta) => {
            setReplayPlaying(false);
            const nextT = Math.max(
              0,
              Math.min(activeReplayClip.duration, replayStateRef.current.time + delta)
            );
            replayStateRef.current.time = nextT;
            setReplayUiTime(nextT);
          }}
          onRestart={() => {
            replayStateRef.current.time = 0;
            setReplayUiTime(0);
            setReplayPlaying(true);
          }}
          onChangeSpeed={(sp) => setReplaySpeed(sp)}
          onToggleCamera={() =>
            setReplayCameraFocus((c) => (c === 'BALL' ? 'SCORER' : 'BALL'))
          }
          onClose={() => setActiveReplayId(null)}
        />
      )}

      {/* Quick Pixel Chat Emotes & Cheering Animations Picker */}
      {emoteWheelOpen && !activeReplayClip && (
        <EmoteWheel
          lang={lang}
          category={emoteCategory}
          selectedFlagId={cheerFlagId}
          activeEmoteId={hud?.humanEmoteId ?? null}
          onChangeCategory={(cat) => setEmoteCategory(cat)}
          onSelectFlag={(flagId) => {
            setCheerFlagId(flagId);
            try {
              localStorage.setItem('pypixel_cheer_flag', flagId);
            } catch {
              // ignore storage errors
            }
          }}
          onSelect={(emoteId: EmoteId, flagId?: CheerFlagId) => {
            adapterRef.current?.sendEmote(emoteId, flagId);
            setEmoteWheelOpen(false);
          }}
          onStopEmote={() => adapterRef.current?.stopEmote()}
          onClose={() => setEmoteWheelOpen(false)}
        />
      )}

      {showIntro && <PPIntroSplash onDone={handleIntroDone} />}
    </div>
  );
}
