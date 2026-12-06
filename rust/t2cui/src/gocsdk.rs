//! gocsdk glue: the Bluetooth daemon (`gocsdk -T/dev/ttyS3`) exposes a pty at /dev/goc_serial
//! speaking AT-style lines. Stock lylinkui's `lygoc` module (reverse-engineered 2026-10-19) uses
//! it for the phone's Bluetooth PAN -- the adapter's internet -- and for pairing commands:
//!
//!   -> AT#P0            at open (enable reports); AT#P1 after an `IS1` line
//!   <- IS0 / IS1 / IS2  Bluetooth link state: none / connecting / connected
//!   <- NC               PAN up: run `udhcpc -R -n -b -i bt-pan`, enable ip_forward, re-create
//!                       the nat MASQUERADE out of bt-pan (no nat flush: t2cd's REDIRECT stays)
//!   <- ND               PAN "already connected"
//!   <- NA               PAN down (seen at the instant the bt-pan link went down, 2026-10-29)
//!   -> AT#NC<mac>       ask for the PAN when the phone is connected but no NC came (every 10 s)
//!   <- MX<flag><mac><name>  paired-device report: must be answered with AT#MH or gocsdk repeats
//!                       the whole status block without end (37k lines in 30 s, 2026-10-19)
//!   <- IA               -> AT#MM (stock's reply); IB / MM / MF / PO / JH / ER / IV / NS / NA / SA
//!                       other reports (counted, logged once in a while)
//!   -> AT#CD<mac> / AT#CC<mac>   disconnect / connect a phone (page buttons; forwarded as-is)
//!   -> AT#CV<mac>       forget a phone (gocsdk debonds it and rewrites bt_conf.ini; also takes
//!                       "" = every phone, or one digit = the 1-based index of its MX report, which
//!                       is what stock sends); answered with PR<status><mac>
//!   <- SV / SS          service lines of the connected phone, SV<addr:12><uuid> (its address)
//!
//! Only this process may read the pty (stock lylinkui is not running when t2cui is the UI).
//! lylinkapp keeps its own TCP channel to gocsdk for iAP, untouched.

use std::fs::OpenOptions;
use std::io::{BufRead, BufReader, Write};
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use crate::log::Logger;

pub const DEV: &str = "/dev/goc_serial";
/// Longest line taken from gocsdk (its longest replies, the paired list `MX`, are ~100 bytes).
const MAX_LINE: usize = 1024;

/// musl/ARM `struct termios`: 4 flag words, c_line, c_cc[32], two speeds (60 bytes).
#[repr(C)]
struct Termios {
    c_iflag: u32,
    c_oflag: u32,
    c_cflag: u32,
    c_lflag: u32,
    c_line: u8,
    c_cc: [u8; 32],
    c_ispeed: u32,
    c_ospeed: u32,
}
const _: () = assert!(std::mem::size_of::<Termios>() == 60);

extern "C" {
    fn tcgetattr(fd: i32, t: *mut Termios) -> i32;
    fn tcsetattr(fd: i32, action: i32, t: *const Termios) -> i32;
    fn cfmakeraw(t: *mut Termios);
}

/// The pty slave comes up in cooked mode with ECHO: everything gocsdk writes to the master would
/// be echoed straight back to it as input, gocsdk answers that with "OK" and its status block, and
/// the loop never ends (1 500 lines/s, 2026-10-19). Raw mode, like stock lylinkui.
fn make_raw(fd: i32) -> bool {
    let mut t = Termios { c_iflag: 0, c_oflag: 0, c_cflag: 0, c_lflag: 0, c_line: 0, c_cc: [0; 32], c_ispeed: 0, c_ospeed: 0 };
    unsafe {
        if tcgetattr(fd, &mut t) != 0 {
            return false;
        }
        cfmakeraw(&mut t);
        tcsetattr(fd, 0, &t) == 0
    }
}

