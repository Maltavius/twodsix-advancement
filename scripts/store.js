/**
 * Everything that reads or writes actors and items. The other Foundry files go through these functions; the pure logic
 * (marks.js, training.js) never touches Foundry.
 */

import { MODULE_ID, skillSource } from "./marks.js";

/**
 * @param {Actor|null|undefined} actor
 * @returns {object} the actor's marks, `{ "<key>": true }`
 */
export function getMarks(actor) {
  return actor?.flags?.[MODULE_ID]?.marks ?? {};
}

/**
 * @param {Actor} actor
 * @param {string} key
 */
export async function setMark(actor, key) {
  return actor.setFlag(MODULE_ID, `marks.${key}`, true);
}

/**
 * Remove one mark. unsetFlag uses the right deletion syntax for the Foundry version.
 * @param {Actor} actor
 * @param {string} key
 */
export async function removeMark(actor, key) {
  return actor.unsetFlag(MODULE_ID, `marks.${key}`);
}

/**
 * Remove every mark of the actor, also keys whose skill was deleted.
 * @param {Actor} actor
 */
export async function clearMarks(actor) {
  return actor.unsetFlag(MODULE_ID, "marks");
}

/**
 * Whether the item is the actor's Untrained skill, the same way as the system's getUntrainedSkill(): the id in
 * actor.system.untrainedSkill, or the flag twodsix.untrainedSkill. (The system also matches the localized name
 * "Untrained"; such an item has level -3 by default and is untrained by its level anyway.)
 * @param {Actor} actor
 * @param {Item} skill
 * @returns {boolean}
 */
export function isUntrainedItem(actor, skill) {
  return skill.id === actor?.system?.untrainedSkill || Boolean(skill.flags?.twodsix?.untrainedSkill);
}

/**
 * The skill data the pure logic needs.
 * @param {Actor} actor
 * @param {Item|null} skill
 * @returns {{name: string, value: number, isUntrainedItem: boolean}|null}
 */
export function skillInfo(actor, skill) {
  if (!skill) {
    return null;
  }
  return { name: skill.name, value: skill.system?.value, isUntrainedItem: isUntrainedItem(actor, skill) };
}

/**
 * Whether the current user may change the actor's marks and skills (the GM or an owner).
 * @param {Actor|null} actor
 * @returns {boolean}
 */
export function canEdit(actor) {
  return Boolean(game.user?.isGM || actor?.isOwner);
}

/**
 * Find the actor and the skill of a roll message from the system's flags.
 * - `Skill`: twodsix.itemUUID is the skill.
 * - `Item`, `Attack`, `Spell`, `PsionicAbility`: twodsix.itemUUID is the item, and its system.skill (an item id) is the
 *   skill on the same actor.
 * @param {ChatMessage} message
 * @returns {Promise<{actor: Actor|null, skill: Item|null}>}
 */
export async function resolveRoll(message) {
  const flags = message.flags?.twodsix ?? {};
  const actor = (flags.actorUUID ? await fromUuid(flags.actorUUID) : null) ?? message.speakerActor ?? null;
  const item = flags.itemUUID ? await fromUuid(flags.itemUUID) : null;
  if (!actor || !item) {
    return { actor, skill: null };
  }
  const source = skillSource(flags.rollClass);
  let skill = null;
  if (source === "self") {
    skill = item.type === "skills" ? item : null;
  } else if (source === "linked") {
    skill = actor.items.get(item.system?.skill) ?? null;
    if (skill && skill.type !== "skills") {
      skill = null;
    }
  }
  return { actor, skill };
}
