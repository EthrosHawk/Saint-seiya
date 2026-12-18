export interface TurnRelayConfig {
  enabled: boolean;
  url: string;
  username: string;
  credential: string;
}

const USERNAME_STORAGE_KEY = 'saint_seiya_cosmos_clash_username';
const TURN_CONFIG_STORAGE_KEY = 'saint_seiya_cosmos_clash_turn_config';

export const DEFAULT_STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];

export const DEFAULT_TURN_CONFIG: TurnRelayConfig = {
  enabled: false,
  url: '',
  username: '',
  credential: '',
};

export function sanitizeUsername(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 20);
}

export function loadSavedUsername(): string {
  if (typeof window === 'undefined') return '';
  try {
    const val = window.localStorage.getItem(USERNAME_STORAGE_KEY);
    return val ? sanitizeUsername(val) : '';
  } catch {
    return '';
  }
}

export function saveUsername(raw: string): string {
  const clean = sanitizeUsername(raw);
  if (typeof window !== 'undefined') {
    try {
      if (clean) {
        window.localStorage.setItem(USERNAME_STORAGE_KEY, clean);
      } else {
        window.localStorage.removeItem(USERNAME_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }
  return clean;
}

export function loadTurnConfig(): TurnRelayConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_TURN_CONFIG };
  try {
    const raw = window.localStorage.getItem(TURN_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TURN_CONFIG };
    const parsed = JSON.parse(raw) as Partial<TurnRelayConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      url: typeof parsed.url === 'string' ? parsed.url.trim() : '',
      username: typeof parsed.username === 'string' ? parsed.username : '',
      credential: typeof parsed.credential === 'string' ? parsed.credential : '',
    };
  } catch {
    return { ...DEFAULT_TURN_CONFIG };
  }
}

export function saveTurnConfig(cfg: TurnRelayConfig): TurnRelayConfig {
  const clean: TurnRelayConfig = {
    enabled: Boolean(cfg.enabled),
    url: cfg.url.trim(),
    username: cfg.username.trim(),
    credential: cfg.credential,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TURN_CONFIG_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota errors
    }
  }
  return clean;
}

export function buildIceServers(turnConfig?: TurnRelayConfig): RTCIceServer[] {
  const servers: RTCIceServer[] = [...DEFAULT_STUN_SERVERS];
  const cfg = turnConfig ?? loadTurnConfig();
  if (cfg.enabled && cfg.url.trim().length > 0) {
    const turnEntry: RTCIceServer = { urls: cfg.url.trim() };
    if (cfg.username.trim()) turnEntry.username = cfg.username.trim();
    if (cfg.credential) turnEntry.credential = cfg.credential;
    servers.push(turnEntry);
  }
  return servers;
}

const SAINT_CALLSIGNS = [
  'PegasusKnight',
  'DragonFist',
  'CygnusFrost',
  'AndromedaStar',
  'PhoenixFlame',
  'SanctuaryGuard',
  'GoldCosmo',
  'SeventhSense',
  'AriesStarlight',
  'GeminiNova',
];

export function generateRandomCallsign(): string {
  const base = SAINT_CALLSIGNS[Math.floor(Math.random() * SAINT_CALLSIGNS.length)];
  const num = Math.floor(10 + Math.random() * 90);
  return `${base}${num}`;
}

export function generateFourDigitPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}
