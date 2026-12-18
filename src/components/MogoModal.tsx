import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, Search, ShieldCheck, Unlock, X } from 'lucide-react';
import {
  EXPANDED_ROSTER_CATALOG,
  getUnlockDisplayName,
} from '../game/expandedRoster';
import { FIGHTER_LIST } from '../game/fighters';
import {
  ALL_STORY_UNLOCKABLE_IDS,
  DEFAULT_UNLOCKED_IDS,
  persistStorySave,
  StorySaveState,
} from '../game/storyData';

interface MogoModalProps {
  storySave: StorySaveState;
  onSaveAndClose: (nextSave: StorySaveState) => void;
  onClose: () => void;
}

type MogoGroupKey =
  | 'base_bronze'
  | 'secondary_bronze'
  | 'silver'
  | 'gold'
  | 'asgard'
  | 'poseidon'
  | 'hades'
  | 'soul_of_gold'
  | 'omega'
  | 'olympus'
  | 'variants';

interface MogoItem {
  id: string;
  name: string;
  subtitle: string;
  group: MogoGroupKey;
  accentColor: string;
}

const GROUP_ORDER: Array<{ key: MogoGroupKey; label: string }> = [
  { key: 'base_bronze', label: 'Base Bronze' },
  { key: 'secondary_bronze', label: 'Secondary Bronze' },
  { key: 'silver', label: 'Silver' },
  { key: 'gold', label: 'Gold' },
  { key: 'asgard', label: 'Asgard' },
  { key: 'poseidon', label: 'Poseidon' },
  { key: 'hades', label: 'Hades' },
  { key: 'soul_of_gold', label: 'Soul of Gold' },
  { key: 'omega', label: 'Omega' },
  { key: 'olympus', label: 'Gods / Olympus' },
  { key: 'variants', label: 'Variants' },
];

const VARIANT_CATEGORIES = new Set(['variant']);

function classifyMogoGroup(id: string): MogoGroupKey {
  if (DEFAULT_UNLOCKED_IDS.includes(id)) return 'base_bronze';
  const entry = EXPANDED_ROSTER_CATALOG[id];
  if (!entry) return 'variants';
  if (VARIANT_CATEGORIES.has(entry.category)) return 'variants';
  if (entry.category === 'bronze' || entry.category === 'black') {
    return 'secondary_bronze';
  }
  if (entry.category === 'silver') return 'silver';
  if (entry.category === 'gold') return 'gold';
  if (entry.category === 'asgard') {
    return id === 'loki' ? 'soul_of_gold' : 'asgard';
  }
  if (entry.category === 'poseidon') return 'poseidon';
  if (entry.category === 'hades') return 'hades';
  if (entry.category === 'divine_gold') return 'soul_of_gold';
  if (entry.category === 'omega') return 'omega';
  if (entry.category === 'olympus') return 'olympus';
  return 'variants';
}

function buildAllMogoItems(): MogoItem[] {
  const seen = new Set<string>();
  const items: MogoItem[] = [];

  for (const base of FIGHTER_LIST) {
    seen.add(base.id);
    items.push({
      id: base.id,
      name: base.name,
      subtitle: base.clothName,
      group: 'base_bronze',
      accentColor: base.palette.cosmoGlow,
    });
  }

  for (const id of ALL_STORY_UNLOCKABLE_IDS) {
    if (seen.has(id)) continue;
    seen.add(id);
    const entry = EXPANDED_ROSTER_CATALOG[id];
    items.push({
      id,
      name: getUnlockDisplayName(id),
      subtitle: entry ? entry.clothName : id,
      group: classifyMogoGroup(id),
      accentColor: entry?.cosmoGlow ?? '#f59e0b',
    });
  }

  return items;
}

const ALL_MOGO_ITEMS = buildAllMogoItems();
const ALL_MOGO_IDS = ALL_MOGO_ITEMS.map((item) => item.id);

