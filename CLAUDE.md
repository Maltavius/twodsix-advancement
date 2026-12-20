# CLAUDE.md: Twodsix Advancement

Instructions for working on this module. Read `BACKLOG.md` (what we have decided to wait with) and `dev/RELEASING.md`
(the release checklist) before changing things around them.

## The project

A Foundry VTT module (id `twodsix-advancement`, Foundry v14) for the Twodsix system (Traveller/Cepheus): skill
advancement in Dragonbane style, adapted to Traveller's Effect rules. A critical roll marks the skill, and a training
roll raises it one level. The repo is `Maltavius/twodsix-advancement`, with the module at the root of the repo.

- Works with twodsix 7.7.0 or later (see `module.json` for the version it was last verified with). The system's source
  is in `Maltavius/twodsix-foundryvtt` (branch `experiment/ledger-module`, system code in `src/` and `static/`).
- **Separate from Twodsix Ledger and the chargen module.** No code from them and no dependency on them. It must work with
  the system's own traveller sheet and with Ledger's subclass of it.
- **No sheet of its own.** The module adds its parts to the sheet with render hooks (`renderActorSheetV2`, checking that
  the actor is a `traveller`).
- **Switching the module off and on again must break nothing.** All its data is in its own flags, which nothing else
  reads. It never edits the system's files.

## The user

Mårten (GitHub: Maltavius) runs the game and tests in his own Foundry.

