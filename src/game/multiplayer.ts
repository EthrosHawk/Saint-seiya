import Peer, { DataConnection } from 'peerjs';
import { buildIceServers, TurnRelayConfig } from './netProfile';
import {
  AIDifficulty,
  FighterActionState,
  FighterClothId,
  FighterId,
  FloatingCallout,
  HitSpark,
  Projectile,
  RoundPhase,
  StageBackgroundId,
} from './types';

export const CONNECTION_TIMEOUT_MS = 10_000;
export const HEARTBEAT_INTERVAL_MS = 3_000;
export const PUBLIC_SLOT_COUNT = 10;

export type OnlineRole = 'host' | 'client';
export type OnlineLobbyPhase =
  | 'idle'
  | 'connecting'
  | 'waiting_private'
  | 'waiting_public'
  | 'scanning_public'
  | 'connected_lobby'
  | 'char_select'
  | 'arena'
  | 'reconnecting'
  | 'error';

export interface OnlineMatchSettings {
  roundsToWin: 2 | 3; // 2 = Best of 3, 3 = Best of 5
  timerSeconds: 60 | 99 | 0; // 0 = Infinite
  stage: StageBackgroundId;
  difficulty: AIDifficulty;
}

export interface FighterSelectionPayload {
  fighterId: FighterId;
  clothId: FighterClothId;
  expandedId?: string;
  cursorKey?: string;
  ready: boolean;
}

export interface CompactInputPacket {
  seq: number;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  lp: boolean;
  hp: boolean;
  lk: boolean;
  hk: boolean;
  block: boolean;
  superBtn: boolean;
}

export interface NetFighterSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  trailHp: number;
  cosmo: number;
  roundsWon: number;
  state: FighterActionState;
  stateFrame: number;
  moveId: string | null;
  moveFrame: number;
  stunFrames: number;
  freezeFrames: number;
  invulnFrames: number;
  flashFrames: number;
  flashColor: string;
  comboCount: number;
  comboDisplayTimer: number;
  isBlocking: boolean;
  isCrouching: boolean;
  superFlashFrames: number;
  poisonFrames: number;
  slowFrames: number;
}

export interface NetEngineState {
  globalFrame: number;
  phase: RoundPhase;
  phaseFrame: number;
  roundNumber: number;
  timerFrames: number;
  roundsToWin: number;
  winnerIndex: 0 | 1 | 'draw' | null;
  isPerfectRound: boolean;
  cameraX: number;
  cameraZoom: number;
  shakeIntensity: number;
  shakeDirX: number;
  shakeDirY: number;
  hitStopFrames: number;
  hitStopAttackerIndex: 0 | 1 | null;
  hitStopDefenderIndex: 0 | 1 | null;
  superFreezeFrames: number;
  superFreezeTotal: number;
  superFreezeOwner: 0 | 1 | null;
  superFreezeTitle: string;
  superFreezeColor: string;
  fighters: [NetFighterSnapshot, NetFighterSnapshot];
  projectiles: Projectile[];
  hitSparks: HitSpark[];
  callouts: FloatingCallout[];
}

export type NetMessage =
  | {
      t: 'HELLO';
      username: string;
      reconnectToken: string;
      selection?: FighterSelectionPayload;
    }
  | {
      t: 'WELCOME';
      hostUsername: string;
      roomPin: string;
      isPublic: boolean;
      publicSlot?: number;
      settings: OnlineMatchSettings;
      p1: FighterSelectionPayload;
      p2: FighterSelectionPayload;
      phase: 'lobby' | 'char_select' | 'arena';
    }
  | { t: 'ROOM_BUSY'; reason: string }
  | { t: 'KICKED' }
  | { t: 'SETTINGS_UPDATE'; settings: OnlineMatchSettings }
  | { t: 'ENTER_CHAR_SELECT'; settings: OnlineMatchSettings }
  | { t: 'SELECT_UPDATE'; slot: 0 | 1; selection: FighterSelectionPayload }
  | {
      t: 'START_MATCH';
      p1: FighterSelectionPayload;
      p2: FighterSelectionPayload;
      settings: OnlineMatchSettings;
    }
  | {
      t: 'INPUT';
      seq: number;
      l: 0 | 1;
      r: 0 | 1;
      u: 0 | 1;
      d: 0 | 1;
      lp: 0 | 1;
      hp: 0 | 1;
      lk: 0 | 1;
      hk: 0 | 1;
      blk: 0 | 1;
      sup: 0 | 1;
    }
  | { t: 'STATE'; snap: NetEngineState }
  | {
      t: 'POST_MATCH';
      action: 'rematch_confirm' | 'rematch_cancel' | 'char_select' | 'leave';
    }
  | { t: 'RESYNC_REQUEST' }
  | {
      t: 'FULL_RESYNC';
      screen: 'lobby' | 'char_select' | 'arena';
      settings: OnlineMatchSettings;
      p1: FighterSelectionPayload;
      p2: FighterSelectionPayload;
      engineState?: NetEngineState;
    }
  | { t: 'PING'; ts: number }
  | { t: 'PONG'; ts: number };

