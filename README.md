# Carlinkit T2C — Android Auto–focused firmware

**English** · [Русский](README.ru.md)

Custom firmware for the Carlinkit **T2C** (TesPush T2C, hardware branch **1508**) that shows
the phone's screen in the **Tesla browser**. This is a fork of
[taylor224/cpc200-t2c](https://github.com/taylor224/cpc200-t2c), which rebuilt the adapter's
web interfaces for CarPlay on the new Tesla browser. This fork works on **Android Auto** and
on stability in daily use.

Tested on: HONOR Magic5 Pro (Android 16, MagicOS 10) + Tesla Model 3 LR (2023, Europe).
CarPlay code paths from the upstream project are kept, but **this fork has not been tested
with an iPhone**.

The original, detailed upstream description (CarPlay, H.264 decoder in the browser, Wi‑Fi,
update server, recovery with PhoenixSuit) is in [docs/UPSTREAM-README.md](docs/UPSTREAM-README.md).

> ⚠️ Flashing firmware can brick the adapter. Use only on branch **1508**
> (`http://192.168.3.1/cgi-bin/index.cgi?id=host` shows a version like `….1508.x`).
> There is no A/B fallback; keep the adapter powered while it updates. Recovery:
> *Recovery* in [docs/UPSTREAM-README.md](docs/UPSTREAM-README.md).

## What this fork changes

**Android Auto**
- Android Auto encodes at fixed resolutions (800×480, 1280×720, 1920×1080, …) whatever screen
  the adapter declares. The car page stretches that picture to the session's proportions and
  maps touch into the session size, instead of restarting the session over a "wrong" size.
- Resizing the Tesla browser (full screen ↔ window) no longer restarts the session and
  reconnects the phone: the picture is scaled, the new size is used at the next session start.
- Neutral texts: "CarPlay · Android Auto", "phone" instead of "iPhone" where it applies to both.

**Internet for the car over the phone's Bluetooth (PAN)**
- The Tesla on the adapter's Wi‑Fi gets internet from the phone over Bluetooth tethering
  (telemetry, browser, charging apps).
- Android only answers PAN requests, it never offers the PAN by itself. The adapter now asks
  again after any drop: within ~1 s after the phone reports it (switching off
  "Internet connection sharing" on the phone), within ~3 s if the interface disappears, and it
  re-checks once a minute while the PAN is up. Before, the first drop left the car without
  internet until a power cycle.

**Stability**
- t2cui (Rust UI server): a lock-order deadlock, panics on non‑UTF‑8 Bluetooth names, unbounded
  request/queue memory, a use-after-free between picture mode and the vendor decoder, a crash
  reporter that could hang — fixed. WebSocket ping/timeout.
- Car page: reconnect loop caused by late events of an old socket; decoder errors are transient
  (fresh worker, not "H.264 off" for good); shorter reconnect backoff.
- Watchdog: auto-reboot counter, stuck radio probes, hostapd wrapper waits, log saves to flash
  less often (flash wear).
- Reboot from the car page and from the phone page falls back to `reboot -f` and sysrq when init
  hangs (before, only pulling the cable helped).
- Phone page CGI: actions that change something need a per-boot token, so another page in the
  car browser cannot reboot the adapter or change the Wi‑Fi password.

**Phone page (`http://192.168.3.1/`)**
- *Install from file* checks the image (header and the whole cpio archive) before sending it,
  shows the file size in the confirmation, and re-reads a short read in slices. A phone browser
  was seen handing over only 1 MiB of a complete file; that used to end in "update failed (5)"
  and orange LEDs after two minutes.
- Languages: English and Русский on the car page, the phone page and the installer (Chinese,
  Korean and Japanese removed; the image is close to the size of its partition).
- Unused stock pictures removed, car app icons reduced to palette PNGs (~125 KB → ~41 KB).

**Other**
- Online updates come from **this fork** (`CONFIG.UPDATE_BASE_URL` in `src/www/js/app.js` and
  `src/ota-www/js/ota.js`), not from upstream, whose releases would replace this firmware.
- Car page name: `http://t2c.internal/` (the old `http://carplay.internal/` still works) or
  `http://101.200.208.6/`.
- Builds on Debian 12 (GNU `stat`, relative sysroot paths, clang from `PATH`).

## Install

1. Build the image (below) or take a `T2C-tesla-ui-*.img` from this repository's releases.
2. Copy it to the phone or laptop, join the adapter's Wi‑Fi (`AutoKit_xxxx`, default password
   `88888888`), open `http://192.168.3.1/`.
3. *Software → Install from file*, pick the `.img`, check that the size in the confirmation
   matches the file, confirm. Wait ~5 minutes: the adapter checks the file, reboots, writes the
   firmware and reboots again.

From a computer on the adapter's Wi‑Fi: `tools/flash.sh build/T2C-tesla-ui.img --yes`.

Later updates: on the car page *Settings → About → Check for updates*, or on the phone page
*Software → Check for updates*. The page downloads the image from this repository, shows the
release notes and installs only after you confirm.