pub struct Gocsdk {
    log: Arc<Logger>,
    port: Mutex<Option<std::fs::File>>,
    pub bt_connected: AtomicBool,
    pub pan_up: AtomicBool,
    pub lines: AtomicU64,
    last_nc_req: Mutex<Option<Instant>>,
    pub last_line: Mutex<String>,
    counts: Mutex<std::collections::BTreeMap<String, u64>>,
    rate: Mutex<(Instant, u64)>,
    pub muted: AtomicBool,
    last_reply: Mutex<Option<Instant>>,
    last_p1: Mutex<Option<Instant>>,
    pub bt_on: AtomicBool,
    pub phone_name: Mutex<String>,
    /// address of the phone on Bluetooth (12 hex, from its SV/SS service lines; bt_conf.ini's
    /// lastaddr until one came): the status JSON's `bt`, which the car page matches against its
    /// paired list (stock sends the address there; a name never matched, so no phone was ever
    /// "Connected" on the page and Connect/Forget of a connected phone went astray -- issue #1)
    pub phone_mac: Mutex<String>,
    /// gocsdk answered a pair-list delete (PR line): the pages get the list again
    pub list_changed: AtomicBool,
    /// when the last NC came: an NA within REFUSED_WITHIN of it is the phone refusing the PAN
    nc_at: Mutex<Option<Instant>>,
    /// NC+NA pairs in a row (Android with Bluetooth tethering off accepts the PAN and drops it at once)
    refused: AtomicU32,
    /// the last pan_tune() result, logged only when it changes
    tune: Mutex<String>,
}

const REFUSED_WITHIN: Duration = Duration::from_secs(5);

impl Gocsdk {
    pub fn start(log: Arc<Logger>) -> Option<Arc<Gocsdk>> {
        if !std::path::Path::new(DEV).exists() {
            log.dbg("gocsdk: no /dev/goc_serial here");
            return None;
        }
        let g = Arc::new(Gocsdk {
            log,
            port: Mutex::new(None),
            bt_connected: AtomicBool::new(false),
            // unknown after a t2cui restart: the first AT#NC gets ND if the PAN is in fact up
            pan_up: AtomicBool::new(false),
            lines: AtomicU64::new(0),
            last_nc_req: Mutex::new(None),
            last_line: Mutex::new(String::new()),
            counts: Mutex::new(std::collections::BTreeMap::new()),
            rate: Mutex::new((Instant::now(), 0)),
            muted: AtomicBool::new(false),
            last_reply: Mutex::new(None),
            last_p1: Mutex::new(None),
            bt_on: AtomicBool::new(false),
            phone_name: Mutex::new(String::new()),
            phone_mac: Mutex::new(String::new()),
            list_changed: AtomicBool::new(false),
            nc_at: Mutex::new(None),
            refused: AtomicU32::new(0),
            tune: Mutex::new(String::new()),
        });
        let reader = g.clone();
        std::thread::Builder::new().name("gocsdk".into()).spawn(move || reader.run()).ok()?;
        let pan = g.clone();
        std::thread::Builder::new().name("btpan".into()).spawn(move || pan.pan_loop()).ok()?;
        Some(g)
    }

    pub fn send(&self, cmd: &str) -> bool {
        let mut guard = self.port.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(f) = guard.as_mut() {
            let line = format!("{}\r\n", cmd.trim_end_matches(['\r', '\n']));
            if f.write_all(line.as_bytes()).and_then(|_| f.flush()).is_ok() {
                self.log.dbg(&format!("gocsdk -> {}", cmd));
                return true;
            }
        }
        self.log.log(&format!("gocsdk: cannot send {} (port closed)", cmd));
        false
    }

