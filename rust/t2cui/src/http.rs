//! HTTP/1.1 front end: static files from the www directory (index.in rendered like lylinkui),
//! the few dynamic routes the page uses, and the WebSocket upgrade into the session. One thread
//! per connection (a car browser opens a handful), blocking I/O with timeouts, no allocation
//! surprises: a request line or header block over 16 KB is refused.

use std::io::{self, BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

use crate::session::Session;
use crate::ws;

pub struct Http {
    pub www: PathBuf,
    pub session: Arc<Session>,
    pub fw_path: PathBuf,
}

struct Request {
    method: String,
    path: String,
    headers: Vec<(String, String)>,
    /// read for every request but the firmware upload (see `is_firmware`)
    #[allow(dead_code)]
    body: Vec<u8>,
    /// Content-Length
    body_len: usize,
}

impl Request {
    fn is_firmware(&self) -> bool {
        self.method == "POST" && self.path.split('?').next() == Some("/tsl/fw")
    }

    fn header(&self, k: &str) -> Option<&str> {
        self.headers.iter().find(|(h, _)| h.eq_ignore_ascii_case(k)).map(|(_, v)| v.as_str())
    }
}

fn mime(path: &Path) -> &'static str {
    match path.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase().as_str() {
        "html" | "htm" => "text/html; charset=utf-8",
        "js" => "text/javascript",
        "css" => "text/css",
        "json" => "application/json",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "svg" => "image/svg+xml",
        "ico" => "image/x-icon",
        "txt" => "text/plain; charset=utf-8",
        "wasm" => "application/wasm",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "pcm" | "bin" => "application/octet-stream",
        _ => "application/octet-stream",
    }
}

/// lylinkui's template engine (NOTES): every `|` starts a 4-character token `|NNN`, replaced by
/// line `(c[2]-'0')*10 + (c[3]-'0')` of lan/<n>.txt. Our index.in has no `|`; kept for fidelity.
pub fn render_index(www: &Path, lan: u8) -> Vec<u8> {
    let lan = lan.min(2);
    let lines: Vec<String> = std::fs::read_to_string(www.join("lan").join(format!("{}.txt", lan))).map(|s| s.lines().map(|l| l.to_string()).collect()).unwrap_or_default();
    let src = std::fs::read(www.join("index.in")).unwrap_or_default();
    let mut out = Vec::with_capacity(src.len());
    let mut i = 0;
    while i < src.len() {
        if src[i] == b'|' {
            if i + 3 < src.len() {
                let idx = (src[i + 2].wrapping_sub(b'0') as usize) * 10 + src[i + 3].wrapping_sub(b'0') as usize;
                if let Some(l) = lines.get(idx) {
                    out.extend_from_slice(l.as_bytes());
                }
            }
            i += 4;
        } else {
            out.push(src[i]);
            i += 1;
        }
    }
    out
}

fn respond(w: &mut impl Write, code: u16, ctype: &str, body: &[u8], extra: &str) -> io::Result<()> {
    let reason = match code {
        200 => "OK",
        101 => "Switching Protocols",
        404 => "Not Found",
        400 => "Bad Request",
        413 => "Payload Too Large",
        405 => "Method Not Allowed",
        _ => "OK",
    };
    let hdr = format!("HTTP/1.1 {} {}\r\nContent-Type: {}\r\nContent-Length: {}\r\n{}Connection: keep-alive\r\n\r\n", code, reason, ctype, body.len(), extra);
    w.write_all(hdr.as_bytes())?;
    w.write_all(body)
}

/// Request line + headers together; also the cap on any single line.
const MAX_HEAD: usize = 16 * 1024;
/// Body of any request but the firmware upload (the page sends none; this is slack).
const MAX_BODY: usize = 64 * 1024;
/// Firmware upload: streamed to the file, never held in memory.
const MAX_FW: usize = 24 * 1024 * 1024;
/// Concurrent connections (a car page holds 1-3: the WebSocket plus file fetches). One thread
/// each; beyond this a client on the hotspot could exhaust threads and memory.
const MAX_CONNECTIONS: usize = 32;

static CONNECTIONS: AtomicUsize = AtomicUsize::new(0);

