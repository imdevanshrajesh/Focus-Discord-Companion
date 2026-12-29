# Developer & Build Guide

Technical reference for building Focus from source, running tests, and understanding local persistence and releases.

## Prerequisites

- [Node.js 22+](https://nodejs.org/)
- [Rust](https://rustup.rs/)
- Platform dependencies for Tauri:
  - **macOS:** Xcode Command Line Tools (`xcode-select --install`)
  - **Windows:** Microsoft C++ Build Tools & WebView2
  - **Linux (Debian/Ubuntu):**
    ```bash
    sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf libgtk-3-dev libssl-dev
    ```

## Build & Run Commands

```bash
git clone https://github.com/imdevanshrajesh/Focus-Discord-RPC.git
cd Focus-Discord-RPC
npm install
```

- **Run Desktop App (dev):** `npm run tauri:dev`
- **Build Desktop App installers:** `npm run tauri:build`

## Tests & Checks

```bash
npm test
npm run typecheck
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
```

## Local Storage Locations

Focus reads and writes its local settings, saved webhook targets, and presets in your OS app data directory:

- **macOS:** `~/Library/Application Support/com.focus.rpc/`
- **Windows:** `%APPDATA%\com.focus.rpc\`
- **Linux:** `~/.local/share/com.focus.rpc/` (or `$XDG_DATA_HOME/com.focus.rpc/`)

## Automated GitHub Releases

Every push to `main` or version tag (`v*`) triggers [`.github/workflows/release.yml`](../.github/workflows/release.yml), which builds and publishes installers for **macOS** (`.dmg`, `.app.tar.gz`), **Windows** (`.exe`, `.msi`), and **Linux** (`.AppImage`, `.deb`, `.rpm`) to [Releases](https://github.com/imdevanshrajesh/Focus-Discord-RPC/releases).
