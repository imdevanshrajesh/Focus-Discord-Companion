use crate::fs_safe::{
    backup_path_for, classify_io_error, resolve_inside_root, restore_backup,
    write_text_with_optional_backup,
};
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::UNIX_EPOCH;

const MAX_READ_BYTES: u64 = 4 * 1024 * 1024; // 4 MiB safety cap

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModDetectionResult {
    #[serde(rename = "mod")]
    pub mod_id: String,
    pub status: String,
    pub detected_path: Option<String>,
    pub effective_path: Option<String>,
    pub is_overridden: bool,
    pub available_channels: Option<Vec<String>>,
    pub issues: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AllModsDetection {
    pub vencord: ModDetectionResult,
    pub betterdiscord: ModDetectionResult,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModFileEntry {
    pub file_name: String,
    pub full_path: String,
    pub content: String,
    pub modified_ms: u64,
    pub size_bytes: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModReadResult {
    pub exists: bool,
    pub content: String,
    pub has_backup: bool,
    pub full_path: String,
}

#[cfg(not(target_os = "windows"))]
fn home_dir() -> Option<PathBuf> {
    std::env::var_os("HOME").map(PathBuf::from)
}

fn candidate_mod_paths(mod_name: &str) -> Vec<PathBuf> {
    let mut paths = Vec::new();

    #[cfg(target_os = "windows")]
    {
        if let Some(appdata) = std::env::var_os("APPDATA") {
            paths.push(PathBuf::from(appdata).join(mod_name));
        }
    }

    #[cfg(target_os = "macos")]
    {
        if let Some(home) = home_dir() {
            paths.push(
                home.join("Library")
                    .join("Application Support")
                    .join(mod_name),
            );
        }
    }

    #[cfg(target_os = "linux")]
    {
        if let Some(xdg) = std::env::var_os("XDG_CONFIG_HOME") {
            paths.push(PathBuf::from(xdg).join(mod_name));
        }
        if let Some(home) = home_dir() {
            let default_cfg = home.join(".config").join(mod_name);
            if !paths.contains(&default_cfg) {
                paths.push(default_cfg);
            }
            // Flatpak Discord config paths
            paths.push(
                home.join(".var")
                    .join("app")
                    .join("com.discordapp.Discord")
                    .join("config")
                    .join(mod_name),
            );
            paths.push(
                home.join(".var")
                    .join("app")
                    .join("com.discordapp.DiscordCanary")
                    .join("config")
                    .join(mod_name),
            );
            paths.push(
                home.join(".var")
                    .join("app")
                    .join("com.discordapp.DiscordPTB")
                    .join("config")
                    .join(mod_name),
            );
        }
    }

    paths
}

fn find_detected_path(mod_name: &str) -> Option<PathBuf> {
    let candidates = candidate_mod_paths(mod_name);
    candidates.into_iter().find(|p| p.exists())
}

fn inspect_vencord(override_dir: Option<&str>) -> ModDetectionResult {
    let detected = find_detected_path("Vencord");
    let trimmed_override = override_dir
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(PathBuf::from);
    let is_overridden = trimmed_override.is_some();
    let effective = trimmed_override.or_else(|| detected.clone());

    let mut issues = Vec::new();
    let status = match &effective {
        None => "not_found".to_string(),
        Some(root) if !root.exists() => {
            if is_overridden {
                issues.push(format!("Custom folder not found: {}", root.display()));
            }
            "not_found".to_string()
        }
        Some(root) => {
            let themes = root.join("themes");
            let settings_dir = root.join("settings");
            let settings_json = settings_dir.join("settings.json");

            if !themes.is_dir() {
                issues.push("Themes folder missing (will be created on first import).".into());
            }
            if !settings_json.is_file() {
                issues.push("settings/settings.json not found yet.".into());
            }

            if issues.is_empty() {
                "installed".to_string()
            } else {
                "partial".to_string()
            }
        }
    };

    ModDetectionResult {
        mod_id: "vencord".into(),
        status,
        detected_path: detected.map(|p| p.to_string_lossy().into_owned()),
        effective_path: effective.map(|p| p.to_string_lossy().into_owned()),
        is_overridden,
        available_channels: None,
        issues,
    }
}

fn inspect_betterdiscord(override_dir: Option<&str>, channel: Option<&str>) -> ModDetectionResult {
    let detected = find_detected_path("BetterDiscord");
    let trimmed_override = override_dir
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(PathBuf::from);
    let is_overridden = trimmed_override.is_some();
    let effective = trimmed_override.or_else(|| detected.clone());

    let active_channel = match channel.unwrap_or("stable") {
        "ptb" => "ptb",
        "canary" => "canary",
        _ => "stable",
    };

    let mut issues = Vec::new();
    let mut available_channels = Vec::new();

    let status = match &effective {
        None => "not_found".to_string(),
        Some(root) if !root.exists() => {
            if is_overridden {
                issues.push(format!("Custom folder not found: {}", root.display()));
            }
            "not_found".to_string()
        }
        Some(root) => {
            for ch in ["stable", "ptb", "canary"] {
                if root.join("data").join(ch).is_dir() {
                    available_channels.push(ch.to_string());
                }
            }
            if available_channels.is_empty() {
                available_channels.push("stable".to_string());
            }

            let themes = root.join("themes");
            let plugins = root.join("plugins");
            let data_dir = root.join("data").join(active_channel);

            if !themes.is_dir() {
                issues.push("themes/ folder missing.".into());
            }
            if !plugins.is_dir() {
                issues.push("plugins/ folder missing.".into());
            }
            if !data_dir.is_dir() {
                issues.push(format!("data/{active_channel}/ folder not found."));
            }

            if issues.is_empty() {
                "installed".to_string()
            } else {
                "partial".to_string()
            }
        }
    };

    ModDetectionResult {
        mod_id: "betterdiscord".into(),
        status,
        detected_path: detected.map(|p| p.to_string_lossy().into_owned()),
        effective_path: effective.map(|p| p.to_string_lossy().into_owned()),
        is_overridden,
        available_channels: Some(available_channels),
        issues,
    }
}

#[tauri::command]
pub fn detect_client_mods(
    vencord_override: Option<String>,
    betterdiscord_override: Option<String>,
    bd_channel: Option<String>,
) -> AllModsDetection {
    AllModsDetection {
        vencord: inspect_vencord(vencord_override.as_deref()),
        betterdiscord: inspect_betterdiscord(betterdiscord_override.as_deref(), bd_channel.as_deref()),
    }
}

#[tauri::command]
pub fn mod_list_dir(
    root_dir: String,
    rel_dir: String,
    suffix: String,
) -> Result<Vec<ModFileEntry>, String> {
    let root = PathBuf::from(&root_dir);
    let dir = resolve_inside_root(&root, &rel_dir)?;

    if !dir.exists() {
        return Ok(Vec::new());
    }

    let entries = fs::read_dir(&dir).map_err(|e| classify_io_error("list directory", &dir, &e))?;
    let mut results = Vec::new();
    let suffix_lower = suffix.to_ascii_lowercase();

    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        if !suffix_lower.is_empty() && !name.to_ascii_lowercase().ends_with(&suffix_lower) {
            continue;
        }
        let meta = match fs::metadata(&path) {
            Ok(m) => m,
            Err(_) => continue,
        };
        if meta.len() > MAX_READ_BYTES {
            continue;
        }
        let content = fs::read_to_string(&path).unwrap_or_default();
        let modified_ms = meta
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);

        results.push(ModFileEntry {
            file_name: name.to_string(),
            full_path: path.to_string_lossy().into_owned(),
            content,
            modified_ms,
            size_bytes: meta.len(),
        });
    }

    results.sort_by(|a, b| a.file_name.to_ascii_lowercase().cmp(&b.file_name.to_ascii_lowercase()));
    Ok(results)
}

#[tauri::command]
pub fn mod_read_text(root_dir: String, rel_path: String) -> Result<ModReadResult, String> {
    let root = PathBuf::from(&root_dir);
    let target = resolve_inside_root(&root, &rel_path)?;
    let has_backup = backup_path_for(&target).is_file();

    if !target.exists() {
        return Ok(ModReadResult {
            exists: false,
            content: String::new(),
            has_backup,
            full_path: target.to_string_lossy().into_owned(),
        });
    }

    let meta = fs::metadata(&target).map_err(|e| classify_io_error("stat file", &target, &e))?;
    if meta.len() > MAX_READ_BYTES {
        return Err(format!(
            "IO_ERROR: File {} exceeds safety size limit ({} bytes).",
            target.display(),
            MAX_READ_BYTES
        ));
    }

    let content = fs::read_to_string(&target)
        .map_err(|e| classify_io_error("read file", &target, &e))?;

    Ok(ModReadResult {
        exists: true,
        content,
        has_backup,
        full_path: target.to_string_lossy().into_owned(),
    })
}

#[tauri::command]
pub fn mod_write_text(
    root_dir: String,
    rel_path: String,
    content: String,
    create_backup: bool,
) -> Result<(), String> {
    let root = PathBuf::from(&root_dir);
    let target = resolve_inside_root(&root, &rel_path)?;
    write_text_with_optional_backup(&target, &content, create_backup)
}

#[tauri::command]
pub fn mod_delete_file(root_dir: String, rel_path: String) -> Result<(), String> {
    let root = PathBuf::from(&root_dir);
    let target = resolve_inside_root(&root, &rel_path)?;
    if !target.exists() {
        return Ok(());
    }
    fs::remove_file(&target).map_err(|e| classify_io_error("delete file", &target, &e))
}

#[tauri::command]
pub fn mod_restore_backup(root_dir: String, rel_path: String) -> Result<(), String> {
    let root = PathBuf::from(&root_dir);
    let target = resolve_inside_root(&root, &rel_path)?;
    restore_backup(&target)
}

#[tauri::command]
pub fn mod_open_folder(path: String) -> Result<(), String> {
    let target = PathBuf::from(&path);
    let open_target: &Path = if target.is_dir() {
        &target
    } else if let Some(parent) = target.parent() {
        if parent.is_dir() {
            parent
        } else {
            return Err(format!("NOT_FOUND: Folder does not exist: {}", target.display()));
        }
    } else {
        return Err(format!("NOT_FOUND: Folder does not exist: {}", target.display()));
    };

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(open_target)
            .spawn()
            .map_err(|e| format!("IO_ERROR: Failed to open Finder: {e}"))?;
    }

    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(open_target)
            .spawn()
            .map_err(|e| format!("IO_ERROR: Failed to open Explorer: {e}"))?;
    }

    #[cfg(target_os = "linux")]
    {
        Command::new("xdg-open")
            .arg(open_target)
            .spawn()
            .map_err(|e| format!("IO_ERROR: Failed to open file manager: {e}"))?;
    }

    Ok(())
}

