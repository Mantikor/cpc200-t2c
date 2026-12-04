/* Client-side i18n for the T2C Tesla web UI.
 * Languages: en, ru, ko, ja.
 * The device firmware can only persist zh-CN / zh-TW / en / auto (its lan index), so the
 * chosen language is stored in localStorage and the server index is used only
 * as a hint when nothing is stored.
 */
(function (global) {
  'use strict';

  var LANGS = ['en', 'ru'];
  var NAMES = { en: 'English', ru: 'Русский' };

  var T = {};

  T.en = {
    'nav.home': 'Home', 'nav.devices': 'Devices', 'nav.cellular': 'Cellular', 'nav.wifi': 'Wi‑Fi',
    'nav.bluetooth': 'Bluetooth', 'nav.display': 'Display', 'nav.language': 'Language',
    'nav.system': 'System', 'nav.about': 'About', 'nav.reload': 'Reload page',

    'home.title': 'CarPlay · Android Auto', 'home.subtitle': 'Wireless CarPlay and Android Auto for Tesla',
    'home.pair_title': 'Pair your phone',
    'home.step1': 'Turn on Bluetooth and Wi‑Fi on the phone.',
    'home.step2': 'In the phone\'s Bluetooth settings, choose',
    'home.step3': 'Accept the pairing request. CarPlay or Android Auto starts automatically.',
    'home.bt_name': 'Bluetooth name', 'home.show_qr': 'Show QR code', 'home.hide_qr': 'Hide QR code', 'home.reboot': 'Restart adapter', 'home.reboot_hint': 'Power-cycles the adapter; the phone reconnects in about a minute.', 'home.reboot_btn': 'Restart', 'home.reboot_confirm': 'Restart the adapter? The phone reconnects in about a minute.', 'home.usb': 'USB console', 'home.usb_hint': 'Root shell on the USB-C port for a laptop. Keep it off in the car.',
    'home.qr_hint': 'Scan with the phone camera', 'home.connecting': 'Connecting…',
    'home.waiting': 'Waiting for the phone', 'home.connected': 'Phone connected',
    'home.starting': 'Starting the phone screen…', 'home.open_carplay': 'Open phone screen', 'home.car_ui': 'Phone connected · settings',
    'home.elsewhere': 'The phone screen is open in another browser', 'home.use_here': 'Use this screen',
    'home.reload_loop': 'The page kept reloading without effect and stopped. Check the adapter, then reload by hand.',
    'home.elsewhere_hint': 'The adapter works with one screen at a time and another browser has just connected. Bring the phone screen back here?',
    'home.open_settings': 'Settings', 'home.last_device': 'Last connected',

    'dev.auto': 'Auto connect', 'dev.auto_hint': 'Reconnect to the last phone automatically',
    'dev.paired': 'Paired phones', 'dev.none': 'No paired phones yet',
    'dev.or_pair': 'Or pair a new phone over Bluetooth:',
    'dev.connect': 'Connect', 'dev.disconnect': 'Disconnect', 'dev.forget': 'Forget',
    'dev.connected': 'Connected',

    'cell.dial': 'Data connection', 'cell.connected': 'Connected', 'cell.not_connected': 'Not connected',
    'cell.signal': 'Signal', 'cell.carrier': 'Carrier', 'cell.refresh': 'Refresh',
    'cell.none': 'No cellular module', 'cell.na': 'N/A',

    'wifi.ssid': 'Network name', 'wifi.password': 'Password', 'wifi.show': 'Show', 'wifi.hide': 'Hide',
    'wifi.change_pw': 'Change password', 'wifi.channel': 'Channel', 'wifi.band24': '2.4 GHz', 'wifi.band5': '5 GHz',
    'wifi.auto': 'Auto', 'wifi.rec40': '40 MHz channels, recommended', 'wifi.pw_title': 'Set network password', 'wifi.pw_new': 'New password',
    'wifi.pw_rule': 'Use 8 to 11 letters or digits. Special characters are not supported.',
    'wifi.pw_changed': 'Password changed. Reconnect with the new password:',
    'wifi.pw_warn': 'Changing the password disconnects everyone currently connected.',
    'wifi.channel_hint': 'Changing the channel restarts the hotspot briefly.',

    'bt.name': 'Bluetooth name', 'bt.modem': 'Bluetooth modem',
    'bt.modem_hint': 'Use the phone\'s cellular data over Bluetooth instead of the built‑in 4G. On the phone, turn on Personal Hotspot and allow sharing over Bluetooth first. The phone must stay online.',

    'disp.theme': 'Appearance', 'disp.theme_light': 'Light', 'disp.theme_dark': 'Dark', 'disp.theme_auto': 'Follow night mode',
    'disp.night': 'Night mode', 'disp.night_hint': 'Asks the phone to use its dark appearance',
    'disp.night_sched': 'Automatic night mode', 'disp.night_off': 'Off', 'disp.night_18': '18:00 – 06:00', 'disp.night_19': '19:00 – 07:00',
    'disp.res': 'Picture quality', 'disp.q_ultra': 'Ultra', 'disp.q_high': 'High', 'disp.q_balanced': 'Balanced', 'disp.q_low': 'Low', 'disp.q_ultralow': 'Ultra low',
    'disp.res_hint': 'Higher: sharper, smaller icons, more Wi‑Fi and decoding work. Lower: bigger icons, lighter on the browser. A change restarts the phone screen for a moment; it never changes by itself.',
    'disp.fps': 'Frame rate', 'disp.fps_standard': 'Standard', 'disp.fps_smooth': 'Smooth',
    'disp.mode': 'Video transport', 'disp.mode_auto': 'Automatic', 'disp.mode_picture': 'Picture', 'disp.mode_video': 'Video',
    'disp.mode_hint': 'Video streams the phone\'s H.264 directly and decodes it in the browser: 3–5× less Wi‑Fi bandwidth and no transcoding in the adapter. Automatic uses Picture only if this browser cannot decode video.',
    'video.slow': 'The browser cannot keep up with the video at this quality. If the picture stutters, choose a lower quality or the Standard frame rate under Display.',
    'video.unsupported': 'Video is not supported in this browser. Using Picture.',
    'video.keyframe': 'Waiting for key frame…',
    'disp.fit': 'Picture fit', 'disp.fit_contain': 'Fit', 'disp.fit_cover': 'Fill', 'disp.fit_stretch': 'Stretch',
    'disp.stats': 'Performance overlay', 'disp.stats_hint': 'Shows frame rate, bandwidth and decode time over the picture',
    'disp.session': 'Current session size',

    'lang.title': 'Language', 'lang.auto': 'Automatic', 'lang.hint': 'Automatic follows the Tesla browser language.',

    'sys.online': 'Online check', 'sys.online_hint': 'Periodically verify Internet reachability through the adapter',
    'sys.driver': 'Driving position', 'sys.lhd': 'Left‑hand drive', 'sys.rhd': 'Right‑hand drive',
    'sys.car_name': 'Car name in CarPlay', 'sys.car_name_hint': 'Shown on the iPhone as the connected car (CarPlay only)',
    'sys.icon': 'Car icon in CarPlay', 'sys.icon_default': 'Default', 'sys.icon_custom': 'Custom',
    'sys.tesla_tm': 'Tesla and the Tesla logo are trademarks of Tesla, Inc., registered in the U.S. and other countries.',
    'sys.mic_test': 'Microphone test', 'sys.open_mic_test': 'Open test page',

    'about.update': 'Software update', 'about.check': 'Check for updates', 'about.model': 'Model',
    'about.fw': 'Firmware', 'about.hw': 'Hardware', 'about.uuid': 'UUID', 'about.reset': 'Factory reset',
    'about.reset_btn': 'Reset', 'about.reset_confirm': 'Restore factory settings? All pairings and settings will be erased.',
    'about.latest': 'You are up to date.', 'about.new_version': 'A new version is available. Update now?',
    'about.update_ok': 'Update succeeded. The adapter is restarting.',
    'about.update_fail': 'Update failed. Check the Internet connection and try again.',
    'about.downloading': 'Downloading', 'about.installing': 'Installing', 'about.keep_power': 'Keep the adapter powered until it restarts.',
    'about.net_error': 'Network problem. Check the connection and reload?',
    'about.ws_lost': 'Not connected to the adapter. Reload the page?',
    'home.update_avail': 'New update available ({v})', 'home.update_view': 'View',
    'about.new_version_v': 'Version {v} is available (installed: {cur}).', 'about.notes_none': 'No release notes.',
    'about.update_hint': 'The update is downloaded and installed on the adapter, which then restarts (about 5–6 minutes). Keep the adapter powered until then.',
    'about.later': 'Later', 'about.update_now': 'Update', 'about.new_short': 'update {v} available',
    'about.check_fail': 'Could not get the update information. Check the internet connection.',

    'dlg.ok': 'OK', 'dlg.cancel': 'Cancel', 'dlg.save': 'Save', 'dlg.reload': 'Reload', 'dlg.close': 'Close',
    'dlg.yes': 'Yes', 'video.nosignal': 'No picture from the phone',
    'video.backlist': 'Unauthorized device', 'video.touch_hint': 'Tap to interact',

    'stat.fps': 'fps', 'stat.kbps': 'kbit/s', 'stat.decode': 'decode', 'stat.dropped': 'dropped', 'stat.mode': 'mode',
    // 26101701: takeover retry, decoder step-down, event log
    'home.retry_in': 'reconnecting in {s} s', 'about.events': 'Recent events', 'about.events_hint': 'Connections, takeovers, session restarts, decoder warnings', 'about.events_show': 'Show', 'about.events_none': 'No events recorded yet.', 'about.events_clear': 'Clear',
    'video.loading': 'Loading the video decoder… (waiting for the connection)', 'video.transient': 'The video decoder could not be set up (connection or GPU). Using Picture for now; Video is tried again in 10 minutes.'
  };

  T.ru = {
    'nav.home': 'Главная', 'nav.devices': 'Устройства', 'nav.cellular': 'Сотовая связь', 'nav.wifi': 'Wi‑Fi',
    'nav.bluetooth': 'Bluetooth', 'nav.display': 'Экран', 'nav.language': 'Язык',
    'nav.system': 'Система', 'nav.about': 'Об адаптере', 'nav.reload': 'Перезагрузить страницу',

    'home.title': 'CarPlay · Android Auto', 'home.subtitle': 'Беспроводные CarPlay и Android Auto для Tesla',
    'home.pair_title': 'Подключите телефон',
    'home.step1': 'Включите Bluetooth и Wi‑Fi на телефоне.',
    'home.step2': 'В настройках Bluetooth телефона выберите',
    'home.step3': 'Подтвердите сопряжение. CarPlay или Android Auto запустится автоматически.',
    'home.bt_name': 'Имя Bluetooth', 'home.show_qr': 'Показать QR-код', 'home.hide_qr': 'Скрыть QR-код', 'home.reboot': 'Перезапустить адаптер', 'home.reboot_hint': 'Перезапускает адаптер; телефон переподключится примерно через минуту.', 'home.reboot_btn': 'Перезапустить', 'home.reboot_confirm': 'Перезапустить адаптер? Телефон переподключится примерно через минуту.', 'home.usb': 'USB-консоль', 'home.usb_hint': 'Root-доступ через порт USB-C для ноутбука. В машине держите выключенной.',
    'home.qr_hint': 'Отсканируйте камерой телефона', 'home.connecting': 'Подключение…',
    'home.waiting': 'Ожидание телефона', 'home.connected': 'Телефон подключён',
    'home.starting': 'Запуск экрана телефона…', 'home.open_carplay': 'Открыть экран телефона', 'home.car_ui': 'Телефон подключён · настройки',
    'home.elsewhere': 'Экран телефона открыт в другом браузере', 'home.use_here': 'Использовать этот экран',
    'home.reload_loop': 'Страница перезагружалась без результата и остановилась. Проверьте адаптер и перезагрузите страницу вручную.',
    'home.elsewhere_hint': 'Адаптер работает с одним экраном за раз, а только что подключился другой браузер. Вернуть экран телефона сюда?',
    'home.open_settings': 'Настройки', 'home.last_device': 'Последнее подключение',

    'dev.auto': 'Автоподключение', 'dev.auto_hint': 'Автоматически подключаться к последнему телефону',
    'dev.paired': 'Сопряжённые телефоны', 'dev.none': 'Сопряжённых телефонов пока нет',
    'dev.or_pair': 'Или подключите новый телефон по Bluetooth:',
    'dev.connect': 'Подключить', 'dev.disconnect': 'Отключить', 'dev.forget': 'Забыть',
    'dev.connected': 'Подключён',

    'cell.dial': 'Передача данных', 'cell.connected': 'Подключено', 'cell.not_connected': 'Не подключено',
    'cell.signal': 'Сигнал', 'cell.carrier': 'Оператор', 'cell.refresh': 'Обновить',
    'cell.none': 'Нет сотового модуля', 'cell.na': 'Н/Д',

    'wifi.ssid': 'Имя сети', 'wifi.password': 'Пароль', 'wifi.show': 'Показать', 'wifi.hide': 'Скрыть',
    'wifi.change_pw': 'Сменить пароль', 'wifi.channel': 'Канал', 'wifi.band24': '2,4 ГГц', 'wifi.band5': '5 ГГц',
    'wifi.auto': 'Авто', 'wifi.rec40': 'каналы 40 МГц, рекомендуется', 'wifi.pw_title': 'Пароль сети', 'wifi.pw_new': 'Новый пароль',
    'wifi.pw_rule': 'От 8 до 11 латинских букв или цифр. Спецсимволы не поддерживаются.',
    'wifi.pw_changed': 'Пароль изменён. Подключитесь заново с новым паролем:',
    'wifi.pw_warn': 'Смена пароля отключит всех, кто сейчас подключён.',
    'wifi.channel_hint': 'При смене канала точка доступа ненадолго перезапустится.',

    'bt.name': 'Имя Bluetooth', 'bt.modem': 'Bluetooth-модем',
    'bt.modem_hint': 'Использовать мобильный интернет телефона по Bluetooth вместо встроенного 4G. Сначала включите на телефоне режим модема с раздачей по Bluetooth. Телефон должен оставаться в сети.',

    'disp.theme': 'Оформление', 'disp.theme_light': 'Светлое', 'disp.theme_dark': 'Тёмное', 'disp.theme_auto': 'Как ночной режим',
    'disp.night': 'Ночной режим', 'disp.night_hint': 'Просит телефон включить тёмное оформление',
    'disp.night_sched': 'Автоматический ночной режим', 'disp.night_off': 'Выкл.', 'disp.night_18': '18:00 – 06:00', 'disp.night_19': '19:00 – 07:00',
    'disp.res': 'Качество изображения', 'disp.q_ultra': 'Максимальное', 'disp.q_high': 'Высокое', 'disp.q_balanced': 'Сбалансированное', 'disp.q_low': 'Низкое', 'disp.q_ultralow': 'Минимальное',
    'disp.res_hint': 'Выше — чётче, иконки мельче, больше нагрузка на Wi‑Fi и декодирование. Ниже — иконки крупнее, браузеру легче. При смене экран телефона на мгновение перезапускается; само по себе качество не меняется.',
    'disp.fps': 'Частота кадров', 'disp.fps_standard': 'Стандартная', 'disp.fps_smooth': 'Плавная',
    'disp.mode': 'Передача видео', 'disp.mode_auto': 'Автоматически', 'disp.mode_picture': 'Картинка', 'disp.mode_video': 'Видео',
    'disp.mode_hint': 'Видео передаёт H.264 телефона напрямую и декодирует его в браузере: в 3–5 раз меньше трафика Wi‑Fi и без перекодирования в адаптере. «Автоматически» выбирает «Картинку», только если браузер не может декодировать видео.',
    'video.slow': 'Браузер не успевает за видео в этом качестве. Если изображение дёргается, выберите качество ниже или стандартную частоту кадров в разделе «Экран».',
    'video.unsupported': 'Этот браузер не поддерживает видео. Используется «Картинка».',
    'video.keyframe': 'Ожидание опорного кадра…',
    'disp.fit': 'Масштаб изображения', 'disp.fit_contain': 'Вписать', 'disp.fit_cover': 'Заполнить', 'disp.fit_stretch': 'Растянуть',
    'disp.stats': 'Показатели производительности', 'disp.stats_hint': 'Показывает частоту кадров, битрейт и время декодирования поверх изображения',
    'disp.session': 'Текущий размер сессии',

    'lang.title': 'Язык', 'lang.auto': 'Автоматически', 'lang.hint': '«Автоматически» — по языку браузера Tesla.',

    'sys.online': 'Проверка интернета', 'sys.online_hint': 'Периодически проверять доступ в интернет через адаптер',
    'sys.driver': 'Положение руля', 'sys.lhd': 'Левый руль', 'sys.rhd': 'Правый руль',
    'sys.car_name': 'Имя машины в CarPlay', 'sys.car_name_hint': 'Показывается на iPhone как подключённая машина (только CarPlay)',
    'sys.icon': 'Значок машины в CarPlay', 'sys.icon_default': 'По умолчанию', 'sys.icon_custom': 'Свой',
    'sys.tesla_tm': 'Tesla и логотип Tesla — товарные знаки Tesla, Inc., зарегистрированные в США и других странах.',
    'sys.mic_test': 'Проверка микрофона', 'sys.open_mic_test': 'Открыть страницу проверки',

    'about.update': 'Обновление ПО', 'about.check': 'Проверить обновления', 'about.model': 'Модель',
    'about.fw': 'Прошивка', 'about.hw': 'Оборудование', 'about.uuid': 'UUID', 'about.reset': 'Сброс к заводским настройкам',
    'about.reset_btn': 'Сбросить', 'about.reset_confirm': 'Восстановить заводские настройки? Все сопряжения и настройки будут удалены.',
    'about.latest': 'Установлена последняя версия.', 'about.new_version': 'Доступна новая версия. Обновить сейчас?',
    'about.update_ok': 'Обновление установлено. Адаптер перезапускается.',
    'about.update_fail': 'Обновление не удалось. Проверьте подключение к интернету и повторите.',
    'about.downloading': 'Загрузка', 'about.installing': 'Установка', 'about.keep_power': 'Не отключайте питание адаптера до перезапуска.',
    'about.net_error': 'Проблема с сетью. Проверить подключение и перезагрузить страницу?',
    'about.ws_lost': 'Нет связи с адаптером. Перезагрузить страницу?',
    'home.update_avail': 'Доступно обновление ({v})', 'home.update_view': 'Подробнее',
    'about.new_version_v': 'Доступна версия {v} (установлена {cur}).', 'about.notes_none': 'Описания изменений нет.',
    'about.update_hint': 'Обновление скачивается и устанавливается на адаптер, после чего он перезапускается (около 5–6 минут). До этого не отключайте питание.',
    'about.later': 'Позже', 'about.update_now': 'Обновить', 'about.new_short': 'доступно обновление {v}',
    'about.check_fail': 'Не удалось получить сведения об обновлениях. Проверьте подключение к интернету.',

    'dlg.ok': 'ОК', 'dlg.cancel': 'Отмена', 'dlg.save': 'Сохранить', 'dlg.reload': 'Перезагрузить', 'dlg.close': 'Закрыть',
    'dlg.yes': 'Да', 'video.nosignal': 'Нет изображения с телефона',
    'video.backlist': 'Неавторизованное устройство', 'video.touch_hint': 'Коснитесь для управления',

    'stat.fps': 'к/с', 'stat.kbps': 'кбит/с', 'stat.decode': 'декод.', 'stat.dropped': 'пропущено', 'stat.mode': 'режим',
    'home.retry_in': 'переподключение через {s} с', 'about.events': 'Последние события', 'about.events_hint': 'Подключения, перехваты экрана, перезапуски сессии, предупреждения декодера', 'about.events_show': 'Показать', 'about.events_none': 'Событий пока нет.', 'about.events_clear': 'Очистить',
    'video.loading': 'Загрузка видеодекодера… (ожидание соединения)', 'video.transient': 'Не удалось запустить видеодекодер (соединение или GPU). Пока используется «Картинка»; видео будет снова опробовано через 10 минут.'
  };

  

  

  var current = 'en';

  function normalize(tag) {
    if (!tag) return null;
    tag = String(tag);
    var low = tag.toLowerCase();
    if (low.indexOf('ru') === 0) return 'ru';
    if (low.indexOf('en') === 0) return 'en';
    return null;
  }

  /** Server lan index (0 zh-CN, 1 zh-TW, 2 en, 3 auto) to tag. The Chinese indexes stay in the
   *  device format but the page no longer has those languages: they fall back to detection. */
  function fromServerIndex(i) {
    return i === 2 ? 'en' : null;
  }

  /** Tag to server lan index. Only English has a server equivalent; the rest are auto (3). */
  function toServerIndex(tag) {
    return tag === 'en' ? 2 : 3;
  }

  function detect(serverIndex) {
    var stored = null;
    try { stored = localStorage.getItem('t2c.lang'); } catch (e) { /* ignore */ }
    if (stored === 'auto') stored = null;
    if (stored && T[stored]) return stored;
    var nav = normalize(navigator.language || (navigator.languages && navigator.languages[0]));
    if (nav) return nav;
    var srv = fromServerIndex(serverIndex);
    return srv || 'en';
  }

  function t(key, vars) {
    var s = (T[current] && T[current][key]) || T.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
      });
    }
    return s;
  }

  function apply(root) {
    root = root || document;
    var nodes = root.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var key = el.getAttribute('data-i18n');
      var attr = el.getAttribute('data-i18n-attr');
      if (attr) el.setAttribute(attr, t(key));
      else el.textContent = t(key);
    }
    document.documentElement.setAttribute('lang', current);
  }

  function set(tag) {
    if (!T[tag]) tag = 'en';
    current = tag;
    try { localStorage.setItem('t2c.lang', tag); } catch (e) { /* ignore */ }
    apply();
  }

  function setAuto() {
    try { localStorage.setItem('t2c.lang', 'auto'); } catch (e) { /* ignore */ }
    current = detect();
    apply();
  }

  function isAuto() {
    try { var v = localStorage.getItem('t2c.lang'); return !v || v === 'auto'; } catch (e) { return true; }
  }

  global.I18N = {
    LANGS: LANGS, NAMES: NAMES, t: t, apply: apply, set: set, setAuto: setAuto, isAuto: isAuto,
    detect: detect, normalize: normalize, fromServerIndex: fromServerIndex, toServerIndex: toServerIndex,
    get current() { return current; },
    init: function (serverIndex) { current = detect(serverIndex); apply(); return current; }
  };
})(window);
