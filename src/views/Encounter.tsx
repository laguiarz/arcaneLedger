import { useMemo, useState } from "react";
import {
  useCharacter,
  preparedNonRituals,
  preparesFromSpellbook,
  encounterRituals,
  ritualsNeedingPreparation,
  spellSaveDc,
  spellAttackBonus,
} from "@/store/character";
import type { Spell } from "@/types/character";
import { SPELL_LEVELS } from "@/lib/constants";
import { itemBoundSpellNames } from "@/lib/itemSpells";
import { formatSpellCount } from "@/lib/alwaysPrepared";
import {
  ACTION_FILTERS,
  type ActionFilter,
  castingTimeMatchesFilter,
  actionTypeMatchesFilter,
} from "@/lib/actionType";
import Icon from "@/components/ui/Icon";
import ConcentrationBar from "@/components/panels/ConcentrationBar";
import HpStrip from "@/components/encounter/HpStrip";
import CompactSpellRow from "@/components/encounter/CompactSpellRow";
import CompactCantripRow from "@/components/encounter/CompactCantripRow";
import CompactRitualRow from "@/components/encounter/CompactRitualRow";
import CompactResourceRow from "@/components/encounter/CompactResourceRow";
import { resolveQuickStats, dealsDamage } from "@/lib/quickStats";
import { NO_QUICK_STATS } from "@/data/quickStats";

