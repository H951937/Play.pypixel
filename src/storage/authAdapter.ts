import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { COLOR_PALETTE } from '../i18n/translations';
import { PlayerProfile } from '../types/game';

/**
 * Storage / Auth adapter backed by Firebase Auth (Google + Email/Password)
 * and Cloud Firestore (`players/{uid}`), with localStorage fallback for guests only.
 */
export interface AuthProvider {
  getSession(): Promise<PlayerProfile | null>;
  signIn(email: string, password: string): Promise<PlayerProfile>;
  register(email: string, password: string): Promise<PlayerProfile>;
  signInWithGoogle(): Promise<{ profile: PlayerProfile; isNew: boolean }>;
  playAsGuest(): Promise<PlayerProfile>;
  saveProfile(profile: PlayerProfile): Promise<PlayerProfile>;
  signOut(): Promise<void>;
}

const GUEST_KEY = 'pypixel_guest_profile_v1';
const GUEST_ACTIVE_KEY = 'pypixel_guest_active_v1';
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function safeHex(value: string | undefined, fallback: string): string {
  const v = (value || '').trim();
  return HEX_RE.test(v) ? v : fallback;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function safeUsernameFromUser(user: User): string {
  const raw =
    (user.displayName || '').trim() ||
    (user.email ? user.email.split('@')[0] : '') ||
    'Player';
  return raw.slice(0, 16) || 'Player';
}

function defaultProfile(id: string, username: string, isGuest: boolean): PlayerProfile {
  const randomColor = COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)].hex;
  const cleanName = username.trim().slice(0, 16) || 'Player';
  return {
    id,
    username: cleanName,
    isGuest,
    displayName: cleanName,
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

function normalizeProfile(
  raw: Partial<PlayerProfile>,
  fallbackId: string,
  fallbackName: string,
  isGuest: boolean
): PlayerProfile {
  const cleanFallbackName = fallbackName.trim().slice(0, 16) || 'Player';
  const username = (raw.username || cleanFallbackName).trim().slice(0, 32) || 'Player';
  return {
    id: fallbackId,
    username,
    isGuest,
    displayName: (raw.displayName || username).trim().slice(0, 16) || 'Player',
    color: safeHex(raw.color, '#22c55e'),
    kit: ((raw.kit || 'solid').toString().trim().slice(0, 48) || 'solid') as PlayerProfile['kit'],
    hat: ((raw.hat || 'none').toString().trim().slice(0, 32) || 'none') as PlayerProfile['hat'],
    skinColor: safeHex(raw.skinColor, '#dfb48c'),
    hairStyle: ((raw.hairStyle || 'short').toString().trim().slice(0, 32) ||
      'short') as PlayerProfile['hairStyle'],
    hairColor: safeHex(raw.hairColor, '#141418'),
    number: clampInt(raw.number, 1, 99, 10),
    coins: clampInt(raw.coins, 0, 100000000, 0),
    wins: clampInt(raw.wins, 0, 1000000, 0),
    goals: clampInt(raw.goals, 0, 10000000, 0),
    kills: clampInt(raw.kills, 0, 10000000, 0),
    matchesPlayed: clampInt(raw.matchesPlayed, 0, 10000000, 0),
  };
}

function toFirestorePayload(profile: PlayerProfile) {
  return {
    id: profile.id,
    username: (profile.username || 'Player').trim().slice(0, 32) || 'Player',
    displayName: (profile.displayName || profile.username || 'Player').trim().slice(0, 16) || 'Player',
    color: safeHex(profile.color, '#22c55e'),
    kit: (profile.kit || 'solid').toString().trim().slice(0, 48) || 'solid',
    hat: (profile.hat || 'none').toString().trim().slice(0, 32) || 'none',
    skinColor: safeHex(profile.skinColor, '#dfb48c'),
    hairStyle: (profile.hairStyle || 'short').toString().trim().slice(0, 32) || 'short',
    hairColor: safeHex(profile.hairColor, '#141418'),
    number: clampInt(profile.number, 1, 99, 10),
    coins: clampInt(profile.coins, 0, 100000000, 0),
    wins: clampInt(profile.wins, 0, 1000000, 0),
    goals: clampInt(profile.goals, 0, 10000000, 0),
    kills: clampInt(profile.kills, 0, 10000000, 0),
    matchesPlayed: clampInt(profile.matchesPlayed, 0, 10000000, 0),
    updatedAt: Math.floor(Date.now()),
  };
}

function payloadFingerprint(payload: ReturnType<typeof toFirestorePayload>): string {
  const { updatedAt: _u, ...rest } = payload;
  return JSON.stringify(rest);
}

function mapFirebaseAuthError(err: unknown): Error {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';
  if (code === 'auth/email-already-in-use') return new Error('AUTH_TAKEN');
  if (code === 'auth/invalid-email') return new Error('AUTH_INVALID_EMAIL');
  if (code === 'auth/weak-password') return new Error('AUTH_WEAK_PASSWORD');
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new Error('AUTH_GOOGLE_CANCEL');
  }
  if (code === 'auth/operation-not-allowed') return new Error('AUTH_PROVIDER_DISABLED');
  if (code === 'auth/unauthorized-domain') return new Error('AUTH_UNAUTHORIZED_DOMAIN');
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return new Error('AUTH_INVALID');
  }
  return new Error('AUTH_INVALID');
}

function waitForInitialUser(): Promise<User | null> {
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(
      auth,
      (user) => {
        unsub();
        resolve(user);
      },
      () => {
        unsub();
        resolve(null);
      }
    );
  });
}