/// Decrements the connection count however the connection thread ends.
struct ConnSlot;
impl Drop for ConnSlot {
    fn drop(&mut self) {
        CONNECTIONS.fetch_sub(1, Ordering::Relaxed);
    }
}

/// One line of at most `cap` bytes. read_line alone keeps reading until '\n', so a client that
/// streams bytes without one (each read inside the timeout) grew the String until OOM.
fn read_line_capped(r: &mut BufReader<TcpStream>, cap: usize) -> io::Result<Option<String>> {
    let mut buf = Vec::new();
    let n = r.by_ref().take(cap as u64 + 1).read_until(b'\n', &mut buf)?;
    if n == 0 {
        return Ok(None);
    }
    if buf.last() != Some(&b'\n') {
        if buf.len() > cap {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "line too long"));
        }
        return Ok(None); // EOF in the middle of a line
    }
    Ok(Some(String::from_utf8_lossy(&buf).into_owned()))
}

fn read_request(r: &mut BufReader<TcpStream>) -> io::Result<Option<Request>> {
    let Some(line) = read_line_capped(r, MAX_HEAD)? else { return Ok(None) };
    let mut parts = line.split_whitespace();
    let method = parts.next().unwrap_or("").to_string();
    let path = parts.next().unwrap_or("/").to_string();
    if method.is_empty() {
        return Err(io::Error::new(io::ErrorKind::InvalidData, "bad request line"));
    }
    let mut headers = Vec::new();
    let mut total = line.len();
    loop {
        let Some(h) = read_line_capped(r, MAX_HEAD.saturating_sub(total).max(1))? else { return Ok(None) };
        total += h.len();
        if total > MAX_HEAD {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "headers too long"));
        }
        let t = h.trim_end_matches(['\r', '\n']);
        if t.is_empty() {
            break;
        }
        if let Some((k, v)) = t.split_once(':') {
            headers.push((k.trim().to_string(), v.trim().to_string()));
        }
        if headers.len() > 100 {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "too many headers"));
        }
    }
    let len: usize = headers.iter().find(|(k, _)| k.eq_ignore_ascii_case("content-length")).and_then(|(_, v)| v.parse().ok()).unwrap_or(0);
    let mut req = Request { method, path, headers, body: Vec::new(), body_len: len };
    if req.is_firmware() {
        // the body stays in the stream: Http::firmware copies it to the file in chunks
        if len > MAX_FW {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "firmware too large"));
        }
        return Ok(Some(req));
    }
    if len > MAX_BODY {
        return Err(io::Error::new(io::ErrorKind::InvalidData, "body too large"));
    }
    if len > 0 {
        req.body = vec![0u8; len];
        r.read_exact(&mut req.body)?;
    }
    Ok(Some(req))
}

impl Http {
    pub fn serve(self: Arc<Self>, listener: TcpListener) {
        for stream in listener.incoming() {
            let stream = match stream {
                Ok(s) => s,
                Err(e) => {
                    // EMFILE/ENOMEM: accept fails at once again; do not spin a core on it
                    self.session.log.dbg(&format!("http accept: {}", e));
                    std::thread::sleep(Duration::from_millis(100));
                    continue;
                }
            };
            if CONNECTIONS.fetch_add(1, Ordering::Relaxed) >= MAX_CONNECTIONS {
                CONNECTIONS.fetch_sub(1, Ordering::Relaxed);
                self.session.log.dbg(&format!("http: over {} connections, refused {}", MAX_CONNECTIONS, stream.peer_addr().map(|a| a.to_string()).unwrap_or_default()));
                drop(stream);
                continue;
            }
            let me = self.clone();
            let spawned = std::thread::Builder::new().name("http".into()).spawn(move || {
                let _slot = ConnSlot;
                me.connection(stream)
            });
            if spawned.is_err() {
                // the closure (and its slot) was never run
                CONNECTIONS.fetch_sub(1, Ordering::Relaxed);
            }
        }
    }

