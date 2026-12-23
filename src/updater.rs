//! Replaces the running executable with the latest GitHub release.
use super::github::{package, send};
use reqwest::{Method, Url};
use sha2::{Digest, Sha256};
use std::{
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex, OnceLock,
    },
    time::Duration,
};

const RELEASES: &str = "https://github.com/bigevilmods/ps2-hub/releases";
const ASSET: &str = "PS2-HUB.exe";
const MAX_SIZE: usize = 200 * 1024 * 1024;

/// Path at launch. It stays valid after the running file is renamed.
static EXE: OnceLock<PathBuf> = OnceLock::new();
/// Version already installed on disk and waiting for a restart.
static READY: Mutex<Option<String>> = Mutex::new(None);
static BUSY: AtomicBool = AtomicBool::new(false);

type Version = (u64, u64, u64);

fn parse_version(text: &str) -> Option<Version> {
    let mut parts = text.strip_prefix('v').unwrap_or(text).split('.');
    let mut next = || parts.next()?.parse().ok();
    let version = (next()?, next()?, next()?);
    parts.next().is_none().then_some(version)
}
fn sibling(exe: &Path, suffix: &str) -> PathBuf {
    let mut name = exe.as_os_str().to_owned();
    name.push(suffix);
    name.into()
}
/// Windows allows renaming a running executable, but not overwriting it.
fn install(exe: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let (new, old) = (sibling(exe, ".new"), sibling(exe, ".old"));
    let result = (|| {
        std::fs::write(&new, bytes)?;
        if old.exists() {
            std::fs::remove_file(&old)?;
        }
        std::fs::rename(exe, &old)?;
        std::fs::rename(&new, exe).inspect_err(|_| {
            let _ = std::fs::rename(&old, exe);
        })
    })();
    if result.is_err() {
        let _ = std::fs::remove_file(&new);
    }
    result
}
fn verified(bytes: &[u8], checksum: &str) -> bool {
    let actual: String = Sha256::digest(bytes)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect();
    bytes.starts_with(b"MZ")
        && checksum
            .split_whitespace()
            .next()
            .is_some_and(|expected| expected.eq_ignore_ascii_case(&actual))
}
fn link(path: &str) -> Result<Url, String> {
    Url::parse(&format!("{RELEASES}/{path}")).map_err(|e| e.to_string())
}
/// Returns the newer version and its verified executable, if there is one.
async fn fetch(current: Version) -> Result<Option<(String, Vec<u8>)>, String> {
    // This page redirects to the latest tag and does not use the API quota.
    let page = send(Method::HEAD, link("latest")?, 20).await?;
    let tag = page
        .url()
        .path_segments()
        .and_then(|mut segments| segments.next_back())
        .unwrap_or_default()
        .to_owned();
    let Some(latest) = parse_version(&tag).filter(|v| *v > current) else {
        return Ok(None);
    };
    let file = format!("download/{tag}/{ASSET}");
    let checksum = package(Method::GET, link(&format!("{file}.sha256"))?, 20)
        .await?
        .text()
        .await
        .map_err(|e| e.to_string())?;
    let mut response = package(Method::GET, link(&file)?, 900).await?;
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|e| e.to_string())? {
        bytes.extend_from_slice(&chunk);
        if bytes.len() > MAX_SIZE {
            return Err("Update too large".into());
        }
    }
    if !verified(&bytes, &checksum) {
        return Err("Update checksum mismatch".into());
    }
    Ok(Some((
        format!("{}.{}.{}", latest.0, latest.1, latest.2),
        bytes,
    )))
}

/// Remembers the executable path and removes the previous version.
pub fn start() {
    let Ok(exe) = std::env::current_exe() else {
        return;
    };
    let old = sibling(&exe, ".old");
    let _ = EXE.set(exe);
    std::thread::spawn(move || {
        // The previous process may still be closing.
        for _ in 0..20 {
            if !old.exists() || std::fs::remove_file(&old).is_ok() {
                break;
            }
            std::thread::sleep(Duration::from_millis(500));
        }
    });
}

/// Installs a newer release and returns its version. Network failures are not
/// errors: the next check tries again. An error means the file was not replaced.
#[tauri::command]
pub async fn update_check() -> Result<Option<String>, String> {
    let ready = READY.lock().unwrap().clone();
    let (Some(exe), Some(current)) = (EXE.get(), parse_version(env!("CARGO_PKG_VERSION"))) else {
        return Ok(None);
    };
    if ready.is_some() || cfg!(debug_assertions) || BUSY.swap(true, Ordering::AcqRel) {
        return Ok(ready);
    }
    let result = match fetch(current).await {
        Ok(Some((version, bytes))) => install(exe, &bytes)
            .map(|_| {
                *READY.lock().unwrap() = Some(version.clone());
                Some(version)
            })
            .map_err(|e| e.to_string()),
        _ => Ok(None),
    };
    BUSY.store(false, Ordering::Release);
    result
}
#[tauri::command]
pub fn update_restart(app: tauri::AppHandle) -> Result<(), String> {
    if READY.lock().unwrap().is_none() {
        return Ok(());
    }
    let exe = EXE.get().ok_or("EXE")?;
    std::process::Command::new(exe)
        .spawn()
        .map_err(|e| e.to_string())?;
    app.exit(0);
    Ok(())
}

#[test]
fn versions() {
    assert_eq!(parse_version("v1.2.3"), Some((1, 2, 3)));
    assert!(parse_version("1.10.0") > parse_version("1.9.9"));
    for text in ["", "releases", "v1.2", "v1.2.3.4", "v1.2.3-beta", "latest"] {
        assert_eq!(parse_version(text), None);
    }
    assert!(parse_version(env!("CARGO_PKG_VERSION")).is_some());
}
#[test]
fn checksums() {
    let sum = "7dd91e07f0341646d53f6938278a4d3e87961fabea066f7e6f40b7398f3b0b0f";
    assert!(!verified(b"MZ", sum));
    let actual: String = Sha256::digest(b"MZ")
        .iter()
        .map(|b| format!("{b:02X}"))
        .collect();
    assert!(verified(b"MZ", &format!("{actual}  PS2-HUB.exe\n")));
    assert!(!verified(b"<html>", &actual));
    assert!(!verified(b"MZ", ""));
}
#[test]
fn replaces_file() {
    let dir = std::env::temp_dir().join(format!("ps2hub-update-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    let exe = dir.join("PS2 HUB.exe");
    std::fs::write(&exe, "one").unwrap();
    for text in ["two", "three"] {
        install(&exe, text.as_bytes()).unwrap();
        assert_eq!(std::fs::read_to_string(&exe).unwrap(), text);
    }
    assert_eq!(
        std::fs::read_to_string(sibling(&exe, ".old")).unwrap(),
        "two"
    );
    assert!(!sibling(&exe, ".new").exists());
    assert!(install(&dir.join("missing.exe"), b"x").is_err());
    assert!(!dir.join("missing.exe.new").exists());
    std::fs::remove_dir_all(dir).unwrap();
}
