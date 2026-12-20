import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Send, Shield, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { OP_COMMANDS, RankDefinition } from '../engine/ranks';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { ChatMessage } from '../types/game';

interface RankBadgeProps {
  rankId?: string;
  label?: string;
  colors?: string[];
  className?: string;
}

export function RankBadge({ rankId, label, colors, className = '' }: RankBadgeProps) {
  if (!label) return null;
  const list = Array.isArray(colors) && colors.length > 0 ? colors : ['#94a3b8'];

  if (rankId === 'youtuber_plus' && label.endsWith('+')) {
    const base = label.slice(0, -1);
    return (
      <span className={`font-bold me-1 inline-flex items-center ${className}`} dir="ltr">
        <span
          className="bg-clip-text text-transparent"
          style={{ backgroundImage: 'linear-gradient(90deg, #ef4444, #f8fafc)' }}
        >
          [{base}
        </span>
        <span style={{ color: '#facc15' }}>+</span>
        <span style={{ color: '#f8fafc' }}>]</span>
      </span>
    );
  }

  if (list.length > 1) {
    return (
      <span
        dir="ltr"
        className={`font-bold me-1 bg-clip-text text-transparent ${className}`}
        style={{ backgroundImage: `linear-gradient(90deg, ${list.join(', ')})` }}
      >
        [{label}]
      </span>
    );
  }

  return (
    <span dir="ltr" className={`font-bold me-1 ${className}`} style={{ color: list[0] }}>
      [{label}]
    </span>
  );
}

interface Props {
  lang: Language;
  isLobby: boolean;
  open: boolean;
  messages: ChatMessage[];
  isOp?: boolean;
  ranksCatalog?: RankDefinition[];
  onlineNames?: string[];
  onClose: () => void;
  onSend: (text: string) => void;
}

const SUGGESTED_COLORS = [
  'red',
  'green',
  'blue',
  'yellow',
  'gold',
  'turquoise',
  'pink',
  'white',
  'purple',
  'orange',
];