    /// POST /tsl/fw: the body goes straight from the socket to /tmp/update.tmp in 64 KB chunks,
    /// renamed to the image path when complete (stock lylinkui does the same, callback_tsl 1595;
    /// the stock updater picks the file up). One upload at a time.
    fn firmware(&self, req: &Request, r: &mut BufReader<TcpStream>, w: &mut impl Write) -> io::Result<()> {
        static BUSY: AtomicBool = AtomicBool::new(false);
        let dynamic = "Cache-Control: no-store\r\n";
        if BUSY.swap(true, Ordering::AcqRel) {
            // the body is still in the stream: answer and close rather than reading it
            respond(w, 200, "application/json", b"{\"ok\":0}", dynamic)?;
            w.flush()?;
            return Err(io::Error::new(io::ErrorKind::Other, "firmware upload already running"));
        }
        struct Release;
        impl Drop for Release {
            fn drop(&mut self) {
                BUSY.store(false, Ordering::Release);
            }
        }
        let _release = Release;
        let len = req.body_len;
        self.session.log.log(&format!("firmware upload {} bytes -> {}", len, self.fw_path.display()));
        let tmp = self.fw_path.with_extension("tmp");
        let copied = (|| -> io::Result<u64> {
            let mut f = std::fs::File::create(&tmp)?;
            let n = io::copy(&mut r.by_ref().take(len as u64), &mut f)?;
            f.flush()?;
            Ok(n)
        })();
        let ok = match copied {
            Ok(n) if n == len as u64 => std::fs::rename(&tmp, &self.fw_path).is_ok(),
            Ok(n) => {
                self.session.log.log(&format!("firmware upload cut short: {} of {} bytes", n, len));
                false
            }
            Err(e) => {
                self.session.log.log(&format!("firmware upload failed: {}", e));
                false
            }
        };
        if !ok {
            let _ = std::fs::remove_file(&tmp);
        } else {
            crate::status::firmware_received(&self.session, &self.fw_path);
        }
        respond(w, 200, "application/json", if ok { b"{\"ok\":1}" } else { b"{\"ok\":0}" }, dynamic)?;
        if ok {
            Ok(())
        } else {
            // the rest of a cut-short body may still be in flight: close the connection
            w.flush()?;
            Err(io::Error::new(io::ErrorKind::Other, "firmware upload failed"))
        }
    }

    fn connection(&self, stream: TcpStream) {
        let peer = stream.peer_addr().map(|a| a.to_string()).unwrap_or_default();
        let _ = stream.set_read_timeout(Some(Duration::from_secs(15)));
        let _ = stream.set_write_timeout(Some(Duration::from_secs(10)));
        let _ = stream.set_nodelay(true);
        let Ok(wstream) = stream.try_clone() else { return };
        let mut r = BufReader::with_capacity(16384, stream);
        let mut w = io::BufWriter::new(wstream);
        for _ in 0..200 {
            let req = match read_request(&mut r) {
                Ok(Some(q)) => q,
                Ok(None) => return,
                Err(e) => {
                    // idle keep-alive connections end in a read timeout: not worth a line
                    if !matches!(e.kind(), io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut | io::ErrorKind::UnexpectedEof | io::ErrorKind::ConnectionReset) {
                        self.session.log.dbg(&format!("http {}: {}", peer, e));
                    }
                    return;
                }
            };
            if req.header("Upgrade").map(|u| u.eq_ignore_ascii_case("websocket")).unwrap_or(false) {
                self.websocket(req, r, w, peer);
                return;
            }
            let keep = !req.header("Connection").map(|c| c.eq_ignore_ascii_case("close")).unwrap_or(false);
            let res = if req.is_firmware() { self.firmware(&req, &mut r, &mut w) } else { self.route(&req, &mut w) };
            if res.and_then(|_| w.flush()).is_err() || !keep {
                return;
            }
        }
    }

