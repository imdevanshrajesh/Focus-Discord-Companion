use crate::fs_safe::write_bytes_atomic;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::time::Duration;
use tauri::{AppHandle, Manager};

const PRESETS_FILE: &str = "webhook-presets.json";
const LOCAL_TARGETS_FILE: &str = "webhook-targets-local.json";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WebhookPresetRecord {
    pub id: String,
    pub name: String,
    pub updated_at: String,
    pub payload: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedWebhookTarget {
    pub id: String,
    pub label: String,
    pub url: String,
    pub thread_id: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WebhookSendResponse {
    pub ok: bool,
    pub kind: String, // "ok" | "rate_limited" | "discord_error" | "network_error"
    pub status: Option<u16>,
    pub retry_after_ms: Option<u64>,
    pub code: Option<i64>,
    pub message: String,
    pub errors: Option<serde_json::Value>,
}

fn data_file_path(app: &AppHandle, file_name: &str) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("app data dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("create data dir: {e}"))?;
    Ok(dir.join(file_name))
}

fn is_valid_discord_webhook_url(raw: &str) -> bool {
    let trimmed = raw.trim();
    let rest = trimmed
        .strip_prefix("https://discord.com/api/webhooks/")
        .or_else(|| trimmed.strip_prefix("https://ptb.discord.com/api/webhooks/"))
        .or_else(|| trimmed.strip_prefix("https://canary.discord.com/api/webhooks/"))
        .or_else(|| trimmed.strip_prefix("https://discordapp.com/api/webhooks/"));

    let Some(tail) = rest else {
        return false;
    };

    let without_query = tail.split('?').next().unwrap_or("");
    let mut parts = without_query.split('/');
    let Some(id) = parts.next() else {
        return false;
    };
    let Some(token) = parts.next() else {
        return false;
    };
    if parts.next().is_some() {
        return false;
    }

    !id.is_empty()
        && id.chars().all(|c| c.is_ascii_digit())
        && token.len() >= 10
        && token
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
}

#[tauri::command]
pub async fn send_discord_webhook(
    webhook_url: String,
    thread_id: Option<String>,
    payload: serde_json::Value,
) -> WebhookSendResponse {
    let trimmed_url = webhook_url.trim();
    if !is_valid_discord_webhook_url(trimmed_url) {
        return WebhookSendResponse {
            ok: false,
            kind: "discord_error".into(),
            status: Some(400),
            retry_after_ms: None,
            code: None,
            message: "Invalid Discord webhook URL. Expected https://discord.com/api/webhooks/<id>/<token>.".into(),
            errors: None,
        };
    }

    let base = trimmed_url.split('?').next().unwrap_or(trimmed_url);
    let mut target_url = format!("{base}?wait=true");
    if let Some(tid) = thread_id.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        if !tid.chars().all(|c| c.is_ascii_digit()) {
            return WebhookSendResponse {
                ok: false,
                kind: "discord_error".into(),
                status: Some(400),
                retry_after_ms: None,
                code: None,
                message: "Thread ID must be a numeric Discord snowflake.".into(),
                errors: None,
            };
        }
        target_url.push_str(&format!("&thread_id={tid}"));
    }

    let client = match reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .user_agent("Focus-Discord-Companion/0.2")
        .build()
    {
        Ok(c) => c,
        Err(err) => {
            return WebhookSendResponse {
                ok: false,
                kind: "network_error".into(),
                status: None,
                retry_after_ms: None,
                code: None,
                message: format!("Failed to initialize HTTP client: {err}"),
                errors: None,
            };
        }
    };

    let response = match client
        .post(&target_url)
        .header("Content-Type", "application/json")
        .json(&payload)
        .send()
        .await
    {
        Ok(r) => r,
        Err(err) => {
            // Never include the URL (which contains the webhook token) in errors.
            let msg = if err.is_timeout() {
                "Request to Discord timed out after 15 seconds.".to_string()
            } else if err.is_connect() {
                "Could not connect to Discord API. Check your internet connection.".to_string()
            } else {
                "Network error while sending webhook to Discord.".to_string()
            };
            return WebhookSendResponse {
                ok: false,
                kind: "network_error".into(),
                status: None,
                retry_after_ms: None,
                code: None,
                message: msg,
                errors: None,
            };
        }
    };

    let status = response.status().as_u16();
    let retry_header_secs: Option<f64> = response
        .headers()
        .get("retry-after")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.trim().parse::<f64>().ok());

    let body_text = response.text().await.unwrap_or_default();
    let parsed_json: Option<serde_json::Value> = serde_json::from_str(&body_text).ok();

    if (200..300).contains(&status) {
        return WebhookSendResponse {
            ok: true,
            kind: "ok".into(),
            status: Some(status),
            retry_after_ms: None,
            code: None,
            message: "Webhook message delivered.".into(),
            errors: None,
        };
    }

    if status == 429 {
        let body_retry_secs = parsed_json
            .as_ref()
            .and_then(|v| v.get("retry_after"))
            .and_then(|v| v.as_f64());
        let secs = body_retry_secs.or(retry_header_secs).unwrap_or(5.0).max(0.5);
        let retry_ms = (secs * 1000.0).ceil() as u64;
        let msg = parsed_json
            .as_ref()
            .and_then(|v| v.get("message"))
            .and_then(|v| v.as_str())
            .unwrap_or("You are being rate limited by Discord.")
            .to_string();

        return WebhookSendResponse {
            ok: false,
            kind: "rate_limited".into(),
            status: Some(429),
            retry_after_ms: Some(retry_ms),
            code: parsed_json
                .as_ref()
                .and_then(|v| v.get("code"))
                .and_then(|v| v.as_i64()),
            message: msg,
            errors: None,
        };
    }

    let message = parsed_json
        .as_ref()
        .and_then(|v| v.get("message"))
        .and_then(|v| v.as_str())
        .map(str::to_string)
        .unwrap_or_else(|| {
            if status == 404 {
                "Unknown Webhook (404). Verify the webhook URL still exists in Discord.".into()
            } else {
                format!("Discord returned HTTP {status}.")
            }
        });

    let code = parsed_json
        .as_ref()
        .and_then(|v| v.get("code"))
        .and_then(|v| v.as_i64());

    let errors = parsed_json
        .as_ref()
        .and_then(|v| v.get("errors"))
        .cloned();

    WebhookSendResponse {
        ok: false,
        kind: "discord_error".into(),
        status: Some(status),
        retry_after_ms: None,
        code,
        message,
        errors,
    }
}