First installation from the stock Carlinkit firmware is easiest with the installer page,
**https://mantikor.github.io/cpc200-t2c/** (`docs/index.html`, served by GitHub Pages): it downloads
the latest image of this fork and sends it to the adapter. The page at `taylor224.github.io`
installs **upstream** releases, not this fork.

## Publish a release (update server)

The update server is this GitHub repository: `updates/1508/version.json` on `main` says which
version is current, the image itself is on the orphan `releases` branch (served by
`raw.githubusercontent.com`, which a browser may download from; release assets it may not).
On the build machine, once: install `gh`, `gh auth login`, `gh repo set-default Mantikor/cpc200-t2c`,
and check that `git remote -v` shows this repository as `origin`. Then, after `cargo build`:

```bash
tools/release.sh YYMMDDNN [release-notes/NOTES.md]
```

It builds the image with that version, writes `version.json`, pushes the image to `releases`
and `main`, and creates the GitHub release with the image attached. An optional `NOTES.ru.md`
next to the notes file gives the Russian notes.

## Set up Android Auto with internet for the car

1. On the phone: *Settings → Mobile network → Personal hotspot* (MagicOS wording may differ) →
   turn on **Bluetooth tethering**.
2. Pair the phone with the adapter (`AutoKit_xxxx` in Bluetooth) **while tethering is on**. Android
   keeps the list of profiles from the pairing: if the adapter was paired before, unpair and pair
   again. Afterwards the adapter's ⓘ in the phone's Bluetooth list shows
   **Internet connection sharing** — it must be on.
3. In the Tesla: connect to the adapter's Wi‑Fi, open `http://t2c.internal/` in the browser.

Switching "Internet connection sharing" off on the phone does not stick while the phone is
connected — the adapter asks for the PAN again within a second. To cut the car's internet, turn
off Bluetooth tethering on the phone.

## Diagnostics

On `http://192.168.3.1/` → *System → Diagnostics*. Most useful:

| Button | What |
|---|---|
| `t2cui` | UI server log of the current boot: session, phone link, `gocsdk:` lines (Bluetooth, PAN) |
| `t2cui_saved`, `t2cui_prev` | the copy saved to flash (survives a power cut), and the previous boot's |
| `health`, `watchdog` | health line every minute, watchdog actions |

The `t2cui` log lives in RAM: read it **before** rebooting the adapter. From a laptop:

```powershell
curl.exe -s "http://192.168.3.1/cgi-bin/t2c.cgi?a=cat&f=t2cui"
```

## Build

Full walkthrough for Debian 12 (in Russian): [docs/BUILD-DEBIAN.md](docs/BUILD-DEBIAN.md).
Short version:

```bash
# once: the official 1508 update.img and the sysroot, see BUILD-DEBIAN.md (not in git)
cd rust/t2cui && cargo test && cargo build --release --target armv7-unknown-linux-musleabihf && cd ../..
cd rust/t2cd  && cargo build --release --target armv7-unknown-linux-musleabihf && cd ../..
python3 test/check.py
T2C_VERSION=YYMMDDNN tools/build.sh update.img build/T2C-tesla-ui-YYMMDDNN.img
```

**`tools/build.sh` does not compile Rust.** It packs whatever binaries are in
`rust/*/target/armv7-unknown-linux-musleabihf/release/`: after changing Rust code run `cargo build`
first, or the image silently carries the old t2cui. The build log must show
`== app/t2cui: Rust UI server (… bytes …)`, not `NOT built`.

Firmware images (`*.img`), the vendor `update.img` and the sysroot are not in git.

## Repository layout

```
src/www/            car page (Tesla browser)
src/ota-www/        phone page (http://192.168.3.1/) and cgi-bin/t2c.cgi
src/app/            watchdog, hostapd wrapper
rust/t2cui/         Rust UI server (replaces the vendor lylinkui), gocsdk / Bluetooth PAN
rust/t2cd/          DNS forwarder, debug shell
tools/              build.sh, flash.sh, verify.sh, devserver.py (adapter simulator), …
test/check.py       static checks
docs/NOTES.md       engineering notes: protocol, findings, car tests
docs/BUILD-DEBIAN.md  build guide (RU)
docs/UPSTREAM-README.md  the upstream project's README
```

## Known limitations

- Audio and microphone go phone → adapter → car over Bluetooth, not through the browser.
- While the PAN is down the adapter still answers Tesla's connectivity check, so the car stays on
  the adapter's Wi‑Fi without internet instead of falling back to LTE.
- Why a phone browser sometimes hands only 1 MiB of a file to the page is not known; the page now
  refuses such a file and says so.
- Not tested with an iPhone / CarPlay since the fork.

## Credits and license

Based on [taylor224/cpc200-t2c](https://github.com/taylor224/cpc200-t2c) — the reverse
engineering, the page rewrite, t2cui and the build tooling are that project's work. The upstream
repository has no license file; ask its author before redistributing. Carlinkit firmware and
binaries belong to their owners and are not part of this repository.
