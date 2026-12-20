import { describe, expect, it } from "vitest";
import {
  CRIT,
  decideAutoMark,
  formatEffect,
  hasMark,
  isCritical,
  isUntrained,
  markCardView,
  markedKeys,
  skillKey,
  skillSource
} from "../scripts/marks.js";

describe("skillKey", () => {
  it("removes everything that is not a word character, like the system's simplifySkillName", () => {
    expect(skillKey("Gun Combat (Slug)")).toBe("GunCombatSlug");
    expect(skillKey("Pilot: Spacecraft")).toBe("PilotSpacecraft");
    expect(skillKey("Jack-of-all-Trades")).toBe("JackofallTrades");
    expect(skillKey("Admin")).toBe("Admin");
  });

  it("gives an empty key for a missing name", () => {
    expect(skillKey(undefined)).toBe("");
    expect(skillKey(null)).toBe("");
  });
});

describe("skillSource", () => {
  it.each([
    ["Skill", "self"],
    ["Item", "linked"],
    ["Attack", "linked"],
    ["Spell", "linked"],
    ["PsionicAbility", "linked"]
  ])("finds the skill of a %s roll (%s)", (rollClass, source) => {
    expect(skillSource(rollClass)).toBe(source);
  });

  it.each(["Characteristic", "ShipWeapon", "ShipAction", "Unknown", "Damage", "", undefined])("gives no source for %s", rollClass => {
    expect(skillSource(rollClass)).toBeNull();
  });
});

describe("isCritical", () => {
  it("is true for a critical success or failure only", () => {
    expect(isCritical(CRIT.SUCCESS)).toBe(true);
    expect(isCritical(CRIT.FAIL)).toBe(true);
    expect(isCritical(CRIT.NONE)).toBe(false);
    expect(isCritical(undefined)).toBe(false);
  });
});

describe("isUntrained", () => {
  it("treats every level below 0 as untrained", () => {
    expect(isUntrained({ value: -3 })).toBe(true);
    expect(isUntrained({ value: -1 })).toBe(true);
    expect(isUntrained({ value: 0 })).toBe(false);
    expect(isUntrained({ value: 2 })).toBe(false);
  });

  it("treats the Untrained skill item as untrained whatever its value", () => {
    expect(isUntrained({ value: 0, isUntrainedItem: true })).toBe(true);
  });

  it("treats a missing level as untrained", () => {
    expect(isUntrained({ value: undefined })).toBe(true);
  });
});

describe("marks", () => {
  it("reads only marks that are true", () => {
    const marks = { Admin: true, Pilot: false, GunCombatSlug: true };
    expect(hasMark(marks, "Admin")).toBe(true);
    expect(hasMark(marks, "Pilot")).toBe(false);
    expect(hasMark(undefined, "Admin")).toBe(false);
    expect(markedKeys(marks)).toEqual(["Admin", "GunCombatSlug"]);
    expect(markedKeys(undefined)).toEqual([]);
  });
});

describe("decideAutoMark", () => {
  const base = {
    enabled: true,
    crit: CRIT.SUCCESS,
    rollClass: "Skill",
    actorType: "traveller",
    skill: { name: "Gun Combat (Slug)", value: 1 },
    marks: {}
  };

  it("marks a trained skill on a critical success", () => {
    expect(decideAutoMark(base)).toEqual({ mark: true, key: "GunCombatSlug" });
  });

  it("marks on a critical failure too", () => {
    expect(decideAutoMark({ ...base, crit: CRIT.FAIL })).toEqual({ mark: true, key: "GunCombatSlug" });
  });

  it("marks level 0", () => {
    expect(decideAutoMark({ ...base, skill: { name: "Admin", value: 0 } })).toEqual({ mark: true, key: "Admin" });
  });

  it.each([
    ["disabled", { enabled: false }],
    ["notCritical", { crit: CRIT.NONE }],
    ["rollClass", { rollClass: "Characteristic" }],
    ["rollClass", { rollClass: "ShipWeapon" }],
    ["notTraveller", { actorType: "robot" }],
    ["notTraveller", { actorType: undefined }],
    ["noSkill", { skill: null }],
    ["noSkill", { skill: { name: "()", value: 1 } }],
    ["untrained", { skill: { name: "Pilot", value: -3 } }],
    ["untrained", { skill: { name: "Untrained", value: 0, isUntrainedItem: true } }],
    ["alreadyMarked", { marks: { GunCombatSlug: true } }]
  ])("gives no mark (%s)", (reason, change) => {
    expect(decideAutoMark({ ...base, ...change })).toEqual({ mark: false, reason });
  });
});

describe("formatEffect", () => {
  it("shows the sign as the system does", () => {
    expect(formatEffect(6)).toBe("+6");
    expect(formatEffect(-6)).toBe("-6");
    expect(formatEffect(0)).toBe("+0");
    expect(formatEffect(undefined)).toBe("+0");
  });
});

describe("markCardView", () => {
  const card = { skillName: "Gun Combat (Slug)", crit: CRIT.SUCCESS, effect: 6 };

  it("shows Undo to the GM or an owner while the mark is there", () => {
    expect(markCardView({ card, marked: true, canEdit: true })).toEqual({
      skillName: "Gun Combat (Slug)",
      critKey: "CRIT_SUCCESS",
      critClass: "ta-success",
      effect: "+6",
      showUndo: true,
      removed: false
    });
  });

  it("hides Undo from other players", () => {
    expect(markCardView({ card, marked: true, canEdit: false })).toMatchObject({ showUndo: false, removed: false });
  });

  it("says the mark is removed when it is gone", () => {
    expect(markCardView({ card, marked: false, canEdit: true })).toMatchObject({ showUndo: false, removed: true });
  });

  it("shows a critical failure", () => {
    expect(markCardView({ card: { ...card, crit: CRIT.FAIL, effect: -7 }, marked: true, canEdit: true }))
      .toMatchObject({ critKey: "CRIT_FAIL", critClass: "ta-failure", effect: "-7" });
  });
});
