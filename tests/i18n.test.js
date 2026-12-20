/**
 * Foundry shows the raw key when a translation is missing. This test fails if a key used in the module's scripts or
 * templates is not in the module's lang file (TWODSIX_ADVANCEMENT.*), and if English and Swedish do not have exactly
 * the same keys and placeholders.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../", import.meta.url);
const readJson = path => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const english = readJson("lang/en.json");
const swedish = readJson("lang/sv.json");
const moduleKeys = english.TWODSIX_ADVANCEMENT;

/** Every .js file in scripts/ and every .hbs file in templates/ (if the folders exist). */
function sourceFiles() {
  const files = [];
  for (const [folder, extension] of [["scripts/", ".js"], ["templates/", ".hbs"]]) {
    const url = new URL(folder, root);
    if (existsSync(url)) {
      files.push(...readdirSync(url).filter(name => name.endsWith(extension)).map(name => new URL(name, url)));
    }
  }
  return files;
}

const resolve = (tree, path) => path.split(".").reduce((node, part) => node?.[part], tree);
const flatten = (node, path = "") => Object.entries(node).flatMap(([key, value]) =>
  typeof value === "object" ? flatten(value, `${path}${key}.`) : [[`${path}${key}`, value]]);

describe("module translations", () => {
  it("keeps every key under TWODSIX_ADVANCEMENT", () => {
    expect(Object.keys(english)).toEqual(["TWODSIX_ADVANCEMENT"]);
    expect(Object.keys(swedish)).toEqual(["TWODSIX_ADVANCEMENT"]);
  });

  it("has no empty strings", () => {
    const empty = flatten(moduleKeys).filter(([, value]) => typeof value !== "string" || value.trim() === "");
    expect(empty.map(([key]) => key)).toEqual([]);
  });

  it("contains every key referenced literally in the module", () => {
    const missing = [];
    for (const file of sourceFiles()) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(/TWODSIX_ADVANCEMENT\.([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*)/g)) {
        // A prefix constant (for example TWODSIX_ADVANCEMENT.MARK_CARD) resolves to a group; that is fine too.
        if (resolve(moduleKeys, match[1]) === undefined) {
          missing.push(`TWODSIX_ADVANCEMENT.${match[1]} (in ${file.pathname.split("/").pop()})`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it.each(["TITLE", "CRIT_SUCCESS", "CRIT_FAIL", "UNDO", "UNDO_TOOLTIP", "REMOVED"])("has the mark card label %s", key => {
    expect(resolve(moduleKeys, `MARK_CARD.${key}`)).toBeTypeOf("string");
  });
});

describe("Swedish translation", () => {
  const englishMap = new Map(flatten(moduleKeys));
  const swedishMap = new Map(flatten(swedish.TWODSIX_ADVANCEMENT));

  it("has exactly the same keys as English", () => {
    expect([...swedishMap.keys()].sort()).toEqual([...englishMap.keys()].sort());
  });

  it("keeps the placeholders ({name}, _NAME_) of every English string", () => {
    const placeholders = string => (string.match(/\{\w+\}|_[A-Z]+_/g) ?? []).sort();
    for (const [key, text] of englishMap) {
      expect(placeholders(swedishMap.get(key)), key).toEqual(placeholders(text));
    }
  });
});
