<div align="center">

<img src="src-tauri/icons/128x128.png" width="112" height="112" alt="Focus Logo" />

# Focus

**A modern Pomodoro timer with live Discord Rich Presence**  
Available as a **Desktop App** & **Terminal CLI (`focus-cli`)** for **macOS**, **Windows**, and **Linux**.

[![Latest Release](https://img.shields.io/github/v/release/imdevanshrajesh/Focus-Discord-RPC?include_prereleases&label=Release&color=cf4e4e&style=for-the-badge)](https://github.com/imdevanshrajesh/Focus-Discord-RPC/releases/latest)
[![Platforms](https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-1d1836?style=for-the-badge)](https://github.com/imdevanshrajesh/Focus-Discord-RPC/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-23d160?style=for-the-badge)](LICENSE)

[⬇️ Download](#-download) · [🚀 Quick Start](#-quick-start) · [✨ Features](#-features) · [⌨️ CLI Guide](docs/CLI.md) · [🎭 DCRP Presets](docs/DCRP.md) · [🛠️ Dev Docs](docs/DEVELOPMENT.md)

</div>

---

> 💬 **Requirement:** Keep the **Discord desktop app** open so Focus can update your Rich Presence status in real time.

## ⬇️ Download

Grab the latest prebuilt installers from [**GitHub Releases**](https://github.com/imdevanshrajesh/Focus-Discord-RPC/releases/latest):

| Platform | 🖥️ Desktop App | ⌨️ Terminal CLI |
|---|---|---|
| 🍎 **macOS (Apple Silicon)** | `Focus_*_aarch64.dmg` | `focus-cli-macos-arm64.tar.gz` |
| 🍏 **macOS (Intel)** | `Focus_*_x64.dmg` | `focus-cli-macos-x64.tar.gz` |
| 🪟 **Windows (64-bit)** | `Focus_*_x64-setup.exe` / `.msi` | `focus-cli-windows-x64.zip` |
| 🐧 **Linux (x64)** | `Focus_*.AppImage` / `.deb` / `.rpm` | `focus-cli-linux-x64.tar.gz` |

<details>
<summary>💡 First-open tips for macOS &amp; Linux</summary>

- **macOS:** If Gatekeeper blocks first launch, open **System Settings → Privacy & Security → Open Anyway**, or run:
  ```bash
  xattr -cr /Applications/Focus.app
  ```
- **Linux AppImage:** Make it executable first:
  ```bash
  chmod +x Focus_*.AppImage && ./Focus_*.AppImage
  ```

</details>

---

## 🚀 Quick Start

1. **Launch Focus** (Desktop App or `focus-cli`).
2. **Pick how to start:**
   - **⚡ Import DCRP Preset Pack** in 1 click — loads 7 ready-to-use profiles (*Watching anime*, *Miku*, *Studying*, *Gaming*, *Just online*, *Coding*, *Recording*) with GIFs, Verified badge, buttons, and anime/game presets.
   - **🎨 Create a Custom Profile** — set your own profile name, color, GIF, and Application ID from the [Discord Developer Portal](https://discord.com/developers/applications).
3. **Press Start** — your timer, task, and Discord Rich Presence update live.

---

## ✨ Features

| | Feature | Description |
|---|---|---|
| ⏱️ | **Pomodoro Dashboard** | Wide two-column desktop layout with circular progress ring, phase switcher, and session stats. |
| 🎮 | **Live Discord Preview** | Real-time Discord activity card with large GIFs, small verified badge, countdown timer, and custom buttons. |
| 📺 | **Watching Mode Anime Bar** | Search AniList, equip shows with Wiki & Trailer buttons — shown only when a **Watching** profile is active. |
| 🌟 | **Miku & Game Sub-Presets** | Quick-switch Miku activities and game presets right from the profile bar. |
| 📌 | **Mini & Pin Modes** | Shrink into a compact `380×560` always-on-top floating timer anytime. |
| ⌨️ | **Terminal Edition (`focus-cli`)** | Full interactive terminal timer that shares the exact same local `settings.json`. |
| 🔒 | **100% Local & Private** | No accounts, no tracking — your profiles and stats stay on your device. |

---

## 📚 More Documentation

- ⌨️ [**Terminal CLI Guide (`focus-cli`)**](docs/CLI.md) — Keyboard shortcuts, subcommands, and uninstalling
- 🎭 [**DCRP Presets & Python Script**](docs/DCRP.md) — Using the `DCRP/` script or importing its preset pack
- 🛠️ [**Developer & Build Guide**](docs/DEVELOPMENT.md) — Building from source, local storage paths, tests, and releases

---

<div align="center">

MIT License · [LICENSE](LICENSE)

</div>