    fn run(self: Arc<Self>) {
        loop {
            let f = match OpenOptions::new().read(true).write(true).open(DEV) {
                Ok(f) => f,
                Err(e) => {
                    self.log.log(&format!("gocsdk: open {}: {} (retry in 5 s)", DEV, e));
                    std::thread::sleep(Duration::from_secs(5));
                    continue;
                }
            };
            {
                use std::os::unix::io::AsRawFd;
                if !make_raw(f.as_raw_fd()) {
                    self.log.log("gocsdk: tcsetattr(raw) failed; not reading an echoing pty");
                    std::thread::sleep(Duration::from_secs(10));
                    continue;
                }
            }
            let Ok(w) = f.try_clone() else { continue };
            *self.port.lock().unwrap_or_else(|e| e.into_inner()) = Some(w);
            self.muted.store(false, Ordering::Relaxed);
            self.log.log("gocsdk: port open (raw)");
            self.send("AT#P0");
            let mut r = BufReader::new(f);
            let mut buf: Vec<u8> = Vec::with_capacity(256);
            loop {
                buf.clear();
                // Bytes, not read_line: gocsdk passes phone names through as it gets them (a CJK
                // or Cyrillic name cut mid-character is not UTF-8), and read_line's InvalidData
                // would close and reopen the port every time. Capped: a line without '\n' must
                // not grow without bound; an overlong one is cut and its rest read as the next.
                use std::io::Read;
                match (&mut r).take(MAX_LINE as u64).read_until(b'\n', &mut buf) {
                    Ok(0) => break,
                    Ok(_) => {
                        let text = String::from_utf8_lossy(&buf);
                        let line = text.trim_end_matches(['\r', '\n']).trim_start_matches(['\r', '\n']).to_string();
                        if !line.is_empty() {
                            self.on_line(&line);
                        }
                    }
                    Err(e) => {
                        self.log.log(&format!("gocsdk: read: {}", e));
                        break;
                    }
                }
            }
            *self.port.lock().unwrap_or_else(|e| e.into_inner()) = None;
            self.log.log("gocsdk: port closed, reopening in 2 s");
            std::thread::sleep(Duration::from_secs(2));
        }
    }