class FirebaseAuthAdapter implements AuthProvider {
  private lastSavedFingerprint = new Map<string, string>();

  private async loadOrCreateCloudProfile(user: User): Promise<{ profile: PlayerProfile; isNew: boolean }> {
    const path = `players/${user.uid}`;
    const ref = doc(db, 'players', user.uid);
    const fallbackName = safeUsernameFromUser(user);

    let existingData: Partial<PlayerProfile> | null = null;
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        existingData = snap.data() as Partial<PlayerProfile>;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }

    if (existingData) {
      const profile = normalizeProfile(existingData, user.uid, fallbackName, false);
      this.lastSavedFingerprint.set(user.uid, payloadFingerprint(toFirestorePayload(profile)));
      return { profile, isNew: false };
    }

    const fresh = defaultProfile(user.uid, fallbackName, false);
    const payload = toFirestorePayload(fresh);
    try {
      await setDoc(ref, payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
    this.lastSavedFingerprint.set(user.uid, payloadFingerprint(payload));
    return { profile: fresh, isNew: true };
  }

  async getSession(): Promise<PlayerProfile | null> {
    try {
      const user = await waitForInitialUser();
      if (user) {
        localStorage.removeItem(GUEST_ACTIVE_KEY);
        const { profile } = await this.loadOrCreateCloudProfile(user);
        return profile;
      }
      if (localStorage.getItem(GUEST_ACTIVE_KEY) === '1') {
        const guestRaw = localStorage.getItem(GUEST_KEY);
        if (guestRaw) {
          const parsed = JSON.parse(guestRaw) as Partial<PlayerProfile>;
          return normalizeProfile(
            parsed,
            parsed.id || `guest_${Date.now()}`,
            parsed.username || 'Guest',
            true
          );
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  async signInWithGoogle(): Promise<{ profile: PlayerProfile; isNew: boolean }> {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      localStorage.removeItem(GUEST_ACTIVE_KEY);
      return await this.loadOrCreateCloudProfile(cred.user);
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{"error":')) {
        throw err;
      }
      throw mapFirebaseAuthError(err);
    }
  }

  async signIn(email: string, password: string): Promise<PlayerProfile> {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      throw new Error('AUTH_EMPTY');
    }
    if (!cleanEmail.includes('@')) {
      throw new Error('AUTH_INVALID_EMAIL');
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      localStorage.removeItem(GUEST_ACTIVE_KEY);
      const { profile } = await this.loadOrCreateCloudProfile(cred.user);
      return profile;
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{"error":')) {
        throw err;
      }
      throw mapFirebaseAuthError(err);
    }
  }

  async register(email: string, password: string): Promise<PlayerProfile> {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      throw new Error('AUTH_EMPTY');
    }
    if (!cleanEmail.includes('@')) {
      throw new Error('AUTH_INVALID_EMAIL');
    }
    if (password.length < 6) {
      throw new Error('AUTH_WEAK_PASSWORD');
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      localStorage.removeItem(GUEST_ACTIVE_KEY);
      const { profile } = await this.loadOrCreateCloudProfile(cred.user);
      return profile;
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{"error":')) {
        throw err;
      }
      throw mapFirebaseAuthError(err);
    }
  }

  async playAsGuest(): Promise<PlayerProfile> {
    const existingRaw = localStorage.getItem(GUEST_KEY);
    localStorage.setItem(GUEST_ACTIVE_KEY, '1');
    if (existingRaw) {
      try {
        const parsed = JSON.parse(existingRaw) as Partial<PlayerProfile>;
        return normalizeProfile(
          parsed,
          parsed.id || `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          parsed.username || `Guest_${Math.floor(100 + Math.random() * 899)}`,
          true
        );
      } catch {
        // fall through to recreate
      }
    }
    const guestName = `Guest_${Math.floor(100 + Math.random() * 899)}`;
    const profile = defaultProfile(
      `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      guestName,
      true
    );
    localStorage.setItem(GUEST_KEY, JSON.stringify(profile));
    return profile;
  }

  async saveProfile(profile: PlayerProfile): Promise<PlayerProfile> {
    const sanitized = normalizeProfile(
      profile,
      profile.id,
      profile.username || profile.displayName || 'Player',
      profile.isGuest
    );
    // Preserve server-owned rank metadata in memory for UI display (never written to Firestore)
    const hydrated: PlayerProfile = {
      ...sanitized,
      rank: profile.rank,
      rankLabel: profile.rankLabel,
      rankColors: profile.rankColors,
      isOp: profile.isOp,
    };

    if (sanitized.isGuest) {
      localStorage.setItem(GUEST_KEY, JSON.stringify(sanitized));
      return hydrated;
    }

    const uid = auth.currentUser?.uid;
    if (!uid || uid !== sanitized.id) {
      return hydrated;
    }

    const payload = toFirestorePayload(sanitized);
    const fp = payloadFingerprint(payload);
    if (this.lastSavedFingerprint.get(uid) === fp) {
      return hydrated;
    }

    const path = `players/${uid}`;
    try {
      await setDoc(doc(db, 'players', uid), payload);
      this.lastSavedFingerprint.set(uid, fp);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    return hydrated;
  }

  async signOut(): Promise<void> {
    localStorage.removeItem(GUEST_ACTIVE_KEY);
    this.lastSavedFingerprint.clear();
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
  }
}

export const authAdapter: AuthProvider = new FirebaseAuthAdapter();
