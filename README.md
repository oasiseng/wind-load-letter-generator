# Wind Load Letter Generator

A single-file browser tool that generates a draft wind-pressure certification letter for residential fenestration permitting in Florida, based on [ASCE 7-22](https://www.asce.org/publications-and-news/asce-7) Components & Cladding (Chapter 30, Part 1) wind loads.

You fill in the project info on the left, the letter renders live on the right, and you print to PDF. **The output is a draft template only. It is not engineering certification, and it must be reviewed, modified as needed, and sealed by a licensed Professional Engineer before use on any permit submittal.**

---

## ⚠️ Scope and Limitations — Read This First

**v1.0 is intentionally narrow.** This version is built for the simplest, most common Florida residential permitting case and nothing else:

- **Single-family detached residences**
- **Single-story only** (typical mean roof heights under ~20 ft)
- **Rectangular building plans** with simple gable or hip roofs
- **Enclosed buildings** (per ASCE 7-22 §26.12)
- **Flat or near-flat sites** with no topographic effects (Kzt = 1.0)
- **Wall-mounted fenestration only** — windows, entrance doors, sliding glass doors, storefront/sidelite assemblies, curtain wall, louvers, garage doors, hurricane shutters

### Out of scope for v1.0 (do NOT use this tool for these)

- Multi-story buildings of any kind (residential or commercial)
- Buildings with mean roof height above ~30 ft (above 60 ft the tool refuses to calculate: a different figure, Fig. 30.4-1, governs there)
- Complex roof geometries (multi-level, monoslope, hip-and-valley with mansards, etc.)
- Non-rectangular building plans
- Open buildings (carports, open pavilions, etc.) — not calculated. The wall figure used here (Fig. 30.3-1) does not cover open buildings, and v1.1 no longer offers an "open" setting
- Partially enclosed buildings (warehouses with large unprotected openings, etc.) — the pressures can be calculated (GCpi = ±0.55), but the boilerplate language in this letter is not written for them
- Skylights, roof-mounted components, or any roof zone (1/2/3) calculations — this version only computes wall zones (4/5)
- Sites with topographic effects (Kzt > 1.0) — hills, escarpments, ridges
- Sites in special wind regions (mountainous terrain, gorges)
- Any structure outside Florida or any jurisdiction not using FBC 2023 / ASCE 7-22. Florida permit applications submitted on or after December 31, 2026 fall under the 9th Edition: this letter cites the 8th
- Anything requiring an engineering review more substantive than a fenestration product approval comparison

If your project falls outside the above scope, **do not use this tool**. Use a full structural analysis package and have a licensed PE perform the engineering directly. See [Need a sealed letter?](#need-a-sealed-letter) below.

---

## What it does

- Computes ASCE 7-22 Components & Cladding wind pressures for the project site, including the 16 psf minimum net pressure of §30.2.2
- Checks each listed product's rated design pressure against the required pressures. The approval statements print only when every listed product meets them; otherwise every page is marked **NOT VERIFIED** and the statements are withheld
- Builds an 8-page letter template covering: cover letter and intro, site/aerial images and product info, wind design parameters and required design pressures, engineering approval summary and limitations, documentation list with PE sign-off block, an exhibit cover page, and a two-page detailed wind calculation walkthrough showing every step of the math
- Adapts the descriptive language throughout the letter based on the system types in the project (windows, doors, storefronts, etc.)
- Reports all pressures in either **ASD** or **LRFD** basis consistently, with automatic conversions for manufacturer DPs listed at a different basis
- Lives entirely in the browser — nothing is uploaded, no server, no account, no internet required after loading the page once

---

## Versioning

**v1.2 (current).** Same scope and same required pressures as v1.1. Changes:

- **Fixed:** the signs typed in a product rating are kept. v1.1 took the first number as positive and the second as negative, so `-25/+40` was checked and printed as +25/-40 and the approval statements could print for it
- **Fixed:** digits of a product number are never read as a pressure. v1.1 read `SH700 40` as +700/-40
- **Changed:** a rating is read only when the whole entry is one + value and one - value, in either order, or one ± value. `±50` now works; unsigned entries such as `45/55` or `45/-55` are NOT CHECKED
- **Fixed:** the page 1 certification wording and the seal box are also replaced with draft wording until every listed product meets the required pressures
- **Fixed:** converted ratings are printed to 0.01 psf, rounded down. 10.26 psf used to print as 10.3 beside a 10.3 psf requirement it did not meet
- **Fixed:** a blank, zero, or negative Kzt, Ke, or Kd is refused. v1.1 replaced a blank or zero with 1, 1, or 0.85 without saying so

**v1.1.** Same scope as v1.0. Changes:

- **Fixed:** the velocity pressure coefficient in Exposure B below 30 ft. v1.0 held the height at 30 ft (Kh = 0.689); ASCE 7-22 Table 26.10-1 uses 15 ft in every exposure for components and cladding (Kh = 0.573 at 15 ft). The 0.70 footnote of that table applies to Chapter 28 only. v1.0 pressures were about 20% high for a 15 ft building in Exposure B
- **Fixed:** the 16 psf minimum net pressure of §30.2.2 is now applied (at strength level, before the 0.6 ASD factor). v1.0 had no minimum
- **Fixed:** the letter no longer states that a product meets the required pressures unless it does. Each product's rated DP is compared with the required pressures; if any product is short, or its DP cannot be read as `+pos/-neg psf`, the approval statements are replaced and every page is marked NOT VERIFIED
- **Fixed:** mean roof height over 60 ft is refused. v1.0 kept using the low-rise wall figure above 60 ft, which understates Zone 5
- **Fixed:** the roof slope must be entered. v1.0 read a blank as 0°, which takes the 10% wall reduction
- **Fixed:** headline pressures are rounded up in magnitude to 0.1 psf. v1.0 rounded to the nearest whole psf, so 12.28 psf printed as 12 psf
- **Changed:** the "Open" enclosure setting is removed and "Partially open" (GCpi = ±0.18) is added
- **Changed:** the starting product has no design pressure (v1.0 started with a placeholder `+45/-55 psf`). A new letter is NOT VERIFIED until a rating is entered
- **Fixed:** Reset restores the dropdowns and the product list. In v1.0 it blanked the dropdowns, the page then stopped with an error, and the previous letter stayed on screen

**v1.0.** Single-family detached residential, single-story, simple geometry. Wall zones 4 and 5 only. Enclosed buildings only. Flat terrain only.

**v2.0 (planned).** Will extend to multi-story residential and light commercial, complex roof geometries, roof zone pressures (zones 1/1'/2/2'/3), topographic factor handling, and a broader system-type library. No release date.

The tool will display the current version in the form panel subtitle so you can verify what you're using.

---

## Quick start

1. Download `wind_letter_generator.html` from this repo
2. Open it in Chrome or Edge (double-click the file, or right-click → Open With → Chrome). Firefox and Safari work but Chrome/Edge handle print rendering most reliably
3. Fill in the form on the left. The letter on the right updates as you type
4. Print using the green button at the bottom of the form (or `Ctrl+P` / `Cmd+P`). Choose **Save as PDF** as the destination, make sure **Background graphics** is checked
5. **Have a licensed PE review the output, modify as needed, and apply the seal and signature** — there is a clearly marked box on the signature page for the seal

No installation, no build step, no dependencies. The file is portable.

---

## Wind speed lookup

The tool requires you to enter the ultimate design wind speed (V) for the project location. Two free tools you can use:

- **[ASCE 7 Hazard Tool](https://ascehazardtool.org)** — the official ASCE site. Pick "Wind", "ASCE 7-22", the risk category, drop a pin on the site, and it returns the wind speed. This is the authoritative source.
- **[windcalculations.com](https://windcalculations.com)** — free wind-speed lookup tool with FL-specific defaults. Maintained by Oasis Engineering. Faster for typical FL projects.

Both will give you the same number for any FL site. Use whichever is more convenient.

---

## ASD vs LRFD — quick primer

This matters because if you mix bases, the comparison between site pressures and manufacturer DPs is meaningless.

**ASCE 7-22 produces ultimate (strength-level / LRFD) wind pressures.** That's how the standard works.

**Florida Product Approvals usually list design pressures in ASD (allowable stress design).** That's the industry convention.

These two are **not directly comparable** without conversion. Per ASCE 7-22 §2.4.1:

```
W_ASD = 0.6 × W_strength
```

So a strength-level wind pressure of 50 psf is equivalent to 30 psf in ASD. A manufacturer DP of 90 psf (ASD) is equivalent to 150 psf at strength level.

### What the tool does about it

The **Pressure reporting basis** selector controls what basis every pressure in the letter is reported in. Set it to ASD (default) and every reported number — the headline DP, the zone table on page 3, the calc table on page 7b — is multiplied by 0.6 internally and labeled "(ASD)".

For each product, you tell the tool which basis the manufacturer used (the "Listed DP basis" dropdown). If it matches the letter basis, the DP is shown as-is. If it differs, the tool converts and prints both values, bolding the one used for comparison.

The tool then compares that value with the required pressures printed in the letter and writes **MEETS** or **DOES NOT MEET** on the product's design-pressure line. Enter the DP with its signs, as `+pos/-neg psf` (either order) or `±value psf`. "DP" in front is allowed with a space or colon after it (`DP +45/-55`); anything else, including unsigned numbers or an entry with a product number in it, is reported as **NOT CHECKED**. The comparison is numeric only: size limits, anchorage, and every other condition of the product approval remain the engineer's check.

**Rule of thumb for FL residential:** set the letter to **ASD** and set each product's listed basis to **ASD**. That matches Florida Product Approval convention and what reviewers expect.

---

## Disclaimer

**THIS SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.**

- This tool produces a **draft letter template only**, not engineering certification. The output is not valid as a permit submittal until reviewed, edited as needed, and sealed by a licensed Professional Engineer who has independently verified all inputs, calculations, and conclusions
- Wind pressure calculations use ASCE 7-22 Components & Cladding methodology for wall zones (4 and 5). The implementation has been spot-checked against published reference values but has not been independently audited or certified
- No warranty is made regarding the accuracy, completeness, fitness for any particular purpose, or compliance with any building code, jurisdiction, or product approval
- The user (and any sealing engineer) is solely responsible for verifying every input, every output number, every code reference, and every word of boilerplate language for accuracy and applicability to the specific project
- This tool does not constitute engineering services, an engineer-client relationship, or a substitute for a licensed Professional Engineer's independent judgment
- Use of this tool does not create any obligation or liability on the part of the authors, contributors, or Oasis Engineering LLC

**If you are not a licensed Professional Engineer and you are using this output for a permit submittal, you are likely engaging in the unauthorized practice of engineering, which is illegal in every U.S. state. Don't do that. Hire a PE.**

---

## Need a sealed letter?

If you are a contractor, homeowner, or building official looking for a sealed wind-pressure letter for a Florida project — or if your project falls outside the v1.0 scope above — Oasis Engineering provides sealed wind calculation services across all 50 states (currently licensed in 37):

- [oasisengineering.com](https://oasisengineering.com) — main firm site
- [windcalculations.com](https://windcalculations.com) — wind-specific service hub with calculators and tools
- [floridawindcalcs.com](https://floridawindcalcs.com) — FL-specific wind letter service

Typical turnaround for residential FL wind letters is 24–48 hours. Multi-state, multi-story, container homes, manufactured homes, solar, and other specialty wind analysis available.

---

## License

This project is released under the [MIT License](LICENSE). You are free to use, modify, and redistribute it. The license does **not** waive the requirement that engineering work be performed and sealed by a licensed PE.

---

## Contributing

This project is published as a public reference implementation. **Pull requests, feature requests, and support requests are not accepted.** See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

If you want a tool tailored to a specific scope, an extension to multi-story or commercial work, or a sealed letter for an actual project, contact Oasis Engineering directly using the links above.

---

## Tech notes

- **Single HTML file.** All HTML, CSS, and JavaScript are contained in `wind_letter_generator.html`. No build step, no dependencies, no internet required at runtime (only on initial load for Google Fonts, which degrades gracefully if blocked)
- **Runs entirely in the browser.** No data leaves the device. Project info, manufacturer products, uploaded images — all stay local. Safe for use with confidential project data
- **Calculation engine.** Implemented from scratch following ASCE 7-22 Chapter 30 Part 1. Reference check: V=160 mph, Exposure C, h=30 ft, θ=4.76°, A=50 sf → Zone 4: +52.92 / -57.84 psf, Zone 5: +52.92 / -66.52 psf (strength level). Second check: V=115 mph, Exposure B, h=15 ft, θ=5°, A=20 sf → Kh=0.5729, qh=19.40 psf, Zone 4: +17.02 / -18.50 psf, Zone 5: +17.02 / -22.16 psf (strength level); the same building at 90 mph is governed by the 16 psf minimum
- **Tests.** `node test/wind-letter.test.js` runs the page's own script against hand-calculated values and checks the letter text. `node --test` runs it together with `test/ratings.test.js`, which checks how product ratings are read. No dependencies. The rating logic is one block shared with the [window worksheet](https://github.com/oasiseng/fl-window-worksheet); change both together
- **Browser support.** Best on Chrome and Edge (Chromium-based). Firefox and Safari work but print rendering of the background swoosh decoration may be inconsistent

---

## Repository structure

```
wind-letter-generator/
├── README.md                       this file
├── LICENSE                         MIT license text
├── CONTRIBUTING.md                 contribution policy (short version: no)
├── test/wind-letter.test.js        regression tests (node, no dependencies)
├── test/ratings.test.js            product rating tests (node --test, no dependencies)
└── wind_letter_generator.html      the tool — just open in a browser
```