#[tauri::command]
pub fn load_webhook_presets(app: AppHandle) -> Result<Vec<WebhookPresetRecord>, String> {
    let path = data_file_path(&app, PRESETS_FILE)?;
    if !path.exists() {
        return Ok(Vec::new());
    }
    let raw = fs::read_to_string(&path).map_err(|e| format!("read presets: {e}"))?;
    serde_json::from_str(&raw).map_err(|e| format!("parse presets: {e}"))
}

#[tauri::command]
pub fn save_webhook_presets(
    app: AppHandle,
    presets: Vec<WebhookPresetRecord>,
) -> Result<(), String> {
    let path = data_file_path(&app, PRESETS_FILE)?;
    let raw = serde_json::to_string_pretty(&presets).map_err(|e| format!("serialize presets: {e}"))?;
    write_bytes_atomic(&path, raw.as_bytes())
}

#[tauri::command]
pub fn load_saved_webhook_targets(app: AppHandle) -> Result<Vec<SavedWebhookTarget>, String> {
    let path = data_file_path(&app, LOCAL_TARGETS_FILE)?;
    if !path.exists() {
        return Ok(Vec::new());
    }
    let raw = fs::read_to_string(&path).map_err(|e| format!("read webhook targets: {e}"))?;
    serde_json::from_str(&raw).map_err(|e| format!("parse webhook targets: {e}"))
}

#[tauri::command]
pub fn save_saved_webhook_targets(
    app: AppHandle,
    targets: Vec<SavedWebhookTarget>,
) -> Result<(), String> {
    let path = data_file_path(&app, LOCAL_TARGETS_FILE)?;
    let raw = serde_json::to_string_pretty(&targets)
        .map_err(|e| format!("serialize webhook targets: {e}"))?;
    write_bytes_atomic(&path, raw.as_bytes())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_discord_webhook_urls() {
        assert!(is_valid_discord_webhook_url(
            "https://discord.com/api/webhooks/123456789012345678/AbCdEfGhIjKlMnOp_123-456"
        ));
        assert!(is_valid_discord_webhook_url(
            "https://canary.discord.com/api/webhooks/1234567890/token_1234567890"
        ));
        assert!(is_valid_discord_webhook_url(
            "https://ptb.discord.com/api/webhooks/1234567890/token-1234567890?wait=true"
        ));
        assert!(!is_valid_discord_webhook_url("http://discord.com/api/webhooks/123/token1234567890"));
        assert!(!is_valid_discord_webhook_url("https://example.com/api/webhooks/123/token1234567890"));
        assert!(!is_valid_discord_webhook_url("https://discord.com/api/webhooks/notdigits/token1234567890"));
    }
}