export const MogoModal: React.FC<MogoModalProps> = ({
  storySave,
  onSaveAndClose,
  onClose,
}) => {
  const [authenticated, setAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [errorFlash, setErrorFlash] = useState(false);
  const [errorTick, setErrorTick] = useState(0);

  const [draftUnlocked, setDraftUnlocked] = useState<Set<string>>(
    () => new Set(storySave.unlockedIds)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState<MogoGroupKey | 'all'>('all');

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!authenticated) {
      inputRef.current?.focus();
    }
  }, [authenticated]);

  useEffect(() => {
    if (!errorFlash) return;
    const timer = window.setTimeout(() => setErrorFlash(false), 700);
    return () => window.clearTimeout(timer);
  }, [errorFlash, errorTick]);

  const handlePasscodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = passcode
      .trim()
      .replace(/[\u2018\u2019\u2032]/g, "'")
      .toLowerCase();

    if (normalized === "doesn't socialize") {
      setErrorFlash(false);
      setAuthenticated(true);
    } else {
      setPasscode('');
      setErrorFlash(true);
      setErrorTick((t) => t + 1);
      inputRef.current?.focus();
    }
  };

  const toggleItem = (id: string) => {
    setDraftUnlocked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleUnlockAll = () => {
    setDraftUnlocked(new Set(ALL_MOGO_IDS));
  };

  const handleLockToDefault = () => {
    setDraftUnlocked(new Set(DEFAULT_UNLOCKED_IDS));
  };

  const handleSaveAndClose = () => {
    const nextSave: StorySaveState = {
      ...storySave,
      unlockedIds: Array.from(draftUnlocked),
      updatedAt: Date.now(),
    };
    persistStorySave(nextSave);
    onSaveAndClose(nextSave);
  };

  const filteredByGroup = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GROUP_ORDER.filter((g) => activeGroup === 'all' || activeGroup === g.key)
      .map((g) => {
        const groupItems = ALL_MOGO_ITEMS.filter((item) => {
          if (item.group !== g.key) return false;
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            item.id.toLowerCase().includes(q) ||
            item.subtitle.toLowerCase().includes(q) ||
            g.label.toLowerCase().includes(q)
          );
        });
        return {
          ...g,
          items: groupItems,
        };
      })
      .filter((g) => g.items.length > 0);
  }, [searchQuery, activeGroup]);

  if (!authenticated) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mogo-gate-title"
      >
        <div
          className={`w-full max-w-md rounded-xl bg-slate-900 border p-5 sm:p-6 shadow-2xl transition-colors ${
            errorFlash
              ? 'border-rose-500 ring-2 ring-rose-500/40'
              : 'border-amber-400/50'
          }`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-slate-950 border border-amber-400/50 flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h2
                  id="mogo-gate-title"
                  className="font-sanctuary text-lg font-bold text-amber-200"
                >
                  Mogo · Playtest Access
                </h2>
                <p className="text-xs text-slate-400">
                  Enter developer passcode to unlock toggle controls
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Mogo"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handlePasscodeSubmit} className="mt-4 flex flex-col gap-3">
            <label className="text-xs font-semibold text-slate-300" htmlFor="mogo-passcode">
              Passcode
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="mogo-passcode"
                type={showPasscode ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="Enter text passcode..."
                className={`w-full px-3 py-2.5 pr-10 rounded-lg bg-slate-950 border text-sm text-white placeholder:text-slate-500 focus:outline-none transition-colors ${
                  errorFlash
                    ? 'border-rose-500 bg-rose-950/25'
                    : 'border-slate-700 focus:border-amber-400'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPasscode((v) => !v)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showPasscode ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            {errorFlash && (
              <p className="text-xs font-semibold text-rose-400" role="alert">
                Incorrect passcode. Access denied.
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
              >
                Verify
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const unlockedCount = ALL_MOGO_ITEMS.filter((i) => draftUnlocked.has(i.id)).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mogo-panel-title"
    >
      <div className="w-full max-w-5xl h-[88vh] rounded-xl bg-slate-900 border border-amber-400/55 shadow-2xl flex flex-col overflow-hidden">
        {/* Header & Quick Actions */}
        <header className="shrink-0 p-4 border-b border-slate-800 bg-slate-950/65 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-amber-400/15 border border-amber-400/50 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h2
                  id="mogo-panel-title"
                  className="font-sanctuary text-lg sm:text-xl font-bold text-amber-200"
                >
                  Mogo · Playtest Roster Manager
                </h2>
                <p className="text-xs text-slate-400 tabular-nums">
                  {unlockedCount} / {ALL_MOGO_ITEMS.length} Fighters & Cloth Variants Unlocked
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUnlockAll}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 text-xs font-bold whitespace-nowrap shrink-0"
              >
                UNLOCK ALL
              </button>
              <button
                type="button"
                onClick={handleLockToDefault}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold whitespace-nowrap shrink-0"
              >
                LOCK TO DEFAULT
              </button>
              <button
                type="button"
                onClick={handleSaveAndClose}
                className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
              >
                SAVE &amp; CLOSE
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Discard and close Mogo"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search fighter or Cloth variant (e.g. Athena, Saga, Hades)..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <select
              aria-label="Filter by Story Arc or Category"
              value={activeGroup}
              onChange={(e) =>
                setActiveGroup(e.target.value as MogoGroupKey | 'all')
              }
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs sm:text-sm text-slate-200 font-medium"
            >
              <option value="all">All Categories ({ALL_MOGO_ITEMS.length})</option>
              {GROUP_ORDER.map((g) => (
                <option key={g.key} value={g.key}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Scrollable Toggle Grid */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5">
          {filteredByGroup.length === 0 ? (
            <div className="my-auto text-center py-12 text-sm text-slate-400">
              No fighters or Cloth variants match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            filteredByGroup.map((group) => {
              const groupUnlockedCount = group.items.filter((i) =>
                draftUnlocked.has(i.id)
              ).length;
              return (
                <section key={group.key}>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      {group.label}
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                      {groupUnlockedCount} / {group.items.length} Unlocked
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {group.items.map((item) => {
                      const isUnlocked = draftUnlocked.has(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="switch"
                          aria-checked={isUnlocked}
                          onClick={() => toggleItem(item.id)}
                          className={`flex items-center justify-between gap-2.5 p-2.5 rounded-lg border text-left transition-colors ${
                            isUnlocked
                              ? 'bg-emerald-950/25 border-emerald-500/45 hover:border-emerald-400'
                              : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-white truncate">
                              {item.name}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {item.subtitle} ·{' '}
                              <span className="font-mono text-slate-500">
                                {item.id}
                              </span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-[10px] font-bold tracking-wider flex items-center gap-1 ${
                                isUnlocked ? 'text-emerald-300' : 'text-slate-400'
                              }`}
                            >
                              {isUnlocked ? (
                                <>
                                  <Unlock className="w-3 h-3" />
                                  <span>UNLOCKED</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3 h-3" />
                                  <span>LOCKED</span>
                                </>
                              )}
                            </span>
                            <span
                              aria-hidden="true"
                              className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                                isUnlocked ? 'bg-emerald-500' : 'bg-slate-700'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                  isUnlocked ? 'translate-x-4' : 'translate-x-0'
                                }`}
                              />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