    fn on_line(&self, line: &str) {
        let n = self.lines.fetch_add(1, Ordering::Relaxed) + 1;
        *self.last_line.lock().unwrap_or_else(|e| e.into_inner()) = line.to_string();
        // the reply code is two ASCII letters; anything else (a line starting with a multibyte
        // character) must not be byte-sliced -- that panics, and panic = abort ends t2cui
        let code = line.get(..2).unwrap_or(line);
        let arg = line.get(2..).unwrap_or("");
        {
            let mut c = self.counts.lock().unwrap_or_else(|e| e.into_inner());
            // health counters: garbage codes must not grow the map without bound
            let key = if c.len() < 64 || c.contains_key(code) { code } else { "??" };
            *c.entry(key.to_string()).or_insert(0) += 1;
        }
        // flood guard: more than 300 lines/s means the protocol is out of step (an unanswered
        // report); stop talking and say so once, instead of filling the log
        {
            let mut r = self.rate.lock().unwrap_or_else(|e| e.into_inner());
            if r.0.elapsed() >= Duration::from_secs(1) {
                if n - r.1 > 300 && !self.muted.swap(true, Ordering::Relaxed) {
                    self.log.log(&format!("gocsdk: {} lines/s -- muting replies (protocol out of step?) last={}", n - r.1, line));
                }
                *r = (Instant::now(), n);
            }
        }
        if self.muted.load(Ordering::Relaxed) {
            return;
        }
        match code {
            "IS" => match arg.chars().next() {
                // stock lygoc (re-read 2026-10-19): IS0 = Bluetooth off -> AT#P1 turns it on;
                // IS2 = on (then it sleeps a second); any other digit = not connected
                Some('0') => {
                    self.bt_connected.store(false, Ordering::Relaxed);
                    self.pan_up.store(false, Ordering::Relaxed);
                    let mut r = self.last_p1.lock().unwrap_or_else(|e| e.into_inner());
                    if r.map(|t| t.elapsed() >= Duration::from_secs(5)).unwrap_or(true) {
                        *r = Some(Instant::now());
                        self.log.log("gocsdk: IS0 (bluetooth off) -> AT#P1");
                        self.send("AT#P1");
                    }
                }
                Some('2') => {
                    if !self.bt_on.swap(true, Ordering::Relaxed) {
                        self.log.log("gocsdk: bluetooth on (IS2)");
                    }
                }
                _ => {
                    self.log.dbg(&format!("gocsdk: {}", line));
                    self.bt_connected.store(false, Ordering::Relaxed);
                    self.phone_mac.lock().unwrap_or_else(|e| e.into_inner()).clear();
                }
            },
            "SA" => {
                // the connecting phone's name (SA토뭉이폰2 on the bench)
                if !arg.is_empty() {
                    *self.phone_name.lock().unwrap_or_else(|e| e.into_inner()) = arg.to_string();
                }
                self.log.dbg(&format!("gocsdk: {}", line));
            }
            "CN" => {
                // a phone connected (seen on every connect, before the UUID/service lines); its
                // argument is not the address -- bt_conf.ini's lastaddr serves until SV/SS name it
                if !self.bt_connected.swap(true, Ordering::Relaxed) {
                    self.log.log(&format!("gocsdk: phone connected ({})", line));
                }
                let mut m = self.phone_mac.lock().unwrap_or_else(|e| e.into_inner());
                if m.len() != 12 {
                    *m = crate::status::bt_conf().last;
                }
            }
            "SV" | "SS" => {
                // service lines: SV<addr:12><uuid...> for the phone that connected (`get`, not
                // slicing: a multibyte character there would panic, and panic = abort)
                if let Some(addr) = arg.get(..12).filter(|h| h.chars().all(|c| c.is_ascii_hexdigit())) {
                    let addr = addr.to_uppercase();
                    let mut m = self.phone_mac.lock().unwrap_or_else(|e| e.into_inner());
                    if *m != addr {
                        self.log.log(&format!("gocsdk: phone address {} ({})", addr, code));
                        *m = addr;
                    }
                }
                self.log.dbg(&format!("gocsdk: {}", line));
            }
            "PR" => {
                // reply to AT#CV (pair-list delete): PR<status><addr>, bt_conf.ini rewritten by now
                self.log.log(&format!("gocsdk: {}", line));
                self.list_changed.store(true, Ordering::Relaxed);
            }
            "DR" => {
                if self.bt_connected.swap(false, Ordering::Relaxed) {
                    self.log.log(&format!("gocsdk: phone disconnected ({})", line));
                }
                self.pan_up.store(false, Ordering::Relaxed);
                self.phone_mac.lock().unwrap_or_else(|e| e.into_inner()).clear();
            }
            "NC" => {
                // while the phone keeps refusing, the NC/NA pairs go to the debug log only
                let quiet = self.refused.load(Ordering::Relaxed) >= 3;
                let msg = format!("gocsdk: PAN up ({}), running udhcpc on bt-pan", line);
                if quiet { self.log.dbg(&msg) } else { self.log.log(&msg) }
                *self.nc_at.lock().unwrap_or_else(|e| e.into_inner()) = Some(Instant::now());
                self.pan_up.store(true, Ordering::Relaxed);
                self.bt_connected.store(true, Ordering::Relaxed);
                let msg = match pan_ip_forward() {
                    Ok(()) => format!("gocsdk: ip_forward={}", if ip_forward_on() { 1 } else { 0 }),
                    Err(e) => format!("gocsdk: ip_forward write failed: {}", e),
                };
                if quiet { self.log.dbg(&msg) } else { self.log.log(&msg) }
                let t = pan_tune();
                let mut last = self.tune.lock().unwrap_or_else(|e| e.into_inner());
                if *last != t {
                    self.log.log(&format!("gocsdk: pan tune: {}", t));
                    *last = t;
                }
            }
            "ND" => {
                // also the answer to pan_loop's periodic check while the PAN is up: logged only
                // when it tells something new
                if !self.pan_up.swap(true, Ordering::Relaxed) {
                    self.log.log(&format!("gocsdk: {} (PAN already connected)", line));
                } else {
                    self.log.dbg(&format!("gocsdk: {} (PAN still connected)", line));
                }
            }
            "NA" => {
                // PAN down. pan_loop asks for it again unless bt-pan is in fact still up.
                self.pan_up.store(false, Ordering::Relaxed);
                let _ = std::fs::remove_file("/tmp/lylink_btpan");
                let quick = self.nc_at.lock().unwrap_or_else(|e| e.into_inner()).map(|t| t.elapsed() < REFUSED_WITHIN).unwrap_or(false);
                if quick {
                    // refused (car test 2026-12-06, HONOR with tethering off: NC, NA 0.2 s later,
                    // every second for minutes, each one restarting udhcpc and the iptables rules):
                    // the next ask keeps the usual 10 s spacing
                    let n = self.refused.fetch_add(1, Ordering::Relaxed) + 1;
                    if n < 3 {
                        self.log.log(&format!("gocsdk: PAN down ({})", line));
                    } else if n == 3 {
                        self.log.log("gocsdk: the phone drops the PAN as soon as it is up (Bluetooth tethering off?): asking every 10 s, these lines go to the debug log");
                    } else {
                        self.log.dbg(&format!("gocsdk: PAN down ({}), refused #{}", line, n));
                    }
                } else {
                    self.log.log(&format!("gocsdk: PAN down ({})", line));
                    self.refused.store(0, Ordering::Relaxed);
                    // a drop after a working PAN: ask again at once, not after the 10 s spacing
                    *self.last_nc_req.lock().unwrap_or_else(|e| e.into_inner()) = None;
                }
            }
            // stock answers IA with AT#MM (and MX with AT#MH only while a list query runs: not yet);
            // never more than once in 10 s, so a reply that provokes the same report cannot loop
            "IA" => {
                let mut r = self.last_reply.lock().unwrap_or_else(|e| e.into_inner());
                if r.map(|t| t.elapsed() >= Duration::from_secs(10)).unwrap_or(true) {
                    *r = Some(Instant::now());
                    self.log.log(&format!("gocsdk: {} -> AT#MM", line));
                    self.send("AT#MM");
                }
            }
            _ => {
                // other reports (CN DR FA PS RE SC UU OP ... around a phone connect): the first of
                // each code at info level, then debug, never more than a few per code
                let c = self.counts.lock().unwrap_or_else(|e| e.into_inner()).get(code).copied().unwrap_or(0);
                if c == 1 {
                    self.log.log(&format!("gocsdk: {}", line));
                } else if c <= 3 || c % 100 == 0 {
                    self.log.dbg(&format!("gocsdk: {} (#{})", line, c));
                }
            }
        }
    }

