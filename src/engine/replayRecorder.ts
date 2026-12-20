import { GameSimulation } from './gameSimulation';
import {
  GameModeId,
  GoalReplayClip,
  ReplayBallFrame,
  ReplayFrame,
  ReplayParticleFrame,
  ReplayPlayerFrame,
} from '../types/game';

const SAMPLE_INTERVAL = 1 / 30;
const MAX_RING_FRAMES = 150; // ~5.0s pre-goal ring buffer at 30 Hz
const POST_GOAL_TAIL_SEC = 0.95; // ~0.95s post-goal celebration tail
const MAX_CLIPS_PER_MATCH = 16;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function formatClockLabel(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

interface PendingGoalCapture {
  scorerId: string | null;
  scorerName: string;
  teamColor: string;
  scoreLabel: string;
  matchClockLabel: string;
  mode: GameModeId;
  isVoidWorld: boolean;
  focusBallIndex: number;
  preFrames: ReplayFrame[];
  tailFrames: ReplayFrame[];
  tailRemaining: number;
}

export class GoalReplayRecorder {
  private ring: ReplayFrame[] = [];
  private clips: GoalReplayClip[] = [];
  private sampleAcc = 0;
  private clipSeq = 1;
  private lastMode: GameModeId | null = null;
  private lastPhase: string = '';
  private lastTotalScore = 0;
  private lastStadiumScore = 0;
  private lastStadiumIndex = -1;
  private goalTriggerCooldown = 0;
  private pending: PendingGoalCapture | null = null;
  private onClipReady?: (clip: GoalReplayClip, allClips: GoalReplayClip[]) => void;
  private onClipsCleared?: () => void;

  constructor(opts?: {
    onClipReady?: (clip: GoalReplayClip, allClips: GoalReplayClip[]) => void;
    onClipsCleared?: () => void;
  }) {
    this.onClipReady = opts?.onClipReady;
    this.onClipsCleared = opts?.onClipsCleared;
  }

  public getClips(): GoalReplayClip[] {
    return this.clips;
  }

  public resetAll(): void {
    this.ring = [];
    this.pending = null;
    this.sampleAcc = 0;
    this.lastTotalScore = 0;
    this.lastStadiumScore = 0;
    this.goalTriggerCooldown = 0;
    if (this.clips.length > 0) {
      this.clips = [];
      this.onClipsCleared?.();
    }
  }

  public step(sim: GameSimulation, dt: number): void {
    if (this.goalTriggerCooldown > 0) {
      this.goalTriggerCooldown = Math.max(0, this.goalTriggerCooldown - dt);
    }

    // Lobby never records replays (protects 500-player lobby performance)
    if (sim.mode === 'LOBBY') {
      if (this.lastMode !== 'LOBBY') {
        this.resetAll();
      }
      this.lastMode = sim.mode;
      this.lastPhase = sim.phase;
      return;
    }

    const modeChanged = this.lastMode !== null && this.lastMode !== sim.mode;
    const matchRestarted =
      (this.lastPhase === 'WAITING' || this.lastPhase === 'ENDED') && sim.phase === 'PLAYING';

    if (modeChanged || matchRestarted) {
      this.resetAll();
    }

    this.lastMode = sim.mode;

    // Sample frames at 30 Hz during PLAYING, GOAL_FREEZE, or while capturing post-goal tail
    const shouldSample =
      sim.phase === 'PLAYING' || sim.phase === 'GOAL_FREEZE' || this.pending !== null;

    if (shouldSample) {
      this.sampleAcc += dt;
      while (this.sampleAcc >= SAMPLE_INTERVAL) {
        this.sampleAcc -= SAMPLE_INTERVAL;
        const frame = this.captureFrame(sim);
        if (this.pending) {
          this.pending.tailFrames.push(frame);
        } else {
          this.ring.push(frame);
          if (this.ring.length > MAX_RING_FRAMES) {
            this.ring.shift();
          }
        }
      }
    } else {
      this.sampleAcc = 0;
    }

    // Detect goal events
    const totalScore = this.computeScoreSum(sim);
    const activeSt =
      sim.mode === 'OPEN_WORLD' ? sim.stadiums[sim.activeStadiumIndex] : undefined;
    const stIndex = sim.mode === 'OPEN_WORLD' ? sim.activeStadiumIndex : -1;
    const stScore = activeSt ? activeSt.redScore + activeSt.blueScore : 0;

    let goalScored = false;
    if (sim.mode === 'OPEN_WORLD') {
      if (stIndex === this.lastStadiumIndex && stScore > this.lastStadiumScore) {
        goalScored = true;
      }
      this.lastStadiumIndex = stIndex;
      this.lastStadiumScore = stScore;
    } else {
      const enteredFreeze =
        this.lastPhase === 'PLAYING' && sim.phase === 'GOAL_FREEZE';
      const bannerGoalOnEnd =
        this.lastPhase === 'PLAYING' &&
        (sim.phase === 'ENDED' || sim.phase === 'PICK_KEEPER') &&
        Boolean(sim.bannerText && sim.bannerText.startsWith('GOAL!'));
      if (totalScore > this.lastTotalScore || enteredFreeze || bannerGoalOnEnd) {
        goalScored = true;
      }
    }
    this.lastTotalScore = totalScore;
    this.lastPhase = sim.phase;

    if (goalScored && this.goalTriggerCooldown <= 0 && !this.pending) {
      this.goalTriggerCooldown = 1.3;
      this.startPendingCapture(sim, activeSt);
    }

    // Advance post-goal celebration tail capture
    if (this.pending) {
      this.pending.tailRemaining -= dt;
      if (this.pending.tailRemaining <= 0) {
        this.finalizePendingCapture();
      }
    }
  }

  private computeScoreSum(sim: GameSimulation): number {
    let sum = 0;
    const vals = Object.values(sim.scores);
    for (let i = 0; i < vals.length; i++) {
      sum += vals[i] || 0;
    }
    return sum;
  }

  private captureFrame(sim: GameSimulation): ReplayFrame {
    const human = sim.getHuman();
    const filterByDistance = sim.mode === 'OPEN_WORLD' && Boolean(human);
    const hx = human ? human.x : 0;
    const hy = human ? human.y : 0;

    const players: ReplayPlayerFrame[] = [];
    for (let i = 0; i < sim.players.length; i++) {
      const p = sim.players[i];
      if (filterByDistance && (Math.abs(p.x - hx) > 1500 || Math.abs(p.y - hy) > 1100)) {
        continue;
      }
      players.push({
        id: p.id,
        name: p.name,
        number: p.number,
        color: p.color,
        kit: p.kit || 'solid',
        hat: p.hat || 'none',
        skinColor: p.skinColor || '#dfb48c',
        hairStyle: p.hairStyle || 'short',
        hairColor: p.hairColor || '#141418',
        rank: p.rank,
        rankLabel: p.rankLabel,
        rankColors: p.rankColors,
        team: p.team,
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        facing: p.facing,
        alive: p.alive,
        isKeeper: Boolean(p.isKeeper),
        isHuman: Boolean(p.isHuman),
        hitFlash: p.hitFlashTimer > 0,
        invuln: p.invulnTimer > 0,
        hpRatio: p.maxHp > 0 ? p.hp / p.maxHp : 1,
        emoteId: p.emoteId,
        emoteTimer: p.emoteTimer,
        emoteFlagId: p.emoteFlagId,
      });
    }

    const balls: ReplayBallFrame[] = [];
    for (let i = 0; i < sim.balls.length; i++) {
      const b = sim.balls[i];
      balls.push({
        x: Math.round(b.x * 10) / 10,
        y: Math.round(b.y * 10) / 10,
        radius: b.radius,
        spin: b.spin,
        squash: b.squash,
      });
    }

    const particles: ReplayParticleFrame[] = [];
    const maxPts = Math.min(sim.particles.length, 60);
    for (let i = 0; i < maxPts; i++) {
      const pt = sim.particles[i];
      particles.push({
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        color: pt.color,
        size: pt.size,
        alpha: pt.maxLife > 0 ? Math.max(0, pt.life / pt.maxLife) : 0.8,
      });
    }

    return { t: 0, players, balls, particles };
  }

  private startPendingCapture(
    sim: GameSimulation,
    activeSt?: { x: number; y: number; width: number; height: number; redScore: number; blueScore: number }
  ): void {
    // Ensure at least current frame exists
    const currentSnap = this.captureFrame(sim);
    const preFrames = this.ring.length > 0 ? [...this.ring, currentSnap] : [currentSnap];
    this.ring = [];

    let focusBallIndex = 0;
    if (activeSt && sim.balls.length > 1) {
      const cx = activeSt.x + activeSt.width / 2;
      const cy = activeSt.y + activeSt.height / 2;
      let bestDist = Infinity;
      for (let i = 0; i < sim.balls.length; i++) {
        const b = sim.balls[i];
        const d = (b.x - cx) * (b.x - cx) + (b.y - cy) * (b.y - cy);
        if (d < bestDist) {
          bestDist = d;
          focusBallIndex = i;
        }
      }
    }

    const focusBall = sim.balls[focusBallIndex] || sim.balls[0];
    let scorerName = '';
    let scorerId: string | null = focusBall?.lastTouchId || null;

    if (sim.bannerText && sim.bannerText.startsWith('GOAL!')) {
      scorerName = sim.bannerText.replace(/^GOAL!\s*/i, '').trim();
    }
    if (!scorerName && scorerId) {
      const found = sim.getPlayerById(scorerId);
      if (found) scorerName = found.name;
    }
    if (!scorerId && scorerName) {
      const byName = sim.players.find((p) => p.name === scorerName);
      if (byName) scorerId = byName.id;
    }

    const scorerObj = scorerId ? sim.getPlayerById(scorerId) : undefined;
    const teamColor =
      sim.bannerColor ||
      (scorerObj?.team === 'red'
        ? '#ef4444'
        : scorerObj?.team === 'blue'
        ? '#3b82f6'
        : scorerObj?.team === 'green'
        ? '#22c55e'
        : '#facc15');

    let scoreLabel = '';
    if (activeSt) {
      scoreLabel = `${activeSt.redScore} - ${activeSt.blueScore}`;
    } else if (sim.mode === 'ONE_NET_TRIPLE') {
      scoreLabel = `${sim.scores.red || 0} - ${sim.scores.blue || 0} - ${sim.scores.green || 0}`;
    } else if (sim.mode === 'ONE_NET_SOLO') {
      scoreLabel = `#${this.clips.length + 1}`;
    } else {
      scoreLabel = `${sim.scores.red || 0} - ${sim.scores.blue || 0}`;
    }

    this.pending = {
      scorerId,
      scorerName: scorerName || (sim.mode === 'OPEN_WORLD' ? 'Stadium Goal' : 'Goal'),
      teamColor,
      scoreLabel,
      matchClockLabel:
        sim.timeRemaining > 0 ? formatClockLabel(sim.timeRemaining) : formatClockLabel(0),
      mode: sim.mode,
      isVoidWorld: sim.world.isVoidWorld,
      focusBallIndex,
      preFrames,
      tailFrames: [],
      tailRemaining: POST_GOAL_TAIL_SEC,
    };
  }

  private finalizePendingCapture(): void {
    const p = this.pending;
    this.pending = null;
    if (!p) return;

    const allFrames = [...p.preFrames, ...p.tailFrames];
    if (allFrames.length === 0) return;

    // Assign clean monotonic timestamps at SAMPLE_INTERVAL
    for (let i = 0; i < allFrames.length; i++) {
      allFrames[i].t = i * SAMPLE_INTERVAL;
    }

    const goalMomentIdx = Math.max(0, p.preFrames.length - 1);
    const goalMomentTime = allFrames[goalMomentIdx].t;
    const duration = Math.max(SAMPLE_INTERVAL, allFrames[allFrames.length - 1].t);

    const clip: GoalReplayClip = {
      id: `replay_${Date.now()}_${this.clipSeq}`,
      goalIndex: this.clips.length + 1,
      scorerId: p.scorerId,
      scorerName: p.scorerName,
      teamColor: p.teamColor,
      scoreLabel: p.scoreLabel,
      matchClockLabel: p.matchClockLabel,
      mode: p.mode,
      isVoidWorld: p.isVoidWorld,
      duration,
      goalMomentTime,
      focusBallIndex: p.focusBallIndex,
      frames: allFrames,
    };
    this.clipSeq++;

    if (this.clips.length >= MAX_CLIPS_PER_MATCH) {
      this.clips.shift();
      // Re-index cleanly
      for (let i = 0; i < this.clips.length; i++) {
        this.clips[i] = { ...this.clips[i], goalIndex: i + 1 };
      }
      clip.goalIndex = this.clips.length + 1;
    }
    this.clips = [...this.clips, clip];
    this.onClipReady?.(clip, this.clips);
  }
}

export function sampleReplayFrame(clip: GoalReplayClip, timeSec: number): ReplayFrame {
  const frames = clip.frames;
  if (frames.length === 0) {
    return { t: 0, players: [], balls: [], particles: [] };
  }
  if (frames.length === 1 || timeSec <= frames[0].t) {
    return frames[0];
  }
  const last = frames[frames.length - 1];
  if (timeSec >= last.t) {
    return last;
  }

  // Direct index estimation since timestamps are spaced evenly by SAMPLE_INTERVAL
  const approxIdx = Math.floor(timeSec / SAMPLE_INTERVAL);
  const idxA = Math.max(0, Math.min(frames.length - 2, approxIdx));
  const a = frames[idxA];
  const b = frames[idxA + 1];
  const span = b.t - a.t;
  const alpha = span > 0 ? Math.max(0, Math.min(1, (timeSec - a.t) / span)) : 0;

  // Map b players by id for smooth O(N) interpolation
  const bPlayers = new Map<string, ReplayPlayerFrame>();
  for (let i = 0; i < b.players.length; i++) {
    bPlayers.set(b.players[i].id, b.players[i]);
  }

  const players: ReplayPlayerFrame[] = [];
  for (let i = 0; i < a.players.length; i++) {
    const pa = a.players[i];
    const pb = bPlayers.get(pa.id);
    if (!pb) {
      players.push(pa);
      continue;
    }
    const dx = pb.x - pa.x;
    const dy = pb.y - pa.y;
    // Prevent interpolation stretch across respawn teleports
    if (dx * dx + dy * dy > 40000 || !pa.alive || !pb.alive) {
      players.push(alpha < 0.5 ? pa : pb);
      continue;
    }
    players.push({
      ...pa,
      x: lerp(pa.x, pb.x, alpha),
      y: lerp(pa.y, pb.y, alpha),
      facing: lerpAngle(pa.facing, pb.facing, alpha),
      alive: pb.alive,
      hitFlash: alpha < 0.5 ? pa.hitFlash : pb.hitFlash,
      invuln: alpha < 0.5 ? pa.invuln : pb.invuln,
      hpRatio: lerp(pa.hpRatio, pb.hpRatio, alpha),
      emoteId: alpha < 0.5 ? pa.emoteId : pb.emoteId,
      emoteTimer:
        pa.emoteTimer !== undefined && pb.emoteTimer !== undefined
          ? lerp(pa.emoteTimer, pb.emoteTimer, alpha)
          : pa.emoteTimer ?? pb.emoteTimer,
    });
  }

  const balls: ReplayBallFrame[] = [];
  const ballLen = Math.min(a.balls.length, b.balls.length);
  for (let i = 0; i < ballLen; i++) {
    const ba = a.balls[i];
    const bb = b.balls[i];
    const dx = bb.x - ba.x;
    const dy = bb.y - ba.y;
    if (dx * dx + dy * dy > 62500) {
      balls.push(alpha < 0.5 ? ba : bb);
    } else {
      balls.push({
        x: lerp(ba.x, bb.x, alpha),
        y: lerp(ba.y, bb.y, alpha),
        radius: ba.radius,
        spin: lerp(ba.spin, bb.spin, alpha),
        squash: lerp(ba.squash, bb.squash, alpha),
      });
    }
  }

  return {
    t: timeSec,
    players,
    balls,
    particles: alpha < 0.5 ? a.particles : b.particles,
  };
}
