/**
 * Automatic marks: when a roll message with a critical result is created, the active GM marks the skill that was used
 * and posts a small mark card. Only the active GM runs this, so it happens once.
 */

import { MODULE_ID, decideAutoMark, formatEffect, isCritical, skillSource } from "./marks.js";
import { AUTO_MARK_SETTING } from "./settings.js";
import { getMarks, resolveRoll, setMark, skillInfo } from "./store.js";

export const MARK_CARD = "mark";

/**
 * Hook: createChatMessage.
 * @param {ChatMessage} message
 */
export async function onCreateChatMessage(message) {
  if (!game.users.activeGM?.isSelf) {
    return;
  }
  const flags = message.flags?.twodsix;
  // Cheap checks first: most messages are not critical skill rolls.
  if (!flags || !isCritical(flags.crit) || !skillSource(flags.rollClass)) {
    return;
  }
  const { actor, skill } = await resolveRoll(message);
  const decision = decideAutoMark({
    enabled: game.settings.get(MODULE_ID, AUTO_MARK_SETTING),
    crit: flags.crit,
    rollClass: flags.rollClass,
    actorType: actor?.type,
    skill: skillInfo(actor, skill),
    marks: getMarks(actor)
  });
  if (!decision.mark) {
    return;
  }
  await setMark(actor, decision.key);
  await createMarkCard({ message, actor, skill, key: decision.key, crit: flags.crit, effect: flags.effect });
}

/**
 * The mark card: a message of its own with the same speaker and visibility as the roll. Its content is drawn from its
 * flags at every render (chatCards.js); the stored text is only a fallback, for example when the module is off.
 */
async function createMarkCard({ message, actor, skill, key, crit, effect }) {
  const fallback = game.i18n.format("TWODSIX_ADVANCEMENT.MARK_CARD.TITLE", { skill: skill.name });
  await ChatMessage.create({
    speaker: message.speaker ?? ChatMessage.getSpeaker({ actor }),
    content: `<p>${escapeText(fallback)} (Effect ${formatEffect(effect)})</p>`,
    whisper: message.whisper ?? [],
    blind: Boolean(message.blind),
    flags: {
      [MODULE_ID]: {
        card: { kind: MARK_CARD, actorUuid: actor.uuid, key, skillName: skill.name, crit, effect }
      }
    }
  });
}

/** Escape text for the fallback HTML (a skill name can contain < or &). */
function escapeText(text) {
  const node = document.createElement("span");
  node.textContent = text;
  return node.innerHTML;
}
