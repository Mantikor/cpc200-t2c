# Сборка на Debian 12 (bookworm): t2cui и образ .img

Оригинальные скрипты писались под macOS (Homebrew, пути `/Users/taylor/...`). Ниже то же самое
для Debian 12 server, x86_64. Всё выполняется от обычного пользователя, root нужен только для `apt`.

## 0. Что понадобится кроме исходников

| Что | Зачем | Откуда |
|---|---|---|
| `update.img` — **стоковый** OTA-образ Carlinkit для ветки 1508: **26110612** или 26090414 | основа образа: из него берётся раздел `customer` с вендорскими бинарниками | `updates/T2C-26110612.1508.1-update.img` (или `T2C-26090414.1508.1-update.img`). `tools/patch_lylinkui.py` принимает только `app/lylinkui` с SHA-256 `37ce2c3a…`; образ `1508_20231209` из recovery-tools **не подойдёт**, образ этого форка (`T2C-tesla-ui-*.img`) тоже: он уже пропатчен |

**26110612 против 26090414** (проверено 2026-11-26 распаковкой обоих образов): ядро побайтно то же,
в `customer` различаются только `app/system.json` (номер версии) и `app/www/css/styles.css`
(вёрстка стоковой страницы). Все бинарники — `lylinkui`, `lylinkapp`, `ui/liblylinkui.so`,
`liblylinkaa.so`, `gocsdk` и т.д. — идентичны, поэтому патчи `build.sh`, FFI в `t2cui` и sysroot
работают без изменений. `app/www` при сборке заменяется целиком, так что разница в CSS роли не играет.
| дамп rootfs адаптера (`rootfs-mtd4-*.bin`, ~3 МБ) | sysroot для линковки t2cui: `libc.so`, `libgcc_s`, `libstdc++` устройства | с адаптера, на котором уже стоит этот форк: `curl 'http://192.168.3.1/cgi-bin/t2c.cgi?a=rootfs'` (rootfs обновлениями не меняется) |

Проверка, что `update.img` подходит (после шага 1):

```sh
rm -rf /tmp/chk
python3 tools/swu.py unpack update.img /tmp/chk          # файлы ложатся прямо в /tmp/chk: customer, kernel, sw-description
unsquashfs -q -n -d /tmp/chk/fs /tmp/chk/customer app/lylinkui
sha256sum /tmp/chk/fs/app/lylinkui      # должно начинаться с 37ce2c3a412545cb
```

## 1. Пакеты и Rust

```sh
sudo apt update
sudo apt install -y git curl build-essential python3 squashfs-tools rsync xxd clang llvm file nodejs
# rustup (в Debian rustc 1.63 — слишком старый для этих флагов линковки)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal
. "$HOME/.cargo/env"
rustup target add armv7-unknown-linux-musleabihf
```

`shasum` (нужен `verify.sh`) входит в пакет `perl`, он в Debian стоит по умолчанию.

## 2. Исходники на сервер

`origin` — чужой репозиторий, поэтому ветку на сервер проще перенести бандлом
(изменения под Android Auto лежат в ветке `feature/android-auto`):

```sh
git bundle create t2c.bundle feature/android-auto     # на рабочей машине
git clone -b feature/android-auto t2c.bundle cpc200-t2c   # на сервере
```

или скопировать папку целиком (с Windows, PowerShell):

```powershell
scp -r C:\Users\Admin\.Projects\cpc200-t2c user@server:~/
```

Файлы в рабочей копии с LF-окончаниями (`core.autocrlf=false`) — так и должно остаться:
`build.sh` отказывается собирать скрипты с CRLF.

```sh
cd ~/cpc200-t2c
chmod +x tools/*.sh rust/*/run.sh     # после scp с Windows биты исполнения теряются
cp updates/T2C-26110612.1508.1-update.img update.img   # стоковый образ (см. п. 0)
mkdir -p build/rootfs
curl -o build/rootfs/rootfs-mtd4-$(date +%Y%m%d).bin 'http://192.168.3.1/cgi-bin/t2c.cgi?a=rootfs'   # или скопировать готовый дамп
```

**Что не приходит через git** (лежит в `.gitignore`, при клоне или переносе бандлом копировать
отдельно, например из прошлого клона или `scp` с рабочей машины):

| Файл / папка | Откуда |
|---|---|
| `update.img` и `updates/*.img` | стоковый образ, см. п. 0 (`*.img` игнорируются) |
| `build/rootfs/rootfs-mtd4-*.bin` | дамп rootfs с адаптера (`build/` игнорируется) |
| `rust/sysroot/` | результат `tools/mksysroot.sh` (п. 3); можно скопировать целиком |

