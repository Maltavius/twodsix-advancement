/**
 * Pure logic for advancement marks. No Foundry globals here: everything that reads or writes the actor is in store.js.
 *
 * A mark is stored on the character as `flags.twodsix-advancement.marks.<key>: true`, where the key is the skill's
 * simplified name (see skillKey), so a mark survives a skill item that is deleted and created again with a new id.
 */

export const MODULE_ID = "twodsix-advancement";

/** The values of the system's `twodsix.crit` chat flag (src/module/utils/crit.js). */
export const CRIT = Object.freeze({ NONE: 0, SUCCESS: 1, FAIL: 2 });

/**
 * Roll classes (`twodsix.rollClass`) that can give a mark, and where the skill is found:
 * - "self": `twodsix.itemUUID` is the skill itself,
 * - "linked": `twodsix.itemUUID` is an item, and its `system.skill` (an item id on the same actor) is the skill.
 * Characteristic, Unknown, Damage, ShipWeapon and ShipAction give no mark. Ship actions without a component are rolled
 * as "Skill" by the system, so they are covered by the first line.
 */
export const SKILL_SOURCE = Object.freeze({
  Skill: "self",
  Item: "linked",
  Attack: "linked",
  Spell: "linked",
  PsionicAbility: "linked"
});

/** Only this actor type gets marks and the controls on the sheet. */
export const MARKABLE_ACTOR_TYPE = "traveller";

/**
 * The key the system uses for a skill in `actor.system.skills` (its internal `simplifySkillName`).
 * @param {string} name
 * @returns {string}
 */
export function skillKey(name) {
  return String(name ?? "").replace(/\W/g, "");
}

/**
 * @param {string} rollClass
 * @returns {"self"|"linked"|null}
 */
export function skillSource(rollClass) {
  return SKILL_SOURCE[rollClass] ?? null;
}

/**
 * @param {number} crit the `twodsix.crit` flag
 * @returns {boolean} true for a critical success or failure
 */
export function isCritical(crit) {
  return crit === CRIT.SUCCESS || crit === CRIT.FAIL;
}

/**
 * A skill is untrained if it is the actor's Untrained skill item or its level (system.value, without active effects) is
 * below 0. Untrained skills get no marks.
 * @param {{value: number, isUntrainedItem?: boolean}} skill
 * @returns {boolean}
 */
export function isUntrained(skill) {
  return Boolean(skill.isUntrainedItem) || !(Number(skill.value) >= 0);
}

/**
 * @param {object|undefined} marks the actor's `flags.twodsix-advancement.marks`
 * @param {string} key
 * @returns {boolean}
 */
export function hasMark(marks, key) {
  return marks?.[key] === true;
}

/**
 * Keys of the marks that are set, sorted. A key whose skill was deleted is still listed (it is harmless).
 * @param {object|undefined} marks
 * @returns {string[]}
 */
export function markedKeys(marks) {
  return Object.entries(marks ?? {}).filter(([, value]) => value === true).map(([key]) => key).sort();
}

/**
 * An Effect with its sign, as the system shows it: +6, -6, +0.
 * @param {number} effect
 * @returns {string}
 */
export function formatEffect(effect) {
  const value = Math.trunc(Number(effect) || 0);
  return value < 0 ? `${value}` : `+${value}`;
}

/**
 * What the mark card shows to one viewer. The card is drawn from its flags at every render, so each player sees it in
 * their own language and with the current state of the mark.
 *
 * @param {object} input
 * @param {{skillName: string, crit: number, effect: number}} input.card the card's flags
 * @param {boolean} input.marked whether the character still has the mark
 * @param {boolean} input.canEdit whether the viewer is the GM or an owner of the character
 * @returns {{skillName: string, critKey: string, critClass: string, effect: string, showUndo: boolean, removed: boolean}}
 *   critKey is the lang key under TWODSIX_ADVANCEMENT.MARK_CARD
 */
export function markCardView({ card, marked, canEdit }) {
  const success = card.crit === CRIT.SUCCESS;
  return {
    skillName: card.skillName ?? "",
    critKey: success ? "CRIT_SUCCESS" : "CRIT_FAIL",
    critClass: success ? "ta-success" : "ta-failure",
    effect: formatEffect(card.effect),
    showUndo: Boolean(marked && canEdit),
    removed: !marked
  };
}

/**
 * Whether a roll should mark a skill.
 *
 * @param {object} input
 * @param {boolean} input.enabled the world setting autoMarkCriticals
 * @param {number} input.crit the `twodsix.crit` flag
 * @param {string} input.rollClass the `twodsix.rollClass` flag
 * @param {string|undefined} input.actorType the rolling actor's type, undefined if it was not found
 * @param {{name: string, value: number, isUntrainedItem?: boolean}|null} input.skill the skill the roll used, null if none
 * @param {object|undefined} input.marks the actor's marks
 * @returns {{mark: true, key: string}|{mark: false, reason: string}}
 *   reason is one of disabled, notCritical, rollClass, notTraveller, noSkill, untrained, alreadyMarked
 */
export function decideAutoMark({ enabled, crit, rollClass, actorType, skill, marks }) {
  if (!enabled) {
    return { mark: false, reason: "disabled" };
  }
  if (!isCritical(crit)) {
    return { mark: false, reason: "notCritical" };
  }
  if (!skillSource(rollClass)) {
    return { mark: false, reason: "rollClass" };
  }
  if (actorType !== MARKABLE_ACTOR_TYPE) {
    return { mark: false, reason: "notTraveller" };
  }
  if (!skill) {
    return { mark: false, reason: "noSkill" };
  }
  if (isUntrained(skill)) {
    return { mark: false, reason: "untrained" };
  }
  const key = skillKey(skill.name);
  if (!key) {
    return { mark: false, reason: "noSkill" };
  }
  if (hasMark(marks, key)) {
    return { mark: false, reason: "alreadyMarked" };
  }
  return { mark: true, key };
}