export interface OnlineSessionSnapshot {
  role: OnlineRole | null;
  phase: OnlineLobbyPhase;
  isPublic: boolean;
  roomPin: string;
  publicSlot: number | null;
  scanningSlot: number | null;
  noPublicHostsFound: boolean;
  localUsername: string;
  remoteUsername: string;
  pingMs: number | null;
  connected: boolean;
  reconnecting: boolean;
  errorMessage: string;
  settings: OnlineMatchSettings;
  p1Selection: FighterSelectionPayload;
  p2Selection: FighterSelectionPayload;
  localRematchReady: boolean;
  remoteRematchReady: boolean;
}

export interface MultiplayerCallbacks {
  onSessionChange: (snap: OnlineSessionSnapshot) => void;
  onEnterCharSelect: (settings: OnlineMatchSettings) => void;
  onStartMatch: (
    p1: FighterSelectionPayload,
    p2: FighterSelectionPayload,
    settings: OnlineMatchSettings
  ) => void;
  onRemoteInput: (input: CompactInputPacket) => void;
  onRemoteEngineState: (state: NetEngineState) => void;
  onRequestEngineStateForResync: () => NetEngineState | undefined;
  onFullResync: (
    screen: 'lobby' | 'char_select' | 'arena',
    settings: OnlineMatchSettings,
    p1: FighterSelectionPayload,
    p2: FighterSelectionPayload,
    engineState?: NetEngineState
  ) => void;
  onBothRematchConfirmed: () => void;
  onReturnToCharSelect: () => void;
  onKickedOrDisconnected: (reason: string) => void;
}

export function formatPrivateRoomId(pin: string): string {
  const digits = pin.replace(/\D/g, '').slice(0, 4).padStart(4, '0');
  return `sscc-room-${digits}`;
}

export function formatPublicRoomId(slot: number): string {
  return `sscc-public-${slot}`;
}

