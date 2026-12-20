/**
 * Twodsix Advancement: hooks. The module registers no sheet; its parts are added to the system's traveller sheet (or
 * Twodsix Ledger's subclass of it) by render hooks. Everything it stores is in its own flags on the actor.
 */

import { onCreateChatMessage } from "./autoMark.js";
import { onRenderChatMessage, onUpdateActor } from "./chatCards.js";
import { registerSettings } from "./settings.js";

Hooks.once("init", registerSettings);

Hooks.on("createChatMessage", message => {
  onCreateChatMessage(message).catch(error => console.error("twodsix-advancement | automatic mark failed", error));
});

Hooks.on("renderChatMessageHTML", onRenderChatMessage);

Hooks.on("updateActor", onUpdateActor);
