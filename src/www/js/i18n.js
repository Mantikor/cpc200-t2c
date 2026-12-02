/* Client-side i18n for the T2C Tesla web UI.
 * Languages: en, ru, ko, ja.
 * The device firmware can only persist zh-CN / zh-TW / en / auto (its lan index), so the
 * chosen language is stored in localStorage and the server index is used only
 * as a hint when nothing is stored.
 */
(function (global) {
  'use strict';

  var LANGS = ['en', 'ru', 'ko', 'ja'];
  var NAMES = { en: 'English', ru: 'Русский', ko: '한국어', ja: '日本語' };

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

  T.ko = {
    'nav.home': '홈', 'nav.devices': '기기', 'nav.cellular': '셀룰러', 'nav.wifi': 'Wi‑Fi',
    'nav.bluetooth': '블루투스', 'nav.display': '화면', 'nav.language': '언어',
    'nav.system': '시스템', 'nav.about': '정보', 'nav.reload': '페이지 새로고침',

    'home.title': 'CarPlay · Android Auto', 'home.subtitle': '테슬라용 무선 CarPlay 및 Android Auto',
    'home.pair_title': '휴대폰 페어링',
    'home.step1': '휴대폰에서 Bluetooth와 Wi‑Fi를 켜세요.',
    'home.step2': '휴대폰의 Bluetooth 설정에서 다음 기기를 선택합니다:',
    'home.step3': '페어링 요청을 수락하면 CarPlay 또는 Android Auto가 자동으로 시작됩니다.',
    'home.bt_name': '블루투스 이름', 'home.show_qr': 'QR 코드 보기', 'home.hide_qr': 'QR 코드 숨기기', 'home.reboot': '어댑터 재부팅', 'home.reboot_hint': '어댑터를 재시작합니다. 휴대폰은 약 1분 후 다시 연결됩니다.', 'home.reboot_btn': '재부팅', 'home.reboot_confirm': '어댑터를 재시작할까요? 휴대폰은 약 1분 후 다시 연결됩니다.', 'home.usb': 'USB 콘솔', 'home.usb_hint': 'USB-C 포트로 노트북에 루트 셸을 제공합니다. 차에서는 꺼두세요.',
    'home.qr_hint': '휴대폰 카메라로 스캔하세요', 'home.connecting': '연결 중…',
    'home.waiting': '휴대폰 대기 중', 'home.connected': '휴대폰 연결됨',
    'home.starting': '휴대폰 화면 시작 중…', 'home.open_carplay': '휴대폰 화면 열기', 'home.car_ui': '휴대폰 연결됨 · 설정',
    'home.elsewhere': '다른 브라우저에서 휴대폰 화면 사용 중', 'home.use_here': '이 화면에서 사용',
    'home.reload_loop': '페이지를 반복해서 새로 고쳐도 적용되지 않아 중단했습니다. 어댑터를 확인한 뒤 직접 새로 고침하세요.',
    'home.elsewhere_hint': '어댑터는 한 번에 한 화면만 연결할 수 있는데, 다른 브라우저가 방금 연결했습니다. 이 화면으로 다시 가져올까요?',
    'home.open_settings': '설정', 'home.last_device': '최근 연결',

    'dev.auto': '자동 연결', 'dev.auto_hint': '마지막 휴대폰에 자동으로 다시 연결',
    'dev.paired': '페어링된 휴대폰', 'dev.none': '아직 페어링된 휴대폰이 없습니다',
    'dev.or_pair': '또는 Bluetooth로 새 휴대폰을 페어링하세요:',
    'dev.connect': '연결', 'dev.disconnect': '연결 해제', 'dev.forget': '삭제',
    'dev.connected': '연결됨',

    'cell.dial': '데이터 연결', 'cell.connected': '연결됨', 'cell.not_connected': '연결 안 됨',
    'cell.signal': '신호 세기', 'cell.carrier': '통신사', 'cell.refresh': '새로고침',
    'cell.none': '셀룰러 모듈 없음', 'cell.na': '없음',

    'wifi.ssid': '네트워크 이름', 'wifi.password': '비밀번호', 'wifi.show': '표시', 'wifi.hide': '숨기기',
    'wifi.change_pw': '비밀번호 변경', 'wifi.channel': '채널', 'wifi.band24': '2.4 GHz', 'wifi.band5': '5 GHz',
    'wifi.auto': '자동', 'wifi.rec40': '40 MHz 채널, 권장', 'wifi.pw_title': '네트워크 비밀번호 설정', 'wifi.pw_new': '새 비밀번호',
    'wifi.pw_rule': '영문 또는 숫자 8~11자. 특수문자는 사용할 수 없습니다.',
    'wifi.pw_changed': '비밀번호가 변경되었습니다. 새 비밀번호로 다시 연결하세요:',
    'wifi.pw_warn': '비밀번호를 변경하면 현재 연결된 모든 기기의 연결이 끊어집니다.',
    'wifi.channel_hint': '채널을 변경하면 핫스팟이 잠시 재시작됩니다.',

    'bt.name': '블루투스 이름', 'bt.modem': '블루투스 모뎀',
    'bt.modem_hint': '내장 4G 대신 휴대폰의 셀룰러 데이터를 Bluetooth로 사용합니다. 먼저 휴대폰에서 개인용 핫스팟과 Bluetooth 공유를 켜세요. 휴대폰은 계속 온라인 상태여야 합니다.',

    'disp.theme': '테마', 'disp.theme_light': '라이트', 'disp.theme_dark': '다크', 'disp.theme_auto': '야간 모드 따라가기',
    'disp.night': '야간 모드', 'disp.night_hint': '휴대폰에 다크 모드로 표시하도록 요청합니다',
    'disp.night_sched': '자동 야간 모드', 'disp.night_off': '끔', 'disp.night_18': '18:00 – 06:00', 'disp.night_19': '19:00 – 07:00',
    'disp.res': '화질', 'disp.q_ultra': '초고해상도', 'disp.q_high': '고해상도', 'disp.q_balanced': '균형', 'disp.q_low': '저해상도', 'disp.q_ultralow': '초저해상도',
    'disp.res_hint': '높을수록 선명하고 아이콘이 작아지며 Wi‑Fi·디코딩 부담이 커집니다. 낮을수록 아이콘이 커지고 가벼워집니다. 바꾸면 휴대폰 화면이 잠시 다시 연결되며, 자동으로 바뀌지 않습니다.',
    'disp.fps': '프레임 속도', 'disp.fps_standard': '표준', 'disp.fps_smooth': '부드럽게',
    'disp.mode': '영상 전송 방식', 'disp.mode_auto': '자동', 'disp.mode_picture': '이미지', 'disp.mode_video': '비디오',
    'disp.mode_hint': '비디오는 휴대폰의 H.264를 그대로 전송해 브라우저에서 디코딩합니다. Wi‑Fi 대역폭 3~5배 절감, 어댑터 재인코딩 없음. 자동은 브라우저가 비디오를 디코딩하지 못할 때만 이미지(MJPEG)를 씁니다.',
    'video.slow': '이 화질에서는 브라우저가 영상을 따라가지 못하고 있습니다. 화면이 끊기면 화면 메뉴에서 화질을 낮추거나 프레임 속도를 표준으로 바꿔 보세요.',
    'video.unsupported': '이 브라우저는 비디오를 지원하지 않습니다. 이미지 방식을 사용합니다.',
    'video.keyframe': '키 프레임을 기다리는 중…',
    'disp.fit': '화면 맞춤', 'disp.fit_contain': '맞춤', 'disp.fit_cover': '채우기', 'disp.fit_stretch': '늘이기',
    'disp.stats': '성능 오버레이', 'disp.stats_hint': '화면 위에 프레임 속도, 대역폭, 디코딩 시간을 표시합니다',
    'disp.session': '현재 세션 해상도',

    'lang.title': '언어', 'lang.auto': '자동', 'lang.hint': '자동은 테슬라 브라우저 언어를 따릅니다.',

    'sys.online': '온라인 확인', 'sys.online_hint': '어댑터를 통한 인터넷 연결을 주기적으로 확인합니다',
    'sys.driver': '운전석 위치', 'sys.lhd': '왼쪽 운전석', 'sys.rhd': '오른쪽 운전석',
    'sys.car_name': 'CarPlay에 표시될 차량 이름', 'sys.car_name_hint': 'iPhone에서 연결된 차량 이름으로 표시됩니다 (CarPlay 전용)',
    'sys.icon': 'CarPlay에 표시될 차량 아이콘', 'sys.icon_default': '기본', 'sys.icon_custom': '사용자 지정',
    'sys.tesla_tm': 'Tesla 및 Tesla 로고는 미국 및 기타 국가에 등록된 Tesla, Inc.의 상표입니다.',
    'sys.mic_test': '마이크 테스트', 'sys.open_mic_test': '테스트 페이지 열기',

    'about.update': '소프트웨어 업데이트', 'about.check': '업데이트 확인', 'about.model': '모델',
    'about.fw': '펌웨어', 'about.hw': '하드웨어', 'about.uuid': 'UUID', 'about.reset': '공장 초기화',
    'about.reset_btn': '초기화', 'about.reset_confirm': '공장 설정으로 복원할까요? 모든 페어링과 설정이 삭제됩니다.',
    'about.latest': '최신 버전입니다.', 'about.new_version': '새 버전이 있습니다. 지금 업데이트할까요?',
    'about.update_ok': '업데이트가 완료되었습니다. 어댑터가 다시 시작됩니다.',
    'about.update_fail': '업데이트에 실패했습니다. 인터넷 연결을 확인한 후 다시 시도하세요.',
    'about.downloading': '다운로드 중', 'about.installing': '설치 중', 'about.keep_power': '재시작될 때까지 어댑터 전원을 유지하세요.',
    'about.net_error': '네트워크 문제가 발생했습니다. 연결을 확인한 후 새로고침할까요?',
    'about.ws_lost': '어댑터와 연결되어 있지 않습니다. 페이지를 새로고침할까요?',
    'home.update_avail': '새 업데이트가 있습니다 ({v})', 'home.update_view': '보기',
    'about.new_version_v': '새 버전 {v}을 설치할 수 있습니다. 현재 버전은 {cur}입니다.', 'about.notes_none': '변경 내용 정보가 없습니다.',
    'about.update_hint': '업데이트를 내려받아 어댑터에 설치한 뒤 어댑터가 다시 시작됩니다(약 5~6분). 끝날 때까지 어댑터 전원을 유지하세요.',
    'about.later': '나중에', 'about.update_now': '업데이트', 'about.new_short': '새 버전 {v}',
    'about.check_fail': '업데이트 정보를 가져오지 못했습니다. 인터넷 연결을 확인하세요.',

    'dlg.ok': '확인', 'dlg.cancel': '취소', 'dlg.save': '저장', 'dlg.reload': '새로고침', 'dlg.close': '닫기',
    'dlg.yes': '예', 'video.nosignal': '휴대폰 화면이 없습니다',
    'video.backlist': '인증되지 않은 기기', 'video.touch_hint': '탭하여 조작',

    'stat.fps': 'fps', 'stat.kbps': 'kbit/s', 'stat.decode': '디코딩', 'stat.dropped': '드롭', 'stat.mode': '모드',
    // 26101701: takeover retry, decoder step-down, event log
    'home.retry_in': '{s}초 후 다시 연결', 'about.events': '최근 이벤트', 'about.events_hint': '연결, 화면 전환, 세션 재시작, 디코딩 경고 기록', 'about.events_show': '보기', 'about.events_none': '기록된 이벤트가 없습니다.', 'about.events_clear': '지우기',
    'video.loading': '영상 디코더 불러오는 중… (연결 대기)', 'video.transient': '영상 디코더를 준비하지 못했습니다(연결 또는 GPU 문제). 당분간 이미지 방식을 사용하고 10분 후 비디오를 다시 시도합니다.'
  };

  T.ja = {
    'nav.home': 'ホーム', 'nav.devices': 'デバイス', 'nav.cellular': 'モバイル通信', 'nav.wifi': 'Wi‑Fi',
    'nav.bluetooth': 'Bluetooth', 'nav.display': '画面', 'nav.language': '言語',
    'nav.system': 'システム', 'nav.about': '情報', 'nav.reload': 'ページを再読み込み',

    'home.title': 'CarPlay · Android Auto', 'home.subtitle': 'Tesla のためのワイヤレス CarPlay / Android Auto',
    'home.pair_title': 'スマートフォンをペアリング',
    'home.step1': 'スマートフォンの Bluetooth と Wi‑Fi をオンにします。',
    'home.step2': 'スマートフォンの Bluetooth 設定で次のデバイスを選択します:',
    'home.step3': 'ペアリング要求を承認すると CarPlay または Android Auto が自動的に開始します。',
    'home.bt_name': 'Bluetooth 名', 'home.show_qr': 'QR コードを表示', 'home.hide_qr': 'QR コードを隠す', 'home.reboot': 'アダプターを再起動', 'home.reboot_hint': 'アダプターを再起動します。スマートフォンは約 1 分で再接続します。', 'home.reboot_btn': '再起動', 'home.reboot_confirm': 'アダプターを再起動しますか？スマートフォンは約 1 分で再接続します。', 'home.usb': 'USB コンソール', 'home.usb_hint': 'USB-C ポートでノート PC にルートシェルを提供します。車内ではオフに。',
    'home.qr_hint': 'スマートフォンのカメラでスキャン', 'home.connecting': '接続中…',
    'home.waiting': 'スマートフォンを待っています', 'home.connected': 'スマートフォン接続済み',
    'home.starting': 'スマートフォン画面を開始中…', 'home.open_carplay': 'スマートフォン画面を開く', 'home.car_ui': 'スマートフォン接続済み · 設定',
    'home.elsewhere': '別のブラウザーでスマートフォン画面を使用中', 'home.use_here': 'この画面で使う',
    'home.reload_loop': 'ページを再読み込みしても反映されないため停止しました。アダプターを確認してから手動で再読み込みしてください。',
    'home.elsewhere_hint': 'アダプターは同時に 1 つの画面にしか接続できず、別のブラウザーが接続しました。この画面に戻しますか？',
    'home.open_settings': '設定', 'home.last_device': '最後に接続',

    'dev.auto': '自動接続', 'dev.auto_hint': '最後のスマートフォンに自動で再接続',
    'dev.paired': 'ペアリング済みのスマートフォン', 'dev.none': 'ペアリング済みのスマートフォンはまだありません',
    'dev.or_pair': 'または Bluetooth で新しいスマートフォンをペアリング:',
    'dev.connect': '接続', 'dev.disconnect': '切断', 'dev.forget': '削除',
    'dev.connected': '接続済み',

    'cell.dial': 'データ接続', 'cell.connected': '接続済み', 'cell.not_connected': '未接続',
    'cell.signal': '電波強度', 'cell.carrier': '通信事業者', 'cell.refresh': '更新',
    'cell.none': 'モバイル通信モジュールなし', 'cell.na': 'なし',

    'wifi.ssid': 'ネットワーク名', 'wifi.password': 'パスワード', 'wifi.show': '表示', 'wifi.hide': '隠す',
    'wifi.change_pw': 'パスワードを変更', 'wifi.channel': 'チャンネル', 'wifi.band24': '2.4 GHz', 'wifi.band5': '5 GHz',
    'wifi.auto': '自動', 'wifi.rec40': '40 MHz チャンネル、推奨', 'wifi.pw_title': 'ネットワークパスワードの設定', 'wifi.pw_new': '新しいパスワード',
    'wifi.pw_rule': '英数字 8〜11 文字。記号は使用できません。',
    'wifi.pw_changed': 'パスワードを変更しました。新しいパスワードで再接続してください:',
    'wifi.pw_warn': 'パスワードを変更すると、現在接続中のすべての機器が切断されます。',
    'wifi.channel_hint': 'チャンネルを変更するとホットスポットが一時的に再起動します。',

    'bt.name': 'Bluetooth 名', 'bt.modem': 'Bluetooth モデム',
    'bt.modem_hint': '内蔵 4G の代わりに、スマートフォンのモバイルデータを Bluetooth 経由で使用します。先にスマートフォンでインターネット共有と Bluetooth 共有をオンにしてください。スマートフォンはオンラインのままにする必要があります。',

    'disp.theme': '外観', 'disp.theme_light': 'ライト', 'disp.theme_dark': 'ダーク', 'disp.theme_auto': 'ナイトモードに従う',
    'disp.night': 'ナイトモード', 'disp.night_hint': 'スマートフォンにダーク表示を要求します',
    'disp.night_sched': '自動ナイトモード', 'disp.night_off': 'オフ', 'disp.night_18': '18:00 – 06:00', 'disp.night_19': '19:00 – 07:00',
    'disp.res': '画質', 'disp.q_ultra': '超高解像度', 'disp.q_high': '高解像度', 'disp.q_balanced': 'バランス', 'disp.q_low': '低解像度', 'disp.q_ultralow': '超低解像度',
    'disp.res_hint': '高いほど鮮明でアイコンが小さく、Wi‑Fi とデコードの負荷が増えます。低いほどアイコンが大きく軽くなります。変更するとスマートフォン画面が一瞬再接続します。自動では変わりません。',
    'disp.fps': 'フレームレート', 'disp.fps_standard': '標準', 'disp.fps_smooth': 'スムーズ',
    'disp.mode': '映像の転送方式', 'disp.mode_auto': '自動', 'disp.mode_picture': '画像', 'disp.mode_video': 'ビデオ',
    'disp.mode_hint': 'ビデオはスマートフォンの H.264 をそのまま送り、ブラウザでデコードします。Wi‑Fi 帯域を 3〜5 倍節約し、アダプターでの再エンコードもありません。自動はブラウザがビデオをデコードできない場合だけ画像（MJPEG）を使います。',
    'video.slow': 'この画質ではブラウザが映像の処理に追いついていません。映像が途切れる場合は、画面メニューで画質を下げるか、フレームレートを標準にしてください。',
    'video.unsupported': 'このブラウザはビデオに対応していません。画像方式を使用します。',
    'video.keyframe': 'キーフレームを待っています…',
    'disp.fit': '画面の合わせ方', 'disp.fit_contain': 'フィット', 'disp.fit_cover': '全体に広げる', 'disp.fit_stretch': '引き伸ばす',
    'disp.stats': 'パフォーマンス表示', 'disp.stats_hint': '画面上にフレームレート・帯域・デコード時間を表示します',
    'disp.session': '現在のセッション解像度',

    'lang.title': '言語', 'lang.auto': '自動', 'lang.hint': '自動は Tesla ブラウザの言語に従います。',

    'sys.online': 'オンライン確認', 'sys.online_hint': 'アダプター経由のインターネット接続を定期的に確認します',
    'sys.driver': '運転席の位置', 'sys.lhd': '左ハンドル', 'sys.rhd': '右ハンドル',
    'sys.car_name': 'CarPlay に表示する車名', 'sys.car_name_hint': 'iPhone に接続中の車として表示されます（CarPlay のみ）',
    'sys.icon': 'CarPlay に表示する車のアイコン', 'sys.icon_default': 'デフォルト', 'sys.icon_custom': 'カスタム',
    'sys.tesla_tm': 'Tesla および Tesla ロゴは、米国およびその他の国で登録された Tesla, Inc. の商標です。',
    'sys.mic_test': 'マイクテスト', 'sys.open_mic_test': 'テストページを開く',

    'about.update': 'ソフトウェアアップデート', 'about.check': 'アップデートを確認', 'about.model': 'モデル',
    'about.fw': 'ファームウェア', 'about.hw': 'ハードウェア', 'about.uuid': 'UUID', 'about.reset': '工場出荷時にリセット',
    'about.reset_btn': 'リセット', 'about.reset_confirm': '工場出荷時の設定に戻しますか？すべてのペアリングと設定が消去されます。',
    'about.latest': '最新の状態です。', 'about.new_version': '新しいバージョンがあります。今すぐ更新しますか？',
    'about.update_ok': '更新が完了しました。アダプターが再起動します。',
    'about.update_fail': '更新に失敗しました。インターネット接続を確認して再試行してください。',
    'about.downloading': 'ダウンロード中', 'about.installing': 'インストール中', 'about.keep_power': '再起動するまでアダプターの電源を切らないでください。',
    'about.net_error': 'ネットワークに問題があります。接続を確認して再読み込みしますか？',
    'about.ws_lost': 'アダプターに接続されていません。ページを再読み込みしますか？',
    'home.update_avail': '新しいアップデートがあります（{v}）', 'home.update_view': '表示',
    'about.new_version_v': '新しいバージョン {v} をインストールできます（現在 {cur}）。', 'about.notes_none': 'リリースノートはありません。',
    'about.update_hint': 'アップデートをダウンロードしてアダプターにインストールし、アダプターが再起動します（約 5〜6 分）。終わるまでアダプターの電源を切らないでください。',
    'about.later': '後で', 'about.update_now': 'アップデート', 'about.new_short': '新バージョン {v}',
    'about.check_fail': 'アップデート情報を取得できませんでした。インターネット接続を確認してください。',

    'dlg.ok': 'OK', 'dlg.cancel': 'キャンセル', 'dlg.save': '保存', 'dlg.reload': '再読み込み', 'dlg.close': '閉じる',
    'dlg.yes': 'はい', 'video.nosignal': 'スマートフォンからの映像がありません',
    'video.backlist': '未承認のデバイス', 'video.touch_hint': 'タップして操作',

    'stat.fps': 'fps', 'stat.kbps': 'kbit/s', 'stat.decode': 'デコード', 'stat.dropped': 'ドロップ', 'stat.mode': 'モード',
    // 26101701: takeover retry, decoder step-down, event log
    'home.retry_in': '{s} 秒後に再接続', 'about.events': '最近のイベント', 'about.events_hint': '接続・画面の切り替え・セッション再開・デコード警告の記録', 'about.events_show': '表示', 'about.events_none': 'イベントはまだありません。', 'about.events_clear': '消去',
    'video.loading': '動画デコーダーを読み込み中…（接続待ち）', 'video.transient': '動画デコーダーを準備できませんでした（接続または GPU）。しばらく画像方式を使い、10 分後に動画を再試行します。'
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
    if (low.indexOf('ko') === 0) return 'ko';
    if (low.indexOf('ja') === 0) return 'ja';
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
