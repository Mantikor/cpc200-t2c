/* Phone-facing page of the T2C. Data sources:
 *   /cgi-bin/index.cgi?id=host|set|upload   stock CGI (version, resolution, channel, upload)
 *   /hw.json                                 written by the adapter at boot (hardware id)
 *   /cgi-bin/t2c.cgi?a=info|reboot|log|cat|wifi|channel|name|unname   helper script shipped with this firmware
 */
(function () {
  'use strict';
  var CONFIG = {
    // <base>/<branch>/version.json, e.g. .../updates/1508/version.json (fixed: the page cannot
    // be pointed at another server). Empty = online check off: the "Check for updates" button
    // is hidden and only "Install from file" remains. Keep in step with src/www/js/app.js.
    UPDATE_BASE_URL: 'https://raw.githubusercontent.com/Mantikor/cpc200-t2c/main/updates'
  };
  var CHANNELS = [6, 36, 40, 44, 48, 149, 153, 157, 161, 165];
  var CH40 = [36, 40, 44, 48, 149, 153, 157, 161];   // 5 GHz channels the hostapd wrapper runs at 40 MHz (valid HT40 pair)
  var DIAG = ['top', 'health', 'health_saved', 'watchdog', 'crash', 't2cd', 't2cd_log', 't2cui', 't2cui_saved', 't2cui_prev', 'thermal', 'btaudio', 'dns', 'pan', 'iptables', 'hostapd', 'hostapd_default', 'lycfg', 'system', 'mtd', 'cmdline', 'mounts', 'meminfo', 'udisk', 'etc_wifi', 'ps', 'env', 'ifconfig', 'private',
    'hostapd_t2c', 't2c_hostapd', 'hostapd_log', 'flags', 'maps', 'usb', 'vht_fail', 'hostapd_caps', 'wlan_params', 'wlan_ls', 'wlan_all_sta_info', 'wlan_ap_info', 'wlan_trx_info', 'wlan_rx_signal'];

  var T = {};
  T.en = {
    'cp.name': 'Device name', 'cp.name_now': 'Now: Bluetooth {bt} · CarPlay {car}',
    'cp.name_hint': 'Shown in the phone\'s Bluetooth list and as the car name in CarPlay. Up to 12 letters, digits, spaces and _ . -. The adapter reboots; the Wi‑Fi network name stays the same.',
    'q.name': 'Rename the adapter to “{name}”? It reboots.', 'msg.name_chars': 'Use 1–12 letters, digits, spaces or _ . - (no space at the start or end)',
    'stg.download': 'Download', 'stg.upload': 'Send', 'stg.verify': 'Check', 'stg.write': 'Write · reboot', 'stg.done': 'Done',
    'sw.verifying': 'The adapter is checking and preparing the image', 'sw.writing': 'Writing the firmware — the adapter’s Wi‑Fi is off for about a minute; this page waits for it',
    'sw.elapsed': 'Elapsed {t}', 'sw.left': 'about {t} left', 'sw.same': 'The adapter came back with the old version',
    'sec.status': 'Status', 'st.wifi': 'Wi‑Fi network', 'st.channel': 'Channel', 'st.fw': 'Firmware', 'st.hw': 'Hardware',
    'st.uptime': 'Uptime', 'st.mem': 'Memory used', 'st.cpu': 'CPU', 'st.clients': 'Connected devices',
    'cp.res': 'Resolution', 'cp.auto': 'Auto', 'cp.res_hint': 'HD 1376×1072, SD 800×800, Auto follows the Tesla page. The Tesla page can override this per session.',
    'cp.icon': 'Car icon', 'cp.btnet': 'BT modem', 'on': 'On', 'off': 'Off',
    'wifi.channel': 'Channel', 'wifi.rec': 'recommended', 'wifi.channel_hint': 'Changing the channel reboots the adapter; your phone reconnects by itself. 36–48 and 149–161 are 5 GHz at 40 MHz (recommended), 165 is 5 GHz at 20 MHz, 6 is 2.4 GHz.',
    'wifi.psk': 'Password', 'wifi.psk_hint': '8–11 characters (letters, digits, ! @ # $ ^ * ( ) _ - . , : ; ? ~). The adapter reboots; the phone and the Tesla must rejoin with the new password.',
    'wifi.noedit': 'No saved settings file yet — set a password once from the Tesla screen (Wi‑Fi page), then it can be changed here.',
    'save': 'Save', 'show': 'Show', 'hide': 'Hide', 'ok': 'OK', 'cancel': 'Cancel',
    'sec.system': 'System', 'sys.reboot': 'Reboot', 'sys.ui': 'Car screen UI', 'sys.ui_hint': 'The new UI is the default. Switching reboots the adapter.', 'sys.ui_rust': 'New UI', 'sys.ui_stock': 'Vendor UI', 'q.ui': 'Switch the car screen UI and reboot?', 'sys.usb': 'USB console', 'sys.usb_hint': 'Root shell on the USB-C port for a laptop (tools/usbserial.py). Keep it off in the car.', 'sys.usb_on': 'On', 'sys.usb_off': 'Off', 'sys.log': 'Download log', 'sys.reset': 'Factory reset', 'sys.diag': 'Diagnostics',
    'sec.software': 'Software', 'sw.current': 'Installed',
    'sw.check': 'Check for updates', 'sw.upload': 'Install from file', 'sw.install': 'Download and install',
    'sw.latest': 'Your software is up to date', 'sw.new': 'New version available', 'sw.checking': 'Checking…', 'sw.check_fail': 'Could not reach the update server',
    'sw.downloading': 'Downloading…', 'sw.uploading': 'Uploading to the adapter…', 'sw.installing': 'Installing — the adapter reboots twice, keep it powered',
    'sw.done': 'Update complete', 'sw.fail': 'Update failed', 'sw.rejected': 'The adapter rejected the file', 'sw.badfile': 'This file is not a complete firmware image ({d}). Copy the .img to the phone again and check its size.',
    'q.reboot': 'Reboot the adapter now?', 'q.reset': 'Reset all settings?\nBluetooth pairings and the Wi‑Fi password are erased and the adapter reboots.',
    'q.channel': 'Switch the hotspot to channel {ch}?', 'q.install': 'Install version {v}?', 'sw.short': 'The browser gave the page only {got} of the file\'s {size} bytes. Pick the file again from internal storage (not Recent / cloud), or use another browser.',
    'q.wifi': 'Change the Wi‑Fi password to “{psk}”? The adapter reboots and the car and phone must join with the new password.',
    'msg.rebooting': 'Rebooting… this page reconnects by itself', 'msg.back': 'Adapter is back online', 'msg.offline': 'Adapter not reachable — join its Wi‑Fi',
    'msg.saved': 'Saved', 'msg.fail': 'Failed', 'msg.reset': 'Resetting… the hotspot name and password return to their defaults',
    'msg.psk_short': 'Password must be 8–11 characters', 'msg.psk_chars': 'Unsupported character in password', 'msg.ok': 'Done',
    'sec.phone': 'CarPlay · Android Auto', 'link.go': 'Open phone screen', 'link.hint': 'Phone screen page on this adapter (port 8080): open it from the car browser or any device on the hotspot.'
  };
  T.ru = {
    'cp.name': 'Имя устройства', 'cp.name_now': 'Сейчас: Bluetooth {bt} · CarPlay {car}',
    'cp.name_hint': 'Показывается в списке Bluetooth телефона и как имя машины в CarPlay. До 12 латинских букв, цифр, пробелов и _ . -. Адаптер перезагрузится; имя сети Wi‑Fi не изменится.',
    'q.name': 'Переименовать адаптер в «{name}»? Он перезагрузится.', 'msg.name_chars': 'Допустимо 1–12 латинских букв, цифр, пробелов или _ . - (без пробела в начале и в конце)',
    'stg.download': 'Загрузка', 'stg.upload': 'Передача', 'stg.verify': 'Проверка', 'stg.write': 'Запись · перезагрузка', 'stg.done': 'Готово',
    'sw.verifying': 'Адаптер проверяет и готовит образ', 'sw.writing': 'Запись прошивки — Wi‑Fi адаптера отключится примерно на минуту; страница дождётся его',
    'sw.elapsed': 'Прошло {t}', 'sw.left': 'осталось около {t}', 'sw.same': 'Адаптер вернулся со старой версией',
    'sec.status': 'Состояние', 'st.wifi': 'Сеть Wi‑Fi', 'st.channel': 'Канал', 'st.fw': 'Прошивка', 'st.hw': 'Оборудование',
    'st.uptime': 'Время работы', 'st.mem': 'Занято памяти', 'st.cpu': 'CPU', 'st.clients': 'Подключённые устройства',
    'cp.res': 'Разрешение', 'cp.auto': 'Авто', 'cp.res_hint': 'HD 1376×1072, SD 800×800, «Авто» следует за страницей Tesla. Страница Tesla может переопределить размер для своей сессии.',
    'cp.icon': 'Значок машины', 'cp.btnet': 'BT-модем', 'on': 'Вкл.', 'off': 'Выкл.',
    'wifi.channel': 'Канал', 'wifi.rec': 'рекомендуется', 'wifi.channel_hint': 'Смена канала перезагружает адаптер; телефон переподключится сам. 36–48 и 149–161 — 5 ГГц с шириной 40 МГц (рекомендуется), 165 — 5 ГГц 20 МГц, 6 — 2,4 ГГц.',
    'wifi.psk': 'Пароль', 'wifi.psk_hint': '8–11 символов (латинские буквы, цифры, ! @ # $ ^ * ( ) _ - . , : ; ? ~). Адаптер перезагрузится; телефону и Tesla нужно будет подключиться с новым паролем.',
    'wifi.noedit': 'Файла настроек ещё нет — один раз задайте пароль с экрана Tesla (раздел Wi‑Fi), после этого его можно менять здесь.',
    'save': 'Сохранить', 'show': 'Показать', 'hide': 'Скрыть', 'ok': 'ОК', 'cancel': 'Отмена',
    'sec.system': 'Система', 'sys.reboot': 'Перезагрузить', 'sys.ui': 'Интерфейс в машине', 'sys.ui_hint': 'Новый интерфейс используется по умолчанию. Переключение перезагружает адаптер.', 'sys.ui_rust': 'Новый', 'sys.ui_stock': 'Заводской', 'q.ui': 'Переключить интерфейс в машине и перезагрузить?', 'sys.usb': 'USB-консоль', 'sys.usb_hint': 'Root-доступ через порт USB-C для ноутбука (tools/usbserial.py). В машине держите выключенной.', 'sys.usb_on': 'Вкл.', 'sys.usb_off': 'Выкл.', 'sys.log': 'Скачать журнал', 'sys.reset': 'Сброс настроек', 'sys.diag': 'Диагностика',
    'sec.software': 'Программа', 'sw.current': 'Установлена',
    'sw.check': 'Проверить обновления', 'sw.upload': 'Установить из файла', 'sw.install': 'Скачать и установить',
    'sw.latest': 'Установлена последняя версия', 'sw.new': 'Доступна новая версия', 'sw.checking': 'Проверка…', 'sw.check_fail': 'Сервер обновлений недоступен',
    'sw.downloading': 'Загрузка…', 'sw.uploading': 'Передача на адаптер…', 'sw.installing': 'Установка — адаптер дважды перезагрузится, не отключайте питание',
    'sw.done': 'Обновление завершено', 'sw.fail': 'Обновление не удалось', 'sw.rejected': 'Адаптер отклонил файл', 'sw.badfile': 'Файл не является целым образом прошивки ({d}). Скопируйте .img на телефон заново и проверьте его размер.',
    'q.reboot': 'Перезагрузить адаптер сейчас?', 'q.reset': 'Сбросить все настройки?\nСопряжения Bluetooth и пароль Wi‑Fi будут удалены, адаптер перезагрузится.',
    'q.channel': 'Переключить точку доступа на канал {ch}?', 'q.install': 'Установить версию {v}?', 'sw.short': 'Браузер отдал странице только {got} из {size} байт файла. Выберите файл заново из внутренней памяти (не из «Недавних» и не из облака) или откройте страницу в другом браузере.',
    'q.wifi': 'Сменить пароль Wi‑Fi на «{psk}»? Адаптер перезагрузится, машине и телефону нужно будет подключиться с новым паролем.',
    'msg.rebooting': 'Перезагрузка… страница переподключится сама', 'msg.back': 'Адаптер снова в сети', 'msg.offline': 'Адаптер недоступен — подключитесь к его Wi‑Fi',
    'msg.saved': 'Сохранено', 'msg.fail': 'Ошибка', 'msg.reset': 'Сброс… имя и пароль точки доступа вернутся к заводским',
    'msg.psk_short': 'Пароль должен быть от 8 до 11 символов', 'msg.psk_chars': 'Недопустимый символ в пароле', 'msg.ok': 'Готово',
    'sec.phone': 'CarPlay · Android Auto', 'link.go': 'Открыть экран телефона', 'link.hint': 'Страница экрана телефона на этом адаптере (порт 8080): откройте её в браузере машины или на любом устройстве в точке доступа.'
  };
  
  

  var lang = 'en';
  function pickLang(pref) {
    if (pref && pref !== 'auto' && T[pref]) return pref;
    var n = (navigator.language || 'en').toLowerCase();
    if (n.indexOf('ru') === 0) return 'ru';
    return 'en';
  }
  function t(k, vars) {
    var s = (T[lang] && T[lang][k]) || T.en[k] || k;
    if (vars) Object.keys(vars).forEach(function (v) { s = s.replace('{' + v + '}', vars[v]); });
    return s;
  }
  function applyLang() {
    document.documentElement.lang = lang;
    var els = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) els[i].textContent = t(els[i].getAttribute('data-i18n'));
  }

  function $(id) { return document.getElementById(id); }
  function get(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  // t2c.cgi actions that change something carry the per-boot token from ?a=info (CSRF guard)
  function act(q) { return '/cgi-bin/t2c.cgi?a=' + q + '&t=' + encodeURIComponent((info && info.tok) || ''); }
  function getOk(url) { return get(url).then(function (j) { if (j.code !== 0) throw new Error(j.msg || ('code ' + j.code)); return j; }); }
  function toast(msg, ms) {
    var el = $('toast'); el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(toast.timer); toast.timer = setTimeout(function () { el.classList.add('hidden'); }, ms || 2500);
  }
  function confirmBox(msg) {
    return new Promise(function (resolve) {
      var m = $('modal'); $('modal-text').textContent = msg; m.classList.remove('hidden');
      function done(v) { m.classList.add('hidden'); $('modal-ok').onclick = $('modal-cancel').onclick = null; resolve(v); }
      $('modal-ok').onclick = function () { done(true); };
      $('modal-cancel').onclick = function () { done(false); };
    });
  }
  function banner(msg) { var b = $('banner'); if (msg) { b.textContent = msg; b.classList.remove('hidden'); } else b.classList.add('hidden'); }
  function segSet(id, v) {
    var bs = $(id).querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-v') === String(v));
  }
  function segBind(id, fn) {
    var bs = $(id).querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { var v = this.getAttribute('data-v'); Promise.resolve(fn(v)).then(function (ok) { if (ok !== false) segSet(id, v); }); };
  }
  function fmtUptime(s) {
    s = +s || 0; var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return (d ? d + 'd ' : '') + h + 'h ' + m + 'm';
  }
  function fmtKb(kb) { return kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB'; }

  var host = null, info = null, appver = '', branch = '', uuid = '', sn = '';

  function setCgi(query) {
    return get('/cgi-bin/index.cgi?id=set&' + query).then(function (j) {
      if (j.code !== 0) throw new Error('code ' + j.code);
      toast(t('msg.saved')); return true;
    }).catch(function (e) { toast(t('msg.fail') + ' (' + e.message + ')'); return false; });
  }

  function loadHost() {
    return get('/cgi-bin/index.cgi?id=host').then(function (j) {
      host = j;
      appver = (j.sys && j.sys.appver) || '';
      branch = appver.split('.')[1] || '';
      sn = j.sn || ''; uuid = (j.wifi || '').replace(/:/g, '');
      $('st-fw').textContent = appver || '—'; $('sw-cur').textContent = appver || '—';
      $('st-uuid').textContent = uuid || '—';
      $('st-ssid').textContent = j.name || '—';
      $('st-ch').textContent = j.sig != null ? j.sig : '—';
      $('row-pix').hidden = j.pix == null;
      if (j.pix != null) segSet('seg-pix', j.pix);
      var sel = $('sel-ch'); if (j.sig != null && CHANNELS.indexOf(+j.sig) < 0) addChannel(+j.sig); sel.value = String(j.sig);
      $('row-icon').hidden = branch !== '1347';
      $('hint-pix').hidden = j.pix == null;
      segSet('seg-icon', j.name === 'Tesla' ? 'tsl0Tesla' : '');
      if (j.btnet === 1 || j.btnet === 2) segSet('seg-btnet', j.btnet === 2 ? 1 : 0);
      $('foot').textContent = (j.name ? j.name + ' · ' : '') + appver;
      banner(null);
    });
  }
  function loadHw() {
    return get('/hw.json').then(function (j) {
      $('st-hw').textContent = j.hw || '—';
      var bt = j.hw === 'BT_Network' || branch === '1552';
      $('row-btnet').hidden = bt;
    }).catch(function () { $('st-hw').textContent = '—'; }).then(showCarplayCard);
  }
  function loadInfo() {
    return get('/cgi-bin/t2c.cgi?a=info').then(function (j) {
      info = j;
      $('st-uptime').textContent = fmtUptime(j.uptime);
      var used = (j.mem_total_kb || 0) - (j.mem_avail_kb || 0);
      $('st-mem').textContent = j.mem_total_kb ? fmtKb(used) + ' / ' + fmtKb(j.mem_total_kb) + ' (' + Math.round(used * 100 / j.mem_total_kb) + '%)' : '—';
      $('st-cpu').textContent = (j.cpu_pct != null ? j.cpu_pct + '%' : '—') + (j.load ? ' · load ' + String(j.load).split(' ')[0] : '');
      $('st-clients').textContent = j.clients != null ? j.clients : '—';
      if (j.ssid) $('st-ssid').textContent = j.ssid;
      if (j.channel) { $('st-ch').textContent = j.channel; $('sel-ch').value = String(j.channel); }
      $('wifi-edit').hidden = !j.wifi_edit;
      $('wifi-view').hidden = !!j.wifi_edit;
      $('in-psk').value = j.psk || '';
      $('wifi-psk-text').textContent = '••••••••';
      // cgi 3 and later can rename the adapter (Bluetooth name + CarPlay car name)
      $('name-edit').hidden = !(j.cgi >= 3);
      if (j.cgi >= 3) {
        if (document.activeElement !== $('in-name')) $('in-name').value = j.devname || j.btname || '';
        $('name-now').textContent = t('cp.name_now', { bt: j.btname || '—', car: j.carname || '—' });
      }
      showCarplayCard();
    }).catch(function () { info = null; $('wifi-view').hidden = false; });
  }
  function showCarplayCard() {
    var card = $('card-carplay');
    card.hidden = !card.querySelector('.row:not([hidden]), #name-edit:not([hidden])');
  }
  function channelText(ch) {
    if (ch < 15) return ch + ' \u00b7 2.4 GHz';
    if (CH40.indexOf(ch) >= 0) return ch + ' \u00b7 5 GHz \u00b7 40 MHz \u00b7 ' + t('wifi.rec');
    return ch + ' \u00b7 5 GHz \u00b7 20 MHz';
  }
  function addChannel(ch) { var o = document.createElement('option'); o.value = ch; o.textContent = channelText(ch); $('sel-ch').appendChild(o); }
  function relabelChannels() { Array.prototype.forEach.call($('sel-ch').options, function (o) { o.textContent = channelText(+o.value); }); }

  /* ------------------------------------------------------------ reboot watch */
  function waitForReboot(msgWhileDown, onBack) {
    var seenDown = false, t0 = Date.now();
    banner(msgWhileDown);
    (function poll() {
      fetch('/cgi-bin/index.cgi?id=host', { cache: 'no-store' }).then(function (r) { return r.ok; }).catch(function () { return false; }).then(function (ok) {
        if (ok && seenDown) { banner(t('msg.back')); toast(t('msg.back')); if (onBack) onBack(); else setTimeout(function () { location.reload(); }, 1500); return; }
        if (!ok) seenDown = true;
        if (Date.now() - t0 > 10 * 60000) { banner(t('msg.offline')); return; }
        setTimeout(poll, 3000);
      });
    })();
  }

  /* ------------------------------------------------------------ software */
  function updateBase() { return CONFIG.UPDATE_BASE_URL; }
  var candidate = null;
  function pickVersion(j) {
    var mine = (sn + uuid).toLowerCase();
    if (j.test && mine) {
      for (var i = 0; i < j.test.length; i++) {
        var tst = j.test[i]; if (!tst.sn) continue;
        var parts = tst.sn.split(',');
        for (var k = 0; k < parts.length; k++) {
          var s = parts[k].toLowerCase();
          if (s && mine.slice(-s.length) === s) return tst.appver > appver ? tst : null;
        }
      }
    }
    return j.appver > appver ? j : null;
  }
  // Release notes in the page language for every release newer than the installed one
  // (version.json "history", newest first); older files and test entries only have "msg".
  function noteOf(e) { var n = e.notes || {}; return n[lang] || n[lang.split('-')[0]] || n.en || e.msg || ''; }
  function releaseNotes(j, c) {
    var cur = appver.substring(0, 8);
    var list = c === j ? (j.history || []).filter(function (e) { return String(e.v).substring(0, 8) > cur; }) : [];
    if (!list.length) return noteOf(c);
    return list.slice(0, 6).map(function (e) { return String(e.v).substring(0, 8) + '\n' + noteOf(e); }).join('\n\n');
  }
  function checkUpdate() {
    $('sw-result').classList.add('hidden'); $('btn-check').disabled = true; toast(t('sw.checking'), 8000);
    fetch(updateBase() + '/' + branch + '/version.json?rand=' + Math.random(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) {
        candidate = pickVersion(j);
        $('btn-check').disabled = false;
        if (!candidate) { toast(t('sw.latest')); return; }
        $('sw-new').textContent = t('sw.new') + ': ' + candidate.appver;
        $('sw-note').textContent = releaseNotes(j, candidate);
        $('sw-result').classList.remove('hidden'); toast(t('sw.new'));
      })
      .catch(function () { $('btn-check').disabled = false; toast(t('sw.check_fail'), 4000); });
  }

  /* Install progress. Download and upload are measured; what the adapter does afterwards is
   * known only coarsely: index.cgi?id=host reports update 1-2 while it checks and prepares
   * the image (about 4.5 minutes on the bench), then it reboots into recovery to write the
   * flash (no answer for ~30-60 s) and comes back with the new version (update 3 = done,
   * above 3 = failure code, as the stock page reads it). */
  var STAGES = ['download', 'upload', 'verify', 'write', 'done'];
  var SPAN = { download: [0, 40], upload: [40, 55], verify: [55, 88], write: [88, 99], done: [100, 100] };
  var EXPECT = { verify: 270, write: 45 };   // seconds
  var job = null;
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  function stageElapsed() { return (Date.now() - job.tStage) / 1000; }
  function setStage(name, frac, msg) {
    if (!job) return;
    if (job.stage !== name) { job.stage = name; job.tStage = Date.now(); }
    var idx = STAGES.indexOf(name), lis = $('sw-stages').querySelectorAll('li');
    for (var i = 0; i < lis.length; i++) {
      var st = lis[i].getAttribute('data-s'), k = STAGES.indexOf(st);
      lis[i].className = job.skip[st] ? 'skip' : (k < idx || name === 'done') ? 'done' : k === idx ? 'now' : '';
    }
    var r = SPAN[name], pct = r[0] + (r[1] - r[0]) * Math.max(0, Math.min(1, frac || 0));
    $('sw-prog').classList.remove('hidden');
    $('sw-bar').style.width = pct + '%';
    $('sw-pct').textContent = Math.floor(pct) + '%';
    if (msg != null) $('sw-msg').textContent = msg;
    showEta();
  }
  function showEta() {
    if (!job) return;
    var txt = t('sw.elapsed', { t: fmtTime((Date.now() - job.t0) / 1000) });
    if (!job.end && (job.stage === 'verify' || job.stage === 'write')) {
      var left = job.stage === 'verify' ? Math.max(30, EXPECT.verify - stageElapsed()) + EXPECT.write : Math.max(10, EXPECT.write - stageElapsed());
      txt += ' · ' + t('sw.left', { t: fmtTime(left) });
    }
    $('sw-eta').textContent = txt;
  }
  function endJob(ok, msg) {
    job.end = true; clearInterval(job.timer);
    if (!ok) {
      var cur = $('sw-stages').querySelector('li.now'); if (cur) cur.className = 'fail';
      $('sw-msg').textContent = msg; $('btn-install').disabled = false; $('btn-check').disabled = false;
    }
    showEta();
  }
  function download(url) {
    setStage('download', 0, t('sw.downloading'));
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      var total = +r.headers.get('Content-Length') || 0, got = 0, chunks = [], reader = r.body.getReader();
      return (function read() {
        return reader.read().then(function (res) {
          if (res.done) { var out = new Uint8Array(got), p = 0; chunks.forEach(function (c) { out.set(c, p); p += c.length; }); return out; }
          chunks.push(res.value); got += res.value.length;
          if (total) setStage('download', got / total);
          return read();
        });
      })();
    });
  }
  /* An update image is "<md5>  update.swu\n" followed by a cpio (newc) archive. Walking the cpio
   * headers to the TRAILER!!! entry proves the file is complete before the adapter sees it: a
   * phone once handed the page a copy cut at exactly 1 MiB, the stock updater took ~2 minutes to
   * report status 5 and blinked orange (2026-12-03). Returns null when fine, else a short reason. */
  function checkImage(b) {
    var nl = -1, i;
    for (i = 0; i < Math.min(b.length, 128); i++) if (b[i] === 10) { nl = i; break; }
    var head = nl > 0 ? String.fromCharCode.apply(null, b.subarray(0, nl)) : '';
    if (!/^[0-9a-f]{32}\s+\S+$/.test(head)) return 'no image header, ' + b.length + ' B';
    var base = nl + 1, p = base;
    function txt(o, n) { return String.fromCharCode.apply(null, b.subarray(o, o + n)); }
    function al(x) { return base + ((x - base + 3) & ~3); }
    for (var guard = 0; guard < 1000; guard++) {
      if (p + 110 > b.length) break;
      var magic = txt(p, 6);
      if (magic !== '070701' && magic !== '070702') return 'bad archive at ' + p;
      var fsize = parseInt(txt(p + 54, 8), 16), nsize = parseInt(txt(p + 94, 8), 16);
      if (!(fsize >= 0) || !(nsize > 0)) return 'bad archive at ' + p;
      var name = txt(p + 110, nsize - 1);
      var data = al(p + 110 + nsize);
      if (name === 'TRAILER!!!') return null;
      p = al(data + fsize);
      if (p > b.length) return b.length + ' of ' + p + '+ B';
    }
    return 'cut off at ' + b.length + ' B';
  }

  /* A phone (Honor, 2026-12-03) sent exactly 1 MiB of a complete 8.7 MB file. Read the whole file
   * first; if the browser hands over less than File.size, read it again in 256 KB slices (a
   * different path through the browser's blob reader) before giving up with both numbers. */
  function readFile(f) {
    function sliced() {
      var CH = 262144, parts = [], off = 0;
      function joined() {
        var out = new Uint8Array(off), p = 0;
        parts.forEach(function (c) { out.set(c, p); p += c.length; });
        return out;
      }
      return (function next() {
        if (off >= f.size) return joined();
        return f.slice(off, Math.min(f.size, off + CH)).arrayBuffer().then(function (b) {
          if (!b.byteLength) return joined();   // the browser has nothing more to give
          parts.push(new Uint8Array(b)); off += b.byteLength; return next();
        });
      })();
    }
    function short(got) { return new Error(t('sw.short', { got: got.toLocaleString(), size: f.size.toLocaleString() })); }
    return f.arrayBuffer().then(function (b) {
      if (b.byteLength === f.size) return new Uint8Array(b);
      var first = b.byteLength;
      return sliced().then(function (u) {
        if (u.length === f.size) return u;
        throw short(Math.max(first, u.length));
      });
    });
  }

  function upload(bytes) {
    var bad = checkImage(bytes);
    if (bad) return Promise.reject(new Error(t('sw.badfile', { d: bad })));
    return new Promise(function (resolve, reject) {
      setStage('upload', 0, t('sw.uploading'));
      var xhr = new XMLHttpRequest(), fd = new FormData();
      fd.append('file', new Blob([bytes]), 'update.img');
      xhr.upload.onprogress = function (e) { if (e.lengthComputable) setStage('upload', e.loaded / e.total); };
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        var j = null; try { j = JSON.parse(xhr.responseText); } catch (e) { /* ignore */ }
        if (xhr.status === 200 && j && j.code === 0) resolve(); else reject(new Error(t('sw.rejected') + (j ? ' (' + j.code + ')' : ' ' + xhr.status)));
      };
      xhr.open('POST', '/cgi-bin/index.cgi?id=upload'); xhr.send(fd);
    });
  }
  function monitorInstall() {
    var before = appver, down = false;
    setStage('verify', 0, t('sw.verifying'));
    (function poll() {
      fetch('/cgi-bin/index.cgi?id=host', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        var v = (j.sys && j.sys.appver) || '';
        if (j.update > 3) { endJob(false, t('sw.fail') + ' (' + j.update + ')'); return; }
        if (v && v !== before && (down || j.update === 3)) {
          setStage('done', 1, t('sw.done') + ' · ' + v); endJob(true);
          setTimeout(function () { location.reload(); }, 4000); return;
        }
        if (down && v === before && stageElapsed() > 90) { endJob(false, t('sw.same')); return; }
        if (!down) setStage('verify', Math.min(0.95, stageElapsed() / EXPECT.verify), t('sw.verifying'));
        setTimeout(poll, 3000);
      }).catch(function () {
        if (!down) { down = true; setStage('write', 0, t('sw.writing')); }
        else setStage('write', Math.min(0.95, stageElapsed() / EXPECT.write));
        if (Date.now() - job.t0 > 15 * 60000) { endJob(false, t('msg.offline')); return; }
        setTimeout(poll, 3000);
      });
    })();
  }
  function install(getBytes, fromFile) {
    $('btn-install').disabled = true; $('btn-check').disabled = true; $('sw-result').classList.add('hidden');
    job = { t0: Date.now(), tStage: Date.now(), stage: '', skip: { download: !!fromFile }, end: false };
    job.timer = setInterval(showEta, 1000);
    getBytes().then(upload).then(monitorInstall).catch(function (e) { endJob(false, t('sw.fail') + ': ' + e.message); });
  }

  /* ------------------------------------------------------------ wiring */
  function init() {
    lang = pickLang(localStorage.getItem('t2c.lang'));
    $('lang').value = localStorage.getItem('t2c.lang') || 'auto';
    $('lang').onchange = function () { localStorage.setItem('t2c.lang', this.value); lang = pickLang(this.value); applyLang(); relabelChannels(); };
    applyLang();
    CHANNELS.forEach(addChannel);
    try { localStorage.removeItem('t2c.updateUrl'); } catch (e) { /* older builds let users override the server */ }
    DIAG.forEach(function (name) {
      var b = document.createElement('button'); b.textContent = name;
      b.onclick = function () {
        $('diag-out').textContent = '…';
        fetch(name === 'top' ? '/cgi-bin/t2c.cgi?a=top&v=3' : '/cgi-bin/t2c.cgi?a=cat&f=' + name, { cache: 'no-store' }).then(function (r) { return r.text(); })
          .then(function (s) { $('diag-out').textContent = '# ' + name + '\n' + s; }).catch(function (e) { $('diag-out').textContent = e.message; });
      };
      $('diag-btns').appendChild(b);
    });

    segBind('seg-pix', function (v) { return setCgi('pix=' + v); });
    segBind('seg-icon', function (v) { return setCgi('icon=' + v); });
    segBind('seg-btnet', function (v) { return setCgi('btnet=' + v); });
    $('sel-ch').onchange = function () {
      var ch = this.value, prev = $('st-ch').textContent, sel = this;
      confirmBox(t('q.channel', { ch: ch })).then(function (ok) {
        if (!ok) { sel.value = prev; return; }
        if (info && info.wifi_edit) {
          // Same field the Tesla page writes (byte 5 of the settings file); the adapter reboots.
          fetch(act('channel'), { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'ch=' + ch })
            .then(function (r) { return r.json(); })
            .then(function (j) { if (j.code !== 0) throw new Error(j.msg || ('code ' + j.code)); waitForReboot(t('msg.rebooting')); })
            .catch(function (e) { toast(t('msg.fail') + ' (' + e.message + ')', 4000); sel.value = prev; });
        } else {
          setCgi('wifi=' + ch).then(function (done) { if (done) $('st-ch').textContent = ch; else sel.value = prev; });
        }
      });
    };
    $('btn-reboot').onclick = function () {
      confirmBox(t('q.reboot')).then(function (ok) {
        if (!ok) return;
        getOk(act('reboot')).then(function () { waitForReboot(t('msg.rebooting')); })
          .catch(function (e) { toast(t('msg.fail') + ' (' + e.message + ')'); });
      });
    };
    // CarPlay screen: the Rust UI is the default; /mnt/UDISK/t2c_ui_stock brings the vendor UI back
    function uiSwitch(stock) {
      confirmBox(t('q.ui')).then(function (ok) {
        if (!ok) return;
        getOk(act('flag&f=ui_stock&v=' + (stock ? '1' : '')))
          .then(function () { return getOk(act('reboot')); })
          .then(function () { waitForReboot(t('msg.rebooting')); })
          .catch(function (e) { toast(t('msg.fail') + ' (' + e.message + ')'); });
      });
    }
    $('btn-ui-rust').onclick = function () { uiSwitch(false); };
    $('btn-ui-stock').onclick = function () { uiSwitch(true); };
    function showFlags() {
      return fetch('/cgi-bin/t2c.cgi?a=cat&f=flags', { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (txt) {
        var stock = /t2c_ui_stock/.test(txt);
        $('btn-ui-rust').classList.toggle('btn-primary', !stock);
        $('btn-ui-stock').classList.toggle('btn-primary', stock);
        var usb = /t2c_usb:/.test(txt);
        $('btn-usb-on').classList.toggle('btn-primary', usb);
        $('btn-usb-off').classList.toggle('btn-primary', !usb);
      }).catch(function () {});
    }
    showFlags();
    // USB console: t2cd watches the flag (no reboot); the gadget comes up within a few seconds
    function usbSwitch(on) {
      getOk(act('flag&f=usb&v=' + (on ? '1' : ''))).then(function () { toast(t('msg.ok')); showFlags(); })
        .catch(function (e) { toast(t('msg.fail') + ' (' + e.message + ')'); });
    }
    $('btn-usb-on').onclick = function () { usbSwitch(true); };
    $('btn-usb-off').onclick = function () { usbSwitch(false); };
    $('btn-reset').onclick = function () {
      confirmBox(t('q.reset')).then(function (ok) {
        if (!ok) return;
        // the device name lives outside the stock settings; forget it first (older CGI: ignored)
        fetch(act('unname'), { cache: 'no-store' }).catch(function () {}).then(function () {
          return get('/cgi-bin/index.cgi?id=set&rst=1');
        }).then(function (j) {
          if (j.code !== 0) throw new Error('code ' + j.code);
          waitForReboot(t('msg.reset'));
        }).catch(function (e) { toast(t('msg.fail') + ' (' + e.message + ')'); });
      });
    };
    function toggle(input, btn) { var show = input.type === 'password'; input.type = show ? 'text' : 'password'; btn.textContent = t(show ? 'hide' : 'show'); }
    $('btn-show').onclick = function () { toggle($('in-psk'), this); };
    $('btn-show-view').onclick = function () {
      var el = $('wifi-psk-text'), shown = el.textContent !== '••••••••';
      el.textContent = shown ? '••••••••' : ((info && info.psk) || '—'); this.textContent = t(shown ? 'show' : 'hide');
    };
    $('btn-wifi-save').onclick = function () {
      var psk = $('in-psk').value;
      // The adapter stores the password in a 12-byte field (11 characters max); the body is
      // sent verbatim, so the character set excludes anything that would need escaping.
      if (psk.length < 8 || psk.length > 11) { toast(t('msg.psk_short')); return; }
      if (!/^[A-Za-z0-9!@#$^*()_.,:;?~-]+$/.test(psk)) { toast(t('msg.psk_chars'), 4000); return; }
      confirmBox(t('q.wifi', { psk: psk })).then(function (ok) {
        if (!ok) return;
        fetch(act('wifi'), { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'psk=' + psk })
          .then(function (r) { return r.json(); })
          .then(function (j) { if (j.code !== 0) throw new Error(j.msg || ('code ' + j.code)); waitForReboot(t('msg.rebooting')); })
          .catch(function (e) { toast(t('msg.fail') + ' (' + e.message + ')', 4000); });
      });
    };
    $('btn-name-save').onclick = function () {
      var name = $('in-name').value;
      if (!/^[A-Za-z0-9_.-]([A-Za-z0-9 _.-]{0,10}[A-Za-z0-9_.-])?$/.test(name)) { toast(t('msg.name_chars'), 4000); return; }
      confirmBox(t('q.name', { name: name })).then(function (ok) {
        if (!ok) return;
        fetch(act('name'), { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'name=' + name })
          .then(function (r) { return r.json(); })
          .then(function (j) { if (j.code !== 0) throw new Error(j.msg || ('code ' + j.code)); waitForReboot(t('msg.rebooting')); })
          .catch(function (e) { toast(t('msg.fail') + ' (' + e.message + ')', 4000); });
      });
    };
    $('btn-check').onclick = checkUpdate;
    $('btn-check').classList.toggle('hidden', !updateBase());
    $('btn-install').onclick = function () {
      if (!candidate) return;
      var url = candidate.url + '?t=' + Math.random();
      confirmBox(t('q.install', { v: candidate.appver })).then(function (ok) { if (ok) install(function () { return download(url); }, false); });
    };
    $('in-file').onchange = function () {
      var f = this.files && this.files[0]; this.value = ''; if (!f) return;
      // the size the browser reports is shown, so a short copy is visible before anything is sent
      confirmBox(t('q.install', { v: f.name + ' · ' + f.size.toLocaleString() + ' B' })).then(function (ok) {
        if (!ok) return;
        install(function () { return readFile(f); }, true);
      });
    };

    function refresh() {
      loadHost().then(loadHw).then(loadInfo).catch(function () { banner(t('msg.offline')); });
    }
    refresh();
    setInterval(function () { if (!$('sw-prog').classList.contains('hidden')) return; loadInfo().catch(function () {}); }, 15000);
  }
  document.addEventListener('DOMContentLoaded', init);
})();
