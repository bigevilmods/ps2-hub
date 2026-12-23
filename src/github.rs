use super::{valid_ext, valid_id, MAX_RELEASE};
use reqwest::{Method, Response, Url};
use serde_json::{json, Value};
use std::time::Duration;

fn valid_repo(repo: &str) -> bool {
    let Some((owner, name)) = repo.split_once('/') else {
        return false;
    };
    !owner.is_empty()
        && owner.len() <= 39
        && !owner.starts_with('-')
        && owner
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-')
        && !matches!(name, "" | "." | "..")
        && name.len() <= 100
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
}
fn client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .https_only(true)
        .user_agent("PS2-HUB/1.0")
        .connect_timeout(Duration::from_secs(10))
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            let host = attempt.url().host_str().unwrap_or("");
            if attempt.previous().len() < 5
                && (host == "api.github.com"
                    || host == "github.com"
                    || host.ends_with(".githubusercontent.com"))
            {
                attempt.follow()
            } else {
                attempt.error("Redirect rejected")
            }
        }))
        .build()
        .map_err(|_| "GitHub".into())
}
pub(crate) async fn send(method: Method, url: Url, seconds: u64) -> Result<Response, String> {
    client()?
        .request(method, url)
        .timeout(Duration::from_secs(seconds))
        .send()
        .await
        .map_err(|_| "GitHub".into())
}
/// Requests a release file. Anything but 200 is an error.
pub(crate) async fn package(method: Method, url: Url, seconds: u64) -> Result<Response, String> {
    let response = send(method, url, seconds).await?;
    match response.status().as_u16() {
        200 => Ok(response),
        status => Err(format!("GitHub {status}")),
    }
}
fn valid_size(size: u64) -> bool {
    (1..=MAX_RELEASE).contains(&size)
}
fn parse(data: Value) -> Result<Value, String> {
    if data["draft"] != false || data["prerelease"] != false {
        return Err("GitHub 404".into());
    }
    let tag = data["tag_name"]
        .as_str()
        .filter(|s| !s.is_empty())
        .ok_or("GitHub 404")?;
    let mut assets = vec![];
    for asset in data["assets"].as_array().ok_or("GitHub 404")? {
        let Some(name) = asset["name"].as_str() else {
            continue;
        };
        let Some(id) = asset["id"].as_u64() else {
            continue;
        };
        let size = asset["size"].as_u64().unwrap_or(0);
        let ext = name.rsplit('.').next().unwrap_or("").to_ascii_lowercase();
        if asset["state"] == "uploaded" && name.contains('.') && valid_ext(&ext) && valid_size(size)
        {
            assets.push(json!({"id":id,"name":name,"ext":ext,"size":size}));
        }
    }
    Ok(
        json!({"tag":tag,"assets":assets,"notes":data["body"].as_str().unwrap_or("").chars().take(2000).collect::<String>()}),
    )
}
#[tauri::command]
pub async fn github_release(repo: String) -> Result<Value, String> {
    if !valid_repo(&repo) {
        return Err("GitHub 404".into());
    }
    let url = Url::parse(&format!(
        "https://api.github.com/repos/{repo}/releases/latest"
    ))
    .map_err(|_| "GitHub 404")?;
    let response = send(Method::GET, url, 20).await?;
    if !response.status().is_success() {
        let status = response.status().as_u16();
        let headers = response.headers().clone();
        let message = response.text().await.unwrap_or_default();
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();
        return Err(rate_error(status, &headers, &message, now));
    }
    parse(response.json().await.map_err(|_| "GitHub")?)
}

fn rate_error(
    status: u16,
    headers: &reqwest::header::HeaderMap,
    message: &str,
    now: u64,
) -> String {
    let number = |key: &str| {
        headers
            .get(key)
            .and_then(|v| v.to_str().ok()?.parse::<u64>().ok())
    };
    let retry = number("retry-after");
    let exhausted = number("x-ratelimit-remaining") == Some(0);
    if status == 429
        || (status == 403
            && (exhausted || retry.is_some() || message.to_lowercase().contains("rate limit")))
    {
        let reset = if exhausted {
            number("x-ratelimit-reset").unwrap_or_default()
        } else {
            0
        };
        let until =
            reset.max(now.saturating_add(retry.unwrap_or(if reset > now { 1 } else { 60 })));
        return format!("GitHub limit {until}");
    }
    format!("GitHub {status}")
}

