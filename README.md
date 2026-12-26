# ID Lembur Overtime (1/173) (`id-lembur-calc`)

**Live App**: https://peterkuo.github.io/id-lembur-calc/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable statutory overtime (*lembur*) calculator for Indonesia (`ID` region only). Computes hourly overtime base (`1/173 × monthly wage`) and tier multipliers under **PP No. 35 Tahun 2021 (Pasal 31–34)** & **UU Cipta Kerja**.

> **Disclaimer**: For local estimation reference only — not official legal, tax, or payroll advice. Confirm exact overtime payouts with HR or Disnaker.

## Features

- **1/173 Hourly Base**: Instantly computes `1/173 × Upah Sebulan` (Gaji Pokok + Tunjangan Tetap), with an optional **75% Combined Wage Rule** toggle in Help (`?`) per Pasal 32 when non-fixed allowances are present and fixed pay is below 75% of total pay.
- **5-Day & 6-Day Workweek Schedules**:
  - **Workday (`Hari Kerja`)**: 1st hour `1.5×`, 2nd+ hours `2×` (statutory cap notice at >4h/day).
  - **Rest / Holiday (`Hari Istirahat / Libur Resmi`)**:
    - **5-day schedule**: hours 1–8 `2×`, 9th hour `3×`, 10th+ hours `4×` (cap 12h/day).
    - **6-day schedule**: hours 1–7 `2×`, 8th hour `3×`, 9th+ hours `4×` (cap 11h/day).
  - **Shortest-Day Holiday (`Hari Kerja Terpendek`)**: 6-day schedule hours 1–5 `2×`, 6th hour `3×`, 7th+ hours `4×` (cap 9h/day).
- **Interactive Multiplier Chart**: Pure inline SVG bar chart showing each overtime hour's multiplier (`1.5×` / `2×` / `3×` / `4×`) and statutory daily cap markers; tap bars directly to adjust hours.
- **100% Local & Offline**: Preferences and inputs stay in browser `localStorage` on your device. Zero tracking of inputs, zero runtime CDN dependencies.
- **Languages**: Supports Indonesian (`id`) and English (`en`) UI per `(A)`-class region-specific rules (`ID`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/id-lembur-calc/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
