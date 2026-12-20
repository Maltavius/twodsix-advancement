# Twodsix Advancement: manual

**Applies to version: 0.1.0**

> This manual is kept up to date with every release. The release workflow refuses to publish a version whose number is
> not on the line above, so update the text first and the number last. See `dev/RELEASING.md` for the checklist.

> **In development.** Version 0.1.0 is not released yet. The rules, the settings, automatic marks and the mark card are
> in place; the controls on the sheet and the training dialog are being built. Remove this note at release.

## Contents

1. [What the module is](#1-what-the-module-is)
2. [Installing and updating](#2-installing-and-updating)
3. [Marks](#3-marks)
4. [Training](#4-training)
5. [The GM's approval](#5-the-gms-approval)
6. [Settings](#6-settings)
7. [Data, permissions and compatibility](#7-data-permissions-and-compatibility)
8. [Troubleshooting](#8-troubleshooting)

---

## 1. What the module is

Twodsix Advancement adds skill advancement in Dragonbane style to the Twodsix system. Characters improve the skills they
actually use:

- A **critical roll** marks the skill that was used.
- Between adventures, a character **trains** a skill. The training roll is easier with a mark, and a successful roll
  raises the skill one level.

The module has no sheet of its own. It adds a mark and a Train button to every skill row of the traveller sheet, both on
the system's own sheet and on the Twodsix Ledger sheet.

## 2. Installing and updating

In Foundry, **Add-on Modules → Install Module**, paste the manifest URL and install:

```
https://raw.githubusercontent.com/Maltavius/twodsix-advancement/main/module.json
```

Then activate the module in the world (**Manage Modules**). Updates come with **Check for Update** as for other
modules.

Requirements: Foundry VTT v14 and Twodsix 7.7.0 or later.

## 3. Marks

A skill has at most one mark at a time.

### When a skill gets a mark

A roll marks a skill when all of these hold:

- The roll is **critical**: a critical success or failure as the system shows it, which is a natural 12 or 2, or an
  Effect of at least +6 or at most −6. The limit 6 is the system's setting for critical Effect, so it follows the rules
  you play with.
- It is a skill roll, or a roll with an item, weapon or spell that is linked to a skill. Characteristic rolls give no
  mark.
- The skill is **trained**: its level is 0 or more. Skills below 0 and the Untrained skill give no mark.
- The character is a traveller (not a robot or animal).
- The skill has no mark already.

Ship actions made from a crew position with a skill (for example Land from the Pilot position) are skill rolls and give
marks. Rolls with a ship component (weapons and other components) give no mark, since the roll does not say which skill
was used. Set the mark by hand instead.

If a player picks another skill in the roll dialog, the mark goes to the skill the roll started with: the skill that was
clicked, or the skill linked to the item.

### The mark card

When a skill gets a mark, a small card in the chat says so: the skill, and whether it was a critical success or failure
with its Effect. It has the same visibility as the roll: a whispered or blind roll gives a whispered or blind card.

The GM and the character's owners can press **Undo** on the card to take the mark away. When the mark is gone (undone,
removed on the sheet or used by training), the card says **The mark is removed** instead. Each player sees the card in
their own language.

### Marks on the sheet

Every skill row on the traveller sheet has a check mark at the right end, among the system's own icons:

- **Blue**: the skill is marked. Click to remove the mark.
- **Faint**: no mark. Click to set one by hand.

Above the list, a broom icon removes all marks of the character after you confirm. It is shown only when the character
has marks.

## 4. Training

Press the **Train** button (graduation cap) on a skill row. The dialog shows:

- **Characteristic**: the characteristic whose DM is added (EDU by default; STR, DEX, END, INT, EDU or SOC). The DM is
  based on the current value, so damage lowers it.
- **Situation or mentor DM**: any other DM the GM allows (0 by default).
- A summary: the level the training gives, the difficulty, the study time, and the mark's bonus if the skill is marked.

| Current level | Trains to | Difficulty | Study time |
|---|---|---|---|
| untrained (below 0) | 0 | 6+ | 8 weeks |
| 0 | 1 | 8+ | 8 weeks |
| 1 | 2 | 10+ | 16 weeks |
| 2 | 3 | 12+ | 24 weeks |
| 3 | 4 | 14+ | 32 weeks |

The pattern goes on: the difficulty is 8 + the current level × 2, and the study time is 8 weeks per level trained to.

**A mark** gives DM +1 on the training roll, and if the roll succeeds the study took one week less (for example 16 weeks
→ 15 weeks). The roll uses up the mark whatever the outcome. A skill without a mark can be trained too, without the
bonus.

The roll is 2D6 + the characteristic DM + the mark's bonus + the other DM. A card in the chat shows the roll, the
difficulty, the study time and the outcome.

## 5. The GM's approval

With the setting **Training needs the GM's approval** on (the default), a successful training roll made by a player
waits for the GM. The card shows **Approve** and **Decline**, which only the GM sees:

- **Approve** raises the skill to the new level.
- **Decline** leaves the skill as it is. The mark is used up anyway.

If no GM is online, the card waits in the chat until a GM presses one of them. A training roll made by the GM is raised
at once. With the setting off, every successful roll raises the skill at once.

After a raise, the GM can press **Undo** on the card to set the skill back, as long as it is still at the level the
training gave.

## 6. Settings

Both settings are world settings: the GM sets them for the whole group in **Configure Settings → Twodsix Advancement**.

| Setting | Default | What it does |
|---|---|---|
| Mark skills on critical rolls | on | Off: rolls give no marks. Marks can still be set by hand on the sheet. |
| Training needs the GM's approval | on | See section 5. |

The module has no per-player settings.

## 7. Data, permissions and compatibility

- Marks are stored on the character, in the module's own flags (`flags.twodsix-advancement.marks`), one per skill, keyed
  by the skill's name. A mark survives if the skill item is deleted and created again with the same name.
- Training changes only the skill's level (`system.value`). The module changes nothing else on the character.
- Automatic marks are written by the GM's client, so a GM must be online when the roll is made.
- The module can be switched off and on again. Nothing breaks, and the marks are still there when it comes back.
- It works with the system's own traveller sheet and with the Twodsix Ledger sheet, and needs neither Ledger nor any
  other module. The NPC sheet shows no marks or Train buttons (it lists skills in another way).

## 8. Troubleshooting

- **A critical roll gave no mark.** Check that the skill is at level 0 or more, that it had no mark already, that the
  setting is on, and that a GM was online. Rolls with a ship component, and characteristic rolls, give no mark.
- **The mark went to the wrong skill.** The player probably picked another skill in the roll dialog. Move the mark by
  hand on the sheet.