    fn route(&self, req: &Request, w: &mut impl Write) -> io::Result<()> {
        let path = req.path.split('?').next().unwrap_or("/");
        let dynamic = "Cache-Control: no-store\r\n";
        match (req.method.as_str(), path) {
            ("GET", "/") | ("GET", "/index.html") => {
                let lan = self.session.cfg.lock().unwrap_or_else(|e| e.into_inner()).lang();
                let body = render_index(&self.www, lan);
                respond(w, 200, "text/html; charset=utf-8", &body, dynamic)
            }
            ("GET", "/tsl/bt") => respond(w, 200, "application/json", crate::status::bt_list().as_bytes(), dynamic),
            // Tesla's connman online check: it wants `X-ConnMan-Status: online` on this URL (stock
            // lylinkui sends it); a 200 without the header reads as a captive portal ("this network
            // tried to show a login page") in the car.
            ("GET", "/online/status.html") => respond(w, 200, "text/plain", b"online", "X-ConnMan-Status: online\r\nCache-Control: no-store\r\n"),
            ("GET", "/health") => respond(w, 200, "application/json", self.session.health_json().as_bytes(), dynamic),
            ("GET", "/cmd") | ("GET", "/led") if !self.session.debug_allowed() => respond(w, 404, "text/plain", b"not found", dynamic),
            ("GET", "/cmd") => {
                // bench aid: /cmd?take=1 | ?untake=1 | ?key=0x600 | ?cmd=N  (vendor calls, logged)
                let q = req.path.split_once('?').map(|x| x.1).unwrap_or("");
                let (k, v) = q.split_once('=').unwrap_or((q, "0"));
                let n = i32::from_str_radix(v.trim_start_matches("0x"), if v.starts_with("0x") { 16 } else { 10 }).unwrap_or(0);
                let msg = self.session.debug_cmd(k, n);
                self.session.log.log(&format!("debug: {}", msg));
                respond(w, 200, "text/plain", msg.as_bytes(), dynamic)
            }
            ("GET", "/led") => {
                // bench aid: /led?name=wifi_led|link_led|model_led&v=0xRRGGBB (raw write, the policy
                // in session.tick overrides it within a second unless the state is the same)
                let q = req.path.split_once('?').map(|x| x.1).unwrap_or("");
                let get = |k: &str| q.split('&').find_map(|kv| kv.strip_prefix(k).and_then(|v| v.strip_prefix('=')).map(|v| v.to_string()));
                let leds = self.session.leds.lock().unwrap_or_else(|e| e.into_inner()).clone();
                let Some(l) = leds else { return respond(w, 404, "text/plain", b"no led sysfs", dynamic) };
                let name = get("name").unwrap_or_else(|| "model_led".into());
                let v = get("v").map(|v| u32::from_str_radix(v.trim_start_matches("0x"), 16).unwrap_or(0)).unwrap_or(0);
                let ok = l.set_raw(&name, v);
                let msg = format!("{} = {:#x} -> {}", name, v, ok);
                self.session.log.log(&msg);
                respond(w, 200, "text/plain", msg.as_bytes(), dynamic)
            }
            ("GET", "/video.jpg") => self.mjpeg(w),
            ("GET", "/mic_test.pcm") => respond(w, 404, "text/plain", b"not available", dynamic),
            // ("POST", "/tsl/fw") is handled by Http::firmware before routing (streamed body)
            ("GET", _) => {
                let rel = path.trim_start_matches('/');
                if rel.split('/').any(|seg| seg == ".." || seg.is_empty()) {
                    return respond(w, 404, "text/plain", b"not found", dynamic);
                }
                let fs = self.www.join(rel);
                match std::fs::read(&fs) {
                    Ok(body) => respond(w, 200, mime(&fs), &body, "Cache-Control: no-cache\r\n"),
                    Err(_) => respond(w, 404, "text/plain", b"not found", dynamic),
                }
            }
            _ => respond(w, 405, "text/plain", b"nope", dynamic),
        }
    }

