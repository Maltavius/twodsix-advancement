import { describe, expect, it } from "vitest";
import {
  STATE,
  canDecide,
  canUndo,
  initialState,
  rollData,
  studyWeeks,
  targetRank,
  trainingDifficulty,
  trainingOutcome,
  trainingPlan,
  weeksWithMark
} from "../scripts/training.js";

describe("target level, difficulty and study time", () => {
  it.each([
    // current, target, difficulty, weeks
    [-3, 0, 6, 8],
    [-1, 0, 6, 8],
    [0, 1, 8, 8],
    [1, 2, 10, 16],
    [2, 3, 12, 24],
    [3, 4, 14, 32],
    [4, 5, 16, 40]
  ])("level %i trains to %i at %i+ in %i weeks", (current, target, difficulty, weeks) => {
    expect(targetRank(current)).toBe(target);
    expect(trainingDifficulty(current)).toBe(difficulty);
    expect(studyWeeks(current)).toBe(weeks);
  });

  it("takes one week less with a mark, never less than one week", () => {
    expect(weeksWithMark(16)).toBe(15);
    expect(weeksWithMark(8)).toBe(7);
    expect(weeksWithMark(1)).toBe(1);
  });
});

describe("trainingPlan", () => {
  it("summarises a marked training", () => {
    expect(trainingPlan({ currentRank: 1, marked: true })).toEqual({
      currentRank: 1,
      targetRank: 2,
      difficulty: 10,
      weeks: 16,
      weeksWithMark: 15,
      markBonus: 1,
      marked: true
    });
  });

  it("gives no bonus without a mark", () => {
    expect(trainingPlan({ currentRank: -3, marked: false })).toMatchObject({ targetRank: 0, difficulty: 6, markBonus: 0 });
  });
});

describe("rollData", () => {
  it("builds the formula data", () => {
    expect(rollData({ charMod: 1, marked: true, miscDM: -2 })).toEqual({ charMod: 1, markBonus: 1, miscDM: -2 });
    expect(rollData({ charMod: 0, marked: false, miscDM: 0 })).toEqual({ charMod: 0, markBonus: 0, miscDM: 0 });
  });

  it("counts values that are not numbers as 0 and drops decimals", () => {
    expect(rollData({ charMod: undefined, marked: false, miscDM: "abc" })).toEqual({ charMod: 0, markBonus: 0, miscDM: 0 });
    expect(rollData({ charMod: "2", marked: false, miscDM: 1.7 })).toEqual({ charMod: 2, markBonus: 0, miscDM: 1 });
  });
});

describe("trainingOutcome", () => {
  const marked = trainingPlan({ currentRank: 1, marked: true });
  const unmarked = trainingPlan({ currentRank: 1, marked: false });

  it("succeeds at the difficulty and shortens the study time with a mark", () => {
    expect(trainingOutcome({ total: 10, plan: marked })).toEqual({ success: true, effect: 0, weeks: 15 });
  });

  it("keeps the full study time without a mark", () => {
    expect(trainingOutcome({ total: 12, plan: unmarked })).toEqual({ success: true, effect: 2, weeks: 16 });
  });

  it("fails below the difficulty, with or without a mark", () => {
    expect(trainingOutcome({ total: 9, plan: marked })).toEqual({ success: false, effect: -1, weeks: 16 });
  });
});

describe("card states", () => {
  it("starts as failed when the roll failed", () => {
    expect(initialState({ success: false, needsApproval: true, rolledByGM: false })).toBe(STATE.FAILED);
  });

  it("waits for the GM when approval is needed and a player rolled", () => {
    expect(initialState({ success: true, needsApproval: true, rolledByGM: false })).toBe(STATE.PENDING);
  });

  it("is applied at once when the GM rolled or no approval is needed", () => {
    expect(initialState({ success: true, needsApproval: true, rolledByGM: true })).toBe(STATE.APPLIED);
    expect(initialState({ success: true, needsApproval: false, rolledByGM: false })).toBe(STATE.APPLIED);
  });

  it("lets the GM decide only a pending card", () => {
    expect(canDecide(STATE.PENDING)).toBe(true);
    for (const state of [STATE.FAILED, STATE.APPLIED, STATE.DECLINED, STATE.UNDONE]) {
      expect(canDecide(state)).toBe(false);
    }
  });

  it("undoes a raise only while the skill is still at the trained level", () => {
    expect(canUndo({ state: STATE.APPLIED, currentValue: 2, targetRank: 2 })).toBe(true);
    expect(canUndo({ state: STATE.APPLIED, currentValue: 3, targetRank: 2 })).toBe(false);
    expect(canUndo({ state: STATE.PENDING, currentValue: 2, targetRank: 2 })).toBe(false);
    expect(canUndo({ state: STATE.UNDONE, currentValue: 2, targetRank: 2 })).toBe(false);
  });
});
