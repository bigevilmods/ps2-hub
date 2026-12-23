//! Optional GitHub sign-in through the device flow. It needs no client secret and
//! requests no scope, so the token only reads public data. The token stays in
//! Windows Credential Manager and never reaches the interface.
use super::{
    github::{client, response_error, send},
    session::{vault_read, vault_write},
};
use reqwest::{Method, Response, Url};
use serde_json::{json, Value};
use std::{sync::Mutex, time::Duration};

const CLIENT_ID: &str = "Ov23liGRD7EKBLZUfU6H";
const VAULT: &str = "github";
const VERIFY_PAGE: &str = "https://github.com/login/device";
const MAX_PAGES: usize = 5;

/// Secret half of the pending device authorization.
static DEVICE: Mutex<Option<String>> = Mutex::new(None);

fn token() -> Option<String> {
    vault_read(VAULT).ok().flatten()
}
/// Reads the API with the user's token when there is one. A revoked token is
/// removed and the request continues without sign-in.
pub(crate) async fn api_get(path: &str) -> Result<Response, String> {
    let url = Url::parse(&format!("https://api.github.com/{path}")).map_err(|_| "GitHub 404")?;
    if let Some(token) = token() {
        let response = client()?
            .get(url.clone())
            .bearer_auth(token)
            .timeout(Duration::from_secs(20))
            .send()
            .await
            .map_err(|_| "GitHub")?;
        if response.status().as_u16() != 401 {
            return Ok(response);
        }
        vault_write(VAULT, None)?;
    }
    send(Method::GET, url, 20).await
}
async fn post(path: &str, form: &[(&str, &str)]) -> Result<Value, String> {
    client()?
        .post(format!("https://github.com/login/{path}"))
        .header("accept", "application/json")
        .timeout(Duration::from_secs(20))
        .form(form)
        .send()
        .await
        .map_err(|_| "GitHub")?
        .json()
        .await
        .map_err(|_| "GitHub".into())
}
#[derive(Debug, PartialEq)]
enum Grant {
    Token(String),
    Wait(u64),
}
/// `Wait` carries the seconds to add to the polling interval.
fn grant(data: &Value) -> Result<Grant, String> {
    if let Some(token) = data["access_token"].as_str().filter(|s| !s.is_empty()) {
        return Ok(Grant::Token(token.into()));
    }
    match data["error"].as_str() {
        Some("authorization_pending") => Ok(Grant::Wait(0)),
        Some("slow_down") => Ok(Grant::Wait(5)),
        Some("access_denied") => Err("GitHub denied".into()),
        _ => Err("GitHub expired".into()),
    }
}
fn repo_list(data: &Value) -> Vec<Value> {
    data.as_array()
        .into_iter()
        .flatten()
        .filter(|r| r["private"] == false && r["archived"] != true)
        .filter_map(|r| {
            Some(json!({
                "repo": r["full_name"].as_str()?,
                "name": r["name"].as_str()?,
                "description": r["description"].as_str().unwrap_or(""),
            }))
        })
        .collect()
}

#[tauri::command]
pub async fn github_connect() -> Result<Value, String> {
    let data = post("device/code", &[("client_id", CLIENT_ID)]).await?;
    let (Some(device), Some(code)) = (data["device_code"].as_str(), data["user_code"].as_str())
    else {
        return Err("GitHub expired".into());
    };
    *DEVICE.lock().unwrap() = Some(device.into());
    Ok(json!({"code":code,"interval":data["interval"].as_u64().unwrap_or(5)}))
}
/// Checks the authorization once. Returns null when it is done, or the seconds
/// to add to the polling interval.
#[tauri::command]
pub async fn github_poll() -> Result<Option<u64>, String> {
    let device = DEVICE.lock().unwrap().clone().ok_or("GitHub expired")?;
    let data = post(
        "oauth/access_token",
        &[
            ("client_id", CLIENT_ID),
            ("device_code", &device),
            ("grant_type", "urn:ietf:params:oauth:grant-type:device_code"),
        ],
    )
    .await?;
    // A newer or cancelled request makes this answer obsolete.
    if DEVICE.lock().unwrap().as_ref() != Some(&device) {
        return Err("GitHub expired".into());
    }
    match grant(&data) {
        Ok(Grant::Wait(extra)) => Ok(Some(extra)),
        Ok(Grant::Token(token)) => {
            *DEVICE.lock().unwrap() = None;
            vault_write(VAULT, Some(token))?;
            Ok(None)
        }
        Err(e) => {
            *DEVICE.lock().unwrap() = None;
            Err(e)
        }
    }
}
#[tauri::command]
pub fn github_disconnect() -> Result<(), String> {
    *DEVICE.lock().unwrap() = None;
    vault_write(VAULT, None)
}
#[tauri::command]
pub fn github_verify_page() -> Result<(), String> {
    super::open_link(VERIFY_PAGE)
}
/// Returns the signed-in user and their public repositories, or null.
#[tauri::command]
pub async fn github_account() -> Result<Option<Value>, String> {
    if token().is_none() {
        return Ok(None);
    }
    let response = api_get("user").await?;
    if token().is_none() {
        return Ok(None);
    }
    if !response.status().is_success() {
        return Err(response_error(response).await);
    }
    let user: Value = response.json().await.map_err(|_| "GitHub")?;
    let login = user["login"].as_str().ok_or("GitHub")?;
    let mut repos = vec![];
    for page in 1..=MAX_PAGES {
        let response = api_get(&format!(
            "user/repos?visibility=public&affiliation=owner,organization_member&sort=pushed&per_page=100&page={page}"
        ))
        .await?;
        if !response.status().is_success() {
            return Err(response_error(response).await);
        }
        let data: Value = response.json().await.map_err(|_| "GitHub")?;
        repos.extend(repo_list(&data));
        if data.as_array().map_or(0, Vec::len) < 100 {
            break;
        }
    }
    Ok(Some(json!({"login":login,"repos":repos})))
}

#[test]
fn grants() {
    assert_eq!(
        grant(&json!({"access_token":"abc"})),
        Ok(Grant::Token("abc".into()))
    );
    assert_eq!(
        grant(&json!({"error":"authorization_pending"})),
        Ok(Grant::Wait(0))
    );
    assert_eq!(grant(&json!({"error":"slow_down"})), Ok(Grant::Wait(5)));
    assert_eq!(
        grant(&json!({"error":"access_denied"})),
        Err("GitHub denied".into())
    );
    for data in [
        json!({"error":"expired_token"}),
        json!({"access_token":""}),
        json!({}),
    ] {
        assert_eq!(grant(&data), Err("GitHub expired".into()));
    }
}
#[test]
fn public_repos_only() {
    let list = repo_list(&json!([
        {"full_name":"a/mod","name":"mod","description":null,"private":false,"archived":false},
        {"full_name":"a/secret","name":"secret","private":true},
        {"full_name":"a/old","name":"old","private":false,"archived":true},
        {"full_name":"a/unknown","name":"unknown"}
    ]));
    assert_eq!(
        list,
        vec![json!({"repo":"a/mod","name":"mod","description":""})]
    );
    assert!(repo_list(&json!({"message":"error"})).is_empty());
}
#[test]
#[ignore = "Requests a device code from GitHub"]
fn device_code() {
    let data = tauri::async_runtime::block_on(github_connect()).unwrap();
    assert_eq!(data["code"].as_str().unwrap().len(), 9);
    let wait = tauri::async_runtime::block_on(github_poll()).unwrap();
    assert!(wait.is_some());
}
