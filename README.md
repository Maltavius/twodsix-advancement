# Twodsix Advancement

A Foundry VTT module for the [Twodsix](https://github.com/xdy/twodsix-foundryvtt) system (Traveller and Cepheus):
skill advancement in Dragonbane style, adapted to Traveller's Effect rules.

- A **critical roll** (Effect ±6 or a natural 2 or 12) marks the skill that was used. A skill has at most one mark.
- A **training roll** raises the skill one level. The mark gives DM +1, and a successful marked roll takes a week less
  of study. The mark is used up by the roll.
- On the traveller sheet every skill row gets a mark you can click and a Train button. Works with the system's own sheet
  and with Twodsix Ledger.
- The GM can approve successful training rolls before the skill is raised (a setting).
- English and Swedish.

See [MANUAL.md](MANUAL.md) for how it works.

## Requirements

- Foundry VTT v14
- Twodsix 7.7.0 or later (verified with 7.7.2)

## Installing

In Foundry, **Add-on Modules → Install Module**, and paste this manifest URL:

```
https://raw.githubusercontent.com/Maltavius/twodsix-advancement/main/module.json
```

The module keeps all its data in its own flags on the characters. It can be switched off and on again without losing
anything.
