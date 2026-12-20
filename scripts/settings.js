/**
 * The module's settings. Both are world settings (the GM decides for the whole group).
 */

import { MODULE_ID } from "./marks.js";

export const AUTO_MARK_SETTING = "autoMarkCriticals";
export const APPROVAL_SETTING = "trainingNeedsGmApproval";

export function registerSettings() {
  game.settings.register(MODULE_ID, AUTO_MARK_SETTING, {
    name: "TWODSIX_ADVANCEMENT.SETTINGS.AUTO_MARK.NAME",
    hint: "TWODSIX_ADVANCEMENT.SETTINGS.AUTO_MARK.HINT",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(MODULE_ID, APPROVAL_SETTING, {
    name: "TWODSIX_ADVANCEMENT.SETTINGS.APPROVAL.NAME",
    hint: "TWODSIX_ADVANCEMENT.SETTINGS.APPROVAL.HINT",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
}
