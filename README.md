<div align="center">

<img src="public/brand/buildkre/buildkre-symbol.svg" width="56" height="56" alt="BuildKRE Logo" />

# Focus

**The open-source Discord companion · Made by [BuildKRE](https://buildkre.com)**  
Rich Presence Pomodoro Timer · Vencord &amp; BetterDiscord Mod/Theme Manager · Discohook-Style Webhook Studio

[![Latest Release](https://img.shields.io/github/v/release/imdevanshrajesh/Focus-Discord-RPC?include_prereleases&label=Release&color=cf4e4e&style=for-the-badge)](https://github.com/imdevanshrajesh/Focus-Discord-RPC/releases/latest)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-1d1836?style=for-the-badge)](https://github.com/imdevanshrajesh/Focus-Discord-RPC/releases)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-23d160?style=for-the-badge)](LICENSE)

[📦 Setup &amp; Download](docs/SETUP.md) · [✨ Features](#-features) · [🛡️ Architecture &amp; Safety](#-architecture--safety) · [🎭 DCRP Presets](docs/DCRP.md) · [🛠️ Dev Docs](docs/DEVELOPMENT.md)

</div>

---

Focus brings your daily Discord workflow into one clean, local-first desktop app — combining a customizable **Pomodoro Rich Presence timer**, a **safe Vencord &amp; BetterDiscord mod/theme manager**, and a **Discohook-style Webhook Studio**.

> Looking to install or configure Focus? See the [**Setup &amp; Installation Guide →**](docs/SETUP.md)

---

## ✨ Features

### ⏱️ Pomodoro Timer &amp; Live Discord Rich Presence
- **Two-column desktop dashboard** with circular progress ring, phase switcher (`Pomodoro`, `Short Break`, `Long Break`), daily stats, and live Discord activity preview.
- **Custom Profiles &amp; DCRP Presets** — switch GIFs, verified badges, activity types (`Playing`, `Watching`, `Listening`, `Competing`), and custom RPC buttons per profile.
- **Watching Mode Anime Bar** — search AniList and equip shows with Wiki &amp; Trailer links when a Watching profile is active.
- **Mini &amp; Pin Modes** — shrink into an always-on-top `380×560` floating timer anytime.

### 🎨 Unified Client Mod &amp; Theme Manager (`Vencord` + `BetterDiscord`)
- **Cross-Platform Auto-Detection** — detects Vencord and BetterDiscord across Windows, macOS, and Linux (including Flatpak), with `Installed` / `Partial` / `Not Found` status badges and manual folder overrides in Settings.
- **Themes &amp; Cross-Mod Sync** — parses `@name`, `@author`, `@version`, and `@description` headers from `.theme.css` files, supports drag-and-drop import, Vencord remote `themeLinks`, and a **Sync Themes to Both** view.
- **Plugin Controls** — searchable toggles for Vencord (`settings.json`) and `.plugin.js` import/toggle/delete for BetterDiscord (`stable` / `ptb` / `canary`).
- **Syntax-Highlighted Custom CSS Editor** — edit `quickCss.css` or `custom.css` with **Save**, **Revert**, **Format**, and unsaved-change indicators.
- **Quick Actions** — open mod folders in Finder/Explorer/file manager, gracefully restart Discord, or jump to official installers if missing.

### 🪝 Webhook Studio (Discohook-Style Builder)
- **Split-Screen Builder &amp; Live Preview** — edit visually or in **Raw JSON** with real-time two-way sync and inline validation errors against a Discord dark-theme preview (`#313338` / `#2B2D31`, `APP` badge, timestamps, and live Markdown).
- **Full Embed Support** — manage up to 10 embeds with author, title/URL, description, 24-bit color picker, up to 25 fields each, thumbnail/image URLs, footer, ISO-8601 timestamp, and combined **6,000-character limit** warnings.
- **Rate-Limit &amp; Error Handling** — handles HTTP `429` `Retry-After` cooldown countdowns and surfaces Discord `400`/`404` field validation errors clearly.
- **Local Presets** — save, rename, load, and export clean JSON message templates locally.

---

## 🛡️ Architecture &amp; Safety

- **Zero Injection / Zero `app.asar` Edits:** Focus never modifies Discord's `app.asar`, never injects JavaScript into Discord, and does not copy or bundle Vencord or BetterDiscord source code.
- **Atomic `.bak` Backups:** Every JSON config write (`settings.json`, `themes.json`, `plugins.json`) writes atomically and creates a `.bak` backup first, preserving all unknown keys. Corrupted JSON never gets wiped and can be restored from `.bak` in one click.
- **100% Local &amp; Private:** No accounts, no analytics, and no cloud sync.

---

## ⚠️ Disclaimer

- **No Affiliation:** Focus is an independent open-source project licensed under **GPL-3.0**. It is **not affiliated with, endorsed by, or associated with Discord Inc., Vencord, or BetterDiscord**.
- **Webhook URL Security:** Webhook URLs grant posting access to your Discord channel. Any webhook URLs you choose to save in Focus are **stored locally on your device only**, are never included in exported JSON presets/templates, and are never written to plaintext logs.

---

## 📚 Documentation

- 📦 [**Setup &amp; Installation Guide**](docs/SETUP.md) — Downloads, Gatekeeper/AppImage tips, mod paths, and quick start
- 🎭 [**DCRP Presets &amp; Python Script**](docs/DCRP.md) — Built-in DCRP pack and standalone Python script
- 🛠️ [**Developer &amp; Build Guide**](docs/DEVELOPMENT.md) — Building from source, tests, storage paths, and CI releases

---

<div align="center">

GNU General Public License v3.0 · [LICENSE](LICENSE)

</div>
