/**
 * Pure logic for training rolls. No Foundry globals here.
 *
 * Rules (decided in the spec):
 * - target level: 0 from untrained (level below 0), else current level + 1,
 * - difficulty: 6+ from untrained, else 8 + current level × 2 (0→1 8+, 1→2 10+, 2→3 12+, ...),
 * - study time: max(1, target level) × 8 weeks,
 * - a mark gives DM +1, and a successful roll with a mark took one week less,
 * - the mark is used up by the roll whatever the outcome.
 */

/** DM a mark gives on the training roll. */
export const MARK_BONUS = 1;

/** Weeks of study per target level. */
export const WEEKS_PER_LEVEL = 8;

/** The roll formula. The data is built by rollData. */
export const TRAINING_FORMULA = "2d6 + @charMod + @markBonus + @miscDM";

/** Characteristics the dialog offers, as keys of `actor.system.characteristics`, and the default. */
export const TRAINING_CHARACTERISTICS = Object.freeze(["strength", "dexterity", "endurance", "intelligence", "education", "socialStanding"]);
export const DEFAULT_CHARACTERISTIC = "education";

/**
 * Outcome states of a training card:
 * - failed: the roll failed, nothing changes,
 * - pending: the roll succeeded and waits for the GM (setting trainingNeedsGmApproval),
 * - applied: the skill was raised to the target level,
 * - declined: the GM declined, nothing changes,
 * - undone: the raise was undone, the skill is back at its old level.
 */
export const STATE = Object.freeze({
  FAILED: "failed",
  PENDING: "pending",
  APPLIED: "applied",
  DECLINED: "declined",
  UNDONE: "undone"
});

/**
 * @param {number} currentRank the skill's system.value
 * @returns {boolean}
 */
export function isUntrainedRank(currentRank) {
  return !(Number(currentRank) >= 0);
}

/**
 * @param {number} currentRank
 * @returns {number}
 */
export function targetRank(currentRank) {
  return isUntrainedRank(currentRank) ? 0 : Number(currentRank) + 1;
}

/**
 * @param {number} currentRank
 * @returns {number} the target number of the roll (6 means 6+)
 */
export function trainingDifficulty(currentRank) {
  return isUntrainedRank(currentRank) ? 6 : 8 + Number(currentRank) * 2;
}

/**
 * @param {number} currentRank
 * @returns {number} weeks of study without a mark
 */
export function studyWeeks(currentRank) {
  return Math.max(1, targetRank(currentRank)) * WEEKS_PER_LEVEL;
}

/**
 * @param {number} weeks study time without a mark
 * @returns {number} study time when a marked roll succeeds (one week less, at least one week)
 */
export function weeksWithMark(weeks) {
  return Math.max(1, weeks - 1);
}

/**
 * What the dialog's read-only summary shows.
 * @param {{currentRank: number, marked: boolean}} input
 * @returns {{currentRank: number, targetRank: number, difficulty: number, weeks: number, weeksWithMark: number,
 *   markBonus: number, marked: boolean}}
 */
export function trainingPlan({ currentRank, marked }) {
  const weeks = studyWeeks(currentRank);
  return {
    currentRank: Number(currentRank),
    targetRank: targetRank(currentRank),
    difficulty: trainingDifficulty(currentRank),
    weeks,
    weeksWithMark: weeksWithMark(weeks),
    markBonus: marked ? MARK_BONUS : 0,
    marked: Boolean(marked)
  };
}

/**
 * The data for TRAINING_FORMULA. Values that are not numbers count as 0.
 * @param {{charMod: number, marked: boolean, miscDM: number}} input
 * @returns {{charMod: number, markBonus: number, miscDM: number}}
 */
export function rollData({ charMod, marked, miscDM }) {
  const number = value => (Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : 0);
  return { charMod: number(charMod), markBonus: marked ? MARK_BONUS : 0, miscDM: number(miscDM) };
}

/**
 * @param {{total: number, plan: ReturnType<typeof trainingPlan>}} input
 * @returns {{success: boolean, effect: number, weeks: number}} weeks is the study time the roll gives
 */
export function trainingOutcome({ total, plan }) {
  const success = total >= plan.difficulty;
  return {
    success,
    effect: total - plan.difficulty,
    weeks: success && plan.marked ? plan.weeksWithMark : plan.weeks
  };
}

/**
 * The state a new training card starts in.
 * @param {{success: boolean, needsApproval: boolean, rolledByGM: boolean}} input
 * @returns {string} a STATE value
 */
export function initialState({ success, needsApproval, rolledByGM }) {
  if (!success) {
    return STATE.FAILED;
  }
  return needsApproval && !rolledByGM ? STATE.PENDING : STATE.APPLIED;
}

/**
 * Whether the GM can approve or decline the card.
 * @param {string} state
 * @returns {boolean}
 */
export function canDecide(state) {
  return state === STATE.PENDING;
}

/**
 * Whether a raise can be undone: only if it was applied and the skill is still at the level the training gave.
 * @param {{state: string, currentValue: number, targetRank: number}} input
 * @returns {boolean}
 */
export function canUndo({ state, currentValue, targetRank: target }) {
  return state === STATE.APPLIED && Number(currentValue) === Number(target);
}
