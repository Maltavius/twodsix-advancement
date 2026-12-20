/**
 * The module's chat cards. A card is drawn from its flags at every render, so every client sees it in its own language
 * and with the current state (is the mark still there, may this user press the buttons).
 */

import { MODULE_ID, hasMark, markCardView } from "./marks.js";
import { MARK_CARD } from "./autoMark.js";
import { canEdit, getMarks, removeMark } from "./store.js";

const PREFIX = "TWODSIX_ADVANCEMENT.MARK_CARD";

/**
 * Hook: renderChatMessageHTML.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
export function onRenderChatMessage(message, html) {
  const card = message.flags?.[MODULE_ID]?.card;
  if (!card || !html) {
    return;
  }
  if (card.kind === MARK_CARD) {
    renderMarkCard(card, html);
  }
}

function renderMarkCard(card, html) {
  const content = html.querySelector(".message-content");
  if (!content) {
    return;
  }
  // fromUuidSync is enough: the actor is in the world (or on a token in a scene).
  const actor = fromUuidSync(card.actorUuid);
  const view = markCardView({ card, marked: hasMark(getMarks(actor), card.key), canEdit: canEdit(actor) });

  const root = element("div", "ta-card ta-mark-card");
  const title = element("div", "ta-card-title");
  title.append(icon("fa-check"), element("span", "", game.i18n.format(`${PREFIX}.TITLE`, { skill: view.skillName })));
  const row = element("div", "ta-card-row");
  row.append(element("span", `ta-pill ${view.critClass}`, game.i18n.format(`${PREFIX}.${view.critKey}`, { effect: view.effect })));

  if (view.removed) {
    row.append(element("span", "ta-muted", game.i18n.localize(`${PREFIX}.REMOVED`)));
  } else if (view.showUndo) {
    const undo = element("button", "ta-button");
    undo.type = "button";
    undo.dataset.tooltip = game.i18n.localize(`${PREFIX}.UNDO_TOOLTIP`);
    undo.append(icon("fa-rotate-left"), element("span", "", game.i18n.localize(`${PREFIX}.UNDO`)));
    undo.addEventListener("click", async event => {
      event.preventDefault();
      undo.disabled = true;
      if (actor && canEdit(actor)) {
        await removeMark(actor, card.key);
      }
    });
    row.append(undo);
  }
  root.append(title, row);
  content.replaceChildren(root);
}

/**
 * Hook: updateActor. When an actor's marks change, draw its mark cards again on this client, so that Undo disappears
 * when the mark is gone (removed on the card, on the sheet or by training).
 * @param {Actor} actor
 * @param {object} change
 */
export function onUpdateActor(actor, change) {
  if (!foundry.utils.hasProperty(change, `flags.${MODULE_ID}`) && !Object.keys(change).some(key => key.startsWith(`flags.${MODULE_ID}`))) {
    return;
  }
  // Only the most recent messages; older cards are drawn as they are when the chat log renders them again.
  for (const message of game.messages.contents.slice(-100)) {
    const card = message.flags?.[MODULE_ID]?.card;
    if (card?.actorUuid === actor.uuid) {
      ui.chat?.updateMessage?.(message);
    }
  }
}

function element(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text) {
    node.textContent = text;
  }
  return node;
}

function icon(name) {
  const node = document.createElement("i");
  node.className = `fa-solid ${name}`;
  node.setAttribute("aria-hidden", "true");
  return node;
}