    /// Picture mode: `multipart/x-mixed-replace` of the transcoder's JPEGs, newest frame only (a
    /// writer that falls behind skips frames). Stays open while the transport is "picture"; a
    /// switch to video ends it (the page is reloading or restarting the session by then). Returns
    /// Err at the end so the connection closes instead of waiting for another request.
    fn mjpeg(&self, w: &mut impl Write) -> io::Result<()> {
        let pic = &self.session.picture;
        if !pic.available() {
            return respond(w, 404, "text/plain", b"picture mode not available", "Cache-Control: no-store\r\n");
        }
        w.write_all(b"HTTP/1.1 200 OK\r\nContent-Type: multipart/x-mixed-replace; boundary=CarPlayVideo\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n")?;
        w.flush()?;
        self.session.ensure_picture();
        let mut last = 0u64;
        let started = Instant::now();
        let mut sent = 0u64;
        loop {
            match pic.wait_frame(last, Duration::from_secs(1)) {
                Some((seq, f)) => {
                    last = seq;
                    w.write_all(format!("--CarPlayVideo\r\nContent-Type: image/jpeg\r\nContent-Length: {}\r\n\r\n", f.len()).as_bytes())?;
                    w.write_all(&f)?;
                    w.write_all(b"\r\n")?;
                    w.flush()?;
                    sent += 1;
                }
                None => {
                    let mode = self.session.cfg.lock().unwrap_or_else(|e| e.into_inner()).mode();
                    if mode != 0 {
                        self.session.log.dbg(&format!("mjpeg: transport is video now, stream ends after {} frames", sent));
                        break;
                    }
                    // nothing to show for a long time (no phone, no video): let the page retry
                    if sent == 0 && started.elapsed() > Duration::from_secs(60) {
                        break;
                    }
                }
            }
        }
        Err(io::Error::new(io::ErrorKind::ConnectionAborted, "mjpeg stream ended"))
    }

    fn websocket(&self, req: Request, mut r: BufReader<TcpStream>, mut w: io::BufWriter<TcpStream>, peer: String) {
        let key = req.header("Sec-WebSocket-Key").unwrap_or("").to_string();
        let proto = req.header("Sec-WebSocket-Protocol").map(|p| p.contains("tsl")).unwrap_or(false);
        let accept = ws::accept_key(&key);
        let hdr = format!("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {}\r\n{}\r\n", accept, if proto { "Sec-WebSocket-Protocol: tsl\r\n" } else { "" });
        if w.write_all(hdr.as_bytes()).and_then(|_| w.flush()).is_err() {
            return;
        }
        // Liveness: a page that drove out of Wi-Fi range sends no FIN, and with nothing to write to
        // it the socket would stay a "page" forever. After WS_PING of silence the server pings (the
        // browser answers by itself, even in a hidden tab whose timers are throttled); nothing at
        // all for WS_DEAD = gone.
        const WS_PING: Duration = Duration::from_secs(20);
        const WS_DEAD: Duration = Duration::from_secs(60);
        let _ = r.get_ref().set_read_timeout(Some(WS_PING));
        let mut last_rx = Instant::now();
        let (client, rx) = self.session.attach(peer);
        // writer: drains the client's queue; the reader loop below owns the socket's read half
        let writer_client = client.clone();
        let writer = std::thread::Builder::new()
            .name(format!("ws-w{}", client.id))
            .spawn(move || {
                for frame in rx {
                    if frame.is_empty() {
                        break;
                    }
                    if w.write_all(&frame).and_then(|_| w.flush()).is_err() {
                        writer_client.alive.store(false, Ordering::Relaxed);
                        break;
                    }
                }
                let _ = w.flush();
            })
            .ok();
        loop {
            let got = ws::read_message(&mut r);
            if let Ok(Some(_)) = got {
                last_rx = Instant::now();
            }
            match got {
                Ok(Some((op, data))) => match op {
                    ws::OP_BINARY | ws::OP_TEXT => self.session.on_message(&client, &data),
                    ws::OP_PING => {
                        client.send(ws::frame(ws::OP_PONG, &data));
                    }
                    ws::OP_CLOSE => break,
                    _ => {}
                },
                Ok(None) => break,
                Err(e) => {
                    if e.kind() != io::ErrorKind::WouldBlock && e.kind() != io::ErrorKind::TimedOut {
                        self.session.log.dbg(&format!("ws #{}: {}", client.id, e));
                        break;
                    }
                    if !client.alive.load(Ordering::Relaxed) {
                        break;
                    }
                    if last_rx.elapsed() >= WS_DEAD {
                        self.session.log.log(&format!("ws #{}: nothing for {} s, closing", client.id, WS_DEAD.as_secs()));
                        break;
                    }
                    client.send(ws::frame(ws::OP_PING, b"t2c"));
                }
            }
            if !client.alive.load(Ordering::Relaxed) {
                break;
            }
        }
        self.session.detach(&client);
        client.send(Vec::new()); // wake the writer so it exits
        let _ = r.get_ref().shutdown(std::net::Shutdown::Both);
        if let Some(t) = writer {
            let _ = t.join();
        }
    }
}