function createReconnectToken(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export class PeerMultiplayerManager {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private callbacks: MultiplayerCallbacks;
  private turnConfig?: TurnRelayConfig;

  private heartbeatTimer: number | null = null;
  private connectTimeoutTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private targetRoomId = '';
  private clientReconnectToken = createReconnectToken();
  private allowedChallengerToken = '';
  private destroyed = false;
  private lastInputSeq = 0;
  private lastHeardAt = 0;
  private cancelScanFlag = false;

  private state: OnlineSessionSnapshot = {
    role: null,
    phase: 'idle',
    isPublic: false,
    roomPin: '1234',
    publicSlot: null,
    scanningSlot: null,
    noPublicHostsFound: false,
    localUsername: 'BronzeSaint',
    remoteUsername: '',
    pingMs: null,
    connected: false,
    reconnecting: false,
    errorMessage: '',
    settings: {
      roundsToWin: 2,
      timerSeconds: 99,
      stage: 'sanctuary_gold_temple',
      difficulty: 'normal',
    },
    p1Selection: {
      fighterId: 'seiya',
      clothId: 'v1',
      ready: false,
    },
    p2Selection: {
      fighterId: 'shiryu',
      clothId: 'v1',
      ready: false,
    },
    localRematchReady: false,
    remoteRematchReady: false,
  };

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
    if (typeof window !== 'undefined') {
      window.addEventListener('visibilitychange', this.handleVisibilityOrOnline);
      window.addEventListener('online', this.handleVisibilityOrOnline);
    }
  }

  public getSnapshot(): OnlineSessionSnapshot {
    return {
      ...this.state,
      settings: { ...this.state.settings },
      p1Selection: { ...this.state.p1Selection },
      p2Selection: { ...this.state.p2Selection },
    };
  }

  public setLocalUsername(username: string): void {
    this.state.localUsername = username || 'BronzeSaint';
    this.emitState();
  }

  public setTurnConfig(cfg: TurnRelayConfig): void {
    this.turnConfig = cfg;
  }

  public setInitialSelections(
    p1: FighterSelectionPayload,
    p2: FighterSelectionPayload,
    settings?: Partial<OnlineMatchSettings>
  ): void {
    this.state.p1Selection = { ...p1 };
    this.state.p2Selection = { ...p2 };
    if (settings) {
      this.state.settings = { ...this.state.settings, ...settings };
    }
  }

  private emitState(): void {
    this.callbacks.onSessionChange(this.getSnapshot());
  }

  private createPeer(peerId?: string): Peer {
    const iceServers = buildIceServers(this.turnConfig);
    const options = {
      debug: 0,
      config: {
        iceServers,
      },
    };
    return peerId ? new Peer(peerId, options) : new Peer(options);
  }

  private clearTimers(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.connectTimeoutTimer !== null) {
      window.clearTimeout(this.connectTimeoutTimer);
      this.connectTimeoutTimer = null;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  public disconnect(silent = false): void {
    this.cancelScanFlag = true;
    this.clearTimers();
    this.reconnectAttempts = 0;
    this.targetRoomId = '';
    this.allowedChallengerToken = '';

    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // Ignore close errors
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore destroy errors
      }
      this.peer = null;
    }

    this.state = {
      ...this.state,
      role: null,
      phase: 'idle',
      isPublic: false,
      publicSlot: null,
      scanningSlot: null,
      noPublicHostsFound: false,
      remoteUsername: '',
      pingMs: null,
      connected: false,
      reconnecting: false,
      errorMessage: '',
      localRematchReady: false,
      remoteRematchReady: false,
      p1Selection: { ...this.state.p1Selection, ready: false },
      p2Selection: { ...this.state.p2Selection, ready: false },
    };

    if (!silent) {
      this.emitState();
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.disconnect(true);
    if (typeof window !== 'undefined') {
      window.removeEventListener('visibilitychange', this.handleVisibilityOrOnline);
      window.removeEventListener('online', this.handleVisibilityOrOnline);
    }
  }

  // ==================== HOST PRIVATE (4-DIGIT PIN) ====================
  public hostPrivateGame(pin: string, settings: OnlineMatchSettings): void {
    this.disconnect(true);
    this.cancelScanFlag = false;
    const cleanPin = pin.replace(/\D/g, '').slice(0, 4).padStart(4, '0');
    const roomId = formatPrivateRoomId(cleanPin);

    this.state.role = 'host';
    this.state.isPublic = false;
    this.state.roomPin = cleanPin;
    this.state.publicSlot = null;
    this.state.phase = 'connecting';
    this.state.settings = { ...settings };
    this.state.errorMessage = '';
    this.state.noPublicHostsFound = false;
    this.emitState();

    const peer = this.createPeer(roomId);
    this.peer = peer;

    this.connectTimeoutTimer = window.setTimeout(() => {
      if (this.state.phase === 'connecting') {
        this.failWithTroubleshooting(
          'Could not register room within 10 seconds. Check your internet/Wi-Fi connection or try another 4-digit PIN.'
        );
      }
    }, CONNECTION_TIMEOUT_MS);

    peer.on('open', () => {
      if (this.connectTimeoutTimer !== null) {
        window.clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
      }
      this.state.phase = 'waiting_private';
      this.state.errorMessage = '';
      this.emitState();
    });

    peer.on('connection', (incoming) => {
      this.handleIncomingHostConnection(incoming);
    });

    peer.on('disconnected', () => {
      if (!this.destroyed && this.peer === peer && !peer.destroyed) {
        try {
          peer.reconnect();
        } catch {
          // Will retry on visibility/online
        }
      }
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      if (err.type === 'unavailable-id') {
        this.failWithTroubleshooting(
          `PIN ${cleanPin} is already in use right now. Generate a new 4-digit PIN and try again.`
        );
      } else if (err.type === 'network' || err.type === 'server-error') {
        this.failWithTroubleshooting(
          'Signaling server unreachable. Check Wi-Fi/5G connectivity or configure a TURN relay in Settings.'
        );
      } else {
        this.failWithTroubleshooting(
          `Connection error (${err.type || 'unknown'}). Try re-hosting or switching networks.`
        );
      }
    });
  }

  // ==================== HOST PUBLIC (sscc-public-0..9) ====================
  public hostPublicGame(settings: OnlineMatchSettings): void {
    this.disconnect(true);
    this.cancelScanFlag = false;
    this.state.role = 'host';
    this.state.isPublic = true;
    this.state.roomPin = '';
    this.state.publicSlot = null;
    this.state.phase = 'connecting';
    this.state.settings = { ...settings };
    this.state.errorMessage = '';
    this.state.noPublicHostsFound = false;
    this.emitState();

    this.tryClaimPublicSlot(0);
  }

  private tryClaimPublicSlot(slot: number): void {
    if (this.cancelScanFlag || this.destroyed) return;
    if (slot >= PUBLIC_SLOT_COUNT) {
      this.failWithTroubleshooting(
        'All 10 public Sanctuary arenas are currently full. Try hosting a Private 4-Digit PIN room instead.'
      );
      return;
    }

    const roomId = formatPublicRoomId(slot);
    const peer = this.createPeer(roomId);
    this.peer = peer;

    if (this.connectTimeoutTimer !== null) {
      window.clearTimeout(this.connectTimeoutTimer);
    }
    this.connectTimeoutTimer = window.setTimeout(() => {
      if (this.peer === peer && this.state.phase === 'connecting') {
        try {
          peer.destroy();
        } catch {
          // ignore
        }
        this.failWithTroubleshooting(
          'Timed out after 10 seconds trying to open a Public Arena. Check your Wi-Fi/cellular connection.'
        );
      }
    }, CONNECTION_TIMEOUT_MS);

    peer.on('open', () => {
      if (this.peer !== peer) return;
      if (this.connectTimeoutTimer !== null) {
        window.clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
      }
      this.state.publicSlot = slot;
      this.state.roomPin = `PUB-${slot}`;
      this.state.phase = 'waiting_public';
      this.state.errorMessage = '';
      this.emitState();
    });

    peer.on('connection', (incoming) => {
      this.handleIncomingHostConnection(incoming);
    });

    peer.on('disconnected', () => {
      if (!this.destroyed && this.peer === peer && !peer.destroyed) {
        try {
          peer.reconnect();
        } catch {
          // ignore
        }
      }
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      if (err.type === 'unavailable-id') {
        try {
          peer.destroy();
        } catch {
          // ignore
        }
        this.peer = null;
        this.tryClaimPublicSlot(slot + 1);
      } else {
        this.failWithTroubleshooting(
          `Could not open public arena (${err.type || 'network'}). Check Wi-Fi or TURN settings.`
        );
      }
    });
  }

  // ==================== JOIN PRIVATE (4-DIGIT PIN) ====================
  public joinPrivateGame(pin: string): void {
    const cleanPin = pin.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4) {
      this.state.phase = 'error';
      this.state.errorMessage = 'Please enter a valid 4-digit Room PIN.';
      this.emitState();
      return;
    }

    this.disconnect(true);
    this.cancelScanFlag = false;
    this.clientReconnectToken = createReconnectToken();
    const roomId = formatPrivateRoomId(cleanPin);
    this.targetRoomId = roomId;

    this.state.role = 'client';
    this.state.isPublic = false;
    this.state.roomPin = cleanPin;
    this.state.phase = 'connecting';
    this.state.errorMessage = '';
    this.state.noPublicHostsFound = false;
    this.emitState();

    this.connectClientToRoom(roomId, false);
  }

  private connectClientToRoom(roomId: string, isReconnect: boolean): void {
    if (this.destroyed) return;
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }

    const peer = this.createPeer();
    this.peer = peer;

    if (this.connectTimeoutTimer !== null) {
      window.clearTimeout(this.connectTimeoutTimer);
    }
    this.connectTimeoutTimer = window.setTimeout(() => {
      if (!this.state.connected && this.peer === peer) {
        if (isReconnect) {
          this.scheduleClientReconnect();
        } else {
          this.failWithTroubleshooting(
            'Connection timed out after 10 seconds. Verify the 4-digit PIN, make sure the host is waiting in the lobby, or enable a TURN relay in Settings for strict cellular NATs.'
          );
        }
      }
    }, CONNECTION_TIMEOUT_MS);

    peer.on('open', () => {
      if (this.peer !== peer) return;
      const conn = peer.connect(roomId, { reliable: true });
      this.bindClientConnection(conn, isReconnect);
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      if (isReconnect) {
        this.scheduleClientReconnect();
        return;
      }
      if (err.type === 'peer-unavailable') {
        this.failWithTroubleshooting(
          `No host found for PIN ${this.state.roomPin}. Confirm the Host has created the room and check the 4-digit PIN.`
        );
      } else {
        this.failWithTroubleshooting(
          `Could not reach host (${err.type || 'network'}). If on separate mobile networks, try configuring a TURN relay in Settings.`
        );
      }
    });
  }

  // ==================== JOIN PUBLIC (AUTO-SCAN 0..9) ====================
  public joinPublicGame(): void {
    this.disconnect(true);
    this.cancelScanFlag = false;
    this.clientReconnectToken = createReconnectToken();

    this.state.role = 'client';
    this.state.isPublic = true;
    this.state.phase = 'scanning_public';
    this.state.scanningSlot = 0;
    this.state.noPublicHostsFound = false;
    this.state.errorMessage = '';
    this.emitState();

    const peer = this.createPeer();
    this.peer = peer;

    this.connectTimeoutTimer = window.setTimeout(() => {
      if (this.state.phase === 'scanning_public') {
        this.cancelScanFlag = true;
        this.state.phase = 'idle';
        this.state.scanningSlot = null;
        this.state.noPublicHostsFound = true;
        this.state.errorMessage =
          'No open public Sanctuary hosts found right now. Host a Public Match to invite challengers!';
        this.emitState();
      }
    }, CONNECTION_TIMEOUT_MS);

    peer.on('open', () => {
      if (this.peer !== peer || this.cancelScanFlag) return;
      void this.scanPublicSlots(peer);
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      // peer-unavailable is expected when probing empty public slots!
      if (err.type === 'peer-unavailable') return;
      if (this.state.phase === 'scanning_public') {
        this.failWithTroubleshooting(
          `Public match scan failed (${err.type || 'network'}). Check your Wi-Fi or 5G connection.`
        );
      }
    });
  }

  private async scanPublicSlots(peer: Peer): Promise<void> {
    for (let slot = 0; slot < PUBLIC_SLOT_COUNT; slot++) {
      if (this.cancelScanFlag || this.destroyed || this.peer !== peer) return;
      this.state.scanningSlot = slot;
      this.emitState();

      const roomId = formatPublicRoomId(slot);
      const result = await this.probeSinglePublicSlot(peer, roomId);
      if (this.cancelScanFlag || this.destroyed || this.peer !== peer) return;

      if (result.matched && result.conn) {
        if (this.connectTimeoutTimer !== null) {
          window.clearTimeout(this.connectTimeoutTimer);
          this.connectTimeoutTimer = null;
        }
        this.targetRoomId = roomId;
        this.state.publicSlot = slot;
        this.state.roomPin = `PUB-${slot}`;
        this.attachEstablishedClientConn(result.conn, result.welcomeMsg!);
        return;
      }
    }

    if (this.connectTimeoutTimer !== null) {
      window.clearTimeout(this.connectTimeoutTimer);
      this.connectTimeoutTimer = null;
    }
    this.state.phase = 'idle';
    this.state.scanningSlot = null;
    this.state.noPublicHostsFound = true;
    this.state.errorMessage =
      'No open public arenas found across slots 0–9. Tap below to host a Public Match!';
    this.emitState();
  }

  private probeSinglePublicSlot(
    peer: Peer,
    roomId: string
  ): Promise<{ matched: boolean; conn?: DataConnection; welcomeMsg?: Extract<NetMessage, { t: 'WELCOME' }> }> {
    return new Promise((resolve) => {
      let settled = false;
      const done = (val: {
        matched: boolean;
        conn?: DataConnection;
        welcomeMsg?: Extract<NetMessage, { t: 'WELCOME' }>;
      }) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        peer.off('error', onPeerErr);
        resolve(val);
      };

      const conn = peer.connect(roomId, { reliable: true });

      const onPeerErr = (err: { type?: string; message?: string }) => {
        if (err.type === 'peer-unavailable') {
          try {
            conn.close();
          } catch {
            // ignore
          }
          done({ matched: false });
        }
      };
      peer.on('error', onPeerErr);

      const timer = window.setTimeout(() => {
        try {
          conn.close();
        } catch {
          // ignore
        }
        done({ matched: false });
      }, 950);

      conn.on('open', () => {
        this.sendRaw(conn, {
          t: 'HELLO',
          username: this.state.localUsername,
          reconnectToken: this.clientReconnectToken,
          selection: this.state.p2Selection,
        });
      });

      const onData = (raw: unknown) => {
        const msg = raw as NetMessage;
        if (!msg || typeof msg !== 'object') return;
        if (msg.t === 'WELCOME') {
          conn.off('data', onData);
          done({ matched: true, conn, welcomeMsg: msg });
        } else if (msg.t === 'ROOM_BUSY') {
          conn.off('data', onData);
          try {
            conn.close();
          } catch {
            // ignore
          }
          done({ matched: false });
        }
      };

      conn.on('data', onData);
      conn.on('close', () => done({ matched: false }));
      conn.on('error', () => done({ matched: false }));
    });
  }

  // ==================== CONNECTION LIFECYCLE ====================
  private handleIncomingHostConnection(incoming: DataConnection): void {
    const onFirstMessage = (raw: unknown) => {
      const msg = raw as NetMessage;
      if (!msg || typeof msg !== 'object' || msg.t !== 'HELLO') return;

      const isAlreadyOccupied =
        this.conn &&
        this.conn.open &&
        this.allowedChallengerToken !== '' &&
        msg.reconnectToken !== this.allowedChallengerToken;

      const isInPublicMatch =
        this.state.isPublic &&
        this.allowedChallengerToken !== '' &&
        msg.reconnectToken !== this.allowedChallengerToken &&
        (this.state.phase === 'char_select' || this.state.phase === 'arena');

      if (isAlreadyOccupied || isInPublicMatch) {
        this.sendRaw(incoming, {
          t: 'ROOM_BUSY',
          reason: 'This Sanctuary room already has a challenger in match.',
        });
        window.setTimeout(() => {
          try {
            incoming.close();
          } catch {
            // ignore
          }
        }, 120);
        return;
      }

      // Accept challenger (new join or seamless reconnect!)
      incoming.off('data', onFirstMessage);
      const isReconnect =
        this.allowedChallengerToken !== '' &&
        msg.reconnectToken === this.allowedChallengerToken;

      if (this.conn && this.conn !== incoming) {
        try {
          this.conn.close();
        } catch {
          // ignore
        }
      }

      this.conn = incoming;
      this.allowedChallengerToken = msg.reconnectToken;
      this.state.remoteUsername = msg.username || 'Challenger';
      this.state.connected = true;
      this.state.reconnecting = false;
      this.state.errorMessage = '';
      this.lastHeardAt = Date.now();

      if (!isReconnect && msg.selection) {
        this.state.p2Selection = {
          ...msg.selection,
          ready: false,
        };
      }

      const targetScreen: 'lobby' | 'char_select' | 'arena' =
        this.state.phase === 'arena'
          ? 'arena'
          : this.state.phase === 'char_select' || this.state.isPublic
          ? 'char_select'
          : 'lobby';

      if (targetScreen === 'char_select' && this.state.phase !== 'char_select') {
        this.state.phase = 'char_select';
      } else if (targetScreen === 'lobby') {
        this.state.phase = 'connected_lobby';
      }

      this.sendRaw(incoming, {
        t: 'WELCOME',
        hostUsername: this.state.localUsername,
        roomPin: this.state.roomPin,
        isPublic: this.state.isPublic,
        publicSlot: this.state.publicSlot ?? undefined,
        settings: this.state.settings,
        p1: this.state.p1Selection,
        p2: this.state.p2Selection,
        phase: targetScreen,
      });

      if (isReconnect) {
        const engineState = this.callbacks.onRequestEngineStateForResync();
        this.sendRaw(incoming, {
          t: 'FULL_RESYNC',
          screen: targetScreen,
          settings: this.state.settings,
          p1: this.state.p1Selection,
          p2: this.state.p2Selection,
          engineState,
        });
      } else if (this.state.isPublic) {
        // Public match: immediately move straight to synchronized Character Select!
        this.callbacks.onEnterCharSelect(this.state.settings);
      }

      this.wireActiveConnectionListeners(incoming);
      this.startHeartbeat();
      this.emitState();
    };

    incoming.on('data', onFirstMessage);
  }

  private bindClientConnection(conn: DataConnection, isReconnect: boolean): void {
    conn.on('open', () => {
      this.sendRaw(conn, {
        t: 'HELLO',
        username: this.state.localUsername,
        reconnectToken: this.clientReconnectToken,
        selection: this.state.p2Selection,
      });
    });

    const onHandshake = (raw: unknown) => {
      const msg = raw as NetMessage;
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'WELCOME') {
        conn.off('data', onHandshake);
        if (this.connectTimeoutTimer !== null) {
          window.clearTimeout(this.connectTimeoutTimer);
          this.connectTimeoutTimer = null;
        }
        this.attachEstablishedClientConn(conn, msg);
        if (isReconnect) {
          this.send({ t: 'RESYNC_REQUEST' });
        }
      } else if (msg.t === 'ROOM_BUSY') {
        conn.off('data', onHandshake);
        if (this.connectTimeoutTimer !== null) {
          window.clearTimeout(this.connectTimeoutTimer);
          this.connectTimeoutTimer = null;
        }
        this.failWithTroubleshooting(msg.reason || 'Room is currently full.');
      }
    };

    conn.on('data', onHandshake);
    conn.on('error', () => {
      if (isReconnect) {
        this.scheduleClientReconnect();
      }
    });
  }

  private attachEstablishedClientConn(
    conn: DataConnection,
    welcome: Extract<NetMessage, { t: 'WELCOME' }>
  ): void {
    this.conn = conn;
    this.reconnectAttempts = 0;
    this.lastHeardAt = Date.now();
    this.state.connected = true;
    this.state.reconnecting = false;
    this.state.errorMessage = '';
    this.state.remoteUsername = welcome.hostUsername || 'Host';
    this.state.roomPin = welcome.roomPin;
    this.state.isPublic = welcome.isPublic;
    this.state.publicSlot = welcome.publicSlot ?? null;
    this.state.settings = { ...welcome.settings };
    this.state.p1Selection = { ...welcome.p1 };
    this.state.p2Selection = { ...welcome.p2 };
    this.state.phase =
      welcome.phase === 'arena'
        ? 'arena'
        : welcome.phase === 'char_select'
        ? 'char_select'
        : 'connected_lobby';

    this.wireActiveConnectionListeners(conn);
    this.startHeartbeat();
    this.emitState();

    if (welcome.phase === 'char_select') {
      this.callbacks.onEnterCharSelect(this.state.settings);
    }
  }

  private wireActiveConnectionListeners(conn: DataConnection): void {
    conn.on('data', (raw: unknown) => {
      this.handleMessage(raw as NetMessage);
    });

    conn.on('close', () => {
      if (this.conn !== conn) return;
      this.conn = null;
      this.state.connected = false;
      this.state.pingMs = null;
      if (this.heartbeatTimer !== null) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }

      if (this.state.role === 'host') {
        // If host was in lobby waiting, return to waiting; if in char_select/arena, wait briefly for challenger reconnect!
        if (this.state.phase === 'char_select' || this.state.phase === 'arena') {
          this.state.reconnecting = true;
          this.emitState();
        } else {
          this.allowedChallengerToken = '';
          this.state.remoteUsername = '';
          this.state.phase = this.state.isPublic ? 'waiting_public' : 'waiting_private';
          this.emitState();
        }
      } else if (this.state.role === 'client') {
        if (
          this.targetRoomId &&
          (this.state.phase === 'char_select' ||
            this.state.phase === 'arena' ||
            this.state.phase === 'connected_lobby')
        ) {
          this.state.reconnecting = true;
          this.emitState();
          this.scheduleClientReconnect();
        }
      }
    });

    conn.on('error', () => {
      // Handled gracefully by close + reconnect logic
    });
  }

  private scheduleClientReconnect(): void {
    if (this.destroyed || this.state.role !== 'client' || !this.targetRoomId) return;
    if (this.reconnectAttempts >= 6) {
      this.state.reconnecting = false;
      this.failWithTroubleshooting(
        'Lost connection to the Host and could not reconnect after multiple attempts.'
      );
      this.callbacks.onKickedOrDisconnected('Lost connection to Host.');
      return;
    }
    this.reconnectAttempts += 1;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
    }
    this.reconnectTimer = window.setTimeout(() => {
      if (!this.state.connected && this.targetRoomId) {
        this.connectClientToRoom(this.targetRoomId, true);
      }
    }, 1500);
  }

  private handleVisibilityOrOnline = (): void => {
    if (this.destroyed || this.state.role === null) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

    if (this.peer && this.peer.disconnected && !this.peer.destroyed) {
      try {
        this.peer.reconnect();
      } catch {
        // ignore
      }
    }

    if (this.state.role === 'client' && this.targetRoomId) {
      if (!this.conn || !this.conn.open) {
        this.state.reconnecting = true;
        this.emitState();
        this.connectClientToRoom(this.targetRoomId, true);
      } else {
        // Immediately request fresh state snapshot after screen unlock / network switch
        this.send({ t: 'RESYNC_REQUEST' });
      }
    } else if (this.state.role === 'host' && this.conn && this.conn.open) {
      // Proactively push resync to client on host resume
      const engineState = this.callbacks.onRequestEngineStateForResync();
      const targetScreen: 'lobby' | 'char_select' | 'arena' =
        this.state.phase === 'arena'
          ? 'arena'
          : this.state.phase === 'char_select'
          ? 'char_select'
          : 'lobby';
      this.send({
        t: 'FULL_RESYNC',
        screen: targetScreen,
        settings: this.state.settings,
        p1: this.state.p1Selection,
        p2: this.state.p2Selection,
        engineState,
      });
    }
  };

  private startHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
    }
    // Immediate initial ping + 3-second interval
    this.send({ t: 'PING', ts: performance.now() });
    this.heartbeatTimer = window.setInterval(() => {
      if (!this.conn || !this.conn.open) return;
      this.send({ t: 'PING', ts: performance.now() });
      // Detect silent mobile sleep / network drop after 10 seconds with no packets
      if (this.lastHeardAt > 0 && Date.now() - this.lastHeardAt > CONNECTION_TIMEOUT_MS) {
        if (this.state.role === 'client' && this.targetRoomId) {
          this.state.reconnecting = true;
          this.emitState();
          this.connectClientToRoom(this.targetRoomId, true);
        }
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  private failWithTroubleshooting(msg: string): void {
    this.clearTimers();
    this.state.phase = 'error';
    this.state.connected = false;
    this.state.reconnecting = false;
    this.state.scanningSlot = null;
    this.state.errorMessage = msg;
    this.emitState();
  }

  private sendRaw(conn: DataConnection, msg: NetMessage): void {
    try {
      if (conn.open) {
        conn.send(msg);
      }
    } catch {
      // Ignore transient send errors
    }
  }

  private send(msg: NetMessage): void {
    if (!this.conn || !this.conn.open) return;
    this.sendRaw(this.conn, msg);
  }

  // ==================== INCOMING MESSAGE DISPATCH ====================
  private handleMessage(msg: NetMessage): void {
    if (!msg || typeof msg !== 'object') return;
    this.lastHeardAt = Date.now();

    switch (msg.t) {
      case 'PING':
        this.send({ t: 'PONG', ts: msg.ts });
        break;

      case 'PONG': {
        const rtt = Math.max(1, Math.round(performance.now() - msg.ts));
        this.state.pingMs = rtt;
        this.emitState();
        break;
      }

      case 'KICKED':
        this.disconnect(true);
        this.state.phase = 'error';
        this.state.errorMessage = 'You were removed from the lobby by the Host.';
        this.emitState();
        this.callbacks.onKickedOrDisconnected('You were removed from the lobby by the Host.');
        break;

      case 'SETTINGS_UPDATE':
        this.state.settings = { ...msg.settings };
        this.emitState();
        break;

      case 'ENTER_CHAR_SELECT':
        this.state.settings = { ...msg.settings };
        this.state.phase = 'char_select';
        this.state.localRematchReady = false;
        this.state.remoteRematchReady = false;
        this.state.p1Selection = { ...this.state.p1Selection, ready: false };
        this.state.p2Selection = { ...this.state.p2Selection, ready: false };
        this.emitState();
        this.callbacks.onEnterCharSelect(this.state.settings);
        break;

      case 'SELECT_UPDATE':
        if (msg.slot === 0) {
          this.state.p1Selection = { ...msg.selection };
        } else {
          this.state.p2Selection = { ...msg.selection };
        }
        this.emitState();
        // Host auto-starts match once both lock in READY
        if (
          this.state.role === 'host' &&
          this.state.phase === 'char_select' &&
          this.state.p1Selection.ready &&
          this.state.p2Selection.ready
        ) {
          this.hostBroadcastStartMatch();
        }
        break;

      case 'START_MATCH':
        this.state.settings = { ...msg.settings };
        this.state.p1Selection = { ...msg.p1 };
        this.state.p2Selection = { ...msg.p2 };
        this.state.phase = 'arena';
        this.state.localRematchReady = false;
        this.state.remoteRematchReady = false;
        this.emitState();
        this.callbacks.onStartMatch(msg.p1, msg.p2, msg.settings);
        break;

      case 'INPUT':
        if (this.state.role === 'host') {
          this.callbacks.onRemoteInput({
            seq: msg.seq,
            left: msg.l === 1,
            right: msg.r === 1,
            up: msg.u === 1,
            down: msg.d === 1,
            lp: msg.lp === 1,
            hp: msg.hp === 1,
            lk: msg.lk === 1,
            hk: msg.hk === 1,
            block: msg.blk === 1,
            superBtn: msg.sup === 1,
          });
        }
        break;

      case 'STATE':
        if (this.state.role === 'client') {
          this.callbacks.onRemoteEngineState(msg.snap);
        }
        break;

      case 'RESYNC_REQUEST':
        if (this.state.role === 'host') {
          const engineState = this.callbacks.onRequestEngineStateForResync();
          const targetScreen: 'lobby' | 'char_select' | 'arena' =
            this.state.phase === 'arena'
              ? 'arena'
              : this.state.phase === 'char_select'
              ? 'char_select'
              : 'lobby';
          this.send({
            t: 'FULL_RESYNC',
            screen: targetScreen,
            settings: this.state.settings,
            p1: this.state.p1Selection,
            p2: this.state.p2Selection,
            engineState,
          });
        }
        break;

      case 'FULL_RESYNC':
        if (this.state.role === 'client') {
          this.state.settings = { ...msg.settings };
          this.state.p1Selection = { ...msg.p1 };
          this.state.p2Selection = { ...msg.p2 };
          this.state.phase =
            msg.screen === 'arena'
              ? 'arena'
              : msg.screen === 'char_select'
              ? 'char_select'
              : 'connected_lobby';
          this.state.reconnecting = false;
          this.emitState();
          this.callbacks.onFullResync(
            msg.screen,
            msg.settings,
            msg.p1,
            msg.p2,
            msg.engineState
          );
        }
        break;

      case 'POST_MATCH':
        if (msg.action === 'rematch_confirm') {
          this.state.remoteRematchReady = true;
          this.emitState();
          if (this.state.localRematchReady) {
            this.state.localRematchReady = false;
            this.state.remoteRematchReady = false;
            this.emitState();
            this.callbacks.onBothRematchConfirmed();
          }
        } else if (msg.action === 'rematch_cancel') {
          this.state.remoteRematchReady = false;
          this.emitState();
        } else if (msg.action === 'char_select') {
          this.state.phase = 'char_select';
          this.state.localRematchReady = false;
          this.state.remoteRematchReady = false;
          this.state.p1Selection = { ...this.state.p1Selection, ready: false };
          this.state.p2Selection = { ...this.state.p2Selection, ready: false };
          this.emitState();
          this.callbacks.onReturnToCharSelect();
        } else if (msg.action === 'leave') {
          this.disconnect(true);
          this.emitState();
          this.callbacks.onKickedOrDisconnected('Opponent left the Sanctuary lobby.');
        }
        break;
    }
  }

  // ==================== PUBLIC OUTBOUND COMMANDS ====================
  public kickChallenger(): void {
    if (this.state.role !== 'host' || !this.conn) return;
    this.send({ t: 'KICKED' });
    const prev = this.conn;
    this.conn = null;
    this.allowedChallengerToken = '';
    this.state.remoteUsername = '';
    this.state.connected = false;
    this.state.pingMs = null;
    this.state.phase = this.state.isPublic ? 'waiting_public' : 'waiting_private';
    window.setTimeout(() => {
      try {
        prev.close();
      } catch {
        // ignore
      }
    }, 80);
    this.emitState();
  }

  public updateHostSettings(settings: OnlineMatchSettings): void {
    this.state.settings = { ...settings };
    if (this.state.role === 'host') {
      this.send({ t: 'SETTINGS_UPDATE', settings: this.state.settings });
    }
    this.emitState();
  }

  public hostProceedToCharSelect(): void {
    if (this.state.role !== 'host' || !this.state.connected) return;
    this.state.phase = 'char_select';
    this.state.p1Selection = { ...this.state.p1Selection, ready: false };
    this.state.p2Selection = { ...this.state.p2Selection, ready: false };
    this.send({ t: 'ENTER_CHAR_SELECT', settings: this.state.settings });
    this.emitState();
    this.callbacks.onEnterCharSelect(this.state.settings);
  }

  public sendSelectionUpdate(selection: FighterSelectionPayload): void {
    const slot: 0 | 1 = this.state.role === 'host' ? 0 : 1;
    if (slot === 0) {
      this.state.p1Selection = { ...selection };
    } else {
      this.state.p2Selection = { ...selection };
    }
    this.send({ t: 'SELECT_UPDATE', slot, selection });
    this.emitState();

    if (
      this.state.role === 'host' &&
      this.state.phase === 'char_select' &&
      this.state.p1Selection.ready &&
      this.state.p2Selection.ready
    ) {
      this.hostBroadcastStartMatch();
    }
  }

  public hostBroadcastStartMatch(): void {
    if (this.state.role !== 'host') return;
    this.state.phase = 'arena';
    this.state.localRematchReady = false;
    this.state.remoteRematchReady = false;
    this.send({
      t: 'START_MATCH',
      p1: this.state.p1Selection,
      p2: this.state.p2Selection,
      settings: this.state.settings,
    });
    this.emitState();
    this.callbacks.onStartMatch(
      this.state.p1Selection,
      this.state.p2Selection,
      this.state.settings
    );
  }

  public sendClientInput(input: Omit<CompactInputPacket, 'seq'>): void {
    if (this.state.role !== 'client' || !this.conn || !this.conn.open) return;
    this.lastInputSeq = (this.lastInputSeq + 1) & 0xffff;
    this.send({
      t: 'INPUT',
      seq: this.lastInputSeq,
      l: input.left ? 1 : 0,
      r: input.right ? 1 : 0,
      u: input.up ? 1 : 0,
      d: input.down ? 1 : 0,
      lp: input.lp ? 1 : 0,
      hp: input.hp ? 1 : 0,
      lk: input.lk ? 1 : 0,
      hk: input.hk ? 1 : 0,
      blk: input.block ? 1 : 0,
      sup: input.superBtn ? 1 : 0,
    });
  }

  public broadcastHostEngineState(snap: NetEngineState): void {
    if (this.state.role !== 'host' || !this.conn || !this.conn.open) return;
    this.send({ t: 'STATE', snap });
  }

  public sendPostMatchRematchToggle(): void {
    const next = !this.state.localRematchReady;
    this.state.localRematchReady = next;
    this.send({
      t: 'POST_MATCH',
      action: next ? 'rematch_confirm' : 'rematch_cancel',
    });
    this.emitState();

    if (next && this.state.remoteRematchReady) {
      this.state.localRematchReady = false;
      this.state.remoteRematchReady = false;
      this.emitState();
      this.callbacks.onBothRematchConfirmed();
    }
  }

  public sendPostMatchCharSelect(): void {
    this.state.phase = 'char_select';
    this.state.localRematchReady = false;
    this.state.remoteRematchReady = false;
    this.state.p1Selection = { ...this.state.p1Selection, ready: false };
    this.state.p2Selection = { ...this.state.p2Selection, ready: false };
    this.send({ t: 'POST_MATCH', action: 'char_select' });
    this.emitState();
    this.callbacks.onReturnToCharSelect();
  }

  public sendPostMatchLeave(): void {
    this.send({ t: 'POST_MATCH', action: 'leave' });
    this.disconnect();
  }
}
