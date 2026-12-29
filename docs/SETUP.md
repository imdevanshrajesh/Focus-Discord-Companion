# Setup & Installation Guide

Everything you need to install **Focus**, connect Discord Rich Presence, configure **Vencord** / **BetterDiscord** paths, and set up **Webhook Studio**.

---

## 1. Download Prebuilt Installers

Grab the latest release for your platform from [**GitHub Releases**](https://github.com/imdevanshrajesh/Focus-Discord-RPC/releases/latest):

| Platform | 🖥️ Desktop App |
|---|---|
| 🍎 **macOS (Apple Silicon)** | `Focus_*_aarch64.dmg` |
| 🍏 **macOS (Intel)** | `Focus_*_x64.dmg` |
| 🪟 **Windows (64-bit)** | `Focus_*_x64-setup.exe` / `.msi` |
| 🐧 **Linux (x64)** | `Focus_*.AppImage` / `.deb` / `.rpm` |

### First-Launch Tips

- **macOS:** If Gatekeeper blocks opening an unnotarized build, open **System Settings → Privacy & Security → Open Anyway**, or run:
  ```bash
  xattr -cr /Applications/Focus.app
  ```
- **Linux AppImage:** Make the AppImage executable first:
  ```bash
  chmod +x Focus_*.AppImage && ./Focus_*.AppImage
  ```

---

## 2. First-Time App Setup

> 💬 **Requirement:** Keep the **Discord desktop app** open so Focus can connect over local IPC for Rich Presence.

1. **Launch Focus** Desktop App.
2. **Choose how to initialize your profiles:**
   - **⚡ Import DCRP Preset Pack** — 1-click import of 7 ready-to-use profiles (*Watching anime*, *Miku*, *Studying*, *Gaming*, *Just online*, *Coding*, *Recording*) with GIFs, Verified badge, buttons, and anime/game presets.
   - **🎨 Create a Custom Profile** — set a custom name, accent color, GIF URL, and Discord **Application ID** from the [Discord Developer Portal](https://discord.com/developers/applications).
3. **Start a Pomodoro session** — your timer, task label, and Discord Rich Presence status update live.

---

## 3. Client Mod Manager Setup (Vencord & BetterDiscord)

Focus automatically detects official local mod directories without modifying Discord's `app.asar` or injecting JavaScript:

| Mod | Windows | macOS | Linux |
|---|---|---|---|
| **Vencord** | `%APPDATA%\Vencord` | `~/Library/Application Support/Vencord` | `~/.config/Vencord` *(and Flatpak Discord config)* |
| **BetterDiscord** | `%APPDATA%\BetterDiscord` | `~/Library/Application Support/BetterDiscord` | `~/.config/BetterDiscord` *(and Flatpak Discord config)* |

### Custom or Portable Mod Folders
If you use a non-standard or portable installation:
1. Open **Settings → Client Mod Folders**.
2. Click **Browse** next to **Vencord folder override** or **BetterDiscord folder override** (or select `stable` / `ptb` / `canary` for BetterDiscord data).
3. Return to the **Mods** tab — Focus refreshes detection automatically.

### Safety & Backups
- Before overwriting `settings.json`, `themes.json`, or `plugins.json`, Focus writes an atomic `.bak` backup alongside the file and preserves all unknown keys.
- If a JSON config file is malformed on disk, Focus refuses to overwrite it and displays a **Restore from `.bak`** banner.

---

## 4. Webhook Studio Setup

1. In Discord, open **Server Settings → Integrations → Webhooks → New Webhook** and copy the Webhook URL.
2. Open the **Webhooks** tab in Focus and paste the URL into the masked Webhook Target Bar (optional: enter a numeric `Thread ID`).
3. Build messages using the **Visual Builder** or **Raw JSON** editor with live Discord preview.
4. Click **Presets** to save reusable message templates locally.

> 🔒 **Privacy Note:** Saved webhook URLs are stored locally on your device (`webhook-targets-local.json`) and are **never** included in exported JSON message templates/presets or written to plaintext logs.

---

## 5. Build From Source

See the [**Developer & Build Guide**](DEVELOPMENT.md) for prerequisites, Cargo/Tauri commands, test suites, and local storage paths.