#[tauri::command]
pub fn mod_restart_discord(channel: String) -> Result<String, String> {
    let ch = match channel.as_str() {
        "ptb" => "ptb",
        "canary" => "canary",
        _ => "stable",
    };

    #[cfg(target_os = "macos")]
    {
        let app_name = match ch {
            "ptb" => "Discord PTB",
            "canary" => "Discord Canary",
            _ => "Discord",
        };
        let _ = Command::new("osascript")
            .args(["-e", &format!("tell application \"{app_name}\" to quit")])
            .status();
        std::thread::sleep(std::time::Duration::from_millis(1200));
        Command::new("open")
            .args(["-a", app_name])
            .spawn()
            .map_err(|e| format!("IO_ERROR: Could not launch {app_name}: {e}"))?;
        return Ok(format!("Restarted {app_name}."));
    }

    #[cfg(target_os = "windows")]
    {
        let (exe, folder) = match ch {
            "ptb" => ("DiscordPTB.exe", "DiscordPTB"),
            "canary" => ("DiscordCanary.exe", "DiscordCanary"),
            _ => ("Discord.exe", "Discord"),
        };
        let _ = Command::new("taskkill").args(["/IM", exe]).status();
        std::thread::sleep(std::time::Duration::from_millis(1400));
        if let Some(local) = std::env::var_os("LOCALAPPDATA") {
            let updater = PathBuf::from(local).join(folder).join("Update.exe");
            if updater.exists() {
                Command::new(&updater)
                    .args(["--processStart", exe])
                    .spawn()
                    .map_err(|e| format!("IO_ERROR: Could not launch {exe}: {e}"))?;
                return Ok(format!("Restarted {folder}."));
            }
        }
        return Err(format!(
            "NOT_FOUND: Could not find {folder}\\Update.exe in %LOCALAPPDATA%. Please reopen Discord manually."
        ));
    }

    #[cfg(target_os = "linux")]
    {
        let (proc_name, bin_name, flatpak_id) = match ch {
            "ptb" => ("DiscordPTB", "discord-ptb", "com.discordapp.DiscordPTB"),
            "canary" => ("DiscordCanary", "discord-canary", "com.discordapp.DiscordCanary"),
            _ => ("Discord", "discord", "com.discordapp.Discord"),
        };
        let _ = Command::new("pkill").args(["-TERM", "-x", proc_name]).status();
        std::thread::sleep(std::time::Duration::from_millis(1200));
        if Command::new(bin_name).spawn().is_ok() {
            return Ok(format!("Restarted {proc_name}."));
        }
        if Command::new("flatpak").args(["run", flatpak_id]).spawn().is_ok() {
            return Ok(format!("Restarted {proc_name} (Flatpak)."));
        }
        return Err(format!(
            "NOT_FOUND: Could not relaunch `{bin_name}` or Flatpak `{flatpak_id}`."
        ));
    }
}
