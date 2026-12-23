#![windows_subsystem = "windows"]
mod confirmation;
mod github;
mod github_login;
mod session;
mod updater;
use std::io::Write;
use tauri::Manager;

/// Largest package accepted from a GitHub release.
const MAX_RELEASE: u64 = 2 * 1024 * 1024 * 1024;
/// Largest package accepted by the community storage.
const MAX_UPLOAD: u64 = 50 * 1024 * 1024;

fn valid_ext(ext: &str) -> bool {
    matches!(ext, "zip" | "7z" | "rar" | "pdf" | "txt" | "exe")
}
fn valid_id(id: &str) -> bool {
    id.len() == 36 && id.bytes().all(|b| b.is_ascii_hexdigit() || b == b'-')
}
fn endpoint(project: &str) -> Result<String, String> {
    if project.is_empty()
        || !project
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-')
    {
        return Err("Identificador de projeto inválido".into());
    }
    Ok(format!("https://{project}.supabase.co"))
}

#[tauri::command]
fn settings() -> (String, String) {
    (
        option_env!("SUPABASE_URL").unwrap_or_default().into(),
        option_env!("SUPABASE_PUBLISHABLE_KEY")
            .unwrap_or_default()
            .into(),
    )
}

#[tauri::command]
async fn catalog(project: String, key: String) -> Result<serde_json::Value, String> {
    let response = reqwest::Client::new()
        .get(format!(
            "{}/rest/v1/posts?select=*&order=created_at.desc",
            endpoint(&project)?
        ))
        .header("apikey", key)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !response.status().is_success() {
        return Err(format!(
            "Supabase {}. Confira a configuração do catálogo.",
            response.status()
        ));
    }
    response.json().await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn download(
    app: tauri::AppHandle,
    project: String,
    id: String,
    ext: String,
) -> Result<String, String> {
    if !valid_id(&id) || !valid_ext(&ext) {
        return Err("Arquivo inválido".into());
    }
    let response = reqwest::Client::new()
        .get(format!(
            "{}/storage/v1/object/public/packages/{id}.{ext}",
            endpoint(&project)?
        ))
        .send()
        .await
        .and_then(|r| r.error_for_status())
        .map_err(|e| e.to_string())?;
    save_package(app, id, ext, response, None).await
}
async fn save_package(
    app: tauri::AppHandle,
    id: String,
    ext: String,
    mut response: reqwest::Response,
    expected: Option<u64>,
) -> Result<String, String> {
    let dir = app.path().download_dir().map_err(|e| e.to_string())?;
    let mut path = dir.join(format!("PS2-HUB-{id}.{ext}"));
    let mut n = 0;
    while path.exists() {
        n += 1;
        path = dir.join(format!("PS2-HUB-{id}-{n}.{ext}"))
    }
    let mut file = std::fs::File::create_new(&path).map_err(|e| e.to_string())?;
    let result = async {
        let mut size = 0;
        while let Some(chunk) = response.chunk().await.map_err(|e| e.to_string())? {
            size += chunk.len() as u64;
            if size > expected.unwrap_or(MAX_UPLOAD) {
                return Err("Arquivo muito grande".to_string());
            }
            file.write_all(&chunk).map_err(|e| e.to_string())?;
        }
        if expected.is_some_and(|n| size != n) {
            return Err("GitHub 409".into());
        }
        file.sync_all().map_err(|e| e.to_string())
    }
    .await;
    drop(file);
    if result.is_err() {
        let _ = std::fs::remove_file(&path);
    }
    result.map(|_| path.display().to_string())
}
#[tauri::command]
fn system_language() -> Option<String> {
    #[cfg(windows)]
    {
        #[link(name = "kernel32")]
        extern "system" {
            fn GetUserDefaultUILanguage() -> u16;
        }
        // This Win32 call has no parameters. The low ten bits identify the primary language.
        let primary = unsafe { GetUserDefaultUILanguage() } & 0x03ff;
        Some(
            match primary {
                0x01 => "ar",
                0x0a => "es",
                0x0c => "fr",
                0x16 => "pt",
                _ => "en",
            }
            .into(),
        )
    }
    #[cfg(not(windows))]
    None
}

#[tauri::command]
fn open_public(kind: String, value: String) -> Result<(), String> {
    let link = if kind == "YouTube"
        && value.len() == 11
        && value
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_'))
    {
        format!("https://www.youtube.com/watch?v={value}")
    } else {
        if !valid_id(&value) {
            return Err("ID".into());
        }
        let prefix = match kind.as_str() {
            "WhatsApp" => "https://wa.me/?text=",
            "Telegram" => "https://t.me/share/url?url=&text=",
            "X" => "https://twitter.com/intent/tweet?text=",
            _ => return Err("URL".into()),
        };
        format!("{prefix}PS2HUB%3A{value}")
    };
    open_link(&link)
}
fn open_link(link: &str) -> Result<(), String> {
    std::process::Command::new("explorer.exe")
        .arg(link)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

fn main() {
    updater::start();
    tauri::Builder::default()
        .on_page_load(|webview, payload| {
            if matches!(payload.event(), tauri::webview::PageLoadEvent::Finished) {
                let _ = webview.window().show();
            }
        })
        .invoke_handler(tauri::generate_handler![
            confirmation::confirmation_page,
            github::github_file,
            github::github_release,
            github::download_mod,
            github_login::github_account,
            github_login::github_connect,
            github_login::github_disconnect,
            github_login::github_poll,
            github_login::github_verify_page,
            open_public,
            session::session_read,
            session::session_write,
            system_language,
            updater::update_check,
            updater::update_restart,
            settings,
            catalog,
            download
        ])
        .run(tauri::generate_context!())
        .expect("Falha ao iniciar PS2 HUB");
}
#[test]
fn validates_project() {
    assert!(endpoint("abc123").is_ok());
    assert!(endpoint("host/path").is_err());
}

#[test]
#[ignore = "Requires the hosted project and public API"]
fn check_public_table() {
    let (url, key) = settings();
    assert!(url.starts_with("https://") && url.ends_with(".supabase.co"));
    assert!(key.starts_with("sb_publishable_"));
    let table = std::env::var("PS2_CHECK_TABLE").unwrap_or_else(|_| "todos".into());
    assert!(table
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || b == b'_'));
    tauri::async_runtime::block_on(async {
        let columns = if table == "todos" { "title" } else { "*" };
        let result = reqwest::Client::new()
            .get(format!("{url}/rest/v1/{table}?select={columns}&limit=3"))
            .header("apikey", key)
            .send()
            .await
            .unwrap()
            .error_for_status()
            .unwrap()
            .json::<Vec<serde_json::Value>>()
            .await
            .unwrap();
        println!("Rows read: {}", result.len());
        if table == "todos" {
            assert!(result.iter().any(|row| row["title"] == "PS2 HUB"))
        }
    });
}