    /// Stock `gocsdk_run` reconnect + `btpan_run`: with no phone on Bluetooth, ask gocsdk to connect
    /// the last phone (`AT#CC<mac>`, then the other paired ones in turn) every 20 s; with a phone
    /// and no PAN, ask for the PAN (`AT#NC<mac>`) every ten seconds.
    ///
    /// The PAN side runs every second (26120304; it was every 5 s): a drop is seen within ~3 s and
    /// asked for at once (NA: immediately), so the car's internet is back in a few seconds instead
    /// of 10-25. Only cheap sysfs reads happen every second; the phone-reconnect branch, bt_conf.ini
    /// reads and the 10 s spacing of repeated asks are as before.
    ///
    /// Whether the PAN is up comes from gocsdk (NC/ND up; NA/DR/IS0 down). Up to 26120303 a
    /// running `udhcpc` counted as "up", but `udhcpc -b` stays in the background after the PAN is
    /// gone, so after the first drop the PAN was never asked for again. An iPhone offers the PAN
    /// again by itself, an Android phone (Bluetooth tethering) waits to be asked.
    /// Neither a missing NA nor the interface can be trusted to show a drop (bt-pan is gocsdk's
    /// own device and may stay up with no PAN behind it: car test 2026-12-03, tethering switched
    /// off and on, no internet until a reboot), so while the PAN is "up" the loop asks AT#NC once a
    /// minute anyway: gocsdk answers ND while it is connected and connects (NC) when it is not.
    /// A bt-pan that disappears still counts as down at once.
    fn pan_loop(self: Arc<Self>) {
        let mut round = 0usize;
        let mut last_cc: Option<Instant> = None;
        let mut gone = 0u32;
        let mut asks = 0u32;
        let mut tick = 0u64;
        let mut bt_since: Option<Instant> = None;
        loop {
            std::thread::sleep(Duration::from_secs(1));
            tick += 1;
            if !self.bt_connected.load(Ordering::Relaxed) {
                bt_since = None;
                if tick % 5 != 0 {
                    continue;
                }
                if last_cc.map(|t| t.elapsed() < Duration::from_secs(20)).unwrap_or(false) {
                    continue;
                }
                let conf = crate::status::bt_conf();
                if conf.devices.is_empty() {
                    continue;
                }
                // the last connected phone first, then round-robin through the rest
                let mut order: Vec<String> = Vec::new();
                if conf.last.len() == 12 {
                    order.push(conf.last.clone());
                }
                for (a, _) in &conf.devices {
                    if !order.contains(a) {
                        order.push(a.clone());
                    }
                }
                let mac = order[round % order.len()].clone();
                round += 1;
                last_cc = Some(Instant::now());
                self.log.log(&format!("gocsdk: no phone, asking gocsdk to connect {} (AT#CC)", mac));
                self.send(&format!("AT#CC{}", mac));
                continue;
            }
            let since = *bt_since.get_or_insert_with(Instant::now);
            if self.pan_up.load(Ordering::Relaxed) {
                if pan_link() {
                    gone = 0;
                    asks = 0;
                    // up for longer than a refusal takes: the phone shares again
                    let held = self.nc_at.lock().unwrap_or_else(|e| e.into_inner()).map(|t| t.elapsed() >= REFUSED_WITHIN).unwrap_or(true);
                    if held && self.refused.swap(0, Ordering::Relaxed) >= 3 {
                        self.log.log("gocsdk: PAN up and staying up");
                    }
                    let check_due = self.last_nc_req.lock().unwrap_or_else(|e| e.into_inner()).map(|t| t.elapsed() >= Duration::from_secs(60)).unwrap_or(true);
                    if check_due {
                        let mac = crate::status::bt_conf().last;
                        *self.last_nc_req.lock().unwrap_or_else(|e| e.into_inner()) = Some(Instant::now());
                        if mac.len() == 12 {
                            self.log.dbg(&format!("gocsdk: PAN check (AT#NC{})", mac));
                            self.send(&format!("AT#NC{}", mac));
                        }
                    }
                    continue;
                }
                // three checks in a row (~3 s): NC comes a moment before the interface is up
                gone += 1;
                if gone < 3 {
                    continue;
                }
                self.log.log("gocsdk: bt-pan is gone: PAN down, asking for it again");
                self.pan_up.store(false, Ordering::Relaxed);
                let _ = std::fs::remove_file("/tmp/lylink_btpan");
                *self.last_nc_req.lock().unwrap_or_else(|e| e.into_inner()) = None;
            }
            gone = 0;
            // a phone that has just connected gets 3 s for its own service set-up first (the
            // 5 s loop used to give it 0-5 s at random); after a PAN drop the ask goes out at once
            if since.elapsed() < Duration::from_secs(3) {
                continue;
            }
            let due = self.last_nc_req.lock().unwrap_or_else(|e| e.into_inner()).map(|t| t.elapsed() >= Duration::from_secs(10)).unwrap_or(true);
            if !due {
                continue;
            }
            let mac = crate::status::bt_conf().last;
            if mac.len() != 12 {
                // look again with the usual 10 s spacing
                *self.last_nc_req.lock().unwrap_or_else(|e| e.into_inner()) = Some(Instant::now());
                self.log.dbg("gocsdk: PAN wanted but no last phone mac");
                continue;
            }
            {
                *self.last_nc_req.lock().unwrap_or_else(|e| e.into_inner()) = Some(Instant::now());
                // every 10 s while the phone refuses (Android: Bluetooth tethering off): the first
                // ask and then one line in ~5 minutes reach the log
                if asks % 30 == 0 {
                    self.log.log(&format!(
                        "gocsdk: asking for the PAN (AT#NC{}){}",
                        mac,
                        if asks > 0 { format!(", {} asks without a PAN: is Bluetooth tethering / Personal Hotspot on?", asks) } else { String::new() }
                    ));
                }
                asks += 1;
                self.send(&format!("AT#NC{}", mac));
            }
        }
    }

