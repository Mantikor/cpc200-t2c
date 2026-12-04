/* First-installation page for the T2C firmware, Mantikor/cpc200-t2c fork (GitHub Pages).
 *
 * The page itself is served over HTTPS, and browsers refuse HTTPS -> HTTP requests
 * (mixed content), so the adapter at http://192.168.3.1 cannot be reached with fetch/XHR
 * from here. The flow is therefore: download the image into the phone/laptop while on
 * normal internet, join the adapter's Wi-Fi, then submit the file with a plain HTML form
 * (form navigations to HTTP are allowed after the browser's "not secure" warning).
 * Once this firmware is installed, the adapter's own page (http://192.168.3.1) updates
 * itself with one tap.
 */
(function () {
  'use strict';
  var BASE = 'https://raw.githubusercontent.com/Mantikor/cpc200-t2c/main/updates';
  var BRANCH = '1508';

  var T = {};
  T.en = {
    'sub': 'Tesla UI firmware · first installation',
    'latest': 'Latest firmware', 'version': 'Version', 'file': 'File', 'notes': 'Release notes on GitHub',
    's1.title': 'Download the firmware', 's1.text': 'Do this while your phone or laptop still has internet (home Wi‑Fi or mobile data). The file is about 8 MB and is kept in your Downloads folder.',
    's1.button': 'Download latest firmware', 's1.direct': 'Direct link (if the button does not work)',
    's2.title': 'Join the adapter’s Wi‑Fi', 's2.text': 'Power the T2C (in the car or from any USB charger) and connect your phone or laptop to its network. The name starts with AutoKit_ or TesPush_; the password is printed on the adapter (default 88888888) or set in the Carlinkit app.',
    's2.hint': 'Stay on this page while switching networks. The adapter’s Wi‑Fi has no internet of its own; that is expected.',
    's3.title': 'Install', 's3.text': 'Choose the downloaded file and press Install. The browser will warn that the destination (http://192.168.3.1) is not secure — that is the adapter on your local network; confirm to send.',
    's3.pick': 'Firmware file (T2C-tesla-ui-….img)', 's3.button': 'Install on the adapter',
    's3.warn': 'Only for the Carlinkit T2C / TesPush T2C on firmware branch 1508 (version looks like 2609….1508.x). Keep the adapter powered until it is done.',
    's3.reply': 'A new tab shows the adapter’s reply. {"code": 0, "msg": "upload successful"} means the file was accepted; anything else means it was rejected and nothing was changed.',
    's4.title': 'Wait about five minutes', 's4.text': 'The adapter checks the file, reboots into recovery, writes the firmware and reboots again. Its Wi‑Fi disappears for about half a minute in the middle.',
    's4.after': 'Afterwards http://192.168.3.1 (also http://setting.internal/) shows the new settings page (device name, reboot, Wi‑Fi password, channel, updates) and the car browser shows the phone screen (CarPlay or Android Auto) at http://t2c.internal/ or http://101.200.208.6/. For internet in the car, turn on Bluetooth tethering on the phone and pair it with the adapter while tethering is on. Future updates: Settings → About → Check for updates in the car, or Software on the settings page.',
    'p.send': 'Send', 'p.verify': 'Check',
    'p.write': 'Write · reboot', 'p.done': 'Confirm',
    'p.msg.send': 'Sending the file — confirm the browser’s “not secure” prompt in the new tab', 'p.msg.verify': 'The adapter checks and prepares the image',
    'p.msg.write': 'Writing the firmware — the adapter’s Wi‑Fi disappears for about a minute', 'p.msg.done': 'It should be finished. Rejoin the adapter’s Wi‑Fi if needed and open the settings page to check the version.',
    'p.elapsed': 'Elapsed {t}', 'p.left': 'about {t} left',
    'p.estimate': 'Estimated from typical timings: this page (HTTPS on github.io) is not allowed to read the adapter’s status at http://192.168.3.1. The new tab shows the adapter’s actual reply.', 'p.open': 'Open the settings page',
    'p.cancel': 'The reply was not code 0 — stop',
    'alt.title': 'Alternative: command line', 'alt.text': 'On a computer connected to the adapter’s Wi‑Fi, the same upload with curl:',
    'alt.hint': 'The repository also ships tools/flash.sh, which checks the partition sizes on the adapter before uploading and waits for it to come back.',
    'dl.start': 'Downloading…', 'dl.done': 'Saved. Continue with step 2.', 'dl.fail': 'Download failed; use the direct link.'
  };
  T.ru = {
    'sub': 'Прошивка для браузера Tesla · первая установка',
    'latest': 'Последняя прошивка', 'version': 'Версия', 'file': 'Файл', 'notes': 'Список изменений на GitHub',
    's1.title': 'Скачайте прошивку', 's1.text': 'Сделайте это, пока у телефона или ноутбука есть интернет (домашний Wi‑Fi или мобильная сеть). Файл около 8 МБ, сохранится в папку «Загрузки».',
    's1.button': 'Скачать последнюю прошивку', 's1.direct': 'Прямая ссылка (если кнопка не сработала)',
    's2.title': 'Подключитесь к Wi‑Fi адаптера', 's2.text': 'Включите T2C (в машине или от любой USB-зарядки) и подключите телефон или ноутбук к его сети. Имя начинается с AutoKit_ или TesPush_; пароль напечатан на адаптере (по умолчанию 88888888) или задан в приложении Carlinkit.',
    's2.hint': 'Не закрывайте эту страницу, пока переключаете сеть. У Wi‑Fi адаптера нет своего интернета — это нормально.',
    's3.title': 'Установите', 's3.text': 'Выберите скачанный файл и нажмите «Установить». Браузер предупредит, что адрес http://192.168.3.1 небезопасен — это адаптер в вашей локальной сети; подтвердите отправку.',
    's3.pick': 'Файл прошивки (T2C-tesla-ui-….img)', 's3.button': 'Установить на адаптер',
    's3.warn': 'Только для Carlinkit T2C / TesPush T2C с прошивкой ветки 1508 (версия вида 2609….1508.x). Не отключайте питание адаптера до конца установки.',
    's3.reply': 'В новой вкладке появится ответ адаптера. {"code": 0, "msg": "upload successful"} — файл принят; любой другой ответ — файл отклонён, ничего не изменилось.',
    's4.title': 'Подождите около пяти минут', 's4.text': 'Адаптер проверит файл, перезагрузится в режим восстановления, запишет прошивку и перезагрузится ещё раз. Посередине его Wi‑Fi пропадёт примерно на полминуты.',
    's4.after': 'После этого на http://192.168.3.1 (или http://setting.internal/) — новая страница настроек (имя, перезагрузка, пароль Wi‑Fi, канал, обновления), а в браузере машины по адресу http://t2c.internal/ или http://101.200.208.6/ — экран телефона (CarPlay или Android Auto). Для интернета в машине включите на телефоне Bluetooth-модем и создайте пару с адаптером при включённом модеме. Следующие обновления: в машине «Настройки → Об адаптере → Проверить обновления» или «Программа» на странице настроек.',
    'p.send': 'Отправка', 'p.verify': 'Проверка',
    'p.write': 'Запись · перезагрузка', 'p.done': 'Проверьте',
    'p.msg.send': 'Файл отправляется — подтвердите предупреждение браузера «небезопасно» в новой вкладке', 'p.msg.verify': 'Адаптер проверяет и готовит образ',
    'p.msg.write': 'Идёт запись прошивки — Wi‑Fi адаптера пропадёт примерно на минуту', 'p.msg.done': 'Должно быть готово. При необходимости снова подключитесь к Wi‑Fi адаптера и проверьте версию на странице настроек.',
    'p.elapsed': 'Прошло {t}', 'p.left': 'осталось около {t}',
    'p.estimate': 'Оценка по обычному времени установки: эта страница (HTTPS на github.io) не может читать состояние адаптера по http://192.168.3.1. Настоящий ответ адаптера — в новой вкладке.', 'p.open': 'Открыть страницу настроек',
    'p.cancel': 'Ответ не code 0 — остановить',
    'alt.title': 'Другой способ: командная строка', 'alt.text': 'С компьютера, подключённого к Wi‑Fi адаптера, то же самое через curl:',
    'alt.hint': 'В репозитории есть tools/flash.sh: он проверяет размеры разделов на адаптере перед загрузкой и ждёт, пока адаптер вернётся.',
    'dl.start': 'Скачивание…', 'dl.done': 'Сохранено. Переходите к шагу 2.', 'dl.fail': 'Не удалось скачать — используйте прямую ссылку.'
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

  var latest = null;
  function loadLatest() {
    fetch(BASE + '/' + BRANCH + '/version.json?rand=' + Math.random(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        latest = j;
        $('ver').textContent = j.appver + ' / ' + j.tsl;
        $('file').textContent = j.url.split('/').pop();
        $('msg').textContent = j.msg || '';
        if (j.release) $('release-link').href = j.release;
        $('direct-link').href = j.url;
        $('direct-link').setAttribute('download', j.url.split('/').pop());
        $('curl').textContent = "curl -F 'file=@" + j.url.split('/').pop() + ";filename=update.img' 'http://192.168.3.1/cgi-bin/index.cgi?id=upload'";
      })
      .catch(function () { $('ver').textContent = '—'; $('file').textContent = '—'; });
  }
  function download() {
    if (!latest) return;
    var name = latest.url.split('/').pop();
    $('btn-download').disabled = true; $('dl-prog').classList.remove('hidden'); $('dl-msg').textContent = t('dl.start');
    fetch(latest.url).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      var total = +r.headers.get('Content-Length') || 0, got = 0, chunks = [], reader = r.body.getReader();
      return (function read() {
        return reader.read().then(function (res) {
          if (res.done) return new Blob(chunks, { type: 'application/octet-stream' });
          chunks.push(res.value); got += res.value.length;
          if (total) $('dl-bar').style.width = (got / total * 100) + '%';
          return read();
        });
      })();
    }).then(function (blob) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 10000);
      $('dl-bar').style.width = '100%'; $('dl-msg').textContent = t('dl.done'); $('btn-download').disabled = false;
    }).catch(function () { $('dl-msg').textContent = t('dl.fail'); $('btn-download').disabled = false; });
  }

  /* Install progress. The adapter is plain HTTP on the local network and this page is HTTPS,
   * so the browser blocks every way of reading its state from here; the stages below follow
   * the timings measured on the bench (upload a few seconds plus the browser's warning,
   * ~4.5 min checking/preparing, ~45 s writing and rebooting). */
  var STAGES = ['send', 'verify', 'write', 'done'];
  var PLAN = [['send', 30], ['verify', 270], ['write', 45]];   // seconds
  var TOTAL = 345, KEY = 't2c.install.t0', timer = 0;
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  function render() {
    var t0 = +sessionStorage.getItem(KEY) || 0;
    if (!t0) return;
    var el = (Date.now() - t0) / 1000, at = 0, name = 'done', frac = 1;
    for (var i = 0; i < PLAN.length; i++) {
      if (el < at + PLAN[i][1]) { name = PLAN[i][0]; frac = (el - at) / PLAN[i][1]; break; }
      at += PLAN[i][1];
    }
    var idx = STAGES.indexOf(name), lis = $('inst-stages').querySelectorAll('li');
    for (var k = 0; k < lis.length; k++) lis[k].className = (k < idx || name === 'done') ? 'done' : k === idx ? 'now' : '';
    var pct = name === 'done' ? 100 : Math.min(99, el / TOTAL * 100);
    $('inst-prog').classList.remove('hidden');
    $('inst-bar').style.width = pct + '%';
    $('inst-pct').textContent = Math.floor(pct) + '%';
    $('inst-msg').textContent = t('p.msg.' + name);
    $('inst-eta').textContent = t('p.elapsed', { t: fmtTime(el) }) + (name === 'done' ? '' : ' · ' + t('p.left', { t: fmtTime(TOTAL - el) }));
    $('inst-open').classList.toggle('hidden', name !== 'done');
    $('inst-cancel').classList.toggle('hidden', name === 'done');
    if (name === 'done' || el > TOTAL + 600) { clearInterval(timer); timer = 0; }
    if (el > TOTAL + 600) stopProgress();
  }
  function startProgress() {
    sessionStorage.setItem(KEY, String(Date.now()));
    if (!timer) timer = setInterval(render, 1000);
    render();
    $('inst-prog').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function stopProgress() {
    sessionStorage.removeItem(KEY);
    clearInterval(timer); timer = 0;
    $('inst-prog').classList.add('hidden');
  }

  document.addEventListener('DOMContentLoaded', function () {
    lang = pickLang(localStorage.getItem('t2c.lang'));
    $('lang').value = localStorage.getItem('t2c.lang') || 'auto';
    $('lang').onchange = function () { localStorage.setItem('t2c.lang', this.value); lang = pickLang(this.value); applyLang(); render(); };
    applyLang();
    $('btn-download').onclick = download;
    // the form posts into a new tab (the adapter's reply); this tab shows the estimate
    $('upload-form').addEventListener('submit', function () { startProgress(); });
    $('inst-cancel').onclick = stopProgress;
    if (sessionStorage.getItem(KEY)) { timer = setInterval(render, 1000); render(); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });
    loadLatest();
  });
})();
