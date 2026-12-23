use std::{
    io::{Read, Write},
    net::{TcpListener, TcpStream},
    sync::Mutex,
    time::{Duration, Instant},
};

static ACTIVE: Mutex<Option<Instant>> = Mutex::new(None);
const WINDOW: Duration = Duration::from_secs(1800);

#[tauri::command]
pub fn confirmation_page() -> bool {
    let mut active = ACTIVE.lock().unwrap();
    if active.is_some() {
        *active = Some(Instant::now());
        return true;
    }
    let Ok(listener) = TcpListener::bind(("127.0.0.1", 3000)) else {
        return false;
    };
    if listener.set_nonblocking(true).is_err() {
        return false;
    }
    *active = Some(Instant::now());
    std::thread::spawn(move || loop {
        {
            let mut active = ACTIVE.lock().unwrap();
            if active.is_none_or(|since| since.elapsed() >= WINDOW) {
                drop(listener);
                *active = None;
                break;
            }
        }
        if let Ok((stream, _)) = listener.accept() {
            let _ = respond(stream);
        } else {
            std::thread::sleep(Duration::from_millis(100));
        }
    });
    true
}

fn respond(mut stream: TcpStream) -> std::io::Result<()> {
    stream.set_read_timeout(Some(Duration::from_secs(2)))?;
    stream.set_write_timeout(Some(Duration::from_secs(2)))?;
    let mut data = [0; 8192];
    let mut n = 0;
    while n < data.len() && !data[..n].windows(4).any(|s| s == b"\r\n\r\n") {
        let count = stream.read(&mut data[n..])?;
        if count == 0 {
            return Ok(());
        }
        n += count;
    }
    let request = String::from_utf8_lossy(&data[..n]);
    if !request.starts_with("GET /")
        || !request
            .lines()
            .any(|line| line.eq_ignore_ascii_case("Host: localhost:3000"))
    {
        return stream.write_all(b"HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
    }
    let body = include_str!("confirmation.html");
    write!(stream,"HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nContent-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'\r\nConnection: close\r\n\r\n{}",body.len(),body)
}

#[test]
fn callback_page() {
    let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
    let mut client = TcpStream::connect(listener.local_addr().unwrap()).unwrap();
    client
        .write_all(b"GET / HTTP/1.1\r\nHost: localhost:3000\r\n\r\n")
        .unwrap();
    respond(listener.accept().unwrap().0).unwrap();
    let mut html = String::new();
    client.read_to_string(&mut html).unwrap();
    assert!(html.starts_with("HTTP/1.1 200") && html.contains("history.replaceState"));
}
