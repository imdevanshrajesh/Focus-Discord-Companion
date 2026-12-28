# Terminal Edition (`focus-cli`)

`focus-cli` is a cross-platform interactive terminal timer with native Discord Rich Presence IPC (Windows named pipes & macOS/Linux Unix sockets). It shares the exact same local `settings.json` file as the Focus Desktop App.

## Commands

```bash
focus-cli                        # Launch interactive terminal timer
focus-cli setup                  # Run first-time setup wizard
focus-cli import-dcrp            # Import the DCRP preset pack (7 profiles + anime)
focus-cli config-path            # Show local settings.json path
focus-cli profile list           # List saved local profiles
focus-cli profile add            # Create and save a new local profile
focus-cli profile use <name|id>  # Switch active profile
focus-cli profile remove <name>  # Delete a saved profile
focus-cli uninstall              # Uninstall focus-cli (and optionally local data / Desktop App)
```

Pass `--config <path>` to use a custom `settings.json` path.

## Interactive Shortcuts

| Key | Action |
|---|---|
| `Space` / `s` | Start / Pause |
| `r` | Reset phase |
| `n` | Skip to next phase |
| `1` / `2` / `3` | Switch between Focus / Short Break / Long Break |
| `p` | Profiles (Switch, Create, Import DCRP Pack, Edit, Delete) |
| `t` | Set current task |
| `a` | Anime library (available when a Watching profile is active) |
| `d` | Toggle Discord Rich Presence On / Off |
| `c` | Timer settings |
| `w` | Re-run first-time setup wizard |
| `u` | Uninstall Focus |
| `q` | Save, clear Discord presence, and quit |
