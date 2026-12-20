import { PlayerProfile } from '../types/game';
import { COLOR_PALETTE } from '../i18n/translations';

/**
 * Storage / Auth adapter interface.
 * Currently backed by localStorage; structured so Firebase Auth + Firestore
 * can drop in without touching UI or game logic.
 */
export interface AuthProvider {
  getSession(): Promise<PlayerProfile | null>;
  signIn(username: string, password: string): Promise<PlayerProfile>;
  register(username: string, password: string): Promise<PlayerProfile>;
  playAsGuest(): Promise<PlayerProfile>;
  saveProfile(profile: PlayerProfile): Promise<PlayerProfile>;
  signOut(): Promise<void>;
}

interface StoredAccount {
  password: string;
  profile: PlayerProfile;
}

const ACCOUNTS_KEY = 'pypixel_accounts_v1';
const SESSION_KEY = 'pypixel_session_v1';
const GUEST_KEY = 'pypixel_guest_profile_v1';

function defaultProfile(id: string, username: string, isGuest: boolean): PlayerProfile {
  const randomColor = COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)].hex;
  return {
    id,
    username,
    isGuest,
    displayName: username.slice(0, 16),
    color: randomColor,
    kit: 'solid',
    hat: 'none',
    skinColor: '#dfb48c',
    hairStyle: 'short',
    hairColor: '#141418',
    number: Math.floor(Math.random() * 99) + 1,
    coins: 150,
    wins: 0,
    goals: 0,
    kills: 0,
    matchesPlayed: 0,
  };
}

function readAccounts(): Record<string, StoredAccount> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StoredAccount>) : {};
  } catch {
    return {};
  }
}

function writeAccounts(accounts: Record<string, StoredAccount>): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function normalizeProfile(raw: Partial<PlayerProfile>, fallbackName: string, isGuest: boolean): PlayerProfile {
  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim()
      : `${isGuest ? 'guest' : 'user'}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const username = (raw.username || fallbackName || 'Player').trim().slice(0, 16) || 'Player';
  return {
    id,
    username,
    isGuest: Boolean(raw.isGuest ?? isGuest),
    displayName: (raw.displayName || username).trim().slice(0, 16) || 'Player',
    color: raw.color || '#22c55e',
    kit: raw.kit || 'solid',
    hat: raw.hat || 'none',
    skinColor: raw.skinColor || '#dfb48c',
    hairStyle: raw.hairStyle || 'short',
    hairColor: raw.hairColor || '#141418',
    number: Math.max(1, Math.min(99, Math.round(Number(raw.number) || 10))),
    coins: Number(raw.coins) || 0,
    wins: Number(raw.wins) || 0,
    goals: Number(raw.goals) || 0,
    kills: Number(raw.kills) || 0,
    matchesPlayed: Number(raw.matchesPlayed) || 0,
  };
}

class LocalStorageAuthAdapter implements AuthProvider {
  async getSession(): Promise<PlayerProfile | null> {
    try {
      const sessionRaw = localStorage.getItem(SESSION_KEY);
      if (!sessionRaw) return null;
      const session = JSON.parse(sessionRaw) as { username: string; isGuest: boolean };
      if (session.isGuest) {
        const guestRaw = localStorage.getItem(GUEST_KEY);
        if (!guestRaw) return null;
        return normalizeProfile(JSON.parse(guestRaw) as PlayerProfile, session.username, true);
      }
      const accounts = readAccounts();
      const acc = accounts[session.username.toLowerCase()];
      return acc ? normalizeProfile(acc.profile, session.username, false) : null;
    } catch {
      return null;
    }
  }

  async signIn(username: string, password: string): Promise<PlayerProfile> {
    const clean = username.trim();
    if (!clean || !password) {
      throw new Error('AUTH_EMPTY');
    }
    const accounts = readAccounts();
    const acc = accounts[clean.toLowerCase()];
    if (!acc || acc.password !== password) {
      throw new Error('AUTH_INVALID');
    }
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ username: acc.profile.username, isGuest: false })
    );
    return acc.profile;
  }

  async register(username: string, password: string): Promise<PlayerProfile> {
    const clean = username.trim();
    if (!clean || !password) {
      throw new Error('AUTH_EMPTY');
    }
    const accounts = readAccounts();
    const key = clean.toLowerCase();
    if (accounts[key]) {
      throw new Error('AUTH_TAKEN');
    }
    const profile = defaultProfile(
      `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      clean,
      false
    );
    accounts[key] = { password, profile };
    writeAccounts(accounts);
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ username: profile.username, isGuest: false })
    );
    return profile;
  }

  async playAsGuest(): Promise<PlayerProfile> {
    const existingRaw = localStorage.getItem(GUEST_KEY);
    if (existingRaw) {
      try {
        const parsed = JSON.parse(existingRaw) as PlayerProfile;
        localStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ username: parsed.username, isGuest: true })
        );
        return parsed;
      } catch {
        // recreate below
      }
    }
    const guestName = `Guest_${Math.floor(100 + Math.random() * 899)}`;
    const profile = defaultProfile(
      `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      guestName,
      true
    );
    localStorage.setItem(GUEST_KEY, JSON.stringify(profile));
    localStorage.setItem(SESSION_KEY, JSON.stringify({ username: guestName, isGuest: true }));
    return profile;
  }

  async saveProfile(profile: PlayerProfile): Promise<PlayerProfile> {
    const sanitized: PlayerProfile = {
      ...profile,
      displayName: (profile.displayName || profile.username).trim().slice(0, 16) || 'Player',
      kit: profile.kit || 'solid',
      hat: profile.hat || 'none',
      skinColor: profile.skinColor || '#dfb48c',
      hairStyle: profile.hairStyle || 'short',
      hairColor: profile.hairColor || '#141418',
      number: Math.max(1, Math.min(99, Math.round(profile.number) || 1)),
    };
    if (sanitized.isGuest) {
      localStorage.setItem(GUEST_KEY, JSON.stringify(sanitized));
      return sanitized;
    }
    const accounts = readAccounts();
    const key = sanitized.username.toLowerCase();
    if (accounts[key]) {
      accounts[key] = { ...accounts[key], profile: sanitized };
      writeAccounts(accounts);
    }
    return sanitized;
  }

  async signOut(): Promise<void> {
    localStorage.removeItem(SESSION_KEY);
  }
}

export const authAdapter: AuthProvider = new LocalStorageAuthAdapter();
