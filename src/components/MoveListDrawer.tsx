import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Sparkles, X } from 'lucide-react';
import {
  AttackButton,
  FighterClothId,
  FighterConfig,
  MotionInput,
  MoveDefinition,
} from '../game/types';
import { FighterHudPortrait } from './FighterHudPortrait';

export interface MoveListFighterInfo {
  playerIndex: 0 | 1;
  slotLabel: string;
  config: FighterConfig;
  clothId?: FighterClothId;
  expandedId?: string;
  clothLabel?: string;
  cosmoColor: string;
}

interface MoveListDrawerProps {
  p1: MoveListFighterInfo;
  p2: MoveListFighterInfo;
  initialPlayerIndex?: 0 | 1;
  isLocal2P: boolean;
  isOnlineMatch: boolean;
  onClose: () => void;
}

type MoveCategoryTab = 'all' | 'specials' | 'super' | 'normals';

interface DisplayMoveItem {
  key: string;
  group: 'awakening' | 'super' | 'special' | 'normal';
  move: MoveDefinition;
  isAwakeningEntry?: boolean;
}

const MOTION_ARROWS: Record<MotionInput, string[]> = {
  NONE: [],
  QCF: ['↓', '↘', '→'],
  DP: ['→', '↓', '↘'],
  QCB: ['↓', '↙', '←'],
  QCFx2: ['↓', '↘', '→', '↓', '↘', '→'],
};

const BUTTON_STYLES: Record<AttackButton, string> = {
  LP: 'bg-sky-500/20 border-sky-400/70 text-sky-200',
  HP: 'bg-blue-500/25 border-blue-400/75 text-blue-100',
  LK: 'bg-amber-500/20 border-amber-400/70 text-amber-200',
  HK: 'bg-rose-500/20 border-rose-400/70 text-rose-200',
};

const P1_KEY_MAP: Record<AttackButton, string> = {
  LP: 'U',
  HP: 'I',
  LK: 'J',
  HK: 'K',
};

const P2_KEY_MAP: Record<AttackButton, string> = {
  LP: ', / Num4',
  HP: '. / Num5',
  LK: 'N / Num1',
  HK: 'M / Num2',
};

function formatHitType(hitType: MoveDefinition['hitType']): string {
  switch (hitType) {
    case 'low':
      return 'Low';
    case 'overhead':
      return 'Overhead';
    case 'high':
      return 'High';
    default:
      return 'Mid';
  }
}

function getMoveProperties(
  move: MoveDefinition,
  isAwakeningEntry?: boolean
): string[] {
  const props: string[] = [];
  if (isAwakeningEntry) {
    props.push('Once per round at 100% Cosmo');
    props.push('Brief hitstop cut-in + golden aura');
    props.push('Powered-up damage & expanded range');
  }
  if (move.category === 'super' && !isAwakeningEntry) {
    props.push('Consumes 100% Cosmo Gauge');
    props.push('Shortcut: press HP + HK together');
  }
  if (move.cancelable) props.push('Special-cancelable on hit or block');
  if (move.projectile) {
    props.push(
      move.projectile.count > 1
        ? `Multi-hit projectile (${move.projectile.count} shots)`
        : 'Long-range Cosmo projectile'
    );
  }
  if (move.invincibleFrames || move.invincibleWindow) {
    props.push('Invincible startup frames');
  }
  if (move.armorFrames) props.push('Super Armor during active startup');
  if (move.isParry) props.push('Counter stance — reflects strikes');
  if (move.reflectsProjectiles) props.push('Reflects incoming projectiles');
  if (move.isCommandGrab) props.push('Unblockable close command throw');
  if (move.breaksGuard) props.push('Guard Break — shatters blocking');
  if (move.teleportAttack) props.push('Warps behind the opponent');
  if (move.freezeFrames || move.projectile?.freezeFrames) {
    props.push('Freezes opponent briefly on hit');
  }
  if (move.slowFrames) props.push('Slows opponent movement on hit');
  if (move.poisonFrames) props.push('Applies Cosmo drain over time');
  if (move.knockdown) props.push('Causes hard knockdown');
  return props;
}

