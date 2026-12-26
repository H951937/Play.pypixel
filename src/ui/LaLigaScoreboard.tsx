import React from 'react';
import { Copy, Check, Eye, EyeOff, Coins, Trophy, Users } from 'lucide-react';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { HudSnapshot, PlayerProfile } from '../types/game';
import { RankBadge } from './ChatBox';

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  return r * 0.299 + g * 0.587 + b * 0.114 > 175;
}

function shortTeamCode(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'TM';
  const hasArabic = /[\u0600-\u06FF]/.test(trimmed);
  if (hasArabic) return trimmed.slice(0, 6);
  return trimmed.replace(/\s+/g, '').slice(0, 3).toUpperCase();
}

export function BundesligaPotatoScorebug({
  clockText,
  homeName,
  homeScore,
  homeColor,
  awayName,
  awayScore,
  awayColor,
  subLabel,
  wsConnected = true,
  onHide,
  hideTitle,
}: {
  clockText: string;
  homeName: string;
  homeScore: string | number;
  homeColor: string;
  awayName: string;
  awayScore: string | number;
  awayColor: string;
  subLabel?: string;
  wsConnected?: boolean;
  onHide?: () => void;
  hideTitle?: string;
}) {
  const homeLight = isLightHex(homeColor);
  const awayLight = isLightHex(awayColor);

  return (
    <div className="fixed top-[52px] right-3 z-20 max-w-[96vw] pointer-events-none select-none">
      <div dir="ltr" className="flex items-start gap-1">
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            title={hideTitle}
            aria-label={hideTitle}
            className="pointer-events-auto w-6 h-[22px] bg-[#242424]/90 hover:bg-[#3a3a3a] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0 shadow"
          >
            <EyeOff className="w-3 h-3" />
          </button>
        )}

        {!wsConnected && (
          <div className="px-1.5 h-[22px] bg-amber-950/90 border border-amber-400/50 flex items-center text-[9px] font-bold text-amber-300">
            ...
          </div>
        )}

        <div className="flex flex-col shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
          {/* Main 3-column Bundesliga bar */}
          <div className="flex items-stretch">
            {/* Left column: Dark clock bar + White simplified black PotatoLiga logo square */}
            <div className="w-[62px] sm:w-[70px] flex flex-col shrink-0">
              <div className="h-[22px] bg-[#242424] flex items-center justify-center px-1">
                <span className="font-mono-num text-[11px] sm:text-[12px] font-bold text-white leading-none tracking-tight">
                  {clockText}
                </span>
              </div>
              <div className="h-[42px] bg-[#f4f4f4] flex items-center justify-center overflow-hidden">
                <img
                  src="/assets/aistudio/________2_20261224102323_8992cf5a.png"
                  alt="PotatoLiga"
                  className="w-full h-full object-contain scale-[3.3] -translate-x-[3%] brightness-0"
                  draggable={false}
                />
              </div>
            </div>

            {/* Home Team solid column */}
            <div
              className="min-w-[54px] sm:min-w-[62px] h-[64px] px-1.5 flex flex-col items-center justify-between py-1.5 shrink-0"
              style={{ backgroundColor: homeColor }}
            >
              <span
                className={`text-[10px] sm:text-[11px] font-bold leading-none whitespace-nowrap ${
                  homeLight ? 'text-slate-950' : 'text-white'
                }`}
              >
                {shortTeamCode(homeName)}
              </span>
              <span
                className={`font-mono-num text-[28px] sm:text-[32px] font-bold leading-none ${
                  homeLight ? 'text-slate-950' : 'text-white'
                }`}
              >
                {homeScore}
              </span>
            </div>

            {/* Away Team solid column */}
            <div
              className="min-w-[54px] sm:min-w-[62px] h-[64px] px-1.5 flex flex-col items-center justify-between py-1.5 shrink-0"
              style={{ backgroundColor: awayColor }}
            >
              <span
                className={`text-[10px] sm:text-[11px] font-bold leading-none whitespace-nowrap ${
                  awayLight ? 'text-slate-950' : 'text-white'
                }`}
              >
                {shortTeamCode(awayName)}
              </span>
              <span
                className={`font-mono-num text-[28px] sm:text-[32px] font-bold leading-none ${
                  awayLight ? 'text-slate-950' : 'text-white'
                }`}
              >
                {awayScore}
              </span>
            </div>
          </div>

          {/* Detached thin colored accent strips under team boxes */}
          <div className="flex items-center mt-[2px]">
            <div className="w-[62px] sm:w-[70px] flex items-center justify-center shrink-0">
              {subLabel ? (
                <span className="text-[8px] font-bold leading-none px-1.5 py-[2px] bg-[#242424]/95 text-slate-200 whitespace-nowrap">
                  {subLabel}
                </span>
              ) : null}
            </div>
            <div
              className="min-w-[54px] sm:min-w-[62px] flex-1 h-[4px]"
              style={{ backgroundColor: homeColor }}
            />
            <div
              className="min-w-[54px] sm:min-w-[62px] flex-1 h-[4px]"
              style={{ backgroundColor: awayColor }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function LaLigaBugEmblem() {
  return (
    <div
      dir="ltr"
      className="h-full px-2.5 bg-gradient-to-b from-teal-500 to-cyan-600 text-white flex items-center justify-center shrink-0 select-none"
      aria-hidden="true"
    >
      <span className="font-pixel text-[11px] font-black tracking-tight text-white leading-none">
        PP
      </span>
    </div>
  );
}

function PixelBedIcon({ color, eliminated }: { color: string; eliminated: boolean }) {
  return (
    <svg
      width="16"
      height="11"
      viewBox="0 0 12 8"
      shapeRendering="crispEdges"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect x="0" y="2" width="1" height="6" fill={eliminated ? '#475569' : '#78350f'} />
      <rect x="11" y="3" width="1" height="5" fill={eliminated ? '#475569' : '#78350f'} />
      <rect x="1" y="5" width="10" height="2" fill={eliminated ? '#475569' : '#92400e'} />
      <rect x="1" y="2" width="3" height="3" fill={eliminated ? '#94a3b8' : '#f8fafc'} />
      <rect x="4" y="2" width="7" height="3" fill={color} />
    </svg>
  );
}

export function LaLigaScoreboard({
  lang,
  hud,
  profile,
  wsConnected,
  hidden,
  copiedInvite,
  onToggleHidden,
  onCopyInvite,
}: {
  lang: Language;
  hud: HudSnapshot;
  profile: PlayerProfile | null;
  wsConnected: boolean;
  hidden: boolean;
  copiedInvite: boolean;
  onToggleHidden: () => void;
  onCopyInvite: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const isLobby = hud.mode === 'LOBBY';

  if (hidden) {
    return (
      <div className="fixed top-[54px] end-3 z-20 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleHidden}
          title={t.showScoreboard}
          aria-label={t.showScoreboard}
          className="h-8 px-2.5 rounded-lg bg-[#0b1322]/94 border border-cyan-300/25 hover:border-cyan-300 text-sky-100 flex items-center gap-1.5 shadow-lg cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-cyan-300" />
        </button>
      </div>
    );
  }

  const eyeButton = (
    <button
      type="button"
      onClick={onToggleHidden}
      title={t.hideScoreboard}
      aria-label={t.hideScoreboard}
      className="pointer-events-auto h-full px-2 bg-[#141923] hover:bg-[#1e2636] border-s border-white/15 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer shrink-0"
    >
      <EyeOff className="w-3.5 h-3.5" />
    </button>
  );

  // WAITING LOBBY RIBBON
  if (!isLobby && hud.phase === 'WAITING') {
    return (
      <div className="fixed top-[54px] left-1/2 -translate-x-1/2 z-20 max-w-[96vw] pointer-events-none select-none">
        <div className="pointer-events-auto h-9 bg-[#0b1322]/95 border border-cyan-300/20 rounded-xl shadow-[0_6px_18px_rgba(2,6,23,0.45)] flex items-stretch overflow-hidden">
          <LaLigaBugEmblem />
          <div className="flex items-center gap-2 sm:gap-3 px-2.5 sm:px-3 text-[11px] sm:text-xs whitespace-nowrap">
            <span className="font-bold text-white uppercase tracking-wide truncate max-w-[110px]">
              {hud.mode.replace(/_/g, ' ')}
            </span>
            <span className="w-px h-4 bg-white/15 shrink-0" />
            <span className="font-mono-num text-slate-200 font-bold">
              {hud.playerCount}/{hud.maxPlayers}
            </span>
            <span className="font-mono-num font-bold text-cyan-300">
              {hud.playerCount >= hud.minPlayers
                ? `${t.startingIn} ${hud.waitCountdown}s`
                : `${t.waitingForPlayers} (${hud.playerCount}/${hud.minPlayers})`}
            </span>
            <button
              type="button"
              onClick={onCopyInvite}
              className="h-6 px-2.5 rounded-md bg-teal-600 hover:bg-teal-500 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
            >
              {copiedInvite ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>
                {copiedInvite
                  ? lang === 'ar'
                    ? 'تم'
                    : 'Copied'
                  : lang === 'ar'
                  ? 'دعوة'
                  : 'Invite'}
              </span>
            </button>
          </div>
          {eyeButton}
        </div>
      </div>
    );
  }

  // ROCKET_GHALABA, AHLAM_ALASR, SHROOM_RUSH, HOT_POTATO_SPORE & LOGO_BATTLE use dedicated HUDs during play
  if (
    hud.mode === 'ROCKET_GHALABA' ||
    hud.mode === 'AHLAM_ALASR' ||
    hud.mode === 'SHROOM_RUSH' ||
    hud.mode === 'HOT_POTATO_SPORE' ||
    hud.mode === 'LOGO_BATTLE'
  ) {
    return null;
  }

  // LOBBY HORIZONTAL RIBBON
  if (isLobby) {
    return (
      <div className="fixed top-[54px] left-1/2 -translate-x-1/2 z-20 max-w-[96vw] pointer-events-none select-none">
        <div className="h-9 bg-[#0b1322]/95 border border-cyan-300/20 rounded-xl shadow-[0_6px_18px_rgba(2,6,23,0.45)] flex items-stretch overflow-hidden">
          <LaLigaBugEmblem />
          <div className="flex items-center gap-2 sm:gap-3 px-2.5 sm:px-3 text-[11px] sm:text-xs whitespace-nowrap overflow-x-auto no-scrollbar">
            <span className="font-bold text-white truncate max-w-[96px] sm:max-w-[130px]">
              {profile?.displayName || 'Player'}
            </span>
            {profile?.rankLabel && (
              <>
                <span className="w-px h-4 bg-white/15 shrink-0" />
                <RankBadge
                  rankId={profile.rank}
                  label={profile.rankLabel}
                  colors={profile.rankColors}
                  className="me-0 shrink-0"
                />
              </>
            )}
            <span className="w-px h-4 bg-white/15 shrink-0" />
            <span className="font-mono-num font-bold text-amber-300 flex items-center gap-1 shrink-0">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{profile?.coins ?? 0}</span>
            </span>
            <span className="w-px h-4 bg-white/15 shrink-0" />
            <span className="font-mono-num font-bold text-emerald-300 flex items-center gap-1 shrink-0">
              <Trophy className="w-3.5 h-3.5 text-emerald-400" />
              <span>{profile?.wins ?? 0}</span>
            </span>
            <span className="w-px h-4 bg-white/15 shrink-0" />
            <span className="font-mono-num font-bold text-sky-300 flex items-center gap-1 shrink-0">
              <Users className="w-3.5 h-3.5 text-sky-400" />
              <span>{hud.onlineCount}</span>
            </span>
            {!wsConnected && (
              <span className="text-[10px] font-bold text-amber-300 shrink-0">
                · {lang === 'ar' ? 'إعادة اتصال...' : 'Sync...'}
              </span>
            )}
          </div>
          {eyeButton}
        </div>
      </div>
    );
  }

  const isBedWars = hud.mode.startsWith('BEDWARS') || hud.mode === 'DUEL_BEDWARS_1V1';
  const isSkyWars = hud.mode.startsWith('SKYWARS') || hud.mode === 'DUEL_SKYWARS_1V1';
  const isOneNet = hud.mode.startsWith('ONE_NET');
  const isOpenWorld = hud.mode === 'OPEN_WORLD';

  const teamLabelMap: Record<string, string> = {
    RED: t.teamRed,
    Red: t.teamRed,
    BLUE: t.teamBlue,
    Blue: t.teamBlue,
    GREEN: t.teamGreen,
    Green: t.teamGreen,
    YELLOW: t.teamYellow,
    Yellow: t.teamYellow,
  };

  // BEDWARS COMPACT RIBBON
  if (isBedWars) {
    const bedRows = hud.scoreboardRows.filter((r) => Boolean(r.bedStatus));
    const killsRow = hud.scoreboardRows.find((r) => r.label === 'Kills');
    return (
      <div className="fixed top-[48px] left-1/2 -translate-x-1/2 z-20 max-w-[96vw] pointer-events-none select-none">
        <div className="min-h-[28px] bg-[#0b1322]/94 border border-cyan-300/20 rounded-lg shadow-[0_4px_12px_rgba(2,6,23,0.4)] flex items-stretch overflow-hidden">
          <LaLigaBugEmblem />
          <div className="flex items-center gap-x-2 px-2 py-0.5 text-[10px] sm:text-[11px] overflow-x-auto no-scrollbar">
            {bedRows.map((row, idx) => {
              const eliminated = row.bedStatus === 'eliminated';
              const bedCol = eliminated ? '#64748b' : row.teamColor || row.color || '#ef4444';
              const statusCol =
                row.bedStatus === 'alive'
                  ? '#34d399'
                  : row.bedStatus === 'broken'
                  ? '#f87171'
                  : '#64748b';
              return (
                <div key={idx} className="flex items-center gap-1 whitespace-nowrap shrink-0">
                  <PixelBedIcon color={bedCol} eliminated={eliminated} />
                  <span
                    className={`font-bold ${eliminated ? 'line-through opacity-60' : ''}`}
                    style={{ color: eliminated ? '#94a3b8' : '#f8fafc' }}
                  >
                    {teamLabelMap[row.label] || row.label}
                  </span>
                  <span className="font-mono-num font-black text-[10px]" style={{ color: statusCol }}>
                    {row.value}
                  </span>
                </div>
              );
            })}
            <span className="w-px h-3.5 bg-white/15 shrink-0" />
            <span className="font-mono-num font-bold text-amber-300 whitespace-nowrap shrink-0">
              {t.sbKills}:{killsRow?.value ?? 0}
            </span>
            {hud.timeRemaining > 0 && (
              <>
                <span className="w-px h-3.5 bg-white/15 shrink-0" />
                <span className="font-mono-num font-black text-white bg-[#171e2b] px-1.5 py-0.5 shrink-0">
                  {formatClock(hud.timeRemaining)}
                </span>
              </>
            )}
          </div>
          {eyeButton}
        </div>
      </div>
    );
  }

  // SKYWARS COMPACT RIBBON
  if (isSkyWars) {
    const teamRows = hud.scoreboardRows.filter((r) => r.label !== 'Kills');
    const killsRow = hud.scoreboardRows.find((r) => r.label === 'Kills');
    return (
      <div className="fixed top-[48px] left-1/2 -translate-x-1/2 z-20 max-w-[96vw] pointer-events-none select-none">
        <div className="min-h-[28px] bg-[#0b1322]/94 border border-cyan-300/20 rounded-lg shadow-[0_4px_12px_rgba(2,6,23,0.4)] flex items-stretch overflow-hidden">
          <LaLigaBugEmblem />
          <div className="flex items-center gap-x-2 px-2 py-0.5 text-[10px] sm:text-[11px] overflow-x-auto no-scrollbar">
            {teamRows.map((row, idx) => {
              const isOut = row.value === 'OUT';
              return (
                <div key={idx} className="flex items-center gap-1 whitespace-nowrap shrink-0">
                  <span
                    className="w-1.5 h-3 shrink-0"
                    style={{ backgroundColor: isOut ? '#475569' : row.color || '#cbd5e1' }}
                  />
                  <span className={`font-bold ${isOut ? 'text-slate-500 line-through' : 'text-white'}`}>
                    {teamLabelMap[row.label] || row.label}
                  </span>
                  <span
                    className={`font-mono-num font-bold ${
                      isOut ? 'text-slate-500' : 'text-emerald-300'
                    }`}
                  >
                    {isOut ? '✗' : row.value.replace(' Alive', '')}
                  </span>
                </div>
              );
            })}
            <span className="w-px h-3.5 bg-white/15 shrink-0" />
            <span className="font-mono-num font-bold text-amber-300 whitespace-nowrap shrink-0">
              {t.sbKills}:{killsRow?.value ?? 0}
            </span>
            {hud.timeRemaining > 0 && (
              <>
                <span className="w-px h-3.5 bg-white/15 shrink-0" />
                <span className="font-mono-num font-black text-white bg-[#171e2b] px-1.5 py-0.5 shrink-0">
                  {formatClock(hud.timeRemaining)}
                </span>
              </>
            )}
          </div>
          {eyeButton}
        </div>
      </div>
    );
  }

  // ONE NET HORIZONTAL RIBBON
  if (isOneNet) {
    const keeperRow = hud.scoreboardRows.find((r) => r.label === 'Keeper');
    const scoreRows = hud.scoreboardRows.filter((r) => r.label !== 'Keeper');
    return (
      <div className="fixed top-[54px] left-1/2 -translate-x-1/2 z-20 max-w-[96vw] pointer-events-none select-none">
        <div className="h-9 bg-[#0b1322]/95 border border-cyan-300/20 rounded-xl shadow-[0_6px_18px_rgba(2,6,23,0.45)] flex items-stretch overflow-hidden">
          <LaLigaBugEmblem />
          <div className="flex items-center gap-2 sm:gap-3 px-2.5 text-[11px] sm:text-xs whitespace-nowrap overflow-x-auto no-scrollbar">
            <span className="font-bold text-amber-300 shrink-0">
              {t.sbKeeper}: <span className="text-white">{keeperRow?.value || '-'}</span>
            </span>
            <span className="w-px h-4 bg-white/15 shrink-0" />
            {scoreRows.map((row, idx) => (
              <span key={idx} className="flex items-center gap-1 font-bold shrink-0">
                <span className="w-1.5 h-3.5" style={{ backgroundColor: row.color || '#cbd5e1' }} />
                <span className="text-white">{teamLabelMap[row.label] || row.label}</span>
                <span className="font-mono-num text-amber-300">{row.value}</span>
              </span>
            ))}
            {hud.timeRemaining > 0 && (
              <span className="font-mono-num font-black text-white bg-[#171e2b] px-2 py-0.5 shrink-0">
                {formatClock(hud.timeRemaining)}
              </span>
            )}
          </div>
          {eyeButton}
        </div>
      </div>
    );
  }

  // BALL_TAG and BRAIN_QUIZ HORIZONTAL RIBBONS
  if (hud.mode === 'BALL_TAG' || hud.mode === 'BRAIN_QUIZ') {
    return (
      <div className="fixed top-[54px] left-1/2 -translate-x-1/2 z-20 max-w-[96vw] pointer-events-none select-none">
        <div className="h-9 bg-[#0b1322]/95 border border-cyan-300/20 rounded-xl shadow-[0_6px_18px_rgba(2,6,23,0.45)] flex items-stretch overflow-hidden">
          <LaLigaBugEmblem />
          <div className="flex items-center gap-2 sm:gap-3 px-2.5 text-[11px] sm:text-xs whitespace-nowrap overflow-x-auto no-scrollbar">
            {hud.scoreboardRows.map((row, idx) => (
              <span key={idx} className="flex items-center gap-1 font-bold shrink-0">
                <span className="w-1.5 h-3.5" style={{ backgroundColor: row.color || '#cbd5e1' }} />
                <span className="text-slate-300">
                  {row.label === 'Keeper'
                    ? t.sbKeeper
                    : row.label === 'Round'
                    ? lang === 'ar'
                      ? 'الجولة'
                      : 'Round'
                    : row.label === 'Alive'
                    ? lang === 'ar'
                      ? 'بالدائرة'
                      : 'In Circle'
                    : row.label === 'Shots Left'
                    ? lang === 'ar'
                      ? 'محاولات'
                      : 'Shots Left'
                    : row.label}
                </span>
                <span className="font-mono-num text-amber-300">{row.value}</span>
              </span>
            ))}
          </div>
          {eyeButton}
        </div>
      </div>
    );
  }

  // PY-basket dedicated Bundesliga × PotatoLiga scoreboard
  if (hud.mode === 'PY_BASKET') {
    const redScore = hud.scores.red || 0;
    const blueScore = hud.scores.blue || 0;
    return (
      <BundesligaPotatoScorebug
        clockText={hud.timeRemaining > 0 ? formatClock(hud.timeRemaining) : 'LIVE'}
        homeName={lang === 'ar' ? 'الأحمر' : 'RED'}
        homeScore={redScore}
        homeColor="#d40014"
        awayName={lang === 'ar' ? 'الأزرق' : 'BLU'}
        awayScore={blueScore}
        awayColor="#0052a5"
        subLabel="/ 21"
        wsConnected={wsConnected}
        onHide={onToggleHidden}
        hideTitle={t.hideScoreboard}
      />
    );
  }

  // SOCCER (Classic + 1v1/2v2/3v3 Duels) Bundesliga × PotatoLiga scoreboard
  const isSoccerMode =
    hud.mode === 'SOCCER' ||
    hud.mode === 'DUEL_SOCCER_1V1' ||
    hud.mode === 'DUEL_SOCCER_2V2' ||
    hud.mode === 'DUEL_SOCCER_3V3';

  const redRow = hud.scoreboardRows.find((r) => r.label === 'Red');
  const blueRow = hud.scoreboardRows.find((r) => r.label === 'Blue');
  const homeScore = redRow ? redRow.value : String(hud.scores.red || 0);
  const awayScore = blueRow ? blueRow.value : String(hud.scores.blue || 0);

  if (isSoccerMode) {
    return (
      <BundesligaPotatoScorebug
        clockText={hud.timeRemaining > 0 ? formatClock(hud.timeRemaining) : 'LIVE'}
        homeName={lang === 'ar' ? 'الأحمر' : 'RED'}
        homeScore={homeScore}
        homeColor="#d40014"
        awayName={lang === 'ar' ? 'الأزرق' : 'BLU'}
        awayScore={awayScore}
        awayColor="#0052a5"
        wsConnected={wsConnected}
        onHide={onToggleHidden}
        hideTitle={t.hideScoreboard}
      />
    );
  }

  // STANDARD 2-TEAM LALIGA BROADCAST BUG (Bridge, Open World 20-Stadiums — untouched)
  return (
    <div className="fixed top-[54px] left-1/2 -translate-x-1/2 z-20 max-w-[96vw] pointer-events-none select-none">
      <div className="h-9 bg-[#0b1322]/95 border border-cyan-300/20 rounded-xl shadow-[0_6px_18px_rgba(2,6,23,0.45)] flex items-stretch overflow-hidden">
        <LaLigaBugEmblem />

        {isOpenWorld && (
          <div className="hidden sm:flex items-center px-2 bg-[#141a24] border-e border-white/10 font-mono-num text-[11px] font-bold text-sky-300 whitespace-nowrap">
            #{hud.activeStadiumIndex + 1}
          </div>
        )}

        {/* Home Team (Red) */}
        <div className="flex items-center gap-2 px-2.5 sm:px-3 bg-[#0f141d]">
          <span className="w-1.5 h-5 bg-[#ef4444] shrink-0" />
          <span className="font-bold text-xs sm:text-sm text-white tracking-wide whitespace-nowrap">
            {t.teamRed}
          </span>
          <span className="font-mono-num text-base font-black text-white ps-1">{homeScore}</span>
        </div>

        {/* Center Match Clock */}
        <div className="px-2.5 sm:px-3 bg-[#070d18] border-x border-cyan-300/15 flex items-center justify-center min-w-[60px]">
          <span className="font-mono-num text-xs sm:text-sm font-black text-cyan-300">
            {hud.timeRemaining > 0 ? formatClock(hud.timeRemaining) : 'LIVE'}
          </span>
        </div>

        {/* Away Team (Blue) */}
        <div className="flex items-center gap-2 px-2.5 sm:px-3 bg-[#0f141d]">
          <span className="font-mono-num text-base font-black text-white pe-1">{awayScore}</span>
          <span className="font-bold text-xs sm:text-sm text-white tracking-wide whitespace-nowrap">
            {t.teamBlue}
          </span>
          <span className="w-1.5 h-5 bg-[#3b82f6] shrink-0" />
        </div>

        {!wsConnected && (
          <div className="px-2 bg-amber-950/80 border-s border-amber-500/40 flex items-center text-[10px] font-bold text-amber-300 whitespace-nowrap">
            ...
          </div>
        )}

        {eyeButton}
      </div>
    </div>
  );
}
