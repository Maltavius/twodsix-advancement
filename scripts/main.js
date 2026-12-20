/**
 * Twodsix Advancement: hooks. The module registers no sheet; its parts are added to the system's traveller sheet (or
 * Twodsix Ledger's subclass of it) by render hooks. Everything it stores is in its own flags on the actor.
 */

import { registerSettings } from "./settings.js";

Hooks.once("init", registerSettings);