    pub fn health_json(&self) -> String {
        let counts: Vec<String> = self.counts.lock().unwrap_or_else(|e| e.into_inner()).iter().map(|(k, v)| format!("\"{}\": {}", k, v)).collect();
        format!("{{\"on\": {}, \"bt\": {}, \"pan\": {}, \"fwd\": {}, \"lines\": {}, \"muted\": {}, \"codes\": {{{}}}, \"last\": {}}}", self.bt_on.load(Ordering::Relaxed), self.bt_connected.load(Ordering::Relaxed), self.pan_up.load(Ordering::Relaxed), ip_forward_on(), self.lines.load(Ordering::Relaxed), self.muted.load(Ordering::Relaxed), counts.join(", "), crate::protocol::js(&self.last_line.lock().unwrap_or_else(|e| e.into_inner())))
    }
}

/// Stock `btpan_ipForward`: DHCP on bt-pan, forwarding, nat out of bt-pan. Stock flushes the
/// whole nat table first, which also drops t2cd's udp/53 REDIRECT until its keeper puts it back
/// (up to 20 s with nothing answering the car's DNS -- enough for the car's connectivity check
/// to fail and move its default route to LTE, where the UI's names do not resolve). Since
/// 26101729 only our own MASQUERADE rule is replaced.
pub fn pan_ip_forward() -> std::io::Result<()> {
    for cmd in [
        "killall udhcpc",
        "udhcpc -R -n -b -i bt-pan",
        "iptables -F",
        "iptables -t nat -D POSTROUTING -o bt-pan -j MASQUERADE",
        "iptables -t nat -D POSTROUTING -o bt-pan -j MASQUERADE",
        "iptables -P INPUT ACCEPT",
        "iptables -P FORWARD ACCEPT",
        "iptables -t nat -A POSTROUTING -o bt-pan -j MASQUERADE",
    ] {
        crate::status::sh(&format!("{} >/dev/null 2>&1", cmd));
    }
    // written directly: `echo 1 > ip_forward >/dev/null` through sh leaves the file untouched (the
    // last redirection wins), which is how 26101709..19 left the hotspot without internet.
    let r = std::fs::write(IP_FORWARD, "1\n");
    crate::status::sh("touch /tmp/lylink_btpan");
    r
}