Без `update.img` `build.sh` падает с `FileNotFoundError: 'update.img'`, без `rust/sysroot`
линковка t2cui — с `unable to find library -llylinkui` / `-lgcc_s`.

## 3. Sysroot для t2cui

`mksysroot.sh` берёт вендорские `.so` из `work/customer/app/ui`, а эту папку создаёт `build.sh`.
Поэтому сначала один пробный прогон сборки образа (t2cui ещё нет — он просто не войдёт в образ):

```sh
tools/build.sh update.img build/tmp.img
tools/mksysroot.sh
ls rust/sysroot/{lib,vendor,stub}
```

Скрипт сам находит `clang` из apt (на macOS — Homebrew llvm); другой компилятор можно задать через `CLANG=...`.

## 4. Пути в `.cargo/config.toml` t2cui

Ничего менять не нужно: пути к sysroot в `rust/t2cui/.cargo/config.toml` и
`rust/lyshim/.cargo/config.toml` относительные (`../sysroot/...`). cargo запускает rustc и линковщик
из папки пакета, поэтому они работают в любом месте клона. Собирать нужно из `rust/t2cui`
(`cd rust/t2cui && cargo build ...`), как ниже.

В старых версиях там были зашиты пути автора (`/Users/taylor/...`); ошибка
`unable to find library -llylinkui` / `-lgcc_s` означает именно это.

## 5. Сборка t2cui (и t2cd)

```sh
cd rust/t2cui
cargo test                                                     # нативно, x86_64 (включая тесты touch_space)
cargo build --release --target armv7-unknown-linux-musleabihf
cd ../t2cd
cargo build --release --target armv7-unknown-linux-musleabihf  # DNS-сайдкар, статический, sysroot не нужен
cd ../..
```

Проверка бинарника t2cui (он должен линковаться с `libc.so` устройства, без своего malloc):

```sh
B=rust/t2cui/target/armv7-unknown-linux-musleabihf/release/t2cui
file $B                                          # ELF 32-bit LSB, ARM, dynamically linked, interpreter /lib/ld-musl-armhf.so.1
llvm-readelf -d $B | grep NEEDED                 # среди NEEDED есть libc.so и liblylinkui.so
llvm-readelf --dyn-syms $B | grep -wE 'malloc|free'   # должны быть UND (импорт), не локальные
```

## 6. Сборка образа

```sh
python3 test/check.py                                          # статические проверки страницы (нужен nodejs)
T2C_VERSION=26112601 tools/build.sh update.img build/T2C-tesla-ui-26112601.img
```

- `T2C_VERSION` — 8 цифр `YYMMDDNN`. Ставьте **больше** и последнего релиза автора (26101732), и вендорской 26110612,
  иначе страница будет предлагать «обновиться» на релиз автора. Без `T2C_VERSION` останется
  вендорская версия.
- В выводе должны быть строки `== app/t2cui: Rust UI server (... bytes ...)` и `== app/t2cd: ...`.
  Если написано `NOT built`, бинарник не найден по пути `rust/<имя>/target/armv7-unknown-linux-musleabihf/release/`.
- Раздел `customer` — 6 553 600 байт; если сборка пишет, что squashfs не помещается, образ не прошивать.
- В конце `tools/verify.sh` проверяет MD5, CRC CPIO, squashfs и наличие файлов; последняя строка — `== done: …`.

## 7. Прошивка

С машины, подключённой к Wi‑Fi адаптера (`AutoKit_xxxx`):

```sh
tools/flash.sh build/T2C-tesla-ui-26112601.img          # только предварительные проверки
tools/flash.sh build/T2C-tesla-ui-26112601.img --yes    # загрузка и ожидание перезагрузки
```

или через страницу настроек `http://192.168.3.1` → Software, или `curl`:

```sh
curl -F 'file=@build/T2C-tesla-ui-26112601.img;filename=update.img' 'http://192.168.3.1/cgi-bin/index.cgi?id=upload'
```

Ответ `{"code": 0, "msg": "upload successful"}`, затем ~5 минут не отключать питание (A/B-резерва нет).
Если Wi‑Fi адаптера не вернулся — восстановление через PhoenixSuit (раздел Recovery в docs/UPSTREAM-README.md).

## Если что-то пошло не так

- Новый t2cui можно проверить **без прошивки**: `rust/t2cui/run.sh start` (нужен флаг отладочного
  шелла `t2c_shell`, см. `rust/README.md`) — запускает его на порту 8081 вместо стокового UI.
- Вернуть вендорский UI на прошитом адаптере: создать `/mnt/UDISK/t2c_ui_stock` и перезагрузить
  (переключатель есть на странице настроек, карточка System).