fn package_url(repo: &str, tag: &str, name: &str) -> Result<(Url, String), String> {
    if !valid_repo(repo)
        || [tag, name].iter().any(|s| {
            matches!(*s, "" | "." | "..") || s.len() > 1024 || s.chars().any(char::is_control)
        })
        || name.contains(['/', '\\'])
    {
        return Err("GitHub 409".into());
    }
    let ext = name
        .rsplit_once('.')
        .ok_or("GitHub 409")?
        .1
        .to_ascii_lowercase();
    if !valid_ext(&ext) {
        return Err("GitHub 409".into());
    }
    let mut url = Url::parse("https://github.com/").unwrap();
    url.path_segments_mut()
        .unwrap()
        .extend(repo.split('/'))
        .extend(["releases", "download", tag, name]);
    Ok((url, ext))
}
#[tauri::command]
pub async fn download_mod(
    app: tauri::AppHandle,
    repo: String,
    id: String,
    tag: String,
    name: String,
    bytes: Option<u64>,
) -> Result<String, String> {
    if !valid_id(&id) {
        return Err("GitHub 409".into());
    }
    let (url, ext) = package_url(&repo, &tag, &name)?;
    let response = package(Method::GET, url, 1800).await?;
    let length = response.content_length().or(bytes).ok_or("GitHub 409")?;
    if !valid_size(length)
        || bytes.is_some_and(|n| n != length)
        || response
            .headers()
            .get("content-type")
            .and_then(|s| s.to_str().ok())
            .unwrap_or("")
            .starts_with("text/html")
    {
        return Err("GitHub 409".into());
    }
    super::save_package(app, id, ext, response, Some(length)).await
}
#[test]
fn limits_and_urls() {
    let mut h = reqwest::header::HeaderMap::new();
    assert_eq!(rate_error(403, &h, "Forbidden", 100), "GitHub 403");
    h.insert("x-ratelimit-remaining", "0".parse().unwrap());
    h.insert("x-ratelimit-reset", "300".parse().unwrap());
    assert_eq!(rate_error(403, &h, "", 100), "GitHub limit 300");
    h.insert("retry-after", "250".parse().unwrap());
    assert_eq!(rate_error(429, &h, "", 100), "GitHub limit 350");
    let (url, _) = package_url("a/mod", "v1", "Mod 1.zip").unwrap();
    assert_eq!(
        url.as_str(),
        "https://github.com/a/mod/releases/download/v1/Mod%201.zip"
    );
    assert!(package_url("a/mod", "..", "test.zip").is_err());
    assert!(package_url("a/mod", "v1", "bad.msi").is_err());
}

#[test]
fn sources() {
    assert!(valid_repo("author/mod-2.0"));
    for repo in [
        "a/..",
        "a/mod?x",
        "a/b/c",
        "https://example.org/mod",
        "/repo",
        "a/%2e",
    ] {
        assert!(!valid_repo(repo))
    }
    let mut data = json!({"draft":false,"prerelease":false,"tag_name":"v2","assets":[{"name":"mod.ZIP","id":12,"size":80,"state":"uploaded"},{"name":"installer.msi","id":13,"size":99,"state":"uploaded"}]});
    assert_eq!(
        parse(data.clone()).unwrap()["assets"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    data["prerelease"] = json!(true);
    assert!(parse(data).is_err());
}
#[test]
#[ignore = "Public GitHub network check"]
fn public_release() {
    let result = tauri::async_runtime::block_on(github_release("PCSX2/pcsx2".into())).unwrap();
    println!(
        "{} assets: {}",
        result["tag"],
        result["assets"].as_array().unwrap().len()
    );
    assert!(!result["assets"].as_array().unwrap().is_empty());
}

fn direct_parts(raw: &str) -> Result<(String, String, String), String> {
    let url = Url::parse(raw).map_err(|_| "GitHub 404")?;
    if url.scheme() != "https"
        || url.host_str() != Some("github.com")
        || url.port().is_some()
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return Err("GitHub 404".into());
    }
    let segments = url.path_segments().ok_or("GitHub 404")?.collect::<Vec<_>>();
    let [owner, repository, "releases", "download", tag, name] = segments.as_slice() else {
        return Err("GitHub 404".into());
    };
    let decode = |s: &str| {
        percent_encoding::percent_decode_str(s)
            .decode_utf8()
            .map(|v| v.into_owned())
            .map_err(|_| "GitHub 404".to_string())
    };
    let repo = format!("{owner}/{repository}");
    let tag = decode(tag)?;
    let name = decode(name)?;
    package_url(&repo, &tag, &name)?;
    Ok((repo, tag, name))
}
#[tauri::command]
pub async fn github_file(link: String) -> Result<Value, String> {
    let (repo, tag, name) = direct_parts(&link)?;
    let (url, ext) = package_url(&repo, &tag, &name)?;
    let size = package(Method::HEAD, url, 20)
        .await?
        .headers()
        .get("content-length")
        .and_then(|s| s.to_str().ok()?.parse::<u64>().ok())
        .filter(|n| valid_size(*n))
        .ok_or("GitHub 409")?;
    Ok(json!({"repo":repo,"tag":tag,"assets":[{"id":1,"name":name,"ext":ext,"size":size}]}))
}
#[test]
fn manual_link() {
    let (_, tag, name) =
        direct_parts("https://github.com/dev/game/releases/download/v1/game%201.zip").unwrap();
    assert_eq!(tag, "v1");
    assert_eq!(name, "game 1.zip");
    assert!(direct_parts("https://example.com/dev/game/releases/download/v1/mod.zip").is_err());
    assert!(direct_parts("https://github.com/dev/game/releases/download/v1/bad.msi").is_err());
}
#[test]
#[ignore = "Checks public release headers without fetching the package"]
fn eragon_head() {
    let link="https://github.com/bigevilmods/Eragon-PS2-Recomp/releases/download/1.1/Eragon-Recomp-v1.1-Windows-x64.zip";
    let data = tauri::async_runtime::block_on(github_file(link.into())).unwrap();
    assert_eq!(data["tag"], "1.1");
    println!("Size: {}", data["assets"][0]["size"]);
}