export function ChatBox({
  lang,
  isLobby,
  open,
  messages,
  isOp = false,
  ranksCatalog = [],
  onlineNames = [],
  onClose,
  onSend,
}: Props) {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const [text, setText] = useState('');
  const [nowTs, setNowTs] = useState(() => Date.now());
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  // Refresh clock gently while closed so toast preview messages fade out cleanly
  useEffect(() => {
    if (open) return;
    const id = window.setInterval(() => setNowTs(Date.now()), 1500);
    return () => window.clearInterval(id);
  }, [open]);

  const suggestions = useMemo(() => {
    if (!isOp || !text.startsWith('/')) return [];
    const endsWithSpace = /\s$/.test(text);
    const trimmed = text.slice(1);
    const rawParts = trimmed.split(/\s+/).filter(Boolean);
    const argIndex = endsWithSpace ? rawParts.length : Math.max(0, rawParts.length - 1);
    const currentTok = endsWithSpace ? '' : (rawParts[rawParts.length - 1] || '').toLowerCase();

    if (argIndex === 0) {
      const q = `/${currentTok}`;
      return OP_COMMANDS.filter((c) => c.cmd.startsWith(q))
        .slice(0, 6)
        .map((c) => ({
          label: c.usage,
          desc: lang === 'ar' ? c.descAr : c.descEn,
          nextText: c.cmd === '/help' || c.cmd === '/ranks' ? c.cmd : `${c.cmd} `,
        }));
    }

    const cmd = `/${(rawParts[0] || '').toLowerCase()}`;
    const playerArgCommands = new Set([
      '/setrank',
      '/op',
      '/deop',
      '/setmoney',
      '/givemoney',
      '/kick',
      '/mute',
      '/unmute',
      '/tp',
    ]);

    if (argIndex === 1 && playerArgCommands.has(cmd)) {
      const uniqueNames = Array.from(new Set(onlineNames.filter(Boolean)));
      return uniqueNames
        .filter((n) => n.toLowerCase().startsWith(currentTok))
        .slice(0, 5)
        .map((n) => ({
          label: n,
          desc: lang === 'ar' ? 'لاعب متصل' : 'Online player',
          nextText: `${cmd} ${n} `,
        }));
    }

    if (argIndex === 2 && cmd === '/setrank') {
      const targetName = rawParts[1];
      return ranksCatalog
        .filter(
          (r) =>
            r.id.toLowerCase().startsWith(currentTok) ||
            r.label.toLowerCase().startsWith(currentTok)
        )
        .slice(0, 6)
        .map((r) => ({
          label: `[${r.label}] (${r.id})`,
          desc: r.colors.join(' + '),
          nextText: `${cmd} ${targetName} ${r.id}`,
        }));
    }

    if (argIndex >= 2 && (cmd === '/newsgroup' || cmd === '/newgroup') && argIndex <= 4) {
      const prefixParts = endsWithSpace ? rawParts : rawParts.slice(0, -1);
      const base = `/${prefixParts.join(' ')} `;
      return SUGGESTED_COLORS.filter((c) => c.startsWith(currentTok))
        .slice(0, 6)
        .map((c) => ({
          label: c,
          desc: lang === 'ar' ? 'لون متاح' : 'Rank color',
          nextText: `${base}${c} `,
        }));
    }

    return [];
  }, [isOp, text, lang, onlineNames, ranksCatalog]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) {
      onClose();
      return;
    }
    soundEngine.click();
    onSend(clean);
    setText('');
  };

  const renderMessageRow = (m: ChatMessage, compact: boolean) => {
    if (m.channel === 'system') {
      const isAnnouncement = m.senderName === 'ANNOUNCEMENT';
      const badgeText = isAnnouncement
        ? lang === 'ar'
          ? 'إعلان'
          : 'ANNOUNCEMENT'
        : lang === 'ar'
        ? 'النظام'
        : 'SYSTEM';
      return (
        <div
          key={m.id}
          className={
            compact
              ? 'bg-[#0b0e14]/88 border border-amber-500/40 px-2.5 py-1 text-[11px] sm:text-xs leading-snug break-words'
              : 'bg-amber-950/35 border border-amber-500/35 px-2 py-1 leading-snug break-words'
          }
        >
          <span
            className="font-bold me-1.5"
            style={{ color: m.senderColor || (isAnnouncement ? '#22c55e' : '#facc15') }}
          >
            [{badgeText}]
          </span>
          <span className="text-amber-100">{m.text}</span>
        </div>
      );
    }

    return (
      <div
        key={m.id}
        className={
          compact
            ? 'bg-[#0b0e14]/78 border border-[#05070a] px-2.5 py-1 text-[11px] sm:text-xs leading-snug break-words'
            : 'leading-snug break-words'
        }
      >
        <RankBadge
          rankId={m.senderRankId}
          label={m.senderRankLabel}
          colors={m.senderRankColors}
        />
        <span className="font-bold" style={{ color: m.senderColor || '#f8fafc' }}>
          {m.senderName}
        </span>
        {m.senderNumber > 0 && (
          <span className="font-mono-num text-[10px] text-emerald-400 mx-1">
            #{m.senderNumber}
          </span>
        )}
        <span className="text-slate-100">{m.text}</span>
      </div>
    );
  };

  // Compact translucent feed when chat drawer is closed (auto-fades messages older than 9s)
  if (!open) {
    const recent = messages.filter((m) => nowTs - m.timestamp < 9000).slice(-3);
    if (recent.length === 0) return null;

    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`fixed start-3 z-20 pointer-events-none w-[min(78vw,320px)] space-y-1 ${
          isLobby ? 'top-14' : 'top-24 sm:top-14'
        }`}
      >
        {recent.map((m) => renderMessageRow(m, true))}
      </div>
    );
  }

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`fixed start-3 z-40 w-[min(92vw,360px)] mc-panel pointer-events-auto ${
        isLobby ? 'top-14' : 'top-24 sm:top-14'
      }`}
    >
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#121620] border-b border-slate-700/80">
        <div className="flex items-center gap-2">
          <span className="font-pixel text-xs text-amber-300">{t.chatTitle}</span>
          {isOp && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-500/20 border border-emerald-500/50 text-[10px] font-bold text-emerald-300">
              <Shield className="w-2.5 h-2.5" />
              OP
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onClose();
          }}
          className="text-slate-300 hover:text-white p-0.5 cursor-pointer"
          aria-label="Close chat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div
        ref={listRef}
        className="h-36 sm:h-48 overflow-y-auto touch-pan-y px-3 py-2 space-y-1.5 bg-[#0c1018]/90 text-xs"
      >
        {messages.length === 0 ? (
          <div className="text-slate-400 text-[11px] py-4 text-center">{t.chatEmpty}</div>
        ) : (
          messages.map((m) => renderMessageRow(m, false))
        )}
      </div>

      {isOp && suggestions.length > 0 && (
        <div
          dir="ltr"
          className="bg-[#0e131d] border-t border-slate-700/80 max-h-36 overflow-y-auto divide-y divide-slate-800/80"
        >
          {suggestions.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                soundEngine.click();
                setText(s.nextText);
                inputRef.current?.focus();
              }}
              className="w-full px-2.5 py-1.5 text-left hover:bg-slate-800/80 flex items-center justify-between gap-2 text-[11px] cursor-pointer"
            >
              <span className="font-mono-num font-bold text-emerald-300 truncate">{s.label}</span>
              <span className="text-slate-400 text-[10px] truncate">{s.desc}</span>
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-1.5 p-2 bg-[#161b26] border-t border-slate-700/80">
        <input
          ref={inputRef}
          type="text"
          maxLength={120}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Tab' && suggestions.length > 0) {
              e.preventDefault();
              setText(suggestions[0].nextText);
              return;
            }
            if (e.key === 'Escape') {
              e.stopPropagation();
              onClose();
            }
          }}
          placeholder={
            isOp
              ? lang === 'ar'
                ? 'اكتب رسالة أو /help للأوامر...'
                : 'Type message or /help for commands...'
              : t.chatPlaceholder
          }
          className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#0d1118] border-2 border-[#363e4d] text-slate-100 text-xs focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          className="mc-btn h-8 px-2.5 flex items-center gap-1 text-xs font-bold text-white cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t.chatSend}</span>
        </button>
      </form>
    </div>
  );
}

