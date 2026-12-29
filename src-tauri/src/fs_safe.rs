use std::fs;
use std::io::Write;
use std::path::{Component, Path, PathBuf};

/// Normalize a path lexically without requiring it to already exist on disk.
/// Rejects `..` components that attempt to escape above the root.
pub fn normalize_lexical(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for comp in path.components() {
        match comp {
            Component::CurDir => {}
            Component::ParentDir => {
                out.pop();
            }
            other => out.push(other.as_os_str()),
        }
    }
    out
}

/// Resolve `rel_path` strictly inside `root_dir`, rejecting traversal or absolute paths.
pub fn resolve_inside_root(root_dir: &Path, rel_path: &str) -> Result<PathBuf, String> {
    let rel = Path::new(rel_path);
    if rel.is_absolute() {
        return Err("PERMISSION_DENIED: Path must be relative to the mod directory.".into());
    }
    for comp in rel.components() {
        if matches!(comp, Component::ParentDir | Component::Prefix(_) | Component::RootDir) {
            return Err("PERMISSION_DENIED: Path traversal is not permitted.".into());
        }
    }

    let normalized_root = normalize_lexical(root_dir);
    let candidate = normalize_lexical(&normalized_root.join(rel));

    if !candidate.starts_with(&normalized_root) {
        return Err("PERMISSION_DENIED: Resolved path escapes mod directory.".into());
    }

    // Also guard against symlinks pointing outside root when parent exists.
    if normalized_root.exists() {
        if let Ok(canon_root) = fs::canonicalize(&normalized_root) {
            let check_target = if candidate.exists() {
                fs::canonicalize(&candidate).ok()
            } else {
                candidate.parent().and_then(|p| fs::canonicalize(p).ok())
            };
            if let Some(canon_target) = check_target {
                if !canon_target.starts_with(&canon_root) {
                    return Err("PERMISSION_DENIED: Symlink target escapes mod directory.".into());
                }
            }
        }
    }

    Ok(candidate)
}

/// Classify a `std::io::Error` into a structured prefix understood by the frontend.
pub fn classify_io_error(action: &str, path: &Path, err: &std::io::Error) -> String {
    let code = match err.kind() {
        std::io::ErrorKind::NotFound => "NOT_FOUND",
        std::io::ErrorKind::PermissionDenied => "PERMISSION_DENIED",
        std::io::ErrorKind::WouldBlock => "LOCKED_FILE",
        _ => {
            // Windows sharing violation (32) or lock violation (33)
            if matches!(err.raw_os_error(), Some(32) | Some(33) | Some(11)) {
                "LOCKED_FILE"
            } else {
                "IO_ERROR"
            }
        }
    };
    format!("{code}: Failed to {action} {}: {err}", path.display())
}

pub fn backup_path_for(path: &Path) -> PathBuf {
    let mut os = path.as_os_str().to_os_string();
    os.push(".bak");
    PathBuf::from(os)
}

fn temp_path_for(path: &Path, tag: &str) -> PathBuf {
    let pid = std::process::id();
    let mut os = path.as_os_str().to_os_string();
    os.push(format!(".{tag}.{pid}.tmp"));
    PathBuf::from(os)
}

/// Write `bytes` atomically to `dest` via a sibling temp file and rename.
pub fn write_bytes_atomic(dest: &Path, bytes: &[u8]) -> Result<(), String> {
    if let Some(parent) = dest.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| classify_io_error("create directory", parent, &e))?;
    }

    let tmp = temp_path_for(dest, "focus");
    {
        let mut file = fs::File::create(&tmp)
            .map_err(|e| classify_io_error("create temp file", &tmp, &e))?;
        file.write_all(bytes)
            .map_err(|e| classify_io_error("write temp file", &tmp, &e))?;
        let _ = file.sync_all();
    }

    if let Err(err) = fs::rename(&tmp, dest) {
        // On Windows, `rename` fails if destination already exists; fall back safely.
        #[cfg(target_os = "windows")]
        {
            if dest.exists() {
                if let Err(copy_err) = fs::copy(&tmp, dest) {
                    let _ = fs::remove_file(&tmp);
                    return Err(classify_io_error("replace file", dest, &copy_err));
                }
                let _ = fs::remove_file(&tmp);
                return Ok(());
            }
        }
        let _ = fs::remove_file(&tmp);
        return Err(classify_io_error("commit file", dest, &err));
    }

    Ok(())
}

/// Create an atomic `.bak` copy of `dest` (if it currently exists), then atomically overwrite `dest`.
pub fn write_text_with_optional_backup(
    dest: &Path,
    content: &str,
    create_backup: bool,
) -> Result<(), String> {
    if create_backup && dest.exists() {
        let existing = fs::read(dest).map_err(|e| classify_io_error("read for backup", dest, &e))?;
        let bak = backup_path_for(dest);
        write_bytes_atomic(&bak, &existing)?;
    }

    write_bytes_atomic(dest, content.as_bytes())
}

/// Restore `<dest>.bak` atomically back onto `dest`.
pub fn restore_backup(dest: &Path) -> Result<(), String> {
    let bak = backup_path_for(dest);
    if !bak.exists() {
        return Err(format!("NOT_FOUND: No backup file found at {}", bak.display()));
    }
    let bytes = fs::read(&bak).map_err(|e| classify_io_error("read backup", &bak, &e))?;
    write_bytes_atomic(dest, &bytes)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_parent_traversal() {
        let root = Path::new("/tmp/focus-mod-test");
        assert!(resolve_inside_root(root, "../etc/passwd").is_err());
        assert!(resolve_inside_root(root, "themes/../../secret.json").is_err());
        assert!(resolve_inside_root(root, "/etc/passwd").is_err());
    }

    #[test]
    fn allows_nested_relative_paths() {
        let root = Path::new("/tmp/focus-mod-test");
        let resolved = resolve_inside_root(root, "settings/settings.json").unwrap();
        assert_eq!(resolved, PathBuf::from("/tmp/focus-mod-test/settings/settings.json"));
    }

    #[test]
    fn atomic_backup_and_restore_roundtrip() {
        let dir = std::env::temp_dir().join(format!("focus-fs-safe-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let file = dir.join("settings.json");

        write_text_with_optional_backup(&file, "{\"a\":1}", true).unwrap();
        assert!(!backup_path_for(&file).exists());

        write_text_with_optional_backup(&file, "{\"a\":2}", true).unwrap();
        assert_eq!(fs::read_to_string(&file).unwrap(), "{\"a\":2}");
        assert_eq!(fs::read_to_string(backup_path_for(&file)).unwrap(), "{\"a\":1}");

        restore_backup(&file).unwrap();
        assert_eq!(fs::read_to_string(&file).unwrap(), "{\"a\":1}");

        let _ = fs::remove_dir_all(&dir);
    }
}
