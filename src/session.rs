use windows_sys::Win32::{Foundation::ERROR_NOT_FOUND, Security::Credentials::*};

fn vault_target(name: &str) -> Vec<u16> {
    format!("PS2 HUB/{name}\0").encode_utf16().collect()
}
pub(crate) fn vault_read(name: &str) -> Result<Option<String>, String> {
    read(&vault_target(name))
}
pub(crate) fn vault_write(name: &str, token: Option<String>) -> Result<(), String> {
    write(&mut vault_target(name), token)
}
const SESSION: &str = match option_env!("SUPABASE_URL") {
    Some(url) => url,
    None => "unconfigured",
};
fn missing() -> Result<(), String> {
    let err = std::io::Error::last_os_error();
    if err.raw_os_error() == Some(ERROR_NOT_FOUND as i32) {
        Ok(())
    } else {
        Err(err.to_string())
    }
}
fn read(target: &[u16]) -> Result<Option<String>, String> {
    let mut ptr = std::ptr::null_mut();
    // CredReadW owns the output until CredFree. Copy the bytes before releasing it.
    unsafe {
        if CredReadW(target.as_ptr(), CRED_TYPE_GENERIC, 0, &mut ptr) == 0 {
            missing()?;
            return Ok(None);
        }
        let entry = &*ptr;
        let result = if entry.CredentialBlob.is_null() || entry.CredentialBlobSize == 0 {
            None
        } else {
            let bytes =
                std::slice::from_raw_parts(entry.CredentialBlob, entry.CredentialBlobSize as usize);
            std::str::from_utf8(bytes).ok().map(str::to_owned)
        };
        CredFree(ptr.cast());
        Ok(result)
    }
}
fn write(target: &mut [u16], token: Option<String>) -> Result<(), String> {
    let Some(token) = token else {
        // The target is a private, NUL-terminated name for this project.
        if unsafe { CredDeleteW(target.as_ptr(), CRED_TYPE_GENERIC, 0) } == 0 {
            return missing();
        }
        return Ok(());
    };
    let mut bytes = token.into_bytes();
    if bytes.is_empty() || bytes.len() > 2560 {
        return Err("Invalid session".into());
    }
    let mut label: Vec<u16> = "PS2 HUB\0".encode_utf16().collect();
    let credential = CREDENTIALW {
        Type: CRED_TYPE_GENERIC,
        TargetName: target.as_mut_ptr(),
        UserName: label.as_mut_ptr(),
        CredentialBlob: bytes.as_mut_ptr(),
        CredentialBlobSize: bytes.len() as u32,
        Persist: CRED_PERSIST_LOCAL_MACHINE,
        ..Default::default()
    };
    // All backing buffers remain alive throughout the synchronous call.
    let ok = unsafe { CredWriteW(&credential, 0) };
    bytes.fill(0);
    if ok == 0 {
        return Err(std::io::Error::last_os_error().to_string());
    }
    Ok(())
}

#[tauri::command]
pub fn session_read() -> Result<Option<String>, String> {
    vault_read(SESSION)
}
#[tauri::command]
pub fn session_write(token: Option<String>) -> Result<(), String> {
    vault_write(SESSION, token)
}

#[test]
#[ignore = "Requires Windows Credential Manager access"]
fn vault_roundtrip() {
    let mut target: Vec<u16> = format!(
        "PS2 HUB/test/{:?}/{}\0",
        std::time::SystemTime::now(),
        std::process::id()
    )
    .encode_utf16()
    .collect();
    for value in ["mock", "rotated"] {
        write(&mut target, Some(value.into())).unwrap();
        assert_eq!(read(&target).unwrap().as_deref(), Some(value));
    }
    write(&mut target, None).unwrap();
    assert!(read(&target).unwrap().is_none());
    write(&mut target, None).unwrap();
}