function getKeyboardHint(
  move: MoveDefinition,
  playerIndex: 0 | 1,
  isLocal2P: boolean,
  isAwakeningEntry?: boolean
): string {
  const useP2 = isLocal2P && playerIndex === 1;
  const keyMap = useP2 ? P2_KEY_MAP : P1_KEY_MAP;

  if (isAwakeningEntry) {
    return useP2 ? 'Press / or Numpad 0' : 'Press L, O, or Tap 7TH';
  }

  const btnText = move.buttons.map((b) => `${b} (${keyMap[b]})`).join(' or ');
  if (move.category === 'super') {
    const shortcut = useP2 ? '. + M (HP + HK)' : 'I + K (HP + HK)';
    return `QCF ×2 + ${btnText}  ·  Shortcut: ${shortcut}`;
  }
  if (move.motion !== 'NONE') {
    return `${move.motion} + ${btnText}`;
  }
  if (move.category === 'crouch') {
    return `${useP2 ? '↓ Arrow' : 'Hold S / ↓'} + ${btnText}`;
  }
  if (move.category === 'air') {
    return `In Air + ${btnText}`;
  }
  return btnText;
}

const CommandNotation: React.FC<{
  move: MoveDefinition;
  isAwakeningEntry?: boolean;
  compact?: boolean;
}> = ({ move, isAwakeningEntry, compact = false }) => {
  if (isAwakeningEntry) {
    return (
      <div className="flex items-center gap-1 shrink-0">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/75 text-amber-200 font-mono text-[11px] font-bold whitespace-nowrap">
          <Sparkles className="w-3 h-3 shrink-0" />
          <span>7TH SENSE</span>
        </span>
      </div>
    );
  }

  const arrows = MOTION_ARROWS[move.motion] ?? [];
  const prefix =
    move.motion === 'NONE' && move.category === 'crouch'
      ? '↓'
      : move.motion === 'NONE' && move.category === 'air'
      ? 'AIR'
      : null;

  return (
    <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
      {prefix && (
        <span
          className={`inline-flex items-center justify-center rounded bg-slate-800/90 border border-slate-600/80 font-mono font-bold text-amber-200 ${
            prefix === 'AIR' ? 'px-1.5 py-0.5 text-[10px]' : 'w-5 h-5 text-xs'
          }`}
        >
          {prefix}
        </span>
      )}

      {arrows.map((glyph, idx) => (
        <span
          key={`${glyph}-${idx}`}
          className={`inline-flex items-center justify-center rounded bg-slate-800/95 border border-slate-600/75 font-mono font-bold text-amber-200 ${
            compact ? 'w-5 h-5 text-[11px]' : 'w-6 h-6 text-xs'
          }`}
        >
          {glyph}
        </span>
      ))}

      {(prefix || arrows.length > 0) && (
        <span className="text-[10px] font-bold text-slate-500 px-0.5">+</span>
      )}

      {move.buttons.map((btn, idx) => (
        <React.Fragment key={btn}>
          {idx > 0 && <span className="text-[10px] text-slate-500">/</span>}
          <span
            className={`inline-flex items-center justify-center rounded border font-mono font-bold whitespace-nowrap ${
              compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
            } ${BUTTON_STYLES[btn]}`}
          >
            {btn}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
};

export const MoveListDrawer: React.FC<MoveListDrawerProps> = ({
  p1,
  p2,
  initialPlayerIndex = 0,
  isLocal2P,
  isOnlineMatch,
  onClose,
}) => {
  const [activeIdx, setActiveIdx] = useState<0 | 1>(initialPlayerIndex);
  const [category, setCategory] = useState<MoveCategoryTab>('all');

  useEffect(() => {
    setActiveIdx(initialPlayerIndex);
  }, [initialPlayerIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const activeInfo = activeIdx === 0 ? p1 : p2;
  const fighter = activeInfo.config;

  const allItems = useMemo<DisplayMoveItem[]>(() => {
    const list: DisplayMoveItem[] = [];

    // 7th Sense Awakening (powered-up signature special)
    const primarySpecial =
      fighter.specials.find((s) => !s.isParry) ?? fighter.specials[0];
    if (primarySpecial) {
      list.push({
        key: `awakening-${primarySpecial.id}`,
        group: 'awakening',
        isAwakeningEntry: true,
        move: {
          ...primarySpecial,
          name: `7th Sense: ${primarySpecial.name}`,
          damage: Math.round(primarySpecial.damage * 1.45),
          chipDamage: Math.round(primarySpecial.chipDamage * 1.5),
          cosmoCost: 100,
          description: `Awakened burst version of ${primarySpecial.name} with brief golden cut-in freeze, amplified damage, expanded reach, and screen-shaking impact.`,
        },
      });
    }

    // Cosmo Super Move
    list.push({
      key: `super-${fighter.superMove.id}`,
      group: 'super',
      move: fighter.superMove,
    });

    // Specials
    for (const sp of fighter.specials) {
      list.push({
        key: `special-${sp.id}`,
        group: 'special',
        move: sp,
      });
    }

    // Normals (ordered Standing -> Crouching -> Air)
    const normalOrder = ['normal', 'crouch', 'air'] as const;
    const normalsArr = Object.values(fighter.normals);
    for (const cat of normalOrder) {
      for (const nm of normalsArr) {
        if (nm.category === cat) {
          list.push({
            key: `normal-${nm.id}`,
            group: 'normal',
            move: nm,
          });
        }
      }
    }

    return list;
  }, [fighter]);

  const filteredItems = useMemo(() => {
    if (category === 'all') return allItems;
    if (category === 'specials') {
      return allItems.filter((item) => item.group === 'special');
    }
    if (category === 'super') {
      return allItems.filter(
        (item) => item.group === 'super' || item.group === 'awakening'
      );
    }
    return allItems.filter((item) => item.group === 'normal');
  }, [allItems, category]);

  const [selectedKey, setSelectedKey] = useState<string>('');

  useEffect(() => {
    if (!filteredItems.some((item) => item.key === selectedKey)) {
      setSelectedKey(filteredItems[0]?.key ?? '');
    }
  }, [filteredItems, selectedKey]);

  const selectedItem =
    filteredItems.find((item) => item.key === selectedKey) ??
    filteredItems[0] ??
    null;

  const groupedSections = useMemo(() => {
    const sections: Array<{
      id: string;
      title: string;
      items: DisplayMoveItem[];
    }> = [];
    const groups: Array<{
      group: DisplayMoveItem['group'];
      title: string;
    }> = [
      { group: 'awakening', title: '7th Sense Awakening' },
      { group: 'super', title: 'Cosmo Super Technique' },
      { group: 'special', title: 'Special Techniques' },
      { group: 'normal', title: 'Normal Attacks' },
    ];
    for (const g of groups) {
      const items = filteredItems.filter((i) => i.group === g.group);
      if (items.length > 0) {
        sections.push({ id: g.group, title: g.title, items });
      }
    }
    return sections;
  }, [filteredItems]);

  const selectedProps = selectedItem
    ? getMoveProperties(selectedItem.move, selectedItem.isAwakeningEntry)
    : [];

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/84 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Command List"
    >
      <div className="w-full max-w-5xl max-h-full rounded-xl bg-slate-900 border border-amber-400/50 shadow-[0_20px_60px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden text-slate-100">
        {/* Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-sanctuary text-lg sm:text-xl font-bold tracking-wide text-amber-100 leading-tight">
                Command List
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {isOnlineMatch
                  ? 'Live reference overlay — match stays active behind this panel'
                  : 'Match paused while reviewing inputs and frame data'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* P1 / P2 Segmented Switcher */}
            <div
              className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800"
              role="tablist"
              aria-label="Select Fighter"
            >
              {[p1, p2].map((info) => {
                const isSelected = activeIdx === info.playerIndex;
                return (
                  <button
                    key={info.playerIndex}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveIdx(info.playerIndex)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    {info.slotLabel}: {info.config.name}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Command List"
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Active Fighter Identity + Category Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-slate-800/90 bg-slate-900/95">
          <div className="flex items-center gap-3 min-w-0">
            <FighterHudPortrait
              fighterId={fighter.id}
              clothId={activeInfo.clothId}
              expandedId={activeInfo.expandedId}
              name={fighter.name}
              constellation={fighter.constellation}
              cosmoColor={activeInfo.cosmoColor}
              side="left"
              size="drawer"
            />
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h3 className="font-sanctuary text-base sm:text-lg font-bold text-white leading-tight truncate">
                  {fighter.name}
                </h3>
                {activeInfo.clothLabel && (
                  <span className="text-xs font-semibold text-amber-300 truncate">
                    {activeInfo.clothLabel}
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                <span>{fighter.constellation}</span>
                <span aria-hidden="true">·</span>
                <span>{fighter.archetype}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-300">
                  {fighter.stats.maxHp} HP
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All Moves' },
                { id: 'specials', label: 'Specials' },
                { id: 'super', label: 'Super & 7th' },
                { id: 'normals', label: 'Normals' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  category === tab.id
                    ? 'bg-slate-800 text-amber-200 border border-amber-400/40'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Two-Column Body: Move List (Left) + Technique Inspector (Right) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Scrollable Move List */}
          <div className="md:col-span-7 overflow-y-auto px-4 sm:px-6 py-4 space-y-5 border-b md:border-b-0 md:border-r border-slate-800">
            {groupedSections.map((section) => (
              <div key={section.id}>
                <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-slate-800/90">
                  <h4 className="text-xs font-semibold tracking-wide text-amber-300/90">
                    {section.title}
                  </h4>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500">
                    {section.items.length}
                  </span>
                </div>

                <div className="divide-y divide-slate-800/70">
                  {section.items.map((item) => {
                    const active = selectedItem?.key === item.key;
                    const totalDamage = item.move.projectile
                      ? item.move.projectile.damage * item.move.projectile.count
                      : item.move.damage;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setSelectedKey(item.key)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center justify-between gap-3 ${
                          active
                            ? 'bg-amber-400/12 text-white ring-1 ring-inset ring-amber-400/50'
                            : 'hover:bg-slate-800/60 text-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold leading-snug truncate">
                            {item.move.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                            <span className="font-mono tabular-nums text-slate-300">
                              {totalDamage > 0 ? `${totalDamage} DMG` : 'Utility'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatHitType(item.move.hitType)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {item.move.startup}f startup
                            </span>
                          </div>
                        </div>

                        <CommandNotation
                          move={item.move}
                          isAwakeningEntry={item.isAwakeningEntry}
                          compact
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Right Technique Inspector */}
          <div className="md:col-span-5 overflow-y-auto px-4 sm:px-6 py-4 bg-slate-950/45 flex flex-col justify-between gap-4">
            {selectedItem ? (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-medium text-amber-300/90">
                    {selectedItem.isAwakeningEntry
                      ? '7th Sense Awakening'
                      : selectedItem.group === 'super'
                      ? 'Cosmo Super Technique'
                      : selectedItem.group === 'special'
                      ? 'Special Technique'
                      : selectedItem.move.category === 'crouch'
                      ? 'Crouching Normal'
                      : selectedItem.move.category === 'air'
                      ? 'Aerial Normal'
                      : 'Standing Normal'}
                  </div>
                  <h3 className="mt-0.5 font-sanctuary text-xl font-bold text-white leading-tight">
                    {selectedItem.move.name}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {selectedItem.move.description}
                  </p>
                </div>

                {/* Execution Input Breakdown */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-slate-400">
                    Command Input
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <CommandNotation
                      move={selectedItem.move}
                      isAwakeningEntry={selectedItem.isAwakeningEntry}
                    />
                  </div>
                  <p className="text-xs font-mono text-sky-300/90">
                    {getKeyboardHint(
                      selectedItem.move,
                      activeInfo.playerIndex,
                      isLocal2P,
                      selectedItem.isAwakeningEntry
                    )}
                  </p>
                </div>

                {/* Real Frame Data & Damage Telemetry */}
                <div className="pt-3 border-t border-slate-800">
                  <div className="text-xs font-semibold text-slate-400 mb-2">
                    Frame Data & Output
                  </div>
                  <div className="grid grid-cols-3 gap-x-3 gap-y-2.5 text-xs">
                    <div>
                      <div className="text-[11px] text-slate-500">Damage</div>
                      <div className="font-mono tabular-nums font-bold text-amber-200 text-sm">
                        {selectedItem.move.projectile
                          ? selectedItem.move.projectile.damage *
                            selectedItem.move.projectile.count
                          : selectedItem.move.damage}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Hit Height</div>
                      <div className="font-semibold text-slate-100 text-sm">
                        {formatHitType(selectedItem.move.hitType)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Cosmo</div>
                      <div className="font-mono tabular-nums font-bold text-sky-300 text-sm">
                        {selectedItem.move.cosmoCost > 0
                          ? `-${selectedItem.move.cosmoCost}%`
                          : `+${selectedItem.move.cosmoGainOnHit}%`}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-500">Startup</div>
                      <div className="font-mono tabular-nums font-semibold text-slate-200">
                        {selectedItem.move.startup}f
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Active</div>
                      <div className="font-mono tabular-nums font-semibold text-slate-200">
                        {selectedItem.move.active}f
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Recovery</div>
                      <div className="font-mono tabular-nums font-semibold text-slate-200">
                        {selectedItem.move.recovery}f
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-500">Hitstun</div>
                      <div className="font-mono tabular-nums font-semibold text-slate-200">
                        {selectedItem.move.hitstun}f
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Blockstun</div>
                      <div className="font-mono tabular-nums font-semibold text-slate-200">
                        {selectedItem.move.blockstun}f
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Chip DMG</div>
                      <div className="font-mono tabular-nums font-semibold text-slate-200">
                        {selectedItem.move.projectile
                          ? selectedItem.move.projectile.chipDamage *
                            selectedItem.move.projectile.count
                          : selectedItem.move.chipDamage}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tactical Properties */}
                {selectedProps.length > 0 && (
                  <div className="pt-3 border-t border-slate-800">
                    <div className="text-xs font-semibold text-slate-400 mb-1.5">
                      Properties
                    </div>
                    <ul className="space-y-1 text-xs text-slate-300">
                      {selectedProps.map((prop) => (
                        <li key={prop} className="flex items-start gap-2">
                          <span className="text-amber-400 select-none">·</span>
                          <span>{prop}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Select a technique to inspect its command and frame data.
              </div>
            )}

            <div className="pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 italic">
              “{fighter.quote}”
            </div>
          </div>
        </div>

        {/* Footer Controls Strip */}
        <div className="px-4 sm:px-6 py-2.5 border-t border-slate-800 bg-slate-950/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono">
            {isLocal2P && activeIdx === 1 ? (
              <>
                <span>Move: Arrows</span>
                <span aria-hidden="true">·</span>
                <span>LP: , / Num4</span>
                <span aria-hidden="true">·</span>
                <span>HP: . / Num5</span>
                <span aria-hidden="true">·</span>
                <span>LK: N / Num1</span>
                <span aria-hidden="true">·</span>
                <span>HK: M / Num2</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300">7th: / or Num0</span>
              </>
            ) : (
              <>
                <span>Move: WASD / Arrows</span>
                <span aria-hidden="true">·</span>
                <span>LP: U</span>
                <span aria-hidden="true">·</span>
                <span>HP: I</span>
                <span aria-hidden="true">·</span>
                <span>LK: J</span>
                <span aria-hidden="true">·</span>
                <span>HK: K</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300">7th: L / O</span>
              </>
            )}
          </div>
          <span className="font-mono text-slate-500 whitespace-nowrap shrink-0">
            Tab / Esc to close
          </span>
        </div>
      </div>
    </div>
  );
};
