# DCRP Integration & Presets

The [`DCRP/`](../DCRP/) folder contains the original standalone Python Discord Rich Presence tool (`main.py`, `copy.py`, and `setup.txt`). Those files are kept intact for anyone who wants to run the Python script directly.

## Using DCRP Inside Focus

Focus includes all of DCRP's profiles, artwork, verified badge, custom Discord buttons, and sub-presets as an **optional 1-click import**:

- **Desktop App:** Click **Import DCRP Preset Pack** on First-Time Setup, or **+ DCRP Pack** in **Settings → Local Profiles** (and **+ DCRP Anime Presets** in **Anime**).
- **Terminal CLI:** Run `focus-cli import-dcrp`, select option `2` in the setup wizard, or press `p` → `i` inside the terminal UI.

### Included Profiles & Sub-Presets

- **Watching anime** (`watching`) — includes *One Piece*, *Naruto*, and *Default anime GIF* presets plus *My Watchlist* / *AniList* buttons
- **Miku** — 7 quick-switch sub-activities (*Watching anime*, *Studying*, *Gaming*, *Just online*, *Coding*, *Recording*, *Just Miku*)
- **Studying** — custom GIF, *Playlist* & *Like Physics?* buttons
- **Gaming** — quick-switch presets (*Genshin Impact*, *Rocket League*, *Other Game*)
- **Just online** — custom GIF & social/playlist buttons
- **Coding** — custom GIF, *GitHub* & *Portfolio* buttons
- **Recording** — custom GIF & YouTube buttons

All imported profiles include DCRP's verified small badge (`Verified Status`), and can be customized or deleted anytime.

## Running the Standalone Python Script

If you prefer to run [`DCRP/main.py`](../DCRP/main.py) directly:

```bash
python3 -m venv DCRP/.venv
source DCRP/.venv/bin/activate
pip install pypresence
python DCRP/main.py
```

Ensure the Discord desktop app is running before starting the script.