- Answer in **Swedish**, also when he writes or pastes English.
- Fedora and Bash only. Never give Windows instructions.
- Text for Discord or GitHub goes inside a code block (an outer fence of four backticks around a ```md block, `-` for
  bullets) so that the raw markdown copies correctly.
- Plan first and wait for his OK. Propose numbered points; he answers per point. Show a sketch before larger changes to
  the sheet. Ask rather than guess.
- If he interrupts while you are carrying out a plan, finish the plan first (unless he says stop, pause or cancel), and
  add what he interrupted with to `BACKLOG.md` as something to do after the current job.
- Tests run locally. Do not add GitHub Actions for tests or CI. (The tag-triggered release workflow is the only one.)
- The sandbox cannot push tags or create releases. He tags `advancement-v<version>` on his own machine.
- Commit messages end with the attribution lines the session gives.

## Layout

```
module.json          manifest (version, download URL, compatibility)
scripts/main.js      hooks
scripts/settings.js  world settings autoMarkCriticals and trainingNeedsGmApproval
scripts/marks.js     pure logic: skill key, which roll marks which skill, what the mark card shows
scripts/training.js  pure logic: target level, difficulty, study time, outcome, card states
scripts/store.js     the only file that reads and writes actors and items (marks, resolving a roll's skill)
scripts/autoMark.js  createChatMessage (active GM only): marks the skill and posts the mark card
scripts/chatCards.js renderChatMessageHTML: draws the cards from their flags; updateActor: redraws them
styles/twodsix-advancement.css   classes with the prefix ta-
lang/en.json, sv.json   every visible text, under TWODSIX_ADVANCEMENT; both files must have the same keys
tests/               vitest, one file per script that has logic, plus i18n.test.js
dev/                 advancement-switch.sh, RELEASING.md
```

Planned next (not written yet): `sheetRows.js` (the sheet's skill rows), `trainDialog.js` (DialogV2) and the training
card in `chatCards.js`.

**Chat cards are drawn from their flags** (`flags.twodsix-advancement.card`) at every render, not from the stored
content: every client sees them in its own language, and the buttons follow the current state (is the mark still there,
is the viewer the GM or an owner). The stored content is a plain fallback for when the module is off. A player cannot
update a message the GM created, so card state that players change lives on the actor (the mark), not on the message.

Keep the pure logic free of Foundry globals so it can be unit tested in Node. Only `main.js`, `settings.js` and the
planned Foundry files touch `game`, `actor`, `foundry` and `Hooks`.

## Data model

- Marks: `flags.twodsix-advancement.marks = { "<key>": true }` on the character, at most one per skill. The key is the
  skill's simplified name, `name.replace(/\W/g, "")` (the system's internal `simplifySkillName`, also the key in
  `actor.system.skills`), so a mark survives a skill item that gets a new id. A key whose skill was deleted is harmless.
  Remove marks with `unsetFlag`, which uses the right deletion syntax for the Foundry version.
- The skill level is the skill item's `system.value` (default −3). Training writes only that field.
- The module never writes in `system.finances` or `system.financeValues`. (Ledger adds an "adjustment" entry to its
  history when money changes outside Ledger; this module must never cause one.)

## Rules (decided)

- **Marks** come from the system's chat flags on a roll message: `twodsix.crit` 1 or 2 (natural 12/2, or Effect ≥ +X /
  ≤ −X where X is the setting `absoluteCriticalEffectValue`), handled only by the active GM
  (`game.users.activeGM?.isSelf`). The skill: `Skill` rolls use `twodsix.itemUUID`; `Item`, `Attack`, `Spell` and
  `PsionicAbility` use that item's `system.skill`. No mark for `Characteristic`, `Unknown`, `ShipWeapon`, `ShipAction`,
  for rolls without a skill, for the Untrained skill (id in `actor.system.untrainedSkill`, or flag
  `twodsix.untrainedSkill`), for any skill with `system.value < 0`, for actors that are not `traveller`, or when the
  skill is already marked. Ship actions without a component are `Skill` rolls and get marks.
- **The mark card** is a message of its own, with the same visibility as the roll (whisper and blind copied), with Undo
  for the GM and the actor's owners.
- **Training:** target level 0 from untrained, else level + 1. Difficulty 6+ from untrained, else 8 + level × 2. Study
  time max(1, target) × 8 weeks. Characteristic DM (default EDU, from `actor.system.characteristics.<key>.mod`, which is
  based on the current value, damage included) and a situation/mentor DM. A mark gives DM +1, and a successful marked
  roll took a week less. The mark is used up by the roll whatever the outcome (also if the GM declines).
- **Raising the skill:** with `trainingNeedsGmApproval` on (default), a successful player roll waits for the GM's
  Approve or Decline on the card; a roll made by the GM, or any roll with the setting off, raises the skill at once. Undo
  is there after a raise, and works only while the skill is still at the trained level.

## Facts about twodsix (verified in 7.7.2)

- Skill items: type `skills`; `system.value`, `characteristic`, `difficulty`, `rolltype`, `trainingNotes`, `groupLabel`.
- `getUntrainedSkill()` looks for the id in `actor.system.untrainedSkill` first, then the localized name "Untrained",
  then the flag `twodsix.untrainedSkill`.
- `actor.system.skills` is a Proxy: per key the max of the skill and the Untrained value, with active effects.
- Gear and weapons point at their skill with `system.skill` (id) and `system.associatedSkillName`. Spells and psionic
  abilities have `system.skill` too.
- Roll message flags (`TwodsixDiceRoll.sendToChat`): `twodsix.crit`, `effect`, `rollClass`, `itemUUID` (the skill for a
  skill roll, the item for an item roll), `actorUUID` (a token actor's uuid for unlinked tokens), `tokenUUID`.
- A skill chosen instead in the roll dialog (`rollModifiers.selectedSkill`) is **not** in the flags. The module follows
  the flags (see BACKLOG.md).
- Characteristic keys: `strength`, `dexterity`, `endurance`, `intelligence`, `education`, `socialStanding` (not STR...).
- The sheet's skill rows: `.item.skill[data-item-id]` in `actor-skills.hbs` and `actor-skill-item.hbs`, each a CSS grid
  `.skill-container` with 8 fixed columns; the last one holds the edit and delete icons. Only the traveller sheet uses
  these rows; the NPC sheet (also type traveller) has a compact list with other markup.
- The chat render hook in v14 is `renderChatMessageHTML`.

## Things that have bitten us (lessons from Ledger)

- **Hook order.** The system's `_preUpdate` runs before `preUpdate*` hooks, so a hook sees the system's rewrite.
- **Settings menus** must be an ApplicationV2 or FormApplication subclass, or the button does not appear.
- **Other modules' flags:** read them with `actor.flags?.[id]`, not `getFlag`, which throws for a module that is not
  active.
- **The sheet renders often.** Everything added by a render hook must be added again at every render, and never twice.
- **Two sheets.** The sheet can be the system's own or Ledger's subclass. Test with both.
- **Installing dependencies in the twodsix repo's sandbox** (not this repo): `pnpm install --frozen-lockfile` fails on
  `foundry-vtt-types` (403). Remove that line from `package.json`, run `pnpm install --no-frozen-lockfile`, then
  `git checkout package.json pnpm-lock.yaml`. This repo has no such dependency: `pnpm install` works. Use pnpm, not npm.

## Working

- Before every commit: `npx vitest run` and `npx eslint .` must be clean. New logic gets a test in `tests/`.
- Test in a real Foundry with `dev/advancement-switch.sh local` (links the module folder; reload with F5), `github` to go
  back, `status` to see which is active. Hooks and sheet code are not covered by unit tests.
- Every visible text goes in both `lang/en.json` and `lang/sv.json`, under `TWODSIX_ADVANCEMENT`. Short and plain, no
  exclamation marks.
- Changes go in `CHANGELOG.md` under `## Unreleased`; the manual (`MANUAL.md`) is updated with them, not at release time.
- CSS: every class has the prefix `ta-` and is limited to the module's own elements. Colours follow the sheet's theme:
  mix with `currentColor`. Colour roles as Ledger's Inventory: blue `#2b6cb0` selected/active, green
  `var(--s2d6-crit-success)` success, amber `#b7791f` warning, red `var(--s2d6-crit-fail)` failure, muted text
  `color-mix(in srgb, currentColor 70%, transparent)`. Pills with `border-radius: 1em`, small buttons with a 1px border in
  `currentColor` 30 %, Font Awesome `fa-solid` icons with `data-tooltip`. Row icons at the right end, in boxes of the same
  width (1.3em, 3px gap). Use `HTMLElement`, not jQuery.

## Decided against

Do not propose these again unless Mårten brings them up.

- Reading the skill name from the roll's detail table (the chat flavor) when the flags do not say which skill was used
  (ship components, a skill chosen in the roll dialog). It depends on the system's HTML.
- An "Apply +1 skill level" button for the player, and a checkbox in the dialog for it. Replaced by raising at once or
  the GM's approval (setting `trainingNeedsGmApproval`).
- Giving the mark back when the GM declines a training roll. The mark is used up by the roll whatever the outcome.
- Marks and the Train button on the NPC sheet. It lists skills in another way, and is not needed.

## Releasing

Follow `dev/RELEASING.md` in order. In short: test in Foundry, vitest and eslint clean, rename `## Unreleased` in the
changelog, update `MANUAL.md` including the line `**Applies to version: <version>**`, set `version` and the `download`
URL in `module.json`, push, then tag `advancement-v<version>` on that commit. The tag runs
`.github/workflows/advancement-release.yml`, which stops if the changelog, manual or module.json do not match.