/// A short transmit queue on bt-pan (26120501): at tens of KB/s the default 1000 packets is
/// seconds of upload queued in front of every new request. Returns what took, for the log.
/// (An MSS clamp was tried too: this kernel has the mangle table but no TCPMSS target, car log
/// 2026-12-06 -- and with 0 % loss on the PAN there was nothing for it to fix.)
pub fn pan_tune() -> String {
    match std::fs::write("/sys/class/net/bt-pan/tx_queue_len", "32\n") {
        Ok(()) => "txqueuelen 32".to_string(),
        Err(e) => format!("txqueuelen: {}", e),
    }
}

const IP_FORWARD: &str = "/proc/sys/net/ipv4/ip_forward";

/// The phone's PAN interface exists and is up (gone, or down, once the PAN drops).
pub fn pan_link() -> bool {
    let dir = std::path::Path::new("/sys/class/net/bt-pan");
    let up = std::fs::read_to_string(dir.join("flags"))
        .ok()
        .and_then(|s| u32::from_str_radix(s.trim().trim_start_matches("0x"), 16).ok())
        .map(|f| f & 1 != 0)
        .unwrap_or(false);
    up && std::fs::read_to_string(dir.join("operstate")).map(|s| s.trim() != "down").unwrap_or(true)
}

/// True when the kernel forwards (the car's and the phone's internet through the PAN).
pub fn ip_forward_on() -> bool {
    std::fs::read_to_string(IP_FORWARD).map(|s| s.trim() == "1").unwrap_or(false)
}