export default function Encounter() {
  const c = useCharacter((s) => s.character);
  const takeDamage = useCharacter((s) => s.takeDamage);
  const heal = useCharacter((s) => s.heal);
  const setTempHp = useCharacter((s) => s.setTempHp);
  const cast = useCharacter((s) => s.castSpell);
  const refund = useCharacter((s) => s.refundSlot);

  const [filter, setFilter] = useState<ActionFilter>("all");
  const [dmgOnly, setDmgOnly] = useState(false);

  // `preparedNonRituals` already returns EVERY prepared spellbook spell,
  // rituals included — the name is a lie (see character.ts), and it already
  // sorts by level then name. Unioning `preparedRituals` on top rendered each
  // prepared ritual twice, with a duplicate React key. Rituals stay in this
  // list by design; the new Rituals section below lists only the ones that are
  // NOT here.
  const prepared = useMemo(() => preparedNonRituals(c), [c]);

  // Rituals are not part of the action economy — ritualising is never an
  // Action, Bonus Action or Reaction — and they aren't combat damage options
  // either (none of the current ones deal damage). So this section shows only
  // under `All` with Dmg off, and is NOT wired into `nothingMatches`.
  const ritualsCastable = useMemo(() => encounterRituals(c), [c]);
  const ritualsToPrepare = useMemo(() => ritualsNeedingPreparation(c), [c]);
  const showRituals = ritualsCastable.length > 0 || ritualsToPrepare.length > 0;

  // Apply the active action-economy filter to each list. Spells/cantrips match
  // by castingTime; resources by their actionType tag. "all" passes everything.
  // Then, under Dmg, keep only rows whose quick stats deal damage — resolved
  // with the SAME function the chips use, so the filter and the chips agree.
  // Rows that pass the action filter but have no quick stats at all are
  // counted, so the footnote can say they were hidden rather than dropping
  // them silently. Features on the catalog's no-stats list are KNOWN not to
  // deal damage (passives like Bonus Proficiencies), so they are not "unknown".
  let noStatsCount = 0;
  const dmgPass = (row: Parameters<typeof resolveQuickStats>[1]) => {
    if (!dmgOnly) return true;
    const stats = resolveQuickStats(c, row);
    if (!stats && !NO_QUICK_STATS.has(row.name)) noStatsCount++;
    return dealsDamage(stats);
  };
  const resources = c.resources
    .filter((r) => actionTypeMatchesFilter(filter, r.actionType))
    .filter(dmgPass);
  const cantrips = c.cantrips
    .filter((s) => castingTimeMatchesFilter(filter, s.castingTime))
    .filter(dmgPass);
  // Item-bound spells are cast from their item's charges, over in the resource
  // list. Left in here they would also render a slot-backed Cast button — which
  // for a spell off your class list is a cast you cannot legally make, and
  // under the Bonus filter the same spell would appear twice.
  const itemSpellNames = itemBoundSpellNames(c);
  const innate = c.innateSpells
    .filter((s) => !itemSpellNames.has(s.name))
    .filter((s) => castingTimeMatchesFilter(filter, s.castingTime))
    .filter(dmgPass);
  const preparedFiltered = prepared
    .filter((s) => castingTimeMatchesFilter(filter, s.castingTime))
    .filter(dmgPass);

  // Under a specific filter (or Dmg), hide a section entirely when it has no
  // matches. Under "All" with Dmg off, keep sections visible (with their empty
  // hints) as before.
  const filtering = filter !== "all" || dmgOnly;
  const showResources = !filtering || resources.length > 0;
  const showCantrips = !filtering || cantrips.length > 0;
  const showInnate = innate.length > 0;
  const showPrepared = !filtering || preparedFiltered.length > 0;
  const nothingMatches =
    filtering &&
    resources.length === 0 &&
    cantrips.length === 0 &&
    innate.length === 0 &&
    preparedFiltered.length === 0;

  const usableLevels = SPELL_LEVELS.filter((lvl) => (c.spellSlotsMax[lvl] ?? 0) > 0);

  // Only meaningful for actual casters; hide for non-casting imported characters.
  const isCaster =
    usableLevels.length > 0 || c.cantrips.length > 0 || c.innateSpells.length > 0;
  const saveDc = spellSaveDc(c);
  const atkBonus = spellAttackBonus(c);
  const atkLabel = atkBonus >= 0 ? `+${atkBonus}` : `${atkBonus}`;

  return (
    <div className="max-w-7xl mx-auto p-sm md:p-md space-y-sm">
      {/* Combat Strip: HP + Slots + Concentration */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-sm items-stretch">
        <HpStrip onDamage={takeDamage} onHeal={heal} onTemp={setTempHp} />

        <div className="lg:col-span-7 bg-surface-container border border-outline-variant/30 rounded-lg p-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="label-caps text-primary">Spell Slots</span>
            <span className="text-[10px] text-outline">tap to spend / recover</span>
          </div>
          <div className="flex flex-wrap gap-sm">
            {usableLevels.length === 0 && (
              <span className="text-xs text-outline italic">No slots configured.</span>
            )}
            {usableLevels.map((lvl) => {
              const max = c.spellSlotsMax[lvl] ?? 0;
              const cur = c.spellSlots[lvl] ?? 0;
              return (
                <div key={lvl} className="flex items-center gap-1.5">
                  <span className="label-caps text-outline text-[10px]">L{lvl}</span>
                  <div className="flex gap-1">
                    {Array.from({ length: max }).map((_, i) => {
                      const filled = i < cur;
                      return (
                        <button
                          key={i}
                          onClick={() => (filled ? cast(lvl) : refund(lvl))}
                          aria-label={filled ? "Spend slot" : "Recover slot"}
                          className={`w-3.5 h-6 rounded-sm transition active:scale-90 ${
                            filled
                              ? "bg-primary shadow-[0_0_6px_rgba(233,193,118,0.5)] border border-primary-fixed"
                              : "bg-surface-container-highest border border-outline-variant/50 hover:border-primary/40"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {isCaster && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-sm pt-sm border-t border-outline-variant/30 text-[11px] text-outline">
              <span aria-label={`Spell save DC ${saveDc}`}>
                Save DC <span className="text-primary font-bold">{saveDc}</span>
              </span>
              <span aria-label={`Spell attack ${atkLabel}`}>
                Spell Atk <span className="text-primary font-bold">{atkLabel}</span>
              </span>
            </div>
          )}
        </div>
      </section>

      <ConcentrationBar />

      <ActionFilterBar
        active={filter}
        onChange={setFilter}
        dmgOnly={dmgOnly}
        onToggleDmg={() => setDmgOnly((v) => !v)}
      />

      {nothingMatches ? (
        <p className="text-xs text-outline italic px-2 py-6 text-center">
          {emptyMessage(filter, dmgOnly)}
        </p>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-sm">
          {/* Abilities & Items + Cantrips */}
          <div className="space-y-2">
            {showResources && (
              <>
                <SubHeader icon="inventory_2" label="Abilities & Items" count={resources.length} />
                {resources.length === 0 && <EmptyHint text="No tracked features." />}
                {resources.map((r, i) => (
                  <CompactResourceRow key={r.id ?? r.name + i} resource={r} />
                ))}
              </>
            )}

            {showCantrips && (
              <>
                <SubHeader icon="flash_on" label="Cantrips" count={cantrips.length} />
                {cantrips.map((s) => (
                  <CompactCantripRow key={s.name} spell={s} />
                ))}
              </>
            )}

            {/* `All` only: under an action filter this section is meaningless,
                so it disappears rather than lying about what a ritual costs. */}
            {!filtering && showRituals && (
              <>
                <SubHeader
                  icon="auto_stories"
                  label="Rituals"
                  count={ritualsCastable.length + ritualsToPrepare.length}
                />
                {ritualsCastable.map((s) => (
                  <CompactRitualRow key={`ritual-${s.name}`} spell={s} />
                ))}
                {ritualsToPrepare.length > 0 && (
                  <>
                    <p className="text-[10px] text-outline italic px-2 pt-1">
                      Needs preparing — tap the star, then it can be ritual-cast.
                    </p>
                    {ritualsToPrepare.map((s) => (
                      <CompactRitualRow key={`prep-${s.name}`} spell={s} showPrepareToggle />
                    ))}
                  </>
                )}
              </>
            )}
          </div>

          {/* Innate + Prepared Spells */}
          <div className="space-y-2">
            {showInnate && (
              <>
                <SubHeader icon="diamond" label="Innate Casting" count={innate.length} />
                {innate.map((s) => (
                  <CompactSpellRow key={`innate-${s.name}`} spell={s} />
                ))}
              </>
            )}
            {showPrepared && (
              <>
                <SubHeader
                  icon="auto_fix_high"
                  // Same reason the Spellbook page drops its Prepared tab: for a
                  // Bard there is no unprepared spell to tell these apart from.
                  label={preparesFromSpellbook(c) ? "Prepared Spells" : "Spells"}
                  count={formatSpellCount(preparedFiltered)}
                />
                <PreparedGrouped spells={preparedFiltered} />
              </>
            )}
          </div>
        </section>
      )}

      {dmgOnly && noStatsCount > 0 && (
        <p className="text-[10px] text-outline italic px-2 text-center">
          {noStatsCount === 1
            ? "1 option has no quick stats and isn't shown."
            : `${noStatsCount} options have no quick stats and aren't shown.`}
        </p>
      )}
    </div>
  );
}

/** "No bonus-action damage options right now." — the parts joined, never doubled spaces. */
function emptyMessage(filter: ActionFilter, dmgOnly: boolean): string {
  const words = [FILTER_NOUN[filter], dmgOnly ? "damage" : ""].filter(Boolean);
  return ["No", ...words, "options right now."].join(" ");
}

const FILTER_NOUN: Record<ActionFilter, string> = {
  all: "",
  action: "action",
  bonus: "bonus-action",
  reaction: "reaction",
};

const CHIP_BASE =
  "inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold transition active:scale-95";
const CHIP_ON =
  "bg-primary/20 border-primary/60 text-primary shadow-[0_0_6px_rgba(233,193,118,0.25)]";
const CHIP_OFF =
  "bg-surface-container-low border-outline-variant/40 text-outline hover:border-primary/40 hover:text-on-surface";

function ActionFilterBar({
  active,
  onChange,
  dmgOnly,
  onToggleDmg,
}: {
  active: ActionFilter;
  onChange: (f: ActionFilter) => void;
  dmgOnly: boolean;
  onToggleDmg: () => void;
}) {
  return (
    <div
      role="group"
      aria-label="Filter by action type"
      className="flex flex-wrap items-center gap-1.5"
    >
      {ACTION_FILTERS.map(({ value, label, icon }) => {
        const isActive = active === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(value)}
            className={`${CHIP_BASE} ${isActive ? CHIP_ON : CHIP_OFF}`}
          >
            <Icon name={icon} size={14} filled={isActive} />
            {label}
          </button>
        );
      })}
      {/* Independent toggle — combines with the action filter (Bonus + Dmg). */}
      <span aria-hidden className="w-px h-5 bg-outline-variant/50 mx-0.5" />
      <button
        type="button"
        aria-pressed={dmgOnly}
        onClick={onToggleDmg}
        className={`${CHIP_BASE} ${dmgOnly ? CHIP_ON : CHIP_OFF}`}
      >
        <Icon name="local_fire_department" size={14} filled={dmgOnly} />
        Dmg
      </button>
    </div>
  );
}

function SubHeader({
  icon,
  label,
  count,
}: {
  icon: string;
  label: string;
  count: number | string;
}) {
  return (
    <div className="flex items-center gap-2 mt-2 first:mt-0">
      <Icon name={icon} className="text-primary/80" size={16} />
      <h3 className="label-caps text-primary">{label}</h3>
      <span className="text-[10px] text-outline">({count})</span>
      <span className="flex-1 h-px bg-outline-variant/40 ml-1" />
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <p className="text-xs text-outline italic px-2 py-1">{text}</p>
  );
}

function PreparedGrouped({ spells }: { spells: Spell[] }) {
  const grouped = useMemo(() => {
    const m = new Map<number, Spell[]>();
    for (const s of spells) {
      const arr = m.get(s.level) ?? [];
      arr.push(s);
      m.set(s.level, arr);
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [spells]);

  if (spells.length === 0) {
    return <EmptyHint text="No prepared spells." />;
  }

  return (
    <div className="space-y-2">
      {grouped.map(([lvl, list]) => (
        <div key={lvl} className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="label-caps text-outline text-[10px]">Level {lvl}</span>
            <span className="flex-1 h-px bg-outline-variant/30" />
          </div>
          {list.map((s) => (
            <CompactSpellRow key={s.name} spell={s} />
          ))}
        </div>
      ))}
    </div>
  );
}
