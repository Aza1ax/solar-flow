/* Solar Flow — PWA для прошивок Wi-fi Invertor Monitor (C3, C5, C6, S3, 8266) (ESPHome + MQTT).
   Подключается к брокеру по WebSocket (flespi: wss://mqtt.flespi.io, логин = токен),
   читает <префикс>/state (JSON раз в 10 с), /status, /sensor/+/state, /select/+/state,
   /binary_sensor/+/state, /text_sensor/+/state, /number/+/state; отправляет /select, /switch, /number …/command и /text/command/command. */
{
  'use strict';
  // Номер версии. Увеличивайте при каждом изменении (вместе с VER в sw.js): по нему приложение узнаёт об обновлении.
  const APP_VER = 27;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- тексты ----------
  const L = {
    ru: {
      us_day: 'День', us_month: 'Месяц', us_year: 'Год', us_load: 'Потребление', us_grid: 'Из сети', us_pv: 'Солнце', us_chg: 'Заряд АКБ', us_dis: 'Разряд АКБ', us_kwh: 'кВт·ч', us_kw: 'кВт', us_today: 'Сегодня', us_yest: 'Вчера', us_pow: 'Мощность, кВт', us_bd: 'кВт·ч по дням', us_bm: 'кВт·ч по месяцам', us_tap: 'Нажмите плитку, чтобы показать или скрыть её на графике.', us_table: 'Таблица', us_csv: 'Скачать CSV', us_prev: 'Назад', us_next: 'Вперёд', us_time: 'Время', us_date: 'Дата', us_none: 'Нет данных за этот период', us_new: 'Плата только начала запись. Графики заполнятся со временем.', us_load_: 'Загрузка…',
      t_use: 'Графики', us_sw: 'Показывать графики в меню', us_swn: 'Внизу появится вкладка «Графики»: потребление за день, месяц и год. Общая для всех инверторов.', us_wait: 'Плата ещё не получила время из интернета', us_noans: 'плата не ответила', us_err: 'Плата не прислала графики. Проверьте связь. Нужны прошивки: C3 1.19.0, C5 1.10.0, S3 1.9.0, C6 (Lutian Wi-fi) 1.10.0, 8266 (PowMr-8266) 1.9.0 или новее.', us_get: 'Обновить', us_h: 'Мощность из сети расчётная, цифры могут отличаться от счётчика.',
      gl: 'Лимит счётчика', gl_on: 'Подстраивать заряд под нагрузку', gl_now: 'От сети сейчас', gl_cur: 'Ток заряда от сети сейчас', gl_chg: 'Изменений за сутки', gl_lim: 'Лимит счётчика, Вт', gl_mar: 'Запас, Вт', gl_del: 'Задержка повышения тока, с', gl_cei: 'Обычный ток заряда от сети', gl_save: 'Сохранить', gl_wait: 'Отправлено, ждём плату…', gl_ok: 'Плата сохранила', gl_no: 'Плата не подтвердила. Проверьте связь и повторите.', gl_bad: 'Лимит 500–15000 Вт, запас 100–5000 Вт и не больше 80 % лимита, задержка 30–1800 с.',
      gl_q1: 'Включить лимит? Плата будет сама менять ток заряда от сети.', gl_q0: 'Выключить лимит? Вернётся обычный ток заряда ({v}), мощность от сети больше не ограничивается.', gl_qs: 'Сохранить: {v}?', gl_qa: 'АКБ должна допускать такой ток.', gl_lock: 'Током от сети управляет лимит счётчика.', gl_note: 'Это не защита: от включения прибора до снижения заряда проходит около 10–20 секунд. Запас должен быть больше самого мощного прибора, который включается внезапно.', gl_over_b: 'Дом берёт больше лимита счётчика. Выключите часть приборов.',
      gs_off: 'выключен', gs_on: 'включён', gs_unsupported: 'для этого протокола ток изменить нельзя', gs_no_data: 'плата ждёт данные инвертора', gs_outage: 'света нет: ток подготовлен под нагрузку', gs_full: 'заряд обычным током', gs_limited: 'ток снижен, чтобы не превысить лимит', gs_over: 'дом берёт слишком много, ток уже минимальный', gs_refused: 'инвертор не принимает ток заряда',
      bt_full: 'До полного заряда', bt_empty: 'До разряда', bt_done: 'заряжена', g_bms: 'Батарея · {b} BMS', bm_left: 'Остаток', bm_eta: 'Прогноз', bm_cells: 'Ячейки, мин. / макс.', bm_dl: 'Разница ячеек', bm_cyc: 'Циклы', bm_upd: 'Данные BMS', bm_ago: '{v} мин назад', bm_now: 'только что', bm_err: 'Ошибки BMS', bm_int: 'Читать BMS', bm_op: 'только при открытии', bm_ev: 'раз в', bm_agoh: '{v} ч назад', bm_inth: 'При открытии приложения BMS читается всегда. Каждое чтение попадает в графики.', us_xgv: 'Напряжение сети на входе, В', us_xsoc: 'Заряд АКБ по BMS, %', us_xbv: 'Напряжение АКБ по BMS, В', us_xisoc: 'Заряд АКБ с инвертора, %', us_xibv: 'Напряжение АКБ с инвертора, В', us_ifw: 'Графики заряда с инвертора пишет прошивка C3 1.32.0, C5 1.18.0, S3 1.18.0, C6 1.19.0 или новее. До обновления платы их нет.', g_binv: 'Батарея · инвертор', us_out: 'Сети нет', us_outh: 'Красным отмечено время, когда сети не было.', bm_poll: 'Опрос по Bluetooth', bm_get: 'Прочитать сейчас', bm_note: 'Пока плата читает BMS, приложение BMS к ней не подключится.', bm_type: 'Тип BMS', bm_cl: 'Ячейки, В', bm_mos: 'Ключи', bm_chg: 'заряд', bm_dis: 'разряд', bm_bal: 'балансировка', bm_wait: 'Данных от BMS ещё нет', bm_old: 'данные устарели', bs_scanning: 'Плата ищет BMS рядом…', bs_locked: 'BMS JBD закрыта паролем Bluetooth. Уберите его в приложении JBD.', bs_no_address: 'Адрес этой BMS не задан. Выберите её на странице платы: Настройки → АКБ.', bs_searching: 'Ищу BMS…', bs_connected: 'Подключено, читаю…', bs_not_found: 'BMS не найдена. Закройте приложение BMS на телефоне.', bs_no_data: 'Подключено, но данных нет', bs_ok: 'Данные получены', proto: 'Протокол', nolink: 'Плата на связи, но инвертор ей не отвечает',
      t_flow: 'Схема', t_data: 'Данные', t_ctl: 'Управление', t_set: 'Настройки',
      today: 'Сегодня, кВт·ч', solar: 'Солнце', grid: 'Сеть', home: 'Дом', battery: 'АКБ',
      k_pv: 'Солнце', k_grid: 'Из сети', k_load: 'Дом', k_chg: 'Заряд', k_dis: 'Разряд', k_cd: 'Заряд / разряд',
      light_on: 'Свет есть', light_off: 'Света нет', light_off_b: 'Света нет — работа от АКБ',
      nodata: 'Нет данных от инвертора', offline: 'Инвертор офлайн', nocfg: 'Укажите токен и префикс во вкладке «Настройки»',
      mq_conn: 'подключение…', mq_err: 'ошибка MQTT', mq_off: 'нет связи', online: 'онлайн', s_ago: 'с назад',
      out_prio: 'Приоритет выхода', chg_prio: 'Приоритет зарядки', console: 'Команда инвертору', send: 'Отправить',
      cmd_note: 'Команды отправляются как есть, регистр важен (PEa, PDa).',
      cmd_note_pm: 'Консоль Modbus: R <регистр> [кол-во] — чтение, W <регистр> <значение> — запись.',
      sent: 'Отправлено, ждём ответ…', confirm_set: 'Установить «{v}»?', confirm_cmd: 'Отправить команду «{v}»?', cancel: 'Отмена',
      broker: 'Брокер (WebSocket)', user: 'Общий логин / токен flespi', tok: 'Токен, если отдельный', mq_auth: 'токен отклонён', pass: 'Пароль (для flespi пусто)',
      devices: 'Инверторы: название, префикс, токен', add: '+ Добавить', save: 'Сохранить и подключиться', demo: 'Демо',
      demo_on: 'Демо-режим: показаны примерные данные', name: 'Название', prefix: 'Префикс', saved: 'Сохранено',
      sec_note: 'Токен хранится только на этом телефоне. Лучше создать во flespi отдельный токен с доступом только к топикам инверторов.',
      lang: 'Язык', about: 'О приложении',
      about_t: 'Работает с прошивками Wi-fi Invertor Monitor (C3, C5, C6, S3, 8266): читает топики <префикс>/state, /status, /sensor/…, отправляет команды в /select/…/command и /text/command/command.',
      g_grid: 'Сеть', g_out: 'Выход', g_bat: 'АКБ', g_pv: 'Солнечные панели', g_inv: 'Инвертор', g_day: 'Сегодня',
      voltage: 'Напряжение', freq: 'Частота', power: 'Мощность', apparent: 'Полная мощность', load: 'Нагрузка',
      current: 'Ток', chg_a: 'Ток заряда', dis_a: 'Ток разряда', level: 'Заряд', light: 'Свет', grid_chg: 'Заряд от сети',
      sol_chg: 'Заряд от солнца', mode: 'Режим', temp: 'Температура', bus: 'Шина DC', warn: 'Предупреждения', fault: 'Авария',
      yes: 'да', no: 'нет', updated: 'Обновлено', charging: 'заряд', discharging: 'разряд', idle: 'покой',
      amp: 'Ток заряда АКБ', amp_u: 'От сети, макс.', amp_t: 'Общий, макс.', amp_read: 'Прочитать из инвертора', amp_busy: 'Обмен с инвертором…',
      amp_ok: 'Инвертор подтвердил: {v} A', amp_nak: 'Инвертор отклонил значение', amp_diff: 'Команда отправлена, но в инверторе сейчас {v} A', amp_to: 'Инвертор не ответил. Проверьте связь и нажмите «Прочитать».', amp_bad: 'Ответ инвертора не распознан, изменение тока недоступно',
      amp_q: '{n} {v} A? Убедитесь, что АКБ и BMS рассчитаны на такой ток.', amp_note: '«Общий» ограничивает сумму от сети и солнца.',
      up_new: 'Вышла новая версия {v}', up_do: 'Обновить', up_wait: 'Обновляю…', up_chk: 'Проверить обновление', up_ver: 'Версия {v}', up_last: 'Установлена последняя версия', up_err: 'Не удалось проверить. Нужен интернет.', up_fail: 'Не удалось обновить. Попробуйте через пару минут.',
      lg: 'Когда был свет', lg_on: 'Включили', lg_off: 'Отключили', lg_non: 'Свет есть', lg_noff: 'Света нет', lg_since: 'с {v}', lg_none: 'Отключений и включений пока не записано', lg_wait: 'Ждём данные от инвертора', lg_all: 'Показать все', lg_less: 'Свернуть', today_w: 'сегодня', yest_w: 'вчера', lg_note_p: 'Время записывает сама плата, даже когда приложение закрыто. «≈» — свет переключился, пока плата была выключена.', lg_note: 'Время точное, пока приложение открыто. Если свет переключился, когда оно было закрыто, показан промежуток «≈».', u_d: 'д', u_h: 'ч', u_m: 'мин',
      ui: 'Что показывать', ui_note: 'Для инвертора «{v}». Применяется сразу.', ui_m: 'Режим и приоритет', ui_d: 'Сегодня, кВт·ч'
    },
    uk: {
      us_day: 'День', us_month: 'Місяць', us_year: 'Рік', us_load: 'Споживання', us_grid: 'З мережі', us_pv: 'Сонце', us_chg: 'Заряд АКБ', us_dis: 'Розряд АКБ', us_kwh: 'кВт·год', us_kw: 'кВт', us_today: 'Сьогодні', us_yest: 'Вчора', us_pow: 'Потужність, кВт', us_bd: 'кВт·год по днях', us_bm: 'кВт·год по місяцях', us_tap: 'Натисніть плитку, щоб показати або сховати її на графіку.', us_table: 'Таблиця', us_csv: 'Завантажити CSV', us_prev: 'Назад', us_next: 'Вперед', us_time: 'Час', us_date: 'Дата', us_none: 'Немає даних за цей період', us_new: 'Плата щойно почала запис. Графіки заповняться з часом.', us_load_: 'Завантаження…',
      t_use: 'Графіки', us_sw: 'Показувати графіки в меню', us_swn: 'Унизу з’явиться вкладка «Графіки»: споживання за день, місяць і рік. Спільна для всіх інверторів.', us_wait: 'Плата ще не отримала час з інтернету', us_noans: 'плата не відповіла', us_err: 'Плата не надіслала графіки. Перевірте зв’язок. Потрібні прошивки: C3 1.19.0, C5 1.10.0, S3 1.9.0, C6 (Lutian Wi-fi) 1.10.0, 8266 (PowMr-8266) 1.9.0 або новіші.', us_get: 'Оновити', us_h: 'Потужність з мережі розрахункова, цифри можуть відрізнятися від лічильника.',
      gl: 'Ліміт лічильника', gl_on: 'Підлаштовувати заряд під навантаження', gl_now: 'Від мережі зараз', gl_cur: 'Струм заряду від мережі зараз', gl_chg: 'Змін за добу', gl_lim: 'Ліміт лічильника, Вт', gl_mar: 'Запас, Вт', gl_del: 'Затримка підвищення струму, с', gl_cei: 'Звичайний струм заряду від мережі', gl_save: 'Зберегти', gl_wait: 'Надіслано, чекаємо плату…', gl_ok: 'Плата зберегла', gl_no: 'Плата не підтвердила. Перевірте зв’язок і повторіть.', gl_bad: 'Ліміт 500–15000 Вт, запас 100–5000 Вт і не більше 80 % ліміту, затримка 30–1800 с.',
      gl_q1: 'Увімкнути ліміт? Плата сама змінюватиме струм заряду від мережі.', gl_q0: 'Вимкнути ліміт? Повернеться звичайний струм заряду ({v}), потужність від мережі більше не обмежуватиметься.', gl_qs: 'Зберегти: {v}?', gl_qa: 'АКБ має допускати такий струм.', gl_lock: 'Струмом від мережі керує ліміт лічильника.', gl_note: 'Це не захист: від увімкнення приладу до зменшення заряду минає близько 10–20 секунд. Запас має бути більшим за найпотужніший прилад, який вмикається раптово.', gl_over_b: 'Дім бере більше за ліміт лічильника. Вимкніть частину приладів.',
      gs_off: 'вимкнено', gs_on: 'увімкнено', gs_unsupported: 'для цього протоколу струм змінити не можна', gs_no_data: 'плата чекає даних інвертора', gs_outage: 'світла немає: струм підготовлено під навантаження', gs_full: 'заряд звичайним струмом', gs_limited: 'струм зменшено, щоб не перевищити ліміт', gs_over: 'дім бере забагато, струм уже мінімальний', gs_refused: 'інвертор не приймає струм заряду',
      bt_full: 'До повного заряду', bt_empty: 'До розряду', bt_done: 'заряджена', g_bms: 'Батарея · {b} BMS', bm_left: 'Залишок', bm_eta: 'Прогноз', bm_cells: 'Комірки, мін. / макс.', bm_dl: 'Різниця комірок', bm_cyc: 'Цикли', bm_upd: 'Дані BMS', bm_ago: '{v} хв тому', bm_now: 'щойно', bm_err: 'Помилки BMS', bm_int: 'Читати BMS', bm_op: 'лише при відкритті', bm_ev: 'раз на', bm_agoh: '{v} год тому', bm_inth: 'Коли ви відкриваєте застосунок, BMS читається завжди. Кожне читання потрапляє у графіки.', us_xgv: 'Напруга мережі на вході, В', us_xsoc: 'Заряд АКБ за BMS, %', us_xbv: 'Напруга АКБ за BMS, В', us_xisoc: 'Заряд АКБ з інвертора, %', us_xibv: 'Напруга АКБ з інвертора, В', us_ifw: 'Графіки заряду з інвертора записує прошивка C3 1.32.0, C5 1.18.0, S3 1.18.0, C6 1.19.0 або новіша. До оновлення плати їх немає.', g_binv: 'Батарея · інвертор', us_out: 'Мережі немає', us_outh: 'Червоним позначено час, коли мережі не було.', bm_poll: 'Опитування по Bluetooth', bm_get: 'Прочитати зараз', bm_note: 'Поки плата читає BMS, застосунок BMS до неї не підключиться.', bm_type: 'Тип BMS', bm_cl: 'Комірки, В', bm_mos: 'Ключі', bm_chg: 'заряд', bm_dis: 'розряд', bm_bal: 'балансування', bm_wait: 'Даних від BMS ще немає', bm_old: 'дані застаріли', bs_scanning: 'Плата шукає BMS поруч…', bs_locked: 'BMS JBD закрита паролем Bluetooth. Приберіть його в застосунку JBD.', bs_no_address: 'Адресу цієї BMS не задано. Виберіть її на сторінці плати: Налаштування → АКБ.', bs_searching: 'Шукаю BMS…', bs_connected: 'Підключено, читаю…', bs_not_found: 'BMS не знайдено. Закрийте застосунок BMS на телефоні.', bs_no_data: 'Підключено, але даних немає', bs_ok: 'Дані отримано', proto: 'Протокол', nolink: 'Плата на зв’язку, але інвертор їй не відповідає',
      t_flow: 'Схема', t_data: 'Дані', t_ctl: 'Керування', t_set: 'Налаштування',
      today: 'Сьогодні, кВт·год', solar: 'Сонце', grid: 'Мережа', home: 'Дім', battery: 'АКБ',
      k_pv: 'Сонце', k_grid: 'З мережі', k_load: 'Дім', k_chg: 'Заряд', k_dis: 'Розряд', k_cd: 'Заряд / розряд',
      light_on: 'Світло є', light_off: 'Світла немає', light_off_b: 'Світла немає — робота від АКБ',
      nodata: 'Немає даних від інвертора', offline: 'Інвертор офлайн', nocfg: 'Вкажіть токен і префікс у вкладці «Налаштування»',
      mq_conn: 'підключення…', mq_err: 'помилка MQTT', mq_off: 'немає зв’язку', online: 'онлайн', s_ago: 'с тому',
      out_prio: 'Пріоритет виходу', chg_prio: 'Пріоритет заряджання', console: 'Команда інвертору', send: 'Надіслати',
      cmd_note: 'Команди надсилаються як є, регістр важливий (PEa, PDa).',
      cmd_note_pm: 'Консоль Modbus: R <регістр> [кількість] — читання, W <регістр> <значення> — запис.',
      sent: 'Надіслано, чекаємо відповідь…', confirm_set: 'Встановити «{v}»?', confirm_cmd: 'Надіслати команду «{v}»?', cancel: 'Скасувати',
      broker: 'Брокер (WebSocket)', user: 'Спільний логін / токен flespi', tok: 'Токен, якщо окремий', mq_auth: 'токен відхилено', pass: 'Пароль (для flespi порожньо)',
      devices: 'Інвертори: назва, префікс, токен', add: '+ Додати', save: 'Зберегти і підключитися', demo: 'Демо',
      demo_on: 'Демо-режим: показано приблизні дані', name: 'Назва', prefix: 'Префікс', saved: 'Збережено',
      sec_note: 'Токен зберігається лише на цьому телефоні. Краще створити у flespi окремий токен з доступом лише до топіків інверторів.',
      lang: 'Мова', about: 'Про застосунок',
      about_t: 'Працює з прошивками Wi-fi Invertor Monitor (C3, C5, C6, S3, 8266): читає топіки <префікс>/state, /status, /sensor/…, надсилає команди в /select/…/command і /text/command/command.',
      g_grid: 'Мережа', g_out: 'Вихід', g_bat: 'АКБ', g_pv: 'Сонячні панелі', g_inv: 'Інвертор', g_day: 'Сьогодні',
      voltage: 'Напруга', freq: 'Частота', power: 'Потужність', apparent: 'Повна потужність', load: 'Навантаження',
      current: 'Струм', chg_a: 'Струм заряду', dis_a: 'Струм розряду', level: 'Заряд', light: 'Світло', grid_chg: 'Заряд від мережі',
      sol_chg: 'Заряд від сонця', mode: 'Режим', temp: 'Температура', bus: 'Шина DC', warn: 'Попередження', fault: 'Аварія',
      yes: 'так', no: 'ні', updated: 'Оновлено', charging: 'заряд', discharging: 'розряд', idle: 'спокій',
      amp: 'Струм заряду АКБ', amp_u: 'Від мережі, макс.', amp_t: 'Загальний, макс.', amp_read: 'Прочитати з інвертора', amp_busy: 'Обмін з інвертором…',
      amp_ok: 'Інвертор підтвердив: {v} A', amp_nak: 'Інвертор відхилив значення', amp_diff: 'Команду надіслано, але в інверторі зараз {v} A', amp_to: 'Інвертор не відповів. Перевірте зв’язок і натисніть «Прочитати».', amp_bad: 'Відповідь інвертора не розпізнано, зміна струму недоступна',
      amp_q: '{n} {v} A? Переконайтеся, що АКБ і BMS розраховані на такий струм.', amp_note: '«Загальний» обмежує суму від мережі та сонця.',
      up_new: 'Вийшла нова версія {v}', up_do: 'Оновити', up_wait: 'Оновлюю…', up_chk: 'Перевірити оновлення', up_ver: 'Версія {v}', up_last: 'Встановлено останню версію', up_err: 'Не вдалося перевірити. Потрібен інтернет.', up_fail: 'Не вдалося оновити. Спробуйте за кілька хвилин.',
      lg: 'Коли було світло', lg_on: 'Увімкнули', lg_off: 'Вимкнули', lg_non: 'Світло є', lg_noff: 'Світла немає', lg_since: 'з {v}', lg_none: 'Вимкнень і ввімкнень ще не записано', lg_wait: 'Чекаємо дані від інвертора', lg_all: 'Показати всі', lg_less: 'Згорнути', today_w: 'сьогодні', yest_w: 'вчора', lg_note_p: 'Час записує сама плата, навіть коли застосунок закритий. «≈» — світло перемкнулося, поки плата була вимкнена.', lg_note: 'Час точний, поки застосунок відкритий. Якщо світло перемкнулося, коли він був закритий, показано проміжок «≈».', u_d: 'д', u_h: 'год', u_m: 'хв',
      ui: 'Що показувати', ui_note: 'Для інвертора «{v}». Застосовується одразу.', ui_m: 'Режим і пріоритет', ui_d: 'Сьогодні, кВт·год'
    },
    en: {
      us_day: 'Day', us_month: 'Month', us_year: 'Year', us_load: 'Consumption', us_grid: 'From grid', us_pv: 'Solar', us_chg: 'Battery charge', us_dis: 'Battery discharge', us_kwh: 'kWh', us_kw: 'kW', us_today: 'Today', us_yest: 'Yesterday', us_pow: 'Power, kW', us_bd: 'kWh by day', us_bm: 'kWh by month', us_tap: 'Tap a tile to show or hide it on the chart.', us_table: 'Table', us_csv: 'Download CSV', us_prev: 'Previous', us_next: 'Next', us_time: 'Time', us_date: 'Date', us_none: 'No data for this period', us_new: 'The board has just started recording. The charts will fill up over time.', us_load_: 'Loading…',
      t_use: 'Charts', us_sw: 'Show charts in the menu', us_swn: 'A “Charts” tab appears at the bottom: consumption by day, month and year. Shared by all inverters.', us_wait: 'The board has not received the time from the internet yet', us_noans: 'the board did not answer', us_err: 'The board did not send the charts. Check the connection. Firmware needed: C3 1.19.0, C5 1.10.0, S3 1.9.0, C6 (Lutian Wi-fi) 1.10.0, 8266 (PowMr-8266) 1.9.0 or newer.', us_get: 'Refresh', us_h: 'Grid power is calculated, so the figures may differ from the meter.',
      gl: 'Meter limit', gl_on: 'Adjust charging to the house load', gl_now: 'From the grid now', gl_cur: 'Grid charging current now', gl_chg: 'Changes per day', gl_lim: 'Meter limit, W', gl_mar: 'Reserve, W', gl_del: 'Delay before raising the current, s', gl_cei: 'Normal grid charging current', gl_save: 'Save', gl_wait: 'Sent, waiting for the board…', gl_ok: 'Saved by the board', gl_no: 'The board did not confirm. Check the connection and try again.', gl_bad: 'Limit 500–15000 W, reserve 100–5000 W and at most 80 % of the limit, delay 30–1800 s.',
      gl_q1: 'Turn the limit on? The board will change the grid charging current by itself.', gl_q0: 'Turn the limit off? The normal charging current ({v}) returns and grid power is no longer limited.', gl_qs: 'Save: {v}?', gl_qa: 'The battery must allow this current.', gl_lock: 'The grid current is controlled by the meter limit.', gl_note: 'This is not a protection device: it takes about 10–20 seconds from switching an appliance on to lower charging. The reserve should be larger than your most powerful appliance that switches on suddenly.', gl_over_b: 'The house uses more than the meter limit. Switch something off.',
      gs_off: 'off', gs_on: 'on', gs_unsupported: 'this protocol cannot change the current', gs_no_data: 'the board is waiting for inverter data', gs_outage: 'no grid: the current is set for the present load', gs_full: 'charging at the normal current', gs_limited: 'current reduced to stay below the limit', gs_over: 'the house uses too much, the current is already at the minimum', gs_refused: 'the inverter does not accept the current',
      bt_full: 'Full in', bt_empty: 'Empty in', bt_done: 'fully charged', g_bms: 'Battery · {b} BMS', bm_left: 'Remaining', bm_eta: 'Forecast', bm_cells: 'Cells, min / max', bm_dl: 'Cell difference', bm_cyc: 'Cycles', bm_upd: 'BMS data', bm_ago: '{v} min ago', bm_now: 'just now', bm_err: 'BMS errors', bm_int: 'Read the BMS', bm_op: 'only on opening', bm_ev: 'every', bm_agoh: '{v} h ago', bm_inth: 'The BMS is always read when you open the app. Each reading goes to the charts.', us_xgv: 'Grid input voltage, V', us_xsoc: 'Battery charge from the BMS, %', us_xbv: 'Battery voltage from the BMS, V', us_xisoc: 'Battery charge from the inverter, %', us_xibv: 'Battery voltage from the inverter, V', us_ifw: 'Charts of the inverter charge level need firmware C3 1.32.0, C5 1.18.0, S3 1.18.0, C6 1.19.0 or later.', g_binv: 'Battery · inverter', us_out: 'No grid', us_outh: 'Red marks the time when there was no grid.', bm_poll: 'Bluetooth polling', bm_get: 'Read now', bm_note: 'While the board reads the BMS, the BMS app cannot connect to it.', bm_type: 'BMS type', bm_cl: 'Cells, V', bm_mos: 'Switches', bm_chg: 'charge', bm_dis: 'discharge', bm_bal: 'balancing', bm_wait: 'No BMS data yet', bm_old: 'data is outdated', bs_scanning: 'The board is looking for a BMS nearby…', bs_locked: 'The JBD BMS is locked with a Bluetooth password. Remove it in the JBD app.', bs_no_address: 'The address of this BMS is not set. Choose it on the board page: Settings → Battery.', bs_searching: 'Looking for the BMS…', bs_connected: 'Connected, reading…', bs_not_found: 'BMS not found. Close the BMS app on the phone.', bs_no_data: 'Connected, but no data', bs_ok: 'Data received', proto: 'Protocol', nolink: 'The board is online, but the inverter does not answer it',
      t_flow: 'Flow', t_data: 'Data', t_ctl: 'Control', t_set: 'Settings',
      today: 'Today, kWh', solar: 'Solar', grid: 'Grid', home: 'Home', battery: 'Battery',
      k_pv: 'Solar', k_grid: 'Grid in', k_load: 'Home', k_chg: 'Charge', k_dis: 'Discharge', k_cd: 'Charge / disch.',
      light_on: 'Grid on', light_off: 'Grid off', light_off_b: 'Grid is off — running on battery',
      nodata: 'No data from the inverter', offline: 'Inverter offline', nocfg: 'Enter the token and prefix on the Settings tab',
      mq_conn: 'connecting…', mq_err: 'MQTT error', mq_off: 'offline', online: 'online', s_ago: 's ago',
      out_prio: 'Output priority', chg_prio: 'Charger priority', console: 'Inverter command', send: 'Send',
      cmd_note: 'Commands are sent as typed; case matters (PEa, PDa).',
      cmd_note_pm: 'Modbus console: R <register> [count] reads, W <register> <value> writes.',
      sent: 'Sent, waiting for the reply…', confirm_set: 'Set “{v}”?', confirm_cmd: 'Send command “{v}”?', cancel: 'Cancel',
      broker: 'Broker (WebSocket)', user: 'Shared username / flespi token', tok: 'Token, if separate', mq_auth: 'token rejected', pass: 'Password (empty for flespi)',
      devices: 'Inverters: name, prefix, token', add: '+ Add', save: 'Save and connect', demo: 'Demo',
      demo_on: 'Demo mode: sample data shown', name: 'Name', prefix: 'Prefix', saved: 'Saved',
      sec_note: 'The token is stored on this phone only. Better create a separate flespi token limited to the inverter topics.',
      lang: 'Language', about: 'About',
      about_t: 'Works with the Wi-fi Invertor Monitor (C3, C5, C6, S3, 8266) firmware: reads <prefix>/state, /status, /sensor/…, sends to /select/…/command and /text/command/command.',
      g_grid: 'Grid', g_out: 'Output', g_bat: 'Battery', g_pv: 'Solar panels', g_inv: 'Inverter', g_day: 'Today',
      voltage: 'Voltage', freq: 'Frequency', power: 'Power', apparent: 'Apparent power', load: 'Load',
      current: 'Current', chg_a: 'Charge current', dis_a: 'Discharge current', level: 'Charge', light: 'Grid', grid_chg: 'Grid charging',
      sol_chg: 'Solar charging', mode: 'Mode', temp: 'Temperature', bus: 'DC bus', warn: 'Warnings', fault: 'Fault',
      yes: 'yes', no: 'no', updated: 'Updated', charging: 'charging', discharging: 'discharging', idle: 'idle',
      amp: 'Battery charge current', amp_u: 'From grid, max', amp_t: 'Total, max', amp_read: 'Read from inverter', amp_busy: 'Talking to the inverter…',
      amp_ok: 'Inverter confirmed: {v} A', amp_nak: 'The inverter rejected the value', amp_diff: 'Command sent, but the inverter now reports {v} A', amp_to: 'No reply from the inverter. Check the connection and tap Read.', amp_bad: 'Inverter reply not recognised, changing the current is unavailable',
      amp_q: '{n} {v} A? Make sure the battery and BMS are rated for this current.', amp_note: '“Total” limits grid and solar charging combined.',
      up_new: 'New version {v} is available', up_do: 'Update', up_wait: 'Updating…', up_chk: 'Check for updates', up_ver: 'Version {v}', up_last: 'You have the latest version', up_err: 'Could not check. Internet is required.', up_fail: 'Could not update. Try again in a few minutes.',
      lg: 'Grid on / off times', lg_on: 'On', lg_off: 'Off', lg_non: 'Grid is on', lg_noff: 'Grid is off', lg_since: 'since {v}', lg_none: 'No switches recorded yet', lg_wait: 'Waiting for inverter data', lg_all: 'Show all', lg_less: 'Show less', today_w: 'today', yest_w: 'yesterday', lg_note_p: 'The board records the times itself, even while the app is closed. “≈” means the grid switched while the board was off.', lg_note: 'Times are exact while the app is open. If the grid switched while it was closed, a range “≈” is shown.', u_d: 'd', u_h: 'h', u_m: 'min',
      ui: 'What to show', ui_note: 'For inverter “{v}”. Applied immediately.', ui_m: 'Mode and priority', ui_d: 'Today, kWh'
    }
  };
  // прошивка платы
  Object.assign(L.ru, { fw: 'Прошивка платы', fw_cur: 'Установлена', fw_new: 'Последняя версия', fw_chk: 'Проверить', fw_go: 'Обновить до {v}', fw_wait: 'Проверяю…', fw_av: 'Доступна версия {v}', fw_ok: 'Установлена последняя версия', fw_old: 'На плате версия новее опубликованной',
    fw_fail: 'Не удалось проверить. Нужен интернет.', fw_none: 'Для этой платы прошивка ещё не опубликована', fw_q: 'Обновить прошивку «{n}» до версии {v}? Это займёт несколько минут, всё это время не выключайте питание платы. Настройки сохранятся.', fw_s1: 'Плата проверяет новую версию…', fw_s2: 'Плата скачивает и устанавливает прошивку, подождите несколько минут. Не выключайте питание.', fw_done: 'Готово, установлена версия {v}',
    fw_e1: 'Плата не нашла новую версию. Если её опубликовали только что, повторите через 10 минут.', fw_e2: 'Плата не установила прошивку и работает на прежней версии. Попробуйте ещё раз.', fw_e3: 'Плата не сообщила о новой версии. Подождите ещё пару минут и проверьте, на связи ли она.', fw_e4: 'Плата не смогла соединиться с GitHub и работает на прежней версии. Попробуйте ещё раз.', fw_e0: 'Нет связи с платой', fw_8266: 'Эту плату можно обновить только из домашней сети: откройте её страницу, «Настройки» → «Плата» → «Прошивка».', fw_note: 'Сама плата ничего не устанавливает, только по этой кнопке.' });
  Object.assign(L.uk, { fw: 'Прошивка плати', fw_cur: 'Встановлено', fw_new: 'Остання версія', fw_chk: 'Перевірити', fw_go: 'Оновити до {v}', fw_wait: 'Перевіряю…', fw_av: 'Доступна версія {v}', fw_ok: 'Встановлено останню версію', fw_old: 'На платі версія новіша за опубліковану',
    fw_fail: 'Не вдалося перевірити. Потрібен інтернет.', fw_none: 'Для цієї плати прошивку ще не опубліковано', fw_q: 'Оновити прошивку «{n}» до версії {v}? Це триватиме кілька хвилин, увесь цей час не вимикайте живлення плати. Налаштування збережуться.', fw_s1: 'Плата перевіряє нову версію…', fw_s2: 'Плата завантажує і встановлює прошивку, зачекайте кілька хвилин. Не вимикайте живлення.', fw_done: 'Готово, встановлено версію {v}',
    fw_e1: 'Плата не знайшла нову версію. Якщо її щойно опублікували, повторіть за 10 хвилин.', fw_e2: 'Плата не встановила прошивку і працює на попередній версії. Спробуйте ще раз.', fw_e3: 'Плата не повідомила про нову версію. Зачекайте ще кілька хвилин і перевірте, чи вона на зв’язку.', fw_e4: 'Плата не змогла з’єднатися з GitHub і працює на попередній версії. Спробуйте ще раз.', fw_e0: 'Немає зв’язку з платою', fw_8266: 'Цю плату можна оновити лише з домашньої мережі: відкрийте її сторінку, «Налаштування» → «Плата» → «Прошивка».', fw_note: 'Сама плата нічого не встановлює, лише за цією кнопкою.' });
  Object.assign(L.en, { fw: 'Board firmware', fw_cur: 'Installed', fw_new: 'Latest version', fw_chk: 'Check', fw_go: 'Update to {v}', fw_wait: 'Checking…', fw_av: 'Version {v} is available', fw_ok: 'You have the latest version', fw_old: 'The board runs a newer version than the published one',
    fw_fail: 'Could not check. Internet is required.', fw_none: 'No firmware has been published for this board yet', fw_q: 'Update the “{n}” firmware to version {v}? It takes a few minutes, keep the board powered all that time. Your settings are kept.', fw_s1: 'The board is checking for the new version…', fw_s2: 'The board is downloading and installing the firmware, wait a few minutes. Keep it powered.', fw_done: 'Done, version {v} is installed',
    fw_e1: 'The board did not find the new version. If it was published just now, try again in 10 minutes.', fw_e2: 'The board did not install the firmware and still runs the previous version. Try again.', fw_e3: 'The board has not reported the new version. Wait a few more minutes and check that it is online.', fw_e4: 'The board could not reach GitHub and still runs the previous version. Try again.', fw_e0: 'The board is not connected', fw_8266: 'This board can only be updated from the home network: open its page, Settings → Board → Firmware.', fw_note: 'The board never installs anything by itself, only with this button.' });
  // умный автомат
  Object.assign(L.ru, {"br": "Умный автомат", "br_r": "Реле", "br_1": "включено", "br_0": "выключено", "br_go1": "Включить", "br_go0": "Выключить", "br_ovp": "Высокое напряжение, В", "br_lvp": "Низкое напряжение, В", "br_ocp": "Превышение тока, А", "br_opp": "Превышение мощности, Вт", "br_lim": "Пределы защиты", "br_limh": "Автомат отключает питание, когда предел превышен.", "br_set": "Задать", "br_kwh": "Энергия", "br_pf": "Коэффициент мощности", "br_en": "Отсюда можно только смотреть. Чтобы управлять, откройте страницу платы, вкладка «Автомат»: включите «Разрешить управление», затем «Разрешить из Solar Flow».", "br_ble": "Управление работает, только когда автомат подключён к плате по Wi-Fi.", "br_wait": "Отправляю…", "br_ok": "Готово", "br_old": "Нет свежих данных от автомата", "br_al": "Сработала защита", "br_q0": "Выключить питание автоматом «{n}»? Всё после него останется без сети. Если от него питается роутер или плата, включить обратно отсюда не получится, только кнопкой на автомате.", "br_q1": "Включить питание автоматом «{n}»? Убедитесь, что на линии никто не работает.", "br_qs": "Установить «{k}»: {v}? Когда показатель выйдет за этот предел, автомат отключит питание.", "br_bad": "Введите число от {a} до {b}.", "br_e_no": "Плата не ответила. Проверьте, на связи ли она.", "br_e_conf": "Команда отправлена, но автомат её не подтвердил. Проверьте на его экране.", "br_e_remote": "На плате управление из Solar Flow не разрешено.", "br_e_off": "На плате управление автоматом не разрешено.", "br_e_wifi": "Управление работает только по Wi-Fi.", "br_e_offline": "Автомат сейчас не подключён к плате.", "br_e_bad": "Плата отклонила это значение.", "br_e_trip": "Не сохранено: с таким пределом автомат отключил бы питание прямо сейчас.", "br_e_time": "Команда отклонена: часы телефона и платы расходятся больше чем на минуту или плата ещё не получила время.", "ba_ovp": "высокое напряжение", "ba_lvp": "низкое напряжение", "ba_ocp": "ток", "ba_opp": "мощность", "ba_le": "энергия", "ba_olcp": "утечка", "bk_off": "Чтение автомата выключено на плате", "bk_ok": "На связи", "bk_lost": "Связь с автоматом потеряна", "bk_x": "Плата подключается к автомату…"});
  Object.assign(L.uk, {"br": "Розумний автомат", "br_r": "Реле", "br_1": "увімкнено", "br_0": "вимкнено", "br_go1": "Увімкнути", "br_go0": "Вимкнути", "br_ovp": "Висока напруга, В", "br_lvp": "Низька напруга, В", "br_ocp": "Перевищення струму, А", "br_opp": "Перевищення потужності, Вт", "br_lim": "Межі захисту", "br_limh": "Автомат вимикає живлення, коли межу перевищено.", "br_set": "Задати", "br_kwh": "Енергія", "br_pf": "Коефіцієнт потужності", "br_en": "Звідси можна лише дивитися. Щоб керувати, відкрийте сторінку плати, вкладка «Автомат»: увімкніть «Дозволити керування», потім «Дозволити із Solar Flow».", "br_ble": "Керування працює, лише коли автомат підключено до плати через Wi-Fi.", "br_wait": "Надсилаю…", "br_ok": "Готово", "br_old": "Немає свіжих даних від автомата", "br_al": "Спрацював захист", "br_q0": "Вимкнути живлення автоматом «{n}»? Усе після нього залишиться без мережі. Якщо від нього живиться роутер або плата, увімкнути назад звідси не вийде, лише кнопкою на автоматі.", "br_q1": "Увімкнути живлення автоматом «{n}»? Переконайтеся, що на лінії ніхто не працює.", "br_qs": "Встановити «{k}»: {v}? Коли показник вийде за цю межу, автомат вимкне живлення.", "br_bad": "Введіть число від {a} до {b}.", "br_e_no": "Плата не відповіла. Перевірте, чи вона на зв’язку.", "br_e_conf": "Команду надіслано, але автомат її не підтвердив. Перевірте на його екрані.", "br_e_remote": "На платі керування із Solar Flow не дозволено.", "br_e_off": "На платі керування автоматом не дозволено.", "br_e_wifi": "Керування працює лише через Wi-Fi.", "br_e_offline": "Автомат зараз не підключено до плати.", "br_e_bad": "Плата відхилила це значення.", "br_e_trip": "Не збережено: з такою межею автомат вимкнув би живлення просто зараз.", "br_e_time": "Команду відхилено: годинники телефону й плати розходяться більш ніж на хвилину або плата ще не отримала час.", "ba_ovp": "висока напруга", "ba_lvp": "низька напруга", "ba_ocp": "струм", "ba_opp": "потужність", "ba_le": "енергія", "ba_olcp": "витік", "bk_off": "Зчитування автомата вимкнено на платі", "bk_ok": "На зв’язку", "bk_lost": "Зв’язок з автоматом втрачено", "bk_x": "Плата підключається до автомата…"});
  Object.assign(L.en, {"br": "Smart breaker", "br_r": "Relay", "br_1": "on", "br_0": "off", "br_go1": "Turn on", "br_go0": "Turn off", "br_ovp": "Overvoltage, V", "br_lvp": "Undervoltage, V", "br_ocp": "Overcurrent, A", "br_opp": "Overpower, W", "br_lim": "Protection limits", "br_limh": "The breaker turns the power off when a limit is crossed.", "br_set": "Set", "br_kwh": "Energy", "br_pf": "Power factor", "br_en": "View only. To control it from here, open the board page, the Breaker tab: turn on “Allow control”, then “Allow from Solar Flow”.", "br_ble": "Control works only when the breaker is connected to the board over Wi-Fi.", "br_wait": "Sending…", "br_ok": "Done", "br_old": "No recent data from the breaker", "br_al": "Protection tripped", "br_q0": "Turn the power off with the breaker “{n}”? Everything after it will lose power. If it feeds the router or the board, you cannot turn it back on from here, only with the button on the breaker.", "br_q1": "Turn the power on with the breaker “{n}”? Make sure nobody is working on the line.", "br_qs": "Set “{k}” to {v}? When this limit is crossed, the breaker turns the power off.", "br_bad": "Enter a number from {a} to {b}.", "br_e_no": "The board did not answer. Check that it is online.", "br_e_conf": "The command was sent, but the breaker did not confirm it. Check its screen.", "br_e_remote": "Control from Solar Flow is not allowed on the board.", "br_e_off": "Breaker control is not allowed on the board.", "br_e_wifi": "Control works only over Wi-Fi.", "br_e_offline": "The breaker is not connected to the board right now.", "br_e_bad": "The board rejected this value.", "br_e_trip": "Not saved: with this limit the breaker would turn the power off right now.", "br_e_time": "Rejected: the phone and board clocks differ by more than a minute, or the board has no time yet.", "ba_ovp": "overvoltage", "ba_lvp": "undervoltage", "ba_ocp": "overcurrent", "ba_opp": "overpower", "ba_le": "energy", "ba_olcp": "leakage", "bk_off": "Reading the breaker is turned off on the board", "bk_ok": "Connected", "bk_lost": "Connection to the breaker lost", "bk_x": "The board is connecting to the breaker…"});
  const OUT = ['Utility (USB)', 'Solar (SUB)', 'Battery (SBU)'];
  const CHG = ['Utility first', 'Solar first', 'Solar + Utility', 'Solar only'];
  const QUICK = {
    pi: ['QPIGS', 'QPIRI', 'QMOD', 'QPIWS', 'QFLAG', 'QMCHGCR', 'QMUCHGCR'],
    pm: ['R 4502 10', 'R 4535 10', 'R 5017 10']
  };

  // ---------- настройки ----------
  const KEY = 'sf_cfg';
  let cfg = { url: 'wss://mqtt.flespi.io', user: '', pass: '', devs: [{ n: '', p: '', t: 'pi' }], lang: 'ru', cur: 0, demo: false };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  if (!['ru', 'uk', 'en'].includes(cfg.lang)) cfg.lang = 'ru';
  // до версии 15 в новом приложении был готовый пример Lutian / Lutian1. Если токена нет, его не настраивали — убираем
  if (!cfg.user && cfg.devs.length === 1 && cfg.devs[0].n === 'Lutian' && cfg.devs[0].p === 'Lutian1' && !cfg.devs[0].k) cfg.devs = [{ n: '', p: '', t: 'pi' }];
  // id инвертора — ключ его данных и настроек вида; у разных токенов префиксы могут совпадать.
  // Для старых настроек id = префикс, поэтому cfg.hide продолжает работать.
  function ensureIds() {
    const used = new Set(cfg.devs.map(d => d.id).filter(Boolean));
    for (const d of cfg.devs) if (!d.id) { let id = d.p, n = 2; while (used.has(id)) id = d.p + '#' + n++; d.id = id; used.add(id); }
  }
  ensureIds();
  const saveCfg = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { } };
  const T = k => (L[cfg.lang] && L[cfg.lang][k]) || L.en[k] || k;

  // ---------- состояние ----------
  const D = {};            // по префиксу: {j, s, sel, ans, on, ts}
  const dev = () => cfg.devs[cfg.cur] || cfg.devs[0];
  const st = p => D[p] || (D[p] = { j: {}, s: {}, sel: {}, sw: {}, b: {}, t: {}, n: {}, ans: '', on: '', ts: 0 });
  // подключения: одно на каждый набор логин/пароль. Свой токен инвертора (dv.k) важнее общего.
  let conns = new Map();
  const cred = dv => dv.k ? { user: dv.k, pass: '' } : { user: cfg.user, pass: cfg.pass || '' };
  const credKey = dv => { const c = cred(dv); return JSON.stringify([c.user, c.pass]); };
  const conn = dv => conns.get(credKey(dv)) || { c: null, mq: 'off' };
  const isUp = dv => { const o = conn(dv); return !!(o.c && o.c.connected); };

  const num = x => (x === null || x === undefined || x === '' || isNaN(+x)) ? null : +x;
  function vals(d) {
    const j = d.j, s = d.s;
    const pv = num(j.pv_w), load = num(j.out_w);
    let batW = num(s.battery_power);
    if (batW === null && num(j.bat_v) !== null && num(j.bat_a) !== null) batW = j.bat_v * j.bat_a;
    const chg = Math.max(batW || 0, 0), dis = Math.max(-(batW || 0), 0);
    let gridW = num(s.grid_power);
    if (gridW === null && load !== null) gridW = Math.max(0, load + chg - dis - (pv || 0));
    const gridOk = j.grid_ok !== undefined ? !!+j.grid_ok : (j.grid_fail !== undefined ? !j.grid_fail : null);
    return { pv, load, batW, chg, dis, gridW, gridOk };
  }

  // Тип инвертора приложение узнаёт само. C3, C5 и S3 сообщают протокол. 8266 (PowMr) и C6 (Lutian) отличаются топиком
  // напряжения заряда: у PowMr это sensor, у Lutian — number. dv.t — тип из старых настроек, пока данных ещё нет.
  const isPm = dv => {
    const d = st(dv.id), p = d.j.proto || '', k = 'battery_bulk_voltage';
    if (/^(PowMr|Modbus)/.test(p)) return true;
    if (/^PI/.test(p)) return false;
    return d.s[k] !== undefined || (d.n[k] === undefined && dv.t === 'pm');
  };

  // ---------- BMS: Daly, JK или JBD (прошивки Wi-fi Invertor Monitor): данные приходят раз в несколько минут ----------
  const bmsAge = d => num(d.s.bms_data_age) === null ? null : d.s.bms_data_age + (Date.now() - d.bmsT) / 1000;
  // тип BMS сообщает прошивка; старые версии умели только Daly и тип не присылают
  const bmsType = d => d.sel.bms_type || 'Daly';
  const bmsTitle = d => T('g_bms').replace('{b}', bmsType(d));
  const bmsOn = d => d.sw.bms_polling !== 'OFF';
  const bmsMin = d => parseInt(d.sel.bms_interval, 10) || 0;
  // свежие ли данные: 20 минут, при редком опросе — интервал + 10 минут. не больше 70 минут. Иначе показываем процент с инвертора
  function bmsOk(d) { const a = bmsAge(d); return num(d.s.bms_soc) !== null && a !== null && a <= Math.max(1200, Math.min(4200, bmsMin(d) * 60 + 600)); }
  function hours(h) {
    if (h >= 48) return `${Math.round(h / 24)} ${T('u_d')}`;
    if (h >= 10) return `${Math.round(h)} ${T('u_h')}`;
    if (h < 1) { const m = Math.max(5, Math.round(h * 12) * 5); if (m < 60) return `${m} ${T('u_m')}`; }
    const m = Math.round(h * 6) * 10;
    return `${Math.floor(m / 60)} ${T('u_h')}${m % 60 ? ` ${m % 60} ${T('u_m')}` : ''}`;
  }
  const batInv = d => !!d && d.sel.battery_source === 'Inverter';   // заряд АКБ показывать с инвертора
  // процент, температура и остаток времени. Время — по остатку ёмкости BMS и току инвертора, сглаженному за ~2 минуты
  // own — для строк самой BMS: её температура и прогноз нужны при любом источнике
  function batInfo(d, own) {
    const s = d.s, bms = bmsOk(d) && (own || !batInv(d)), o = { bms, soc: bms ? num(s.bms_soc) : num(d.j.bat_pct), cap: '', time: '', temp: '' };
    if (!bms) return o;
    const now = Date.now(), inv = num(d.j.bat_a) !== null, i = inv ? +d.j.bat_a : num(s.bms_current), left = num(s.bms_capacity);
    if (i !== null) {
      if (d.bA === undefined || d.bI !== inv || Math.abs(i) < .5 || i * d.bA <= 0) d.bA = i; else d.bA += (i - d.bA) * (1 - Math.exp(-(now - d.bT) / 120000));
      d.bT = now; d.bI = inv;
      if (o.soc >= 99.5 && i > -.5) o.time = T('bt_done');
      else if (left !== null && i <= -.5) { o.cap = T('bt_empty'); o.time = '≈ ' + hours(left / -d.bA); }
      else if (left !== null && i >= .5 && o.soc >= 5) { o.cap = T('bt_full'); o.time = '≈ ' + hours(left * (100 / o.soc - 1) / d.bA); }
    }
    const c = [num(s.bms_t1), num(s.bms_t2)].filter(x => x !== null).map(Math.round);
    if (c.length) { const lo = Math.min(...c), hi = Math.max(...c); o.temp = lo === hi ? lo + ' °C' : `${lo}…${hi} °C`; }
    return o;
  }

  // ---------- что показывать ----------
  // cfg.hide = { префикс: { s, g, b, m, d } } — скрытые блоки отдельно для каждого инвертора
  const UI = [['s', 'solar'], ['g', 'grid'], ['b', 'battery'], ['m', 'ui_m'], ['d', 'ui_d'], ['e', 'lg'], ['c', 'BMS']];
  const shown = k => !((cfg.hide || {})[dev().id] || {})[k];
  // вкладка «Графики» есть в меню, только если её включили в настройках
  const navUse = () => { $('nav-use').classList.toggle('hide', !cfg.charts); $('us-on').checked = !!cfg.charts; };
  function renderUi() {
    $('ui').innerHTML = UI.map(([k, t]) => `<label class="sw"><span>${esc(T(t))}</span><input type="checkbox" role="switch" data-ui="${k}"${shown(k) ? ' checked' : ''}></label>`).join('');
    $('ui-note').textContent = T('ui_note').replace('{v}', dev().n || dev().p || '—');
  }

  // кВт·ч за сегодня: из отдельных топиков, а если их нет — из общего JSON
  function daily(d) {
    const k = {}, m = { daily_pv_energy: 'pv_kwh', daily_grid_energy: 'grid_kwh', daily_load_energy: 'load_kwh', daily_charge_energy: 'chg_kwh', daily_discharge_energy: 'dis_kwh' };
    for (const n in m) k[n] = num(d.s[n]) !== null ? d.s[n] : d.j[m[n]];
    return k;
  }

  // ---------- схема ----------
  // Инвертор в центре: любая энергия входит в него и выходит из него.
  const C = { s: 'var(--sun)', g: 'var(--grid)', b: 'var(--bat)', h: 'var(--home)', i: 'var(--inv)' };
  // линии «узел — инвертор»
  const P = { s: 'M200 102V158', g: 'M98 200H158', h: 'M242 200H302', b: 'M200 242V298' };
  // потоки: линия, начало стрелок, угол направления
  const FLOW = {
    s2i: ['s', 200, 102, 90], g2i: ['g', 98, 200, 0], i2h: ['h', 242, 200, 0],
    b2i: ['b', 200, 298, -90], i2b: ['b', 200, 242, 90]
  };
  const ICON = {
    s: '<circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
    g: '<path d="M8 22 12 2l4 20M6 7h12M5 12h14M9.5 12l5 6M14.5 12l-5 6"/>',
    h: '<path d="M3 11 12 3l9 8M5 9.5V21h14V9.5M10 21v-6h4v6"/>',
    b: '<rect x="6" y="4" width="12" height="18" rx="2"/><path d="M10 2h4M9 10h6M9 15h6"/>',
    i: '<rect x="2" y="3" width="20" height="18" rx="3"/><path d="M5.5 12c1.6-5.5 4.6-5.5 6.5 0s4.9 5.5 6.5 0"/>'
  };
  function node(k, x, y) {
    const shape = k === 'i' ? `<rect class="ring" x="${x - 42}" y="${y - 42}" width="84" height="84" rx="18"` : `<circle class="ring" cx="${x}" cy="${y}" r="44"`;
    return `<g>${shape} stroke="${C[k]}" id="r-${k}"/>
      <g transform="translate(${x - 11} ${y - 34}) scale(.92)" fill="none" stroke="${C[k]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</g>
      <text class="big" x="${x}" y="${y + 9}" text-anchor="middle" fill="currentColor" id="v-${k}">—</text>
      <text class="sm" x="${x}" y="${y + 27}" text-anchor="middle" id="u-${k}"></text></g>`;
  }
  let flowSig = '';
  const sigNow = () => cfg.lang + UI.map(([k]) => +shown(k)).join('');
  function buildFlow() {
    flowSig = sigNow();
    const S = shown('s'), G = shown('g'), B = shown('b'), M = shown('m');
    // без солнца или АКБ схема обрезается, чтобы не было пустого места
    const top = S ? 0 : 122, modeY = B ? 414 : 304, bot = M ? modeY + 6 : (B ? 396 : 282);
    let lines = '', arrows = '';
    for (const k in P) if (shown(k)) lines += `<path class="fl" id="l-${k}" d="${P[k]}" stroke="${C[k]}"/>`;
    // стрелки выезжают из-под узла-источника и уходят под узел-приёмник (узлы рисуются поверх)
    for (const k in FLOW) {
      const [c, x, y, a] = FLOW[k];
      if (!shown(c)) continue;
      arrows += `<g transform="translate(${x} ${y}) rotate(${a})"><path class="ar" id="a-${k}" stroke="${C[c]}" d="${[-10, 10, 30, 50].map(o => `M${o - 4} -7l7 7-7 7`).join('')}"/></g>`;
    }
    $('flow').innerHTML = `<svg viewBox="0 ${top} 400 ${bot - top}" role="img" aria-label="Energy flow">
      ${lines}${arrows}
      ${S ? `${node('s', 200, 58)}
      <text class="sm" x="268" y="44">${esc(T('solar'))}</text>
      <text class="kwh" x="268" y="62" fill="var(--sun)" id="x-s"></text>` : ''}
      ${G ? `${node('g', 54, 200)}
      <text class="sm" x="54" y="140" text-anchor="middle">${esc(T('grid'))}</text>
      <text class="kwh" x="54" y="268" text-anchor="middle" font-weight="650" id="x-light"></text>` : ''}
      ${B ? `${node('b', 200, 342)}
      <text class="sm" x="262" y="330" id="x-bn">${esc(T('battery'))}</text>
      <text class="sm" x="140" y="330" text-anchor="end" id="x-tc"></text>
      <text class="kwh" x="140" y="350" text-anchor="end" fill="var(--bat)" font-weight="650" id="x-tm"></text>
      <text class="kwh" x="140" y="368" text-anchor="end" fill="var(--bat)" id="x-bt"></text>
      <text class="kwh" x="262" y="350" fill="var(--bat)" id="x-b1"></text>
      <text class="kwh" x="262" y="368" fill="var(--bat)" id="x-b2"></text>` : ''}
      ${node('h', 346, 200)}${node('i', 200, 200)}
      <text class="sm" x="346" y="140" text-anchor="middle">${esc(T('home'))}</text>
      <text class="kwh" x="346" y="268" text-anchor="middle" fill="var(--home)" id="x-h"></text>
      ${M ? `<text class="sm" x="200" y="${modeY}" text-anchor="middle" id="x-mode"></text>` : ''}
    </svg>`;
    const tl = [['pv', 'k_pv', '--sun', S], ['grid', 'k_grid', '--grid', G], ['load', 'k_load', '--home', true], ['chg', 'k_cd', '--bat', B]].filter(x => x[3]);
    $('daycard').classList.toggle('hide', !shown('d'));
    $('logcard').classList.toggle('hide', !shown('e'));
    $('tiles').style.gridTemplateColumns = `repeat(${tl.length},minmax(0,1fr))`;
    $('tiles').innerHTML = tl
      .map(([id, t, c]) => `<div class="tile" style="--c:var(${c})"><b id="k-${id}">—</b><span>${esc(T(t))}</span></div>`).join('');
  }
  const fw = w => w === null ? '—' : (Math.abs(w) >= 1000 ? (w / 1000).toFixed(2) + ' kW' : Math.round(w) + ' W');
  const f = (x, n = 1, u = '') => num(x) === null ? '—' : (+x).toFixed(n) + (u ? ' ' + u : '');
  const txt = (id, s) => { const e = $(id); if (e) e.textContent = s; };
  // Скорость стрелок: ступени по 500 Вт. 0–499 Вт — ×1, 500 — ×1,5, 1000 — ×2 … от 6000 Вт — ×7.
  // Запас 25 Вт, чтобы на границе ступени скорость не прыгала туда-сюда
  const lv = {};
  function speed(k, w) {
    w = Math.min(6000, w); let n = lv[k];
    if (n === undefined || w >= (n + 1) * 500 + 25 || w < n * 500 - 25) n = Math.floor(w / 500);
    lv[k] = n; return 1 + n * .5;
  }
  function arrow(k, w) {
    const on = w !== null && w > 5, a = $('a-' + k);
    if (!a) return false;
    a.classList.toggle('on', on);
    if (on) a.style.setProperty('--d', (3 / speed(k, w)).toFixed(2) + 's');
    return on;
  }
  function renderFlow(d, v) {
    if (flowSig !== sigNow()) buildFlow();
    const lit = (k, on) => { const e = $('l-' + k); if (e) e.classList.toggle('on', on); };
    lit('s', arrow('s2i', v.pv));
    lit('g', arrow('g2i', v.gridOk === false ? 0 : v.gridW));
    lit('h', arrow('i2h', v.load));
    const c = arrow('i2b', v.chg), q = arrow('b2i', v.dis);
    lit('b', c || q);
    const j = d.j;
    txt('v-s', fw(v.pv)); txt('u-s', num(j.pv_v) !== null ? f(j.pv_v, 0, 'V') : '');
    txt('v-g', v.gridOk === false ? '0 W' : fw(v.gridW)); txt('u-g', f(j.grid_v, 0, 'V'));
    txt('v-h', fw(v.load)); txt('u-h', num(j.load_pct) !== null ? f(j.load_pct, 0, '%') : '');
    const B = batInfo(d);
    txt('x-bn', T('battery') + (B.bms ? ' · BMS' : '')); txt('x-tc', B.cap); txt('x-tm', B.time); txt('x-bt', B.temp);
    txt('v-b', B.soc !== null ? Math.round(B.soc) + ' %' : '—'); txt('u-b', fw(v.batW === null ? null : Math.abs(v.batW)));
    txt('x-b1', `${f(j.bat_v, 1, 'V')} · ${f(j.bat_a, 1, 'A')}`);
    txt('x-b2', v.batW === null ? '' : (v.batW > 5 ? T('charging') : v.batW < -5 ? T('discharging') : T('idle')));
    txt('v-i', f(j.temp_c, 0, '°C')); txt('u-i', T('g_inv'));
    txt('x-s', num(j.pv_a) !== null ? f(j.pv_a, 1, 'A') : '');
    txt('x-h', num(j.out_v) !== null ? f(j.out_v, 0, 'V') : '');
    const l = $('x-light');
    if (l) {
      l.textContent = v.gridOk === null ? '' : (v.gridOk ? T('light_on') : T('light_off'));
      l.setAttribute('fill', v.gridOk === false ? 'var(--bad)' : 'var(--ok)');
      $('r-g').setAttribute('stroke', v.gridOk === false ? 'var(--bad)' : 'var(--grid)');
    }
    txt('x-mode', [j.mode, j.out_prio].filter(Boolean).join(' · '));
    const k = daily(d);
    txt('k-pv', f(k.daily_pv_energy, 2)); txt('k-grid', f(k.daily_grid_energy, 2)); txt('k-load', f(k.daily_load_energy, 2));
    txt('k-chg', num(k.daily_charge_energy) === null ? '—' : `${f(k.daily_charge_energy, 2)} / ${f(k.daily_discharge_energy, 2)}`);
  }

  // ---------- журнал света ----------
  // LG[id] = { on, ts, ev: [{ on, t, f }] }: последнее известное состояние и переключения (новые в конце).
  // f — когда приложение в последний раз видело прежнее состояние; есть только у неточных записей.
  const LKEY = 'sf_grid', LGAP = 60000, LMAX = 200;
  let LG = {}, lgAll = false, lgSig = '';
  try { LG = JSON.parse(localStorage.getItem(LKEY) || '{}') || {}; } catch (e) { }
  function gridLog(dv, on, t) {
    if (on === null) return;
    const g = LG[dv.id] || (LG[dv.id] = { on, ts: t, ev: [] });
    if (g.on !== on) {
      g.ev.push(t - g.ts > LGAP ? { on, t, f: g.ts } : { on, t });
      if (g.ev.length > LMAX) g.ev.splice(0, g.ev.length - LMAX);
      g.on = on;
    }
    g.ts = t;
    try { localStorage.setItem(LKEY, JSON.stringify(LG)); } catch (e) { }
  }
  // <p>/grid_log — журнал, который ведёт сама плата: {on, ev:[[unix, 1|0, 1 = приблизительно]]}
  function boardLog(msg) {
    try {
      const o = JSON.parse(msg); if (!Array.isArray(o.ev)) return null;
      return { on: !!o.on, ev: o.ev.filter(e => e[0] > 1e9).map(e => ({ on: !!e[1], t: e[0] * 1000, a: !!e[2] })) };
    } catch (e) { return null; }
  }
  function demoLog() {
    const n = Date.now(), h = 3600000, on = vals(st(dev().id)).gridOk !== false;
    return { on, ts: n, ev: [{ on, t: n - 26 * h }, { on: !on, t: n - 21 * h }, { on, t: n - 9 * h, f: n - 12 * h }, { on: !on, t: n - 5 * h }, { on, t: n - 1.4 * h }] };
  }
  const p2 = n => String(n).padStart(2, '0');
  const hm = t => { const d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  function dayOf(t) {
    const d = new Date(t), n = new Date(), y = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1);
    return d.toDateString() === n.toDateString() ? T('today_w') : d.toDateString() === y.toDateString() ? T('yest_w') : p2(d.getDate()) + '.' + p2(d.getMonth() + 1);
  }
  function dur(ms) {
    const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
    return [d && d + ' ' + T('u_d'), h && h + ' ' + T('u_h'), !d && (m % 60 || !h) && m % 60 + ' ' + T('u_m')].filter(Boolean).join(' ');
  }
  function renderLog() {
    if (!shown('e')) return;
    const g = cfg.demo ? demoLog() : LG[dev().id], bl = cfg.demo ? null : st(dev().id).gl, ev = bl ? bl.ev : g ? g.ev : [], n = Date.now(), live = !!g && n - g.ts <= 90000;
    const sig = [live, !!bl, cfg.lang, dev().id, cfg.demo, lgAll, g && g.on, ev.length, ev.length && ev[ev.length - 1].t, Math.floor(n / 60000)].join('|');
    if (sig === lgSig) return; lgSig = sig;
    const last = ev[ev.length - 1];
    // «сейчас» показываем только по свежим данным
    $('lgnow').className = 'lgnow ' + (!live ? '' : g.on ? 'on' : 'off');
    $('lgnow').textContent = !live ? T('lg_wait') : T(g.on ? 'lg_non' : 'lg_noff') +
      (last && !last.f && !last.a && last.on === g.on ? ` ${T('lg_since').replace('{v}', hm(last.t))} · ${dur(n - last.t)}` : '');
    const rows = ev.map((e, i) => {
      const prev = ev[i - 1], when = e.f ? (dayOf(e.f) === dayOf(e.t) ? `${dayOf(e.t)}, ≈ ${hm(e.f)}–${hm(e.t)}` : `≈ ${dayOf(e.f)} ${hm(e.f)} – ${dayOf(e.t)} ${hm(e.t)}`) : `${e.a ? '≈ ' : ''}${dayOf(e.t)}, ${hm(e.t)}`;
      // сколько длилось прежнее состояние — только если обе границы точные
      const was = prev && !prev.f && !e.f && !prev.a && !e.a ? `${T(prev.on ? 'lg_non' : 'lg_noff')}: ${dur(e.t - prev.t)}` : '';
      return `<li class="${e.on ? 'on' : 'off'}"><b>${esc(T(e.on ? 'lg_on' : 'lg_off'))}</b><span>${esc(when)}</span>${was ? `<small>${esc(was)}</small>` : ''}</li>`;
    }).reverse();
    $('lglist').innerHTML = rows.length ? (lgAll ? rows : rows.slice(0, 6)).join('') : `<li class="none">${esc(T('lg_none'))}</li>`;
    $('lgnote').textContent = T(bl ? 'lg_note_p' : 'lg_note');
    $('lgmore').classList.toggle('hide', rows.length <= 6);
    $('lgmore').textContent = T(lgAll ? 'lg_less' : 'lg_all') + (lgAll ? '' : ` (${rows.length})`);
  }

  // ---------- данные ----------
  function bmsRows(d) {
    const s = d.s, B = batInfo(d, true), a = bmsAge(d), m = a === null ? null : Math.floor(a / 60), mv = x => num(x) === null ? '—' : (+x).toFixed(3), er = (d.t.bms_errors || '').trim();
    const mos = [['bms_charge_mos', 'bm_chg'], ['bms_discharge_mos', 'bm_dis']].filter(([k]) => d.b[k]).map(([k, t]) => `${T(t)} ${d.b[k] === 'ON' ? '✓' : '✕'}`);
    if (d.b.bms_balancing === 'ON') mos.push(T('bm_bal'));
    return [['level', f(s.bms_soc, 0, '%')], ['bm_eta', [B.cap, B.time].filter(Boolean).join(' ') || '—'], ['bm_left', f(s.bms_capacity, 1, 'Ah')], ['temp', B.temp || '—'],
      ['voltage', f(s.bms_voltage, 1, 'V')], ['current', f(s.bms_current, 1, 'A')], ['power', fw(num(s.bms_power))], ['bm_cells', `${mv(s.bms_min_cell)} / ${mv(s.bms_max_cell)} V`],
      ['bm_dl', num(s.bms_cell_delta) === null ? '—' : Math.round(s.bms_cell_delta * 1000) + ' mV'], ['bm_cyc', f(s.bms_cycles, 0)], ...(mos.length ? [['bm_mos', mos.join(' · ')]] : []), ...(er ? [['bm_err', er]] : []),
      ['bm_upd', bmsAgo(d) || '—']];
  }
  // напряжения ячеек плитками; самая высокая и самая низкая выделены
  function bmsCells(d) {
    const n = Math.min(16, num(d.s.bms_cells) || 0), c = Array.from({ length: n }, (_, i) => num(d.s['bms_cell_' + (i + 1)])), ok = c.filter(x => x > 0), hi = Math.max(...ok), lo = Math.min(...ok);
    return n ? `<div class="cells" role="list" aria-label="${esc(T('bm_cl'))}">${c.map((x, i) => `<div role="listitem" class="${hi > lo && x === hi ? 'hi' : hi > lo && x === lo ? 'lo' : ''}"><small>${i + 1}</small>${x === null ? '—' : x.toFixed(3)}</div>`).join('')}</div>` : '';
  }
  const bmsAgo = d => { const a = bmsAge(d); if (a === null) return ''; const m = Math.floor(a / 60); return m < 1 ? T('bm_now') : m < 120 ? T('bm_ago').replace('{v}', m) : m < 1440 ? T('bm_agoh').replace('{v}', Math.floor(m / 60)) : T('bm_old'); };
  const bmsMsg = d => { const b = d.t.bms_state || ''; return b && b !== 'ok' && L.en['bs_' + b] ? T('bs_' + b) : ''; };
  // карточка на «Схеме»: заряд, мощность, остаток, температура, ячейки
  let bfSig = '';
  // выбран инвертор: в той же карточке заряд, напряжение, ток и мощность с инвертора
  function renderInvFlow(d, v) {
    const j = d.j, soc = num(j.bat_pct), has = shown('c') && (soc !== null || num(j.bat_v) !== null);
    $('bmsflow').classList.toggle('hide', !has); if (!has) return;
    const html = `<div class="bmh"><h2>${esc(T('g_binv'))}</h2><span>${esc(v.batW === null ? '' : v.batW > 5 ? T('charging') : v.batW < -5 ? T('discharging') : T('idle'))}</span></div>
      <div class="bmm"><b>${f(soc, 0, '%')}</b><span>${esc([f(j.bat_v, 1, 'V'), f(j.bat_a, 1, 'A'), fw(v.batW)].join(' · '))}</span></div>
      <div class="bmb"><i style="width:${Math.max(0, Math.min(100, soc || 0))}%"></i></div>`;
    if (html !== bfSig) { bfSig = html; $('bmsflow').innerHTML = html; }
  }
  function renderBmsFlow(d, v) {
    if (batInv(d)) return renderInvFlow(d, v);
    const s = d.s, soc = num(s.bms_soc), has = shown('c') && (soc !== null || (!!d.sel.bms_interval && bmsOn(d)));
    $('bmsflow').classList.toggle('hide', !has); if (!has) return;
    const B = batInfo(d), old = soc !== null && !bmsOk(d), dl = num(s.bms_cell_delta), er = (d.t.bms_errors || '').trim(), c = Math.max(0, Math.min(100, soc || 0));
    const tl = [['bm_left', f(s.bms_capacity, 1, 'Ah')], ['temp', B.temp || [s.bms_t1, s.bms_t2].filter(x => num(x) !== null).map(x => Math.round(x)).join(' / ') + (num(s.bms_t1) !== null ? ' °C' : '—')], ['bm_dl', dl === null ? '—' : Math.round(dl * 1000) + ' mV']];
    const html = `<div class="bmh"><h2>${esc(bmsTitle(d))}</h2><span>${esc([soc === null ? '' : bmsAgo(d), bmsOn(d) ? bmsMsg(d) : ''].filter(Boolean).join(' · '))}</span></div>` + (soc === null ? `<p class="note" style="margin:0">${esc(bmsMsg(d) ? '' : T('bm_wait'))}</p>` :
      `<div class="${old ? 'bmold' : ''}"><div class="bmm"><b>${f(soc, 0, '%')}</b><span>${esc([f(s.bms_voltage, 1, 'V'), f(s.bms_current, 1, 'A'), fw(num(s.bms_power))].map(x => x.replace(' ', ' ')).join(' · '))}</span></div>
      <div class="bmb"><i style="width:${c}%"></i></div>${B.time ? `<p class="bmt">${esc([B.cap, B.time].filter(Boolean).join(' '))}</p>` : ''}
      <div class="tiles bm3">${tl.map(([k, v]) => `<div class="tile" style="--c:var(--bat)"><b>${esc(v)}</b><span>${esc(T(k))}</span></div>`).join('')}</div>${bmsCells(d)}</div>${er ? `<p class="bme">⚠️ ${esc(er)}</p>` : ''}`);
    if (html !== bfSig) { bfSig = html; $('bmsflow').innerHTML = html; }
  }
  function renderData(d, v) {
    const j = d.j, k = daily(d), yn = x => x === undefined ? '—' : (x === true || +x === 1 ? T('yes') : T('no'));
    const G = [
      ['g_grid', [['voltage', f(j.grid_v, 1, 'V')], ['freq', f(j.grid_hz, 1, 'Hz')], ['power', fw(v.gridW)], ['light', v.gridOk === null ? '—' : (v.gridOk ? T('light_on') : T('light_off'))], ['grid_chg', yn(j.grid_charging)], ...(glHas(d) ? [['gl', glOn(d) ? `${f(d.n.grid_power_limit, 0, 'W')}` : T('gs_off')]] : [])]],
      ['g_out', [['voltage', f(j.out_v, 1, 'V')], ['freq', f(j.out_hz, 1, 'Hz')], ['power', fw(v.load)], ['apparent', f(j.out_va, 0, 'VA')], ['load', f(j.load_pct, 0, '%')]]],
      ['g_bat', [['voltage', f(j.bat_v, 2, 'V')], ['level', f(j.bat_pct, 0, '%')], ['current', f(j.bat_a, 1, 'A')], ['power', fw(v.batW)], ['chg_a', f(j.bat_chg_a, 1, 'A')], ['dis_a', f(j.bat_dis_a, 1, 'A')]]],
      ...(num(d.s.bms_soc) !== null ? [['g_bms', bmsRows(d)]] : []),
      ...(brHas(d) ? [['br', brRows(d)]] : []),
      ['g_pv', [['voltage', f(j.pv_v, 1, 'V')], ['current', f(j.pv_a, 1, 'A')], ['power', fw(v.pv)], ['sol_chg', yn(j.solar_charging)]]],
      ['g_inv', [...(j.proto ? [['proto', j.proto]] : []), ['mode', j.mode || '—'], ['temp', f(j.temp_c, 0, '°C')], ['bus', f(j.bus_v, 0, 'V')], ['out_prio', j.out_prio || '—'], ['chg_prio', j.chg_prio || '—'], ['warn', yn(j.warnings)], ['fault', yn(j.faults)]]],
      ['g_day', [['k_pv', f(k.daily_pv_energy, 2, 'kWh')], ['k_grid', f(k.daily_grid_energy, 2, 'kWh')], ['k_load', f(k.daily_load_energy, 2, 'kWh')], ['k_chg', f(k.daily_charge_energy, 2, 'kWh')], ['k_dis', f(k.daily_discharge_energy, 2, 'kWh')]]]
    ];
    const hideG = { g_pv: 's', g_grid: 'g', g_bat: 'b', g_bms: 'c', g_day: 'd' }, hideR = { k_pv: 's', k_grid: 'g', k_chg: 'b', k_dis: 'b' };
    $('data').innerHTML = G.filter(([h]) => !hideG[h] || shown(hideG[h])).map(([h, r]) => [h, r.filter(([a]) => !hideR[a] || shown(hideR[a]))]).map(([h, r]) => `<div class="card"><h2>${esc(h === 'g_bms' ? bmsTitle(d) : T(h))}</h2><div class="rows">${r.map(([a, b]) => `<span>${esc(T(a))}</span><b>${esc(b)}</b>`).join('')}</div>${h === 'g_bms' ? bmsCells(d) : ''}</div>`).join('');
    txt('upd', d.ts ? `${T('updated')}: ${new Date(d.ts).toLocaleTimeString()}` : '');
  }

  // ---------- управление ----------
  let ctlSig = '';
  // карточка BMS: интервал опроса, выключатель, «прочитать сейчас». Допустимые интервалы проверяет и сама плата
  const BMS_INT = ['Open', '5min', '10min', '15min', '30min', '60min', '120min', '180min', '360min'], BMS_INT0 = ['2min', '3min', '5min', '10min', '15min', '30min'];
  // расписание до 6 часов и «только при открытии» знают прошивки с этих версий
  const bmsNew = d => cfg.demo || verCmp(d.t.firmware_version || '0', { c3: '1.30.0', c5: '1.16.0', s3: '1.16.0', c6: '1.17.0' }[fwBoard(d)] || '999') >= 0;
  const bmsLbl = x => { const m = parseInt(x, 10) || 0; return m ? `${T('bm_ev')} ${m < 60 ? `${m} ${T('u_m')}` : `${m / 60} ${T('u_h')}`}` : T('bm_op'); };
  // приложение открыли (или вернулись к нему): попросить плату прочитать BMS, если данным больше минуты
  let bmsOpenAt = Date.now();
  function bmsTick() {
    const dv = dev(), d = st(dv.id), now = Date.now(); if (cfg.demo || document.hidden || !isUp(dv) || d.on !== 'online' || !d.sel.bms_interval || !bmsOn(d)) return;
    const q = d.bmq && d.bmq.o === bmsOpenAt ? d.bmq : (d.bmq = { o: bmsOpenAt, at: now, n: 0, t: 0, ok: false }), a = bmsAge(d), bs = d.t.bms_state || '';
    if (q.ok || now - q.at < 2000) return;                         // сохранённые сообщения брокера приходят не сразу
    if ((a !== null && a <= 60) || bs === 'no_address' || q.n >= 2) { q.ok = true; return; }
    if (bs === 'searching' || bs === 'connected' || bs === 'scanning' || (q.n && now - q.t < 90000)) return;
    if (pub('button/bms_refresh/command', 'PRESS') !== false) { q.n++; q.t = now; }
  }
  const BMS_TYPES = ['Daly', 'JK', 'JBD'];
  let bmsSig = '';
  function renderBms(d) {
    const has = !!d.sel.bms_interval, on = bmsOn(d), bs = d.t.bms_state || '', busy = bs === 'searching' || bs === 'connected' || bs === 'scanning';
    txt('bmsh', bmsTitle(d));
    $('bmscard').classList.toggle('hide', !has); if (!has) return;
    const sig = [cfg.lang, dev().id, d.sel.bms_interval, d.sel.bms_type, on, bs, bmsNew(d)].join('|'); if (sig === bmsSig) return; bmsSig = sig;
    $('bmsc').innerHTML = `<label class="sw"><span>${esc(T('bm_poll'))}</span><input type="checkbox" role="switch" id="bmson"${on ? ' checked' : ''}></label>${d.sel.bms_type ? `
      <label class="amp" style="margin:12px 0 0"><span>${esc(T('bm_type'))}</span><select class="in" id="bmstype">${BMS_TYPES.map(x => `<option${x === d.sel.bms_type ? ' selected' : ''}>${x}</option>`).join('')}</select></label>` : ''}
      <label class="amp" style="margin:12px 0 8px"><span>${esc(T('bm_int'))}</span><select class="in" id="bmsint" style="flex:0 1 200px;width:200px;min-width:0">${(bmsNew(d) ? BMS_INT : BMS_INT0).map(x => `<option value="${x}"${x === d.sel.bms_interval ? ' selected' : ''}>${esc(bmsLbl(x))}</option>`).join('')}</select></label>${bmsNew(d) ? `<p class="note">${esc(T('bm_inth'))}</p>` : ''}
      <button type="button" class="btn sec" id="bmsget"${busy ? ' disabled' : ''}>${esc(T('bm_get'))}</button><p class="note" role="status" style="color:var(--ink)">${bs && L.en['bs_' + bs] ? esc(T('bs_' + bs)) : ''}</p>`;
  }
  // ---------- лимит счётчика ----------
  // Расчёт делает плата; приложение показывает состояние и меняет настройки. «Сохранено» пишем, только когда плата вернула новое значение.
  const GL = [['lim', 'grid_power_limit', 'W'], ['mar', 'grid_limit_margin', 'W'], ['del', 'grid_limit_delay', 's'], ['cei', 'grid_charge_ceiling', 'A']];
  const glHas = d => d.sw.grid_limit !== undefined, glOn = d => d.sw.grid_limit === 'ON';
  const glState = d => { const s = glOn(d) ? d.t.grid_limit_state || 'on' : 'off'; return s === 'off' && glOn(d) ? 'on' : s; };
  const glText = d => L.en['gs_' + glState(d)] ? T('gs_' + glState(d)) : glState(d);
  const glOver = d => glOn(d) && glState(d) === 'over' && d.on !== 'offline';
  let glSig = '', glDirty = false, glBusy = false;
  function renderGl(d) {
    const has = glHas(d), on = glOn(d); $('glcard').classList.toggle('hide', !has); if (!has) return;
    const off = d.on === 'offline' || glBusy, sig = [cfg.lang, dev().id, GL.map(([, t]) => d.n[t] !== undefined)].join('|');
    if (sig !== glSig) {
      glSig = sig; glDirty = false; d.glMsg = '';
      const inp = (k, a, b, s) => `<label for="gl-${k}">${esc(T('gl_' + k))}</label><input class="in" type="number" inputmode="numeric" id="gl-${k}" min="${a}" max="${b}" step="${s}">`;
      $('glc').innerHTML = `<label class="sw"><span>${esc(T('gl_on'))}</span><input type="checkbox" role="switch" id="gl-on"></label><p id="gl-st" role="status" style="margin:10px 0;font-weight:600"></p>
        <div class="rows"><span>${esc(T('gl_now'))}</span><b id="gl-now"></b><span>${esc(T('gl_cur'))}</span><b id="gl-cur"></b><span>${esc(T('gl_chg'))}</span><b id="gl-chg"></b></div>
        ${inp('lim', 500, 15000, 100)}${inp('mar', 100, 5000, 100)}${d.n.grid_limit_delay === undefined ? '' : inp('del', 30, 1800, 10)}
        <label for="gl-cei">${esc(T('gl_cei'))}</label><select class="in" id="gl-cei">${AMP_OPT.pi.u.map(n => `<option value="${n}">${n} A</option>`).join('')}</select>
        <button type="button" class="btn" id="gl-save" style="margin-top:12px;width:100%">${esc(T('gl_save'))}</button><p class="note" id="gl-msg" role="status" style="color:var(--ink)"></p>`;
    }
    const v = vals(d), st0 = glState(d), lim = num(d.n.grid_power_limit), gw = v.gridOk === false ? 0 : v.gridW, u = num(d.j.chg_ac_max_a), bad = on && (st0 === 'over' || st0 === 'refused');
    $('gl-on').checked = on; $('gl-on').disabled = off; $('gl-save').disabled = off;
    txt('gl-st', glText(d)); $('gl-st').style.color = bad ? 'var(--bad)' : on ? 'var(--ok)' : 'var(--mute)';
    txt('gl-now', `${gw === null ? '—' : Math.round(gw)} / ${lim === null ? '—' : lim} W`); $('gl-now').style.color = gw !== null && lim !== null && gw > lim ? 'var(--bad)' : '';
    txt('gl-cur', u === null ? d.sel.max_utility_charging_current || '—' : u + ' A'); txt('gl-chg', f(d.s.grid_limit_changes, 0)); txt('gl-msg', d.glMsg || '');
    if (!glDirty && !glBusy) for (const [k, t] of GL) { const e = $('gl-' + k), x = num(d.n[t]); if (e && document.activeElement !== e) e.value = k === 'cei' ? (x || u || '') : x === null ? '' : x; }
  }
  // отправить и дождаться, пока плата вернёт то же значение (до 10 с)
  async function glSend(list, ok) {
    const p = dev().id, d = st(p); glBusy = true; d.glMsg = T('gl_wait'); renderGl(d);
    let res = !list.some(([s, x]) => pub(s, x) === false);
    if (res) { res = false; for (let i = 0; i < 40 && !res; i++) { await new Promise(r => setTimeout(r, 250)); res = ok(d); } }
    glBusy = false; d.glMsg = T(res ? 'gl_ok' : 'gl_no'); if (res) glDirty = false;
    if (dev().id === p) { render(); renderAmps(); }
  }
  async function glToggle(on) {
    const d = st(dev().id), id = dev().id, c = num(d.n.grid_charge_ceiling);
    const yes = await ask(on ? T('gl_q1') : T('gl_q0').replace('{v}', c ? c + ' A' : '—'));
    if (yes && dev().id === id) await glSend([['switch/grid_limit/command', on ? 'ON' : 'OFF']], x => glOn(x) === on); else render();
  }
  async function glSave() {
    const id = dev().id, d = st(id), n = {};
    for (const [k] of GL) if ($('gl-' + k)) n[k] = k === 'cei' ? +$('gl-cei').value : Math.round(+$('gl-' + k).value / (k === 'del' ? 10 : 100)) * (k === 'del' ? 10 : 100);
    if (!(n.lim >= 500 && n.lim <= 15000 && n.mar >= 100 && n.mar <= 5000 && n.mar <= n.lim * .8) || (n.del !== undefined && !(n.del >= 30 && n.del <= 1800))) { d.glMsg = T('gl_bad'); renderGl(d); return; }
    const ch = GL.filter(([k, t]) => n[k] && n[k] !== num(d.n[t]));
    if (!ch.length) { glDirty = false; d.glMsg = T('gl_ok'); renderGl(d); return; }
    const q = T('gl_qs').replace('{v}', ch.map(([k, , u]) => `${T('gl_' + k).replace(/, [^,]+$/, '')} ${n[k]} ${u}`).join('; ')) + (ch.some(([k]) => k === 'cei') ? ' ' + T('gl_qa') : '');
    if (!await ask(q) || dev().id !== id) return;
    await glSend(ch.map(([k, t]) => [`number/${t}/command`, String(n[k])]), x => ch.every(([k, t]) => num(x.n[t]) === n[k]));
  }

  // ---------- умный автомат ----------
  // Плата присылает <p>/breaker (JSON) и принимает <p>/breaker/set «время;dp=значение», если на её странице это разрешено.
  // «Готово» пишем, только когда автомат вернул новое значение.
  const BR = [['ovp', 104, 10, 230, 265], ['lvp', 119, 10, 75, 220], ['ocp', 105, 10, 1, 100], ['opp', 106, 1, 100, 26500]];   // поле, DP, множитель, от, до
  const brHas = d => !!d.br, brFresh = d => brHas(d) && d.on !== 'offline' && Date.now() - d.br.at < 60000;
  const brLive = d => brFresh(d) && num(d.br.v) !== null;
  const brState = d => !brFresh(d) ? T('br_old') : d.br.st === 'ok' ? T('bk_ok') : d.br.st === 'off' ? T('bk_off') : /^(lost|lan_offline|lan_silent|bad_key|not_found|no_data|wrong|low_mem)$/.test(d.br.st) ? T('bk_lost') : T('bk_x');
  const brRows = d => { const b = brLive(d) ? d.br : {}, n = (k, x, u) => f(num(b[k]), x, u); return [['br_r', b.on >= 0 ? T('br_' + (b.on ? 1 : 0)) : '—'], ['power', n('w', 0, 'W')], ['voltage', n('v', 1, 'V')], ['current', n('a', 2, 'A')], ['freq', n('hz', 1, 'Hz')], ['br_pf', n('pf', 2)], ['temp', n('t', 0, '°C')], ['br_kwh', n('kwh', 1, 'kWh')]]; };
  let brSig = '', brLast = 0; const brDirty = new Set();
  function renderBr(d) {
    $('brcard').classList.toggle('hide', !brHas(d) && !(d.ap && d.ap.bk)); renderBrx(d);
    if (!brHas(d)) { if (brSig !== 'none') { brSig = 'none'; $('brc').innerHTML = '<p class="note" id="br-none" style="margin:0 0 8px"></p>'; } txt('br-none', W('none')); return; }
    const b = d.br, live = brLive(d), can = live && +b.en === 1 && b.src === 'wifi', sig = [cfg.lang, dev().id, can].join('|');
    if (sig !== brSig) {
      brSig = sig; brDirty.clear();
      $('brc').innerHTML = `<p id="br-st" role="status" style="margin:0 0 10px;font-weight:600"></p><div class="rows" id="br-rows"></div>${can ? `
        <button type="button" class="btn sec" id="br-go" style="margin-top:12px;width:100%"></button>
        <details class="usdet"><summary>${esc(T('br_lim'))}</summary>${BR.map(([k, , , x, y]) => `<label for="br-${k}">${esc(T('br_' + k))}</label><div class="cmd"><input class="in" type="number" inputmode="decimal" id="br-${k}" min="${x}" max="${y}"><button type="button" class="btn sec" data-br="${k}">${esc(T('br_set'))}</button></div>`).join('')}<p class="note">${esc(T('br_limh'))}</p></details>` : ''}
        <p class="note" id="br-msg" role="status" style="color:var(--ink)"></p><p class="note" id="br-h"></p>`;
    }
    const al = live && b.al && b.al !== 'off' ? `${T('br_al')}: ${L.en['ba_' + b.al] ? T('ba_' + b.al) : b.al}` : '';
    txt('br-st', al || brState(d)); $('br-st').style.color = al || (!live && b.st !== 'off') ? 'var(--bad)' : live ? 'var(--ok)' : 'var(--mute)';
    const html = brRows(d).map(([k, v]) => `<span>${esc(T(k))}</span><b>${esc(v)}</b>`).join(''); if ($('br-rows').dataset.h !== html) { $('br-rows').innerHTML = html; $('br-rows').dataset.h = html; }
    if (can) {
      txt('br-go', T(b.on ? 'br_go0' : 'br_go1')); $('br-go').disabled = !!d.brBusy || !(b.on >= 0); $('br-go').style.color = b.on ? 'var(--bad)' : '';
      document.querySelectorAll('[data-br]').forEach(e => { e.disabled = !!d.brBusy; });
      for (const [k, , m] of BR) { const e = $('br-' + k); if (!brDirty.has(k) && document.activeElement !== e) e.value = b[k] >= 0 ? b[k] / m : ''; }
    }
    txt('br-msg', d.brMsg || ''); txt('br-h', !live || can ? '' : b.src !== 'wifi' ? T('br_ble') : d.ap ? W('view') : T('br_en'));
  }
  async function brSend(dv, dp, v, key, ok) {
    const d = st(dv.id), id = brLast = Math.max(Date.now(), brLast + 1), end = m => { d.brBusy = false; d.brMsg = T(m); if (m === 'br_ok') brDirty.delete(key); if (dev().id === dv.id) render(); };
    if (d.brBusy) return;
    d.brBusy = true; d.brMsg = T('br_wait'); render();
    const till = async (ms, f) => { for (const t = Date.now(); Date.now() - t < ms;) { if (f()) return true; await new Promise(r => setTimeout(r, 200)); } return false; };
    if (cfg.demo) { setTimeout(() => { if (ok) d.ap.bk.set = d.ap.bk.set.split(';').map(x => x.startsWith(dp + '=') ? `${dp}=${v}` : x).join(';'); else d.br[key] = v; }, 700); }
    else {
      if (!isUp(dv)) return end('br_e_no');
      conn(dv).c.publish(`${dv.p}/breaker/set`, `${id};${dp}=${v}`, { qos: 0 });
      let code = '';
      await till(10000, () => { const [c, i] = String((d.br || {}).r || '').split(':'); if (i === String(id)) code = c; return !!code; });
      if (code !== 'sent') return end(!code ? 'br_e_no' : L.en['br_e_' + code] ? 'br_e_' + code : 'br_e_bad');
    }
    end(await till(20000, ok || (() => +(d.br || {})[key] === v)) ? 'br_ok' : 'br_e_conf');
  }
  async function brRelay() {
    const dv = dev(), d = st(dv.id), on = d.br.on ? 0 : 1;
    if (await ask(T('br_q' + on).replace('{n}', dv.n || dv.p)) && dev().id === dv.id) brSend(dv, 1, on, 'on');
  }
  async function brLimit(k) {
    const dv = dev(), d = st(dv.id), [, dp, m, x, y] = BR.find(q => q[0] === k), raw = String($('br-' + k).value).replace(',', '.'), v = Math.round(+raw * m);
    if (raw === '' || !(v >= x * m && v <= y * m)) { d.brMsg = T('br_bad').replace('{a}', x).replace('{b}', y); render(); return; }
    if (await ask(T('br_qs').replace('{k}', T('br_' + k)).replace('{v}', v / m)) && dev().id === dv.id) brSend(dv, dp, v, k);
  }

  // ---------- вся плата ----------
  // То же управление, что на странице платы. Поля инвертора — обычные топики ESPHome; остальное — <p>/app/… (sfctl.yaml):
  // app/get — «приложение открыто», app/set «время;ключ=значение» — команда, ответ — поле r в app/state.
  const WL = {"ru":{"ivr":"Диапазон входного напряжения","fn_a":"Звуковой сигнал","fn_b":"Байпас при перегрузке","fn_j":"Энергосбережение","fn_k":"Возврат ЖК на главный экран","fn_u":"Перезапуск после перегрузки","fn_v":"Перезапуск после перегрева","fn_x":"Подсветка ЖК","fn_y":"Сигнал при пропадании сети","fn_z":"Запись кодов ошибок","v_bulk":"Напряжение заряда (CV / bulk)","v_float":"Напряжение поддержки (float)","v_cut":"Напряжение отключения","v_bgrid":"Возврат на сеть (SBU)","v_bdis":"Возврат на АКБ (0 = полный заряд)","v_eq":"Напряжение выравнивания","bat_warn":"⚠️ Неправильные напряжения могут повредить АКБ. Сверьтесь с характеристиками АКБ/BMS. При связи с BMS частью значений управляет BMS.","set":"Задать","refresh":"Прочитать данные с инвертора","ro_note":"Для этого инвертора доступны только показания: управление есть для PI30 и PowMr. Для опытных — поле команды.","pr_sel":"Выбор протокола","pr_det":"Определить заново","pr_hint":"Авто: плата опрашивает инвертор по каждому поддерживаемому протоколу по очереди и запоминает, кто ответил. Используется только чтение. Полный круг поиска — до 20 секунд. Если инвертор молчит минуту, поиск начинается снова. Вручную выбирайте протокол, только если автоопределение не сработало.","pin_tx":"Пин TX (к T1IN MAX3232)","pin_rx":"Пин RX (от R1OUT MAX3232)","pins_save":"Сохранить и перезагрузить","pins_hint":"Новые пины применяются после перезагрузки. Если данных нет — поменяйте TX и RX местами.","mn_r":"Записывать историю","mn_rh":"Пока запись выключена, на графиках будет пропуск, а уже записанное останется. Суточные цифры на «Обзоре» считаются дальше.","mn_c":"Стереть записи","bk_on":"Считывать данные","bk_src":"Подключение через","bk_find":"Найти автомат","bk_finding":"Ищу, около 15 секунд…","bk_none":"Автомат не найден. Поднесите плату ближе и отключите от автомата телефон (nRF Connect или другое приложение).","bk_none2":"Приборы Tuya не найдены. Автомат должен быть добавлен в Smart Life и находиться в одной сети с платой.","bk_nd":"не выбрано","bs_l":"Откуда брать заряд АКБ","bs_b":"BMS по Bluetooth","bs_i":"Инвертор","bs_h":"BMS: заряд, температура и остаток времени — из BMS, ток и мощность — с инвертора, потому что они живые. Если данные BMS устарели, показывается заряд с инвертора.","bt_find":"Найти BMS рядом","bt_finding":"Ищу, около 15 секунд…","bt_none":"BMS не найдена. Поднесите плату ближе, закройте приложение BMS на телефоне и попробуйте ещё раз.","bt_man":"Ввести адрес вручную","bt_addr":"Адрес","bt_noaddr":"не выбран","bx_h1":"Настройки хранятся в самом автомате и действуют и без платы.","bx_na":"Автомат не прислал: ","bx_sent":"Команда отправлена","bx_trip":"Не выполнено: автомат отключил бы питание. Проверьте остаток и предоплату.","bx_hp":"Предоплата: автомат считает кВт·ч вниз и отключает питание, когда остаток кончится. Без остатка плата не даст её включить.","bx_ht":"Ступени и часы тарифа задаются на самом автомате.","bx_hl":"Датчик утечки в этой модели обычно не установлен.","bx_hd":"Чем чаще отправка, тем живее показания на странице.","bx_go":"Выполнить","BG":{"prot":"Реле и защита","scr":"Экран и звук","tar":"Счётчик и тариф","pre":"Предоплата","net":"Отправка данных"},"BN":{"9":"Таймер: переключить реле через, мин","101":"Цена за кВт·ч","102":"Стоимость","107":"Язык экрана","108":"Яркость (1–9)","109":"Яркость в ожидании (0–9)","110":"Переход в ожидание через, с","111":"Звук кнопок","112":"Режим реле","113":"Обнулить счётчик","116":"Повернуть экран","117":"Экран ожидания","118":"Листать экран","120":"Overrun control","121":"Порог утечки, мА","125":"Отправлять данные каждые, с","126":"Данные в реальном времени","136":"Вид тарифа","137":"Включить после защиты через, мин","138":"Реле при подаче питания","139":"Предоплата","140":"Остаток, кВт·ч","141":"Стереть остаток","142":"Пополнить, кВт·ч","143":"Предупредить при остатке, кВт·ч"},"BO":{"107":["китайский","английский"],"112":["управляемый","normally open"],"117":["обычный","показания"],"118":["Вперёд","Назад","Погасить"],"136":["единый","ступенчатый","по времени суток"],"138":["выключено","включено","как было"]},"BW":{"9":"0 — таймер выключен. По истечении времени автомат переключит реле: включённое питание отключится.","112":"Режим «normally open» производитель подробно не описывает: автомат может перестать выполнять команды реле и отключать питание при защите.","113":"Накопленные кВт·ч и стоимость обнулятся, вернуть их нельзя.","120":"Производитель не описывает эту функцию подробно. После изменения проверьте, как автомат ведёт себя.","137":"0 — в описании прибора не пояснено, обычно это «не включать само».","138":"Так автомат поставит реле, когда питание пропадёт и появится снова.","139":"С предоплатой автомат отключит питание, когда остаток кончится.","141":"Остаток предоплаты будет стёрт, вернуть его нельзя.","142":"Остаток увеличится на это количество."},"dbg":"Подробный лог","bc_qr":"Разрешить управление из Solar Flow?\n\nКаждый, у кого есть ваш токен MQTT, сможет выключить питание откуда угодно.\n\nЕсли от автомата питается роутер или эта плата, включить питание обратно удалённо не получится.","BK":{"off":"Считывание выключено","no_address":"Автомат не выбран. Нажмите «Найти автомат».","searching":"Ищу автомат…","connected":"Подключено, жду данных…","ok":"Подключено, данные обновляются каждые 2 секунды","lost":"Связь потеряна, подключаюсь снова…","not_found":"Автомат не найден, плата попробует ещё раз. Отключите от него телефон и поднесите плату ближе.","no_data":"Подключено, но автомат не присылает данные. Плата попробует ещё раз.","wrong":"Это не автомат Atorch. Выберите другое устройство.","scanning":"Ищу рядом…","no_key":"Введите локальный ключ.","lan_connect":"Подключаюсь по Wi-Fi…","lan_offline":"Автомат не отвечает в сети. Плата ищет его новый адрес.","bad_key":"Автомат отклонил подключение. Проверьте локальный ключ.","lan_silent":"Автомат отвечает, но не присылает данные. Проверьте локальный ключ.","ok2":"Подключено по Wi-Fi. Как часто присылать данные, решает автомат, обычно около раза в минуту.","na2":"Автомат не выбран. Нажмите «Найти автомат»."},"OPT":{"Utility (USB)":"Сеть (USB)","Solar (SUB)":"Солнце (SUB)","Battery (SBU)":"АКБ (SBU)","Utility first":"Сначала сеть","Solar first":"Сначала солнце","Solar + Utility":"Солнце + сеть","Solar only":"Только солнце","Appliance (APL)":"Бытовая (APL)","UPS":"ИБП (UPS)"},"clear":"Очистить","brp":"Управление из Solar Flow","brq":"Разрешить управление из Solar Flow?\n\nКаждый, у кого есть ваш токен MQTT, сможет выключить питание откуда угодно.\n\nЕсли от автомата питается роутер или эта плата, включить питание обратно удалённо не получится.","brcon":"Подключение автомата","brset":"Настройки автомата","bt":"Bluetooth","key0":"Локальный ключ не задан. Его вводят только на странице платы (вкладка «Автомат»): через интернет он не передаётся.","key1":"Локальный ключ сохранён на плате.","view":"Отсюда можно только смотреть. Чтобы управлять, включите «Управление из Solar Flow» ниже.","none":"Автомат не выбран. Откройте «Подключение автомата» ниже.","bmsel":"Поиск и выбор BMS","bmbad":"Введите адрес из 12 знаков: 0–9 и A–F.","inv":"Настройки инвертора","fn":"Функции","volt":"Напряжения АКБ","vq":"Установить «{k}»: {v} В?\n\n⚠️ Неправильные напряжения могут повредить АКБ. Сверьтесь с характеристиками АКБ/BMS. При связи с BMS частью значений управляет BMS.","vbad":"Введите число от {a} до {b}.","vbad0":"Введите число.","sent":"Отправлено. Новое значение появится, когда инвертор его подтвердит, обычно в течение минуты.","pr":"Протокол и подключение инвертора","prn":"Сейчас","prw":"Как работает «Auto»","pinq":"Сохранить пины TX {a}, RX {b} и перезагрузить плату? Если пины неверные, плата потеряет связь с инвертором, но останется на связи с приложением.","pinbad":"TX и RX должны быть разными.","pinok":"Готово: TX {a}, RX {b}","pinno":"Плата не подтвердила пины: сейчас TX {a}, RX {b}. Проверьте связь и повторите.","brd":"Плата","hq":"Стереть все записи графиков за дни и месяцы? Вернуть их нельзя.","rb":"Перезагрузить плату","rbq":"Перезагрузить плату? Меньше минуты она будет не на связи.","logv":"Показать лог","logw":"Жду строки от платы…","copy":"Скопировать","copied":"Скопировано","wait":"Отправляю…","ok":"Готово","no":"Плата не ответила. Проверьте, на связи ли она.","time":"Команда отклонена: часы телефона и платы расходятся больше чем на минуту или плата ещё не получила время.","bad":"Плата отклонила это значение.","old":"Чтобы управлять отсюда автоматом, поиском BMS, логом и настройками платы, обновите прошивку платы до версии {v}.","only":"Только на странице платы: Wi-Fi, подключение к MQTT, локальный ключ автомата и сброс к заводским настройкам.","dbgh":"Подробный лог показывает обмен с инвертором. Выбор хранится на плате."},"uk":{"ivr":"Діапазон вхідної напруги","fn_a":"Звуковий сигнал","fn_b":"Байпас при перевантаженні","fn_j":"Енергозбереження","fn_k":"Повернення РК на головний екран","fn_u":"Перезапуск після перевантаження","fn_v":"Перезапуск після перегріву","fn_x":"Підсвітка РК","fn_y":"Сигнал при втраті мережі","fn_z":"Запис кодів помилок","v_bulk":"Напруга заряду (CV / bulk)","v_float":"Напруга підтримки (float)","v_cut":"Напруга відключення","v_bgrid":"Повернення на мережу (SBU)","v_bdis":"Повернення на АКБ (0 = повний заряд)","v_eq":"Напруга вирівнювання","bat_warn":"⚠️ Неправильні напруги можуть пошкодити АКБ. Звіртеся з характеристиками АКБ/BMS. При звʼязку з BMS частиною значень керує BMS.","set":"Задати","refresh":"Прочитати дані з інвертора","ro_note":"Для цього інвертора доступні лише показання: керування є для PI30 і PowMr. Для досвідчених — поле команди.","pr_sel":"Вибір протоколу","pr_det":"Визначити знову","pr_hint":"Авто: плата опитує інвертор за кожним підтримуваним протоколом по черзі й запам'ятовує, хто відповів. Використовується лише читання. Повне коло пошуку — до 20 секунд. Якщо інвертор мовчить хвилину, пошук починається знову. Вручну вибирайте протокол, лише якщо автовизначення не спрацювало.","pin_tx":"Пін TX (до T1IN MAX3232)","pin_rx":"Пін RX (від R1OUT MAX3232)","pins_save":"Зберегти й перезавантажити","pins_hint":"Нові піни застосовуються після перезавантаження. Якщо даних немає — поміняйте TX і RX місцями.","mn_r":"Записувати історію","mn_rh":"Поки запис вимкнено, на графіках буде пропуск, а вже записане залишиться. Добові цифри на «Огляді» рахуються далі.","mn_c":"Стерти записи","bk_on":"Зчитувати дані","bk_src":"Підключення через","bk_find":"Знайти автомат","bk_finding":"Шукаю, близько 15 секунд…","bk_none":"Автомат не знайдено. Піднесіть плату ближче й відключіть від автомата телефон (nRF Connect чи інший застосунок).","bk_none2":"Пристроїв Tuya не знайдено. Автомат має бути доданий у Smart Life і бути в одній мережі з платою.","bk_nd":"не вибрано","bs_l":"Звідки брати заряд АКБ","bs_b":"BMS по Bluetooth","bs_i":"Інвертор","bs_h":"BMS: заряд, температура і залишок часу — з BMS, струм і потужність — з інвертора, бо вони живі. Якщо дані BMS застаріли, показується заряд з інвертора.","bt_find":"Знайти BMS поруч","bt_finding":"Шукаю, близько 15 секунд…","bt_none":"BMS не знайдено. Піднесіть плату ближче, закрийте застосунок BMS на телефоні й спробуйте ще раз.","bt_man":"Ввести адресу вручну","bt_addr":"Адреса","bt_noaddr":"не вибрано","bx_h1":"Налаштування зберігаються в самому автоматі й діють і без плати.","bx_na":"Автомат не надіслав: ","bx_sent":"Команду надіслано","bx_trip":"Не виконано: автомат вимкнув би живлення. Перевірте залишок і передоплату.","bx_hp":"Передоплата: автомат рахує кВт·год униз і вимикає живлення, коли залишок закінчиться. Без залишку плата не дасть її увімкнути.","bx_ht":"Ступені та години тарифу задають на самому автоматі.","bx_hl":"Датчика витоку в цій моделі зазвичай немає.","bx_hd":"Що частіше надсилання, то живіші показники на сторінці.","bx_go":"Виконати","BG":{"prot":"Реле та захист","scr":"Екран і звук","tar":"Лічильник і тариф","pre":"Передоплата","net":"Надсилання даних"},"BN":{"9":"Таймер: перемкнути реле через, хв","101":"Ціна за кВт·год","102":"Вартість","107":"Мова екрана","108":"Яскравість (1–9)","109":"Яскравість в очікуванні (0–9)","110":"Перехід в очікування через, с","111":"Звук кнопок","112":"Режим реле","113":"Обнулити лічильник","116":"Повернути екран","117":"Екран очікування","118":"Гортати екран","120":"Overrun control","121":"Поріг витоку, мА","125":"Надсилати дані кожні, с","126":"Дані в реальному часі","136":"Вид тарифу","137":"Увімкнути після захисту через, хв","138":"Реле при подачі живлення","139":"Передоплата","140":"Залишок, кВт·год","141":"Стерти залишок","142":"Поповнити, кВт·год","143":"Попередити при залишку, кВт·год"},"BO":{"107":["китайська","англійська"],"112":["керований","normally open"],"117":["звичайний","показники"],"118":["Уперед","Назад","Погасити"],"136":["єдиний","ступеневий","за часом доби"],"138":["вимкнено","увімкнено","як було"]},"BW":{"9":"0 — таймер вимкнено. Коли час мине, автомат перемкне реле: увімкнене живлення вимкнеться.","112":"Режим «normally open» виробник докладно не описує: автомат може перестати виконувати команди реле й вимикати живлення при захисті.","113":"Накопичені кВт·год і вартість обнуляться, повернути їх не можна.","120":"Виробник не описує цю функцію докладно. Після зміни перевірте, як поводиться автомат.","137":"0 — в описі приладу не пояснено, зазвичай це «не вмикати само».","138":"Так автомат поставить реле, коли живлення зникне і з’явиться знову.","139":"З передоплатою автомат вимкне живлення, коли залишок закінчиться.","141":"Залишок передоплати буде стерто, повернути його не можна.","142":"Залишок збільшиться на цю кількість."},"dbg":"Детальний лог","bc_qr":"Дозволити керування із Solar Flow?\n\nКожен, у кого є ваш токен MQTT, зможе вимкнути живлення звідусіль.\n\nЯкщо від автомата живиться роутер або ця плата, увімкнути живлення назад віддалено не вийде.","BK":{"off":"Зчитування вимкнено","no_address":"Автомат не вибрано. Натисніть «Знайти автомат».","searching":"Шукаю автомат…","connected":"Підключено, чекаю даних…","ok":"Підключено, дані оновлюються кожні 2 секунди","lost":"Зв’язок втрачено, підключаюся знову…","not_found":"Автомат не знайдено, плата спробує ще раз. Відключіть від нього телефон і піднесіть плату ближче.","no_data":"Підключено, але автомат не надсилає даних. Плата спробує ще раз.","wrong":"Це не автомат Atorch. Виберіть інший пристрій.","scanning":"Шукаю поруч…","no_key":"Введіть локальний ключ.","lan_connect":"Підключаюся через Wi-Fi…","lan_offline":"Автомат не відповідає в мережі. Плата шукає його нову адресу.","bad_key":"Автомат відхилив підключення. Перевірте локальний ключ.","lan_silent":"Автомат відповідає, але не надсилає даних. Перевірте локальний ключ.","ok2":"Підключено через Wi-Fi. Як часто надсилати дані, вирішує автомат, зазвичай близько разу на хвилину.","na2":"Автомат не вибрано. Натисніть «Знайти автомат»."},"OPT":{"Utility (USB)":"Мережа (USB)","Solar (SUB)":"Сонце (SUB)","Battery (SBU)":"АКБ (SBU)","Utility first":"Спершу мережа","Solar first":"Спершу сонце","Solar + Utility":"Сонце + мережа","Solar only":"Лише сонце","Appliance (APL)":"Побутова (APL)","UPS":"ДБЖ (UPS)"},"clear":"Очистити","brp":"Керування із Solar Flow","brq":"Дозволити керування із Solar Flow?\n\nКожен, у кого є ваш токен MQTT, зможе вимкнути живлення звідусіль.\n\nЯкщо від автомата живиться роутер або ця плата, увімкнути живлення назад віддалено не вийде.","brcon":"Підключення автомата","brset":"Налаштування автомата","bt":"Bluetooth","key0":"Локальний ключ не задано. Його вводять лише на сторінці плати (вкладка «Автомат»): через інтернет він не передається.","key1":"Локальний ключ збережено на платі.","view":"Звідси можна лише дивитися. Щоб керувати, увімкніть «Керування із Solar Flow» нижче.","none":"Автомат не вибрано. Відкрийте «Підключення автомата» нижче.","bmsel":"Пошук і вибір BMS","bmbad":"Введіть адресу з 12 знаків: 0–9 та A–F.","inv":"Налаштування інвертора","fn":"Функції","volt":"Напруги АКБ","vq":"Встановити «{k}»: {v} В?\n\n⚠️ Неправильні напруги можуть пошкодити АКБ. Звіртеся з характеристиками АКБ/BMS. При звʼязку з BMS частиною значень керує BMS.","vbad":"Введіть число від {a} до {b}.","vbad0":"Введіть число.","sent":"Надіслано. Нове значення з’явиться, коли інвертор його підтвердить, зазвичай протягом хвилини.","pr":"Протокол і підключення інвертора","prn":"Зараз","prw":"Як працює «Auto»","pinq":"Зберегти піни TX {a}, RX {b} і перезавантажити плату? Якщо піни неправильні, плата втратить зв’язок з інвертором, але залишиться на зв’язку із застосунком.","pinbad":"TX і RX мають бути різними.","pinok":"Готово: TX {a}, RX {b}","pinno":"Плата не підтвердила піни: зараз TX {a}, RX {b}. Перевірте зв’язок і повторіть.","brd":"Плата","hq":"Стерти всі записи графіків за дні та місяці? Повернути їх не можна.","rb":"Перезавантажити плату","rbq":"Перезавантажити плату? Менше хвилини вона буде не на зв’язку.","logv":"Показати лог","logw":"Чекаю на рядки від плати…","copy":"Скопіювати","copied":"Скопійовано","wait":"Надсилаю…","ok":"Готово","no":"Плата не відповіла. Перевірте, чи вона на зв’язку.","time":"Команду відхилено: годинники телефону й плати розходяться більш ніж на хвилину або плата ще не отримала час.","bad":"Плата відхилила це значення.","old":"Щоб керувати звідси автоматом, пошуком BMS, логом і налаштуваннями плати, оновіть прошивку плати до версії {v}.","only":"Лише на сторінці плати: Wi-Fi, підключення до MQTT, локальний ключ автомата та скидання до заводських налаштувань.","dbgh":"Детальний лог показує обмін з інвертором. Вибір зберігається на платі."},"en":{"ivr":"Input voltage range","fn_a":"Buzzer","fn_b":"Overload bypass","fn_j":"Power saving","fn_k":"LCD returns to main screen","fn_u":"Restart after overload","fn_v":"Restart after over-temperature","fn_x":"LCD backlight","fn_y":"Beep on primary source loss","fn_z":"Fault code record","v_bulk":"Bulk (CV) charging voltage","v_float":"Float charging voltage","v_cut":"Low cut-off voltage","v_bgrid":"Back to grid voltage (SBU)","v_bdis":"Back to battery voltage (0 = full)","v_eq":"Equalization voltage","bat_warn":"⚠️ Wrong battery voltages can damage the battery. Check your battery/BMS specs. With BMS communication some values are controlled by the BMS.","set":"Set","refresh":"Read data from inverter","ro_note":"This inverter is read-only on this page: control is available for PI30 and PowMr. Advanced: the command field.","pr_sel":"Protocol selection","pr_det":"Detect again","pr_hint":"Auto: the board asks the inverter over each supported protocol in turn and remembers which one answered. Only reading is used. A full search takes up to 20 seconds. If the inverter stays silent for a minute, the search starts again. Pick a protocol manually only if detection fails.","pin_tx":"TX pin (to MAX3232 T1IN)","pin_rx":"RX pin (from MAX3232 R1OUT)","pins_save":"Save and restart","pins_hint":"The new pins are applied after a restart. If there is no data, try swapping TX and RX.","mn_r":"Record history","mn_rh":"While recording is off, the charts have a gap; what is already recorded stays. The daily figures on the Overview keep counting.","mn_c":"Erase records","bk_on":"Read the breaker","bk_src":"Connect over","bk_find":"Find the breaker","bk_finding":"Searching, about 15 seconds…","bk_none":"No breaker found. Move the board closer and disconnect the phone from the breaker (nRF Connect or another app).","bk_none2":"No Tuya devices found. The breaker must be added to Smart Life and be on the same network as this board.","bk_nd":"not chosen","bs_l":"Where to take the charge level from","bs_b":"BMS over Bluetooth","bs_i":"Inverter","bs_h":"BMS: charge level, temperature and time left from the BMS; current and power from the inverter, because they are live. If the BMS data is out of date, the inverter level is shown.","bt_find":"Find a BMS nearby","bt_finding":"Searching, about 15 seconds…","bt_none":"No BMS found. Move the board closer, close the BMS app on the phone and try again.","bt_man":"Enter the address by hand","bt_addr":"Address","bt_noaddr":"not chosen","bx_h1":"The settings are stored in the breaker and work without this board too.","bx_na":"Not reported by the breaker: ","bx_sent":"Command sent","bx_trip":"Not done: the breaker would turn the power off. Check the balance and prepaid energy.","bx_hp":"Prepaid energy: the breaker counts kWh down and turns the power off when the balance runs out. The board will not turn it on with an empty balance.","bx_ht":"Price steps and hours are set on the breaker itself.","bx_hl":"This model usually has no leakage sensor.","bx_hd":"The more often data is sent, the more live the readings on this page.","bx_go":"Run","BG":{"prot":"Relay and protection","scr":"Screen and sound","tar":"Meter and price","pre":"Prepaid energy","net":"Data sending"},"BN":{"9":"Timer: switch the relay in, min","101":"Price per kWh","102":"Cost","107":"Screen language","108":"Brightness (1–9)","109":"Standby brightness (0–9)","110":"Standby after, s","111":"Button sound","112":"Relay mode","113":"Reset the meter","116":"Rotate the screen","117":"Standby screen","118":"Turn screen pages","120":"Overrun control","121":"Leakage limit, mA","125":"Send data every, s","126":"Real-time data","136":"Price plan","137":"Turn on after protection in, min","138":"Relay when power returns","139":"Prepaid energy","140":"Balance, kWh","141":"Clear the balance","142":"Top up, kWh","143":"Warn when the balance is, kWh"},"BO":{"107":["Chinese","English"],"112":["controlled","normally open"],"117":["standard","readings"],"118":["Next","Back","Screen off"],"136":["single","stepped","time of day"],"138":["off","on","as before"]},"BW":{"9":"0 means the timer is off. When the time is up, the breaker switches the relay: power that is on goes off.","112":"The manufacturer does not describe “normally open” in detail: the breaker may stop obeying relay commands and cutting the power for protection.","113":"The stored kWh and cost are set to zero and cannot be restored.","120":"The manufacturer does not describe this function in detail. Check how the breaker behaves after the change.","137":"The breaker’s description does not explain 0; usually it means “do not turn on by itself”.","138":"The breaker sets the relay this way when power is lost and comes back.","139":"With prepaid energy the breaker turns the power off when the balance runs out.","141":"The prepaid balance is erased and cannot be restored.","142":"The balance grows by this amount."},"dbg":"Debug log","bc_qr":"Allow control from Solar Flow?\n\nAnyone who has your MQTT token will be able to turn the power off from anywhere.\n\nIf the breaker feeds the router or this board, you will not be able to turn the power back on remotely.","BK":{"off":"Reading is turned off","no_address":"No breaker chosen. Tap “Find the breaker”.","searching":"Looking for the breaker…","connected":"Connected, waiting for data…","ok":"Connected, data updates every 2 seconds","lost":"Connection lost, reconnecting…","not_found":"Breaker not found, the board will try again. Disconnect the phone from the breaker and move the board closer.","no_data":"Connected, but the breaker sends no data. The board will try again.","wrong":"This device is not an Atorch breaker. Choose another one.","scanning":"Searching nearby…","no_key":"Enter the local key.","lan_connect":"Connecting over Wi-Fi…","lan_offline":"The breaker does not answer on the network. The board is looking for its new address.","bad_key":"The breaker rejected the connection. Check the local key.","lan_silent":"The breaker answers, but sends no data. Check the local key.","ok2":"Connected over Wi-Fi. The breaker decides how often to send data, usually about once a minute.","na2":"No breaker chosen. Tap “Find the breaker”."},"OPT":{},"clear":"Clear","brp":"Control from Solar Flow","brq":"Allow control from Solar Flow?\n\nAnyone who has your MQTT token will be able to turn the power off from anywhere.\n\nIf the breaker feeds the router or this board, you will not be able to turn the power back on remotely.","brcon":"Breaker connection","brset":"Breaker settings","bt":"Bluetooth","key0":"The local key is not set. It is entered only on the board page (Breaker tab) and is never sent over the internet.","key1":"The local key is saved on the board.","view":"View only. To control it, turn on “Control from Solar Flow” below.","none":"No breaker chosen. Open “Breaker connection” below.","bmsel":"Find and choose a BMS","bmbad":"Enter an address of 12 characters: 0–9 and A–F.","inv":"Inverter settings","fn":"Functions","volt":"Battery voltages","vq":"Set “{k}” to {v} V?\n\n⚠️ Wrong battery voltages can damage the battery. Check your battery/BMS specs. With BMS communication some values are controlled by the BMS.","vbad":"Enter a number from {a} to {b}.","vbad0":"Enter a number.","sent":"Sent. The new value appears once the inverter confirms it, usually within a minute.","pr":"Inverter protocol and wiring","prn":"Now","prw":"How “Auto” works","pinq":"Save pins TX {a}, RX {b} and restart the board? With wrong pins the board loses the inverter but stays connected to the app.","pinbad":"TX and RX must be different.","pinok":"Done: TX {a}, RX {b}","pinno":"The board did not confirm the pins: now TX {a}, RX {b}. Check the connection and try again.","brd":"Board","hq":"Erase all daily and monthly chart records? This cannot be undone.","rb":"Restart the board","rbq":"Restart the board? It will be offline for less than a minute.","logv":"Show the log","logw":"Waiting for lines from the board…","copy":"Copy","copied":"Copied","wait":"Sending…","ok":"Done","no":"The board did not answer. Check that it is online.","time":"Rejected: the phone and board clocks differ by more than a minute, or the board has no time yet.","bad":"The board rejected this value.","old":"To control the breaker, BMS search, log and board settings from here, update the board firmware to version {v}.","only":"Only on the board page: Wi-Fi, the MQTT connection, the breaker’s local key and factory reset.","dbgh":"The debug log shows the exchange with the inverter. The setting is kept on the board."}};
  const W = k => { const v = (WL[cfg.lang] || WL.en)[k]; return v === undefined ? WL.en[k] : v; };
  const APV = { c3: '1.31.0', c5: '1.17.0', s3: '1.17.0', c6: '1.18.0', 8266: '1.17.0' };
  const apOn = d => !!d.ap;
  const slug = n => n.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  const X = { open: {}, dirty: {}, html: {}, id: 0, log: false };
  const xo = d => X.dirty[dev().id] || (X.dirty[dev().id] = {});
  // перерисовать блок, только если он изменился и в нём не печатают
  function put(id, html) {
    const el = $(id); if (X.html[id] === html) return;
    const a = document.activeElement; if (a && el.contains(a) && /^(INPUT|SELECT)$/.test(a.tagName) && a.type !== 'checkbox') return;
    const k = a && el.contains(a) && a.dataset.x; el.innerHTML = X.html[id] = html;
    if (k) { const f = el.querySelector(`[data-x="${CSS.escape(k)}"]`); if (f) f.focus({ preventScroll: true }); }
  }
  const xDet = (k, title, body) => `<details class="usdet" data-xd="${k}"${X.open[k] ? ' open' : ''}><summary>${esc(title)}</summary>${body}</details>`;
  const xSw = (k, label, on, dis) => `<label class="sw"><span>${esc(label)}</span><input type="checkbox" role="switch" data-x="${k}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}></label>`;
  const xSel = (k, label, opts, cur, dis) => `<label class="amp xs"><span>${esc(label)}</span><select class="in" data-x="${k}"${dis ? ' disabled' : ''}>${opts.some(o => o[0] === cur) ? '' : '<option value="" selected disabled>—</option>'}${opts.map(([v, t]) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const xBtn = (k, label, dis, cls) => `<button type="button" class="btn sec ${cls || ''}" data-x="${k}"${dis ? ' disabled' : ''}>${esc(label)}</button>`;
  const xNum = (d, k, label, v, a, b) => { const q = xo(d)[k]; return `<label for="x-${k}">${esc(label)}</label><div class="cmd"><input class="in" type="number" step="any" inputmode="decimal" id="x-${k}" data-xn="${k}"${a === undefined ? '' : ` min="${a}" max="${b}"`} value="${esc(q !== undefined ? q : v === null || v === undefined ? '' : v)}"><button type="button" class="btn sec" data-x="${k}">${esc(W('set'))}</button></div>`; };
  const xMsg = (d, sec) => `<p class="note" role="status" style="color:var(--ink)">${d.cm && d.cm.s === sec ? esc(d.cm.t) : ''}</p>`;
  const say = (d, s, t) => { d.cm = { s, t }; render(); };
  const opt = o => (W('OPT') || {})[o] || o;

  // команда плате с подтверждением
  async function appSet(sec, key, val) {
    const dv = dev(), d = st(dv.id); if (cfg.demo) { appDemo(d, key, val); return say(d, sec, W('ok')); }
    if (!isUp(dv)) return say(d, sec, T('mq_off'));
    const id = String(brLast = Math.max(Date.now(), brLast + 1)); say(d, sec, W('wait'));
    conn(dv).c.publish(`${dv.p}/app/set`, `${id};${key}=${val}`, { qos: 0 });
    let r = ''; for (const t = Date.now(); Date.now() - t < 10000 && !r;) { await new Promise(z => setTimeout(z, 200)); const [c, i] = String((d.ap || {}).r || '').split(':'); if (i === id) r = c; }
    say(d, sec, W(r === 'ok' || r === 'time' || r === 'bad' ? r : 'no')); setTimeout(xReset, 1500); return r === 'ok';
  }
  // обычное поле ESPHome
  function xPub(sec, topic, val) { const d = st(dev().id); say(d, sec, pub(topic, String(val)) === false ? T('mq_off') : W('sent')); setTimeout(xReset, 12000); }
  // плата могла отказать: вернуть переключатели к тому, что она сообщает
  const xReset = () => { X.html = {}; if (view === 'ctl') render(); };

  // пока открыта вкладка «Управление», напоминать плате о себе
  function appTick() {
    const dv = dev(), d = st(dv.id), now = Date.now();
    if (view !== 'ctl' || document.hidden || cfg.demo || !isUp(dv) || d.on === 'offline') return;
    const pr = d.t.protocol || '', need = !d.metaEnd || d.metaPr !== pr, f = (need && now - (d.metaAt || 0) > 15000 ? 'm' : '') + (X.log ? 'l' : '');
    if (now - (d.getAt || 0) < 20000 && d.getL === X.log && !f.includes('m')) return;
    if (f.includes('m')) { d.metaAt = now; d.metaPr = pr; d.metaEnd = false; }
    d.getAt = now; d.getL = X.log; pub('app/get', '1' + f);
  }
  function appMsg(d, k, msg) {
    if (k === 'state') { try { d.ap = JSON.parse(msg); } catch (e) { } }
    else if (k === 'found') { try { d.af = JSON.parse(msg); } catch (e) { } }
    else if (k === 'meta') {
      const a = msg.split('|'); d.meta = d.meta || {};
      if (a[0] === 'end') d.metaEnd = true;
      else if (a[0] === 'select') d.meta['select/' + slug(a[1])] = a.slice(2);
      else if (a[0] === 'number') d.meta['number/' + slug(a[1])] = a.slice(2).map(Number);
    } else if (k === 'log') {
      // eslint-disable-next-line no-control-regex
      d.log = (d.log || '').concat(msg.replace(/\x1b\[[0-9;]*m/g, '')).slice(-40000);
      const el = $('x-log'); if (el && d === st(dev().id)) { const end = el.scrollTop + el.clientHeight >= el.scrollHeight - 30; el.textContent = d.log; if (end) el.scrollTop = el.scrollHeight; }
    }
  }

  // --- автомат: чтение, разрешение, подключение, настройки прибора ---
  const BX = [['prot', 137, 'n', 1, 0, 99], ['prot', 9, 'n', 60, 0, 6000], ['prot', 138, 's'], ['prot', 112, 's'], ['prot', 120, 't'], ['prot', 121, 'n', 1, 10, 100], ['scr', 107, 's'], ['scr', 108, 'n', 1, 1, 9], ['scr', 109, 'n', 1, 0, 9], ['scr', 110, 'n', 1, 3, 99], ['scr', 117, 's'], ['scr', 116, 't'], ['scr', 111, 't'], ['scr', 118, 'b'], ['tar', 102, 'r', 1000], ['tar', 101, 'n', 100, 0, 999.99], ['tar', 136, 's'], ['tar', 113, 'p'], ['pre', 140, 'r', 100], ['pre', 139, 't'], ['pre', 142, 'n', 100, 0.01, 5000], ['pre', 143, 'n', 1, 10, 500], ['pre', 141, 'p'], ['net', 126, 't'], ['net', 125, 'n', 1, 1, 90]];
  const BX_ONCE = [113, 118, 141, 142], BX_HINT = { prot: 'bx_hl', tar: 'bx_ht', pre: 'bx_hp', net: 'bx_hd' };
  const bxVals = d => { const o = {}; String((d.ap && d.ap.bk && d.ap.bk.set) || '').split(';').forEach(x => { const [k, v] = x.split('='); if (k && v !== undefined) o[k] = +v; }); return o; };
  const xFound = (list, cur, attr, name, sub, none) => !list ? '' : !list.length ? `<p class="note">${esc(none)}</p>` : list.map(x => `<button type="button" class="xf${x.m === cur ? ' cur' : ''}" data-x="${attr(x)}"><b>${esc(name(x))}</b><small>${esc(sub(x))}</small></button>`).join('');
  function renderBrx(d) {
    const b = d.ap && d.ap.bk; $('brx').classList.toggle('hide', !b); if (!b) return;
    const lan = b.lan || {}, scan = b.st === 'scanning', nm = lan.id && b.wifi ? lan.ip : b.addr || '', K = W('BK');
    let list = d.af && d.af.bk; if (list && list.length && !list[0].ip === !!b.wifi) list = null;
    list = list && [...list].sort((x, y) => b.wifi ? (x.n === 'Tuya') - (y.n === 'Tuya') : y.r - x.r);
    const stx = b.wifi && b.st === 'ok' ? K.ok2 : b.wifi && b.st === 'no_address' ? K.na2 : b.st === 'no_key' ? '' : K[b.st] || '';
    let h = xSw('bkpoll', W('bk_on'), b.poll) + xSw('bkrem', W('brp'), b.ctl && b.rem);
    h += xDet('brcon', W('brcon'), (fwBoard(d) === '8266' ? '' : xSel('bksrc', W('bk_src'), [['ble', W('bt')], ['wifi', 'Wi-Fi']], b.wifi ? 'wifi' : 'ble')) +
      `<p class="note" role="status" style="color:var(--ink)">${esc([nm || W('bk_nd'), stx].filter(Boolean).join(' · '))}</p>` + xBtn('bkfind', scan ? W('bk_finding') : W('bk_find'), scan) +
      (scan ? '' : xFound(list, b.wifi ? lan.id : b.addr, x => esc('bkdev:' + (b.wifi ? `${x.m}|${x.ip}|${+x.v}` : x.m)), x => x.n || x.m, x => b.wifi ? `${x.ip} · ${x.m}` : `${x.m} · ${+x.r} dBm`, b.wifi ? W('bk_none2') : W('bk_none'))) +
      (b.wifi ? `<p class="note">${esc(W(lan.k ? 'key1' : 'key0'))}</p>` : ''));
    const o = bxVals(d), have = b.wifi && Object.keys(o).length > 0, en = b.ctl && b.rem && !d.brBusy, no = [];
    if (have && b.ctl && b.rem) {
      const rows = g => BX.filter(x => x[0] === g).map(([, dp, k, m, lo, hi]) => {
        const v = o[dp], once = BX_ONCE.includes(dp), n = W('BN')[dp]; if (!once && v === undefined) { if (dp !== 121) no.push(n.replace(/,.*| \(.*/, '')); return ''; }
        return k === 'n' ? xNum(d, 'bx' + dp, n, once || v === undefined ? '' : +(v / m).toFixed(2), lo, hi) : k === 't' ? xSw('bx' + dp, n, v === 1, !en)
          : k === 's' ? xSel('bx' + dp, n, W('BO')[dp].map((t, i) => [String(i), t]), String(v), !en) : k === 'r' ? `<div class="rows"><span>${esc(n)}</span><b>${(v / m).toFixed(2)}</b></div>`
            : k === 'p' ? `<div class="amp" style="margin-top:8px"><span>${esc(n)}</span>${xBtn('bx' + dp, W('bx_go'), !en)}</div>` : `<div class="amp" style="margin-top:8px;flex-wrap:wrap"><span>${esc(n)}</span><span class="row" style="margin:0">${W('BO')[dp].map((t, i) => xBtn(`bx${dp}:${i}`, t, !en)).join('')}</span></div>`;
      }).join('');
      h += xDet('brset', W('brset'), `<p class="note">${esc(W('bx_h1'))}</p>` + ['prot', 'scr', 'tar', 'pre', 'net'].map(g => xDet('bx-' + g, W('BG')[g], rows(g) + `${BX_HINT[g] && (g !== 'prot' || o[121] !== undefined) ? `<p class="note">${esc(W(BX_HINT[g]))}</p>` : ''}`)).join('') +
        (no.length ? `<p class="note">${esc(W('bx_na') + no.join('; '))}.</p>` : '') + `<p class="note" role="status" style="color:var(--ink)">${esc(d.brMsg || '')}</p>`);
    }
    put('brx', h + xMsg(d, 'br'));
  }

  // --- BMS: источник заряда на схеме, поиск, адрес ---
  function renderBmsx(d) {
    const bs = d.t.bms_state || '', scan = bs === 'scanning', has = d.ap && d.ap.bms !== undefined;
    let h = d.sel.battery_source ? xSel('sel:bms:battery_source', W('bs_l'), [['BMS', 'BMS'], ['Inverter', W('bs_i')]], d.sel.battery_source) : '';
    if (has) {
      const list = d.af && d.af.bms && [...d.af.bms].sort((x, y) => y.r - x.r);
      h += xDet('bmsel', W('bmsel'), `<div class="rows"><span>${esc(W('bt_addr'))}</span><b>${esc(d.ap.bms || W('bt_noaddr'))}</b></div><div class="row">${xBtn('bmsfind', scan ? W('bt_finding') : W('bt_find'), scan)}</div>` +
        (scan ? '' : xFound(list, d.ap.bms, x => esc(`bmsaddr:${x.t}|${x.m}`), x => x.n || x.m, x => `${x.t} BMS · ${x.m} · ${+x.r} dBm`, W('bt_none'))) +
        `<label for="x-mac">${esc(W('bt_man'))} (${esc(bmsType(d))})</label><div class="cmd"><input class="in" id="x-mac" data-xn="mac" maxlength="17" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="C8:47:80:12:34:56" value="${esc(xo(d).mac || '')}">${xBtn('bmsmac', W('set'))}</div>`);
    }
    put('bmsx', h + xMsg(d, 'bms'));
  }

  // --- инвертор ---
  const XSW = [['a', 'buzzer'], ['b', 'overload_bypass'], ['j', 'power_saving'], ['k', 'lcd_return_to_default'], ['u', 'overload_restart'], ['v', 'over_temperature_restart'], ['x', 'backlight'], ['y', 'alarm_on_source_loss'], ['z', 'fault_code_record']];
  const XNUM = [['v_bulk', 'battery_bulk_voltage'], ['v_float', 'battery_float_voltage'], ['v_cut', 'battery_cut-off_voltage'], ['v_bgrid', 'battery_back_to_grid_voltage'], ['v_bdis', 'battery_back_to_discharge_voltage'], ['v_eq', 'battery_equalization_voltage']];
  const proto = d => d.t.protocol || d.j.proto || '';
  const isMbus = d => /^(PowMr|Modbus)/.test(proto(d)), isView = d => /Modbus|PI1[68]/.test(proto(d)) && !isMbus(d);   // управлять можно PI30 и PowMr
  function renderInv(d) {
    const ro = isView(d), mb = isMbus(d), M = d.meta || {}; let h = ro ? `<p class="note">${esc(W('ro_note'))}</p>` : '', any = false;
    if (d.sel.input_voltage_range) { any = true; h += xSel('sel:inv:input_voltage_range', W('ivr'), (M['select/input_voltage_range'] || ['Appliance (APL)', 'UPS']).map(o => [o, opt(o)]), d.sel.input_voltage_range, ro); }
    const sws = XSW.map(([l, k]) => {
      const s = d.sw[k], b = d.b[k]; if ((!s && !b) || (mb && l === 'j') || (ro && !/SMG|SRNE|PI18/.test(proto(d)))) return '';
      return xSw('sw:inv:' + k, W('fn_' + l), (s || b) === 'ON', ro || !s);
    }).join('');
    if (sws) { any = true; h += xDet('fn', W('fn'), sws); }
    const nums = XNUM.map(([l, k]) => {
      const v = num(d.n[k]), r = num(d.s[k]), q = M['number/' + k], name = mb && l === 'v_bdis' ? W(l).replace(/ *[(].*[)]/, ' (SBU)') : W(l);
      if (v === null && r === null && !(k in d.n)) return '';
      const see = ro || (mb && /^v_(bulk|float|cut)$/.test(l)) || !(k in d.n);
      return see ? `<div class="rows"><span>${esc(name)}</span><b>${esc(f(v === null ? r : v, 1, 'V'))}</b></div>` : xNum(d, 'num:' + k, name, v, ...(q ? [q[0], q[1]] : []));
    }).join('');
    if (nums) { any = true; h += xDet('volt', W('volt'), `<p class="note">${esc(W('bat_warn'))}</p>` + nums); }
    $('invcard').classList.toggle('hide', !any); if (any) put('invc', h + `<div class="row">${xBtn('btn:inv:refresh_inverter', W('refresh'))}</div>` + xMsg(d, 'inv'));
    // протокол и пины
    const P = M['select/protocol_mode'], A = M['select/uart_tx_pin'], B = M['select/uart_rx_pin'], q = xo(d); $('prcard').classList.toggle('hide', !P); if (!P) return;
    put('prc', `<div class="rows"><span>${esc(W('prn'))}</span><b>${esc(proto(d) || '—')}</b></div>` + xSel('sel:pr:protocol_mode', W('pr_sel'), P.map(o => [o, o]), d.sel.protocol_mode) + `<div class="row">${xBtn('btn:pr:detect_protocol', W('pr_det'))}</div>` +
      xDet('prh', W('prw'), `<p class="note">${esc(W('pr_hint'))}</p>`) + (A && B ? xDet('pins', 'UART', xSel('pin:tx', W('pin_tx'), A.map(o => [o, o]), q.tx || d.sel.uart_tx_pin) + xSel('pin:rx', W('pin_rx'), B.map(o => [o, o]), q.rx || d.sel.uart_rx_pin) +
        `<div class="row">${xBtn('pins', W('pins_save'))}</div><p class="note">${esc(W('pins_hint'))}</p>`) : '') + xMsg(d, 'pr'));
  }
  // --- плата: история, лог, перезагрузка ---
  function renderBoard(d) {
    const fb = fwBoard(d), need = APV[fb], old = !!need && !apOn(d) && !cfg.demo && verCmp(d.t.firmware_version || '0', need) < 0; $('brdcard').classList.toggle('hide', !apOn(d) && !old && !d.sw.debug_log);
    let h = old ? `<p class="note" style="color:var(--ink)">${esc(W('old').replace('{v}', need))}</p>` : '';
    if (apOn(d)) h += xSw('hist', W('mn_r'), d.ap.hist) + `<p class="note">${esc(W('mn_rh'))}</p>` + `<div class="row">${xBtn('histclr', W('mn_c'), false, 'dng')}</div>`;
    if (d.sw.debug_log) h += `<div style="height:10px"></div>` + xSw('sw:brd:debug_log', W('dbg'), d.sw.debug_log === 'ON') + `<p class="note">${esc(W('dbgh'))}</p>`;
    if (apOn(d)) h += `<div style="height:10px"></div>` + xSw('log', W('logv'), X.log) + (X.log ? `<pre id="x-log" class="xlog" tabindex="0"></pre><div class="row">${xBtn('logclr', W('clear'))}${xBtn('logcp', W('copy'))}</div>` : '');
    h += `<div class="row">${xBtn('btn:brd:restart', W('rb'), false, 'dng')}</div>` + (apOn(d) ? `<p class="note">${esc(W('only'))}</p>` : '') + xMsg(d, 'brd');
    put('brdc', h); const el = $('x-log'); if (el && !el.textContent) el.textContent = d.log || W('logw');
  }
  async function xAct(k, el) {
    const dv = dev(), d = st(dv.id), same = () => dev().id === dv.id, q = xo(d), on = el.checked ? 1 : 0, back = () => { X.html = {}; render(); };
    const [a, b, c] = k.split(':');
    if (k === 'bkrem') { if (on && (!await ask(W('brq')) || !same())) return back(); return appSet('br', k, on); }
    if (k === 'bkpoll') return appSet('br', k, on);
    if (k === 'bksrc') { el.blur(); return appSet('br', k, el.value); }
    if (k === 'bkfind') { d.af = { ...d.af, bk: null }; return appSet('br', k, 1); }
    if (a === 'bkdev') return appSet('br', a, k.slice(6));
    if (k === 'bmsfind') { d.af = { ...d.af, bms: null }; return appSet('bms', k, 1); }
    if (a === 'bmsaddr') return appSet('bms', a, k.slice(8));
    if (k === 'bmsmac') { const m = (q.mac || '').replace(/[^0-9a-f]/gi, '').toUpperCase(); if (m.length !== 12) return say(d, 'bms', W('bmbad')); if (await appSet('bms', 'bmsaddr', `${bmsType(d)}|${m.match(/../g).join(':')}`)) { delete q.mac; render(); } return; }
    if (k === 'hist') return appSet('brd', k, on);
    if (k === 'histclr') { if (await ask(W('hq')) && same()) { await appSet('brd', k, 1); delete HC[dv.id]; } return; }
    if (k === 'log') { X.log = !!on; if (on) d.log = ''; appTick(); return render(); }
    if (k === 'logclr') { d.log = ''; $('x-log').textContent = ''; return; }
    if (k === 'logcp') { try { await navigator.clipboard.writeText(d.log || ''); el.textContent = W('copied'); setTimeout(() => { el.textContent = W('copy'); }, 2000); } catch (e) { } return; }
    if (a === 'sel') { el.blur(); return xPub(b, `select/${c}/command`, el.value); }
    if (a === 'sw') return xPub(b, `switch/${c}/command`, on ? 'ON' : 'OFF');
    if (a === 'btn') { if (c === 'restart' && (!await ask(W('rbq')) || !same())) return; return xPub(b, `button/${c}/command`, 'PRESS'); }
    if (a === 'pin') { q[b] = el.value; el.blur(); return render(); }
    if (k === 'pins') {
      const tx = q.tx || d.sel.uart_tx_pin, rx = q.rx || d.sel.uart_rx_pin; if (!tx || !rx || tx === rx) return say(d, 'pr', W('pinbad'));
      if (!await ask(W('pinq').replace('{a}', tx).replace('{b}', rx)) || !same()) return;
      // плата принимает пины по одному и отклоняет пин, который сейчас занят второй линией: при обмене местами — через свободный
      const t0 = d.sel.uart_tx_pin, r0 = d.sel.uart_rx_pin, TX = ['uart_tx_pin', tx], RX = ['uart_rx_pin', rx];
      const free = d.meta['select/uart_tx_pin'].find(o => ![tx, rx, t0, r0].includes(o));
      const seq = tx !== r0 ? [TX, RX] : rx !== t0 ? [RX, TX] : [['uart_tx_pin', free], RX, TX];
      for (const [n, v] of seq) if (pub(`select/${n}/command`, v) === false) return say(d, 'pr', T('mq_off'));
      q.tx = tx; q.rx = rx; say(d, 'pr', W('wait'));
      const fin = t => W(t).replace('{a}', d.sel.uart_tx_pin).replace('{b}', d.sel.uart_rx_pin), end = Date.now() + 75000;
      setTimeout(() => {
        if (!same()) { delete q.tx; delete q.rx; return; }
        pub('button/restart/command', 'PRESS');
        // выбранное показываем, пока плата после перезагрузки не пришлёт свои пины
        const h = setInterval(() => {
          const ok = d.sel.uart_tx_pin === tx && d.sel.uart_rx_pin === rx; if (!ok && Date.now() < end) return;
          clearInterval(h); if (q.tx === tx) delete q.tx; if (q.rx === rx) delete q.rx; say(d, 'pr', fin(ok ? 'pinok' : 'pinno'));
        }, 1000);
      }, 2000); return;
    }
    if (a === 'num') {
      const r = (d.meta || {})['number/' + b], raw = String($('x-' + k).value).replace(',', '.'), v = +raw, n = XNUM.find(x => x[1] === b)[0];
      if (raw === '' || isNaN(v) || (r && (v < r[0] || v > r[1]))) return say(d, 'inv', r ? W('vbad').replace('{a}', r[0]).replace('{b}', r[1]) : W('vbad0'));
      if (await ask(W('vq').replace('{k}', W(n)).replace('{v}', v)) && same()) { delete q[k]; xPub('inv', `number/${b}/command`, v); } return;
    }
    if (/^bx\d/.test(k)) {
      const dp = +a.slice(2), [, , kind, m, lo, hi] = BX.find(x => x[1] === dp), nm = W('BN')[dp].replace(/, [^,]*$/, ''); let v, lab;
      if (kind === 'n') { const raw = String($('x-' + k).value).replace(',', '.'); if (raw === '' || !(+raw >= lo && +raw <= hi)) { d.brMsg = W('vbad').replace('{a}', lo).replace('{b}', hi); return render(); } v = Math.round(+raw * m); lab = raw; }
      else if (kind === 't') { v = on; lab = T('br_' + on); } else if (kind === 's') { el.blur(); v = +el.value; lab = W('BO')[dp][v]; } else if (kind === 'b') v = +b; else v = 1;
      const w = W('BW')[dp]; if (w && (!await ask(nm + (lab === undefined ? '?' : `: ${lab}?`) + '\n\n' + w) || !same())) return back();
      delete q[k]; await brSend(dv, dp, v, 'bx' + dp, BX_ONCE.includes(dp) ? () => true : () => bxVals(d)[dp] === v); back();
    }
  }
  function appDemo(d, k, v) {
    const b = d.ap.bk; if (k === 'bkpoll') b.poll = +v; else if (k === 'bkrem') { b.ctl = b.rem = +v; d.br.en = +v; } else if (k === 'bksrc') b.wifi = v === 'wifi' ? 1 : 0; else if (k === 'hist') d.ap.hist = +v;
    else if (k === 'bmsaddr') { [d.sel.bms_type, d.ap.bms] = v.split('|'); } else if (k === 'bmsfind') d.af = { ...d.af, bms: [{ t: 'JK', m: 'C8:47:80:12:34:56', n: 'JK_B2A8S20P', r: -58 }, { t: 'Daly', m: 'D0:18:05:00:00:01', n: 'DL-D01805000001', r: -81 }] };
    else if (k === 'bkfind') d.af = { ...d.af, bk: [{ m: 'bf0123456789abcdefgh', n: 'GR2PWS', ip: '192.168.1.50', v: 34 }] };
  }

  // ---------- прошивка платы ----------
  // Плата сообщает свою версию и тип (firmware_version, firmware_board). Последнюю версию берём из firmware/<плата>/manifest.json
  // рядом с приложением. Установка: check_update → плата сама видит новую версию → INSTALL → ждём, пока она сообщит новую версию.
  // Если плата присылает update_result (C3 с 1.26.0), достаточно одной команды install_update: она перезапустится и всё сделает сама.
  const FWM = {};      // по типу платы: {v, err, at, busy}
  const verCmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
  const fwBoard = d => /^[a-z0-9]{1,8}$/.test(d.t.firmware_board || '') ? d.t.firmware_board : '';
  async function fwLoad(b) {
    const m = FWM[b] || (FWM[b] = {}); if (m.busy) return;
    m.busy = true; m.err = ''; m.at = Date.now(); render();
    try {
      if (cfg.demo) m.v = '1.13.0';
      else {
        const r = await fetch(`firmware/${b}/manifest.json`, { cache: 'no-store' });
        if (!r.ok) throw r.status === 404 ? 'fw_none' : 'fw_fail';
        const j = await r.json(); if (!/^\d+\.\d+\.\d+$/.test(j.version)) throw 'fw_fail'; m.v = j.version;
      }
    } catch (e) { m.v = ''; m.err = typeof e === 'string' ? e : 'fw_fail'; }
    m.busy = false; render();
  }
  function renderFw(d) {
    const b = fwBoard(d), cur = d.t.firmware_version, m = FWM[b] || {}; $('fwcard').classList.toggle('hide', !b || !cur);
    if (!b || !cur) return;
    if (!m.busy && (!m.at || Date.now() - m.at > 600000)) setTimeout(() => fwLoad(b), 0);
    const w = d.fw || {}, c = m.v ? verCmp(m.v, cur) : null, up = c > 0 && b !== '8266', link = cfg.demo || (isUp(dev()) && d.on !== 'offline');
    txt('fw-cur', cur); txt('fw-new', m.v || '—');
    txt('fw-st', w.busy ? T(w.busy) : w.msg ? T(w.msg).replace('{v}', cur) : m.busy ? T('fw_wait') : m.err ? T(m.err) : c === null ? '' : c > 0 ? T('fw_av').replace('{v}', m.v) + (b === '8266' ? '. ' + T('fw_8266') : link ? '' : '. ' + T('fw_e0')) : T(c < 0 ? 'fw_old' : 'fw_ok'));
    $('fw-st').style.color = w.busy ? '' : /^fw_e/.test(w.msg || '') || (!w.msg && m.err) ? 'var(--bad)' : w.msg || c === 0 ? 'var(--ok)' : '';
    $('fw-go').classList.toggle('hide', !up || !!w.busy); txt('fw-go', T('fw_go').replace('{v}', m.v)); $('fw-go').disabled = !link; $('fw-chk').disabled = !!w.busy || !!m.busy;
  }
  async function fwGo() {
    const dv = dev(), id = dv.id, d = st(id), b = fwBoard(d), v = (FWM[b] || {}).v; if (!v || (d.fw && d.fw.busy)) return;
    if (!await ask(T('fw_q').replace('{n}', dv.n || dv.p).replace('{v}', v)) || dev().id !== id) return;
    // команды шлём именно этому инвертору, даже если на экране уже выбран другой
    const w = d.fw = { busy: 'fw_s1', msg: '' }, send = (s, x) => { if (cfg.demo) return true; if (!isUp(dv)) return false; conn(dv).c.publish(`${dv.p}/${s}`, x, { qos: 0 }); return true; };
    const till = async (ms, f) => { for (const t = Date.now(); Date.now() - t < ms;) { if (f()) return true; await new Promise(r => setTimeout(r, 500)); } return false; };
    const has = () => cfg.demo || (d.fu && d.fu.latest_version === v), end = m => { w.busy = ''; w.msg = m; render(); };
    render();
    if (d.t.update_result && !cfg.demo) {
      w.busy = 'fw_s2'; w.at = Date.now(); w.res = ''; render();
      if (!send('button/install_update/command', 'PRESS')) return end('fw_e0');
      await till(480000, () => d.t.firmware_version === v || w.res);
      return end(d.t.firmware_version === v ? 'fw_done' : { check: 'fw_e4', none: 'fw_e1' }[w.res] || (w.res ? 'fw_e2' : 'fw_e3'));
    }
    if (!has()) { if (!send('button/check_update/command', 'PRESS')) return end('fw_e0'); if (!await till(45000, has)) return end('fw_e1'); }
    w.busy = 'fw_s2'; w.at = Date.now(); w.bad = 0; render();
    if (!send('update/firmware/command', 'INSTALL')) return end('fw_e0');
    if (cfg.demo) setTimeout(() => { d.t.firmware_version = v; }, 3000);
    await till(420000, () => d.t.firmware_version === v || (w.bad && Date.now() - w.bad > 20000));
    end(d.t.firmware_version === v ? 'fw_done' : w.bad ? 'fw_e2' : 'fw_e3');
  }

  function renderCtl(d) {
    renderBms(d); renderBmsx(d); renderGl(d); renderBr(d); renderInv(d); renderBoard(d); renderFw(d);
    const sig = [isPm(dev()), cfg.lang, dev().id, d.sel.output_priority, d.j.out_prio, d.sel.charger_priority, d.j.chg_prio, d.ans].join('|');
    if (sig === ctlSig) return; ctlSig = sig; renderQuick();
    const curO = d.sel.output_priority || d.j.out_prio, curC = d.sel.charger_priority || d.j.chg_prio;
    $('seg-out').innerHTML = OUT.map(o => `<button type="button" data-o="${esc(o)}" class="${o === curO ? 'cur' : ''}">${esc(o)}</button>`).join('');
    $('seg-chg').innerHTML = CHG.map(o => `<button type="button" data-c="${esc(o)}" class="${o === curC ? 'cur' : ''}">${esc(o)}</button>`).join('');
    $('ans').textContent = d.ans || '—';
  }
  function renderQuick() {
    const t = isPm(dev()) ? 'pm' : 'pi';
    $('quick').innerHTML = QUICK[t].map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('');
    $('cmdi').placeholder = QUICK[t][0];
    document.querySelector('[data-t="cmd_note"]').textContent = T(t === 'pm' ? 'cmd_note_pm' : 'cmd_note');
  }
  function ask(text) {
    return new Promise(res => {
      $('dlgt').textContent = text; $('dlg').classList.remove('hide');
      const done = r => { $('dlg').classList.add('hide'); $('dlgok').onclick = $('dlgno').onclick = null; res(r); };
      $('dlgok').onclick = () => done(true); $('dlgno').onclick = () => done(false);
    });
  }
  function pub(sub, payload) {
    const dv = dev();
    if (cfg.demo) { const d = st(dv.id); if (sub.startsWith('text/')) d.ans = '(demo) ' + payload; else { const [c, k] = sub.split('/'); if (c === 'switch') d.sw[k] = payload; else if (c === 'select') d.sel[k] = payload; else if (c === 'number') d.n[k] = num(payload); } render(); return; }
    if (!isUp(dv)) return false;
    conn(dv).c.publish(`${dv.p}/${sub}`, payload, { qos: 0 });
    return true;
  }

  // ---------- общий рендер ----------

  // ---------- ток заряда ----------
  // Идёт через консоль команд прошивки: чтение → запись → повторное чтение. Показываем только то, что вернул инвертор.
  let wait = null, ampBusy = false;
  const isNak = a => /NAK/i.test(a);
  function exch(p, cmd, ok) {
    return new Promise((res, rej) => {
      if (dev().id !== p) return rej(new Error('to'));
      const d = st(p);
      if (cfg.demo) return setTimeout(() => res(demoAns(d, cmd)), 150);
      const t = setTimeout(() => { wait = null; rej(new Error('to')); }, 10000);
      wait = { p, f: a => { if (!ok(a)) return; clearTimeout(t); wait = null; res(a); } };
      if (pub('text/command/command', cmd) === false) { clearTimeout(t); wait = null; rej(new Error('to')); }
    });
  }
  function demoAns(d, cmd) {
    const m = d.dm || (d.dm = { u: 30, t: 60 }), z = n => String(n).padStart(3, '0');
    if (cmd === 'QPIRI') return `(230.0 26.9 230.0 50.0 26.9 6200 6200 48.0 46.0 42.0 56.4 54.0 2 ${m.u} ${z(m.t)} 1 2 1`;
    if (cmd === 'QMCHGCR') return '(010 020 030 040 050 060 070 080 090 100 110 120';
    if (cmd === 'QMUCHGCR') return '(002 010 020 030 040 050 060 070 080 090 100';
    if (cmd[0] === 'R') return `${m.t} 230 ${m.u}`;
    let x;
    if ((x = /^(?:MNCHGC|W 5022 )(\d+)/.exec(cmd))) m.t = +x[1]; else if ((x = /^(?:MUCHGC|W 5024 )(\d+)/.exec(cmd))) m.u = +x[1];
    return '(ACK';
  }
  // QPIRI: поле 14 — макс. ток от сети, 15 — макс. общий
  function parsePiri(a) {
    const i = a.search(/\d{2,3}\.\d\s+\d+\.\d\s/); if (i < 0) return null;
    const w = a.slice(i).trim().split(/\s+/), u = +w[13], t = +w[14];
    return w.length >= 15 && u >= 0 && u <= 300 && t > 0 && t <= 300 ? { u, t } : null;
  }
  // PowMr 4541 общий, 4542 выходное напряжение (по нему проверяем, что разобрали верно), 4543 от сети
  function parsePm(a) {
    const w = (a.match(/\d+/g) || []).map(Number).filter(n => n < 4541 || n > 4543);
    for (let i = 1; i < w.length - 1; i++) if ([220, 230, 240].includes(w[i]) && w[i - 1] > 0 && w[i - 1] <= 200 && w[i + 1] <= 200) return { t: w[i - 1], u: w[i + 1] };
    return null;
  }
  const parseList = a => [...new Set((a.match(/\b\d{3}\b/g) || []).map(Number))].filter(n => n > 0 && n <= 300);
  const STD = { t: [10, 20, 30, 40, 50, 60, 70, 80], u: [2, 10, 20, 30, 40, 50, 60] };
  async function ampRead(p, pm) {
    const parse = pm ? parsePm : parsePiri;
    const a = await exch(p, pm ? 'R 4541 3' : 'QPIRI', x => pm ? /\d/.test(x) || /err|timeout/i.test(x) : !!parse(x) || isNak(x) || x.length > 60);
    const v = parse(a); if (!v) throw new Error('bad');
    const d = st(p), old = d.amp;
    let lt = old && old.lt, lu = old && old.lu;
    if (!lt) {
      lt = STD.t; lu = STD.u;
      if (!pm) {
        const ok = x => isNak(x) || parseList(x).length > 1;
        try { const b = await exch(p, 'QMCHGCR', ok); if (!isNak(b)) lt = parseList(b); } catch (e) { }
        try { const c = await exch(p, 'QMUCHGCR', ok); if (!isNak(c)) lu = parseList(c); } catch (e) { }
      }
    }
    d.amp = { ...v, lt, lu };
    return d.amp;
  }
  // Основной путь: прошивка сама публикует токи в select/max_…_charging_current/state (значение из инвертора)
  // и принимает команду в …/command. Консоль — запасной вариант, если этих топиков нет.
  const AMP_SEL = { t: 'max_charging_current', u: 'max_utility_charging_current' };
  const AMP_OPT = {
    pi: { t: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], u: [2, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] },
    pm: { t: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120], u: [2, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] }
  };
  function ampFromSel(d, pm) {
    // прошивки 1.1+: точное значение в JSON <p>/state; иначе — состояние списка
    const J = { t: 'chg_max_a', u: 'chg_ac_max_a' };
    const g = k => { const j = num(d.j[J[k]]); if (j !== null) return j; const m = /^(\d+)\s*A$/.exec(d.sel[AMP_SEL[k]] || ''); return m ? +m[1] : null; };
    const t = g('t'), u = g('u'), o = AMP_OPT[pm ? 'pm' : 'pi'];
    return t === null && u === null ? null : { t, u, lt: o.t, lu: o.u, sel: true };
  }
  // пришло новое значение тока — обновить поля (список не перерисовываем, если ничего не изменилось)
  function ampSync(dv) {
    const d = st(dv.id), v = ampFromSel(d, isPm(dv));
    if (!v || ampBusy || cfg.demo) return;
    if (d.amp && d.amp.sel && d.amp.t === v.t && d.amp.u === v.u && d.amp.lt === v.lt) return;
    d.amp = v; d.ampMsg = '';
    if (dv === dev() && view === 'ctl') renderAmps();
  }
  async function ampSetSel(p, pm, k, n) {
    const d = st(p);
    if (pub(`select/${AMP_SEL[k]}/command`, n + ' A') === false) throw new Error('to');
    // прошивка перечитывает настройки инвертора не сразу — ждём подтверждения до 75 с
    for (let i = 0; i < 150; i++) {
      await new Promise(f => setTimeout(f, 500));
      const v = ampFromSel(d, pm);
      if (v && v[k] === n) { d.amp = v; return T('amp_ok').replace('{v}', n); }
    }
    d.amp = ampFromSel(d, pm);
    return T('amp_diff').replace('{v}', d.amp && d.amp[k] !== null ? d.amp[k] : '—');
  }
  async function ampRun(fn) {
    if (ampBusy) return;
    const p = dev().id, pm = isPm(dev()), d = st(p);
    ampBusy = true; d.ampMsg = T('amp_busy'); renderAmps();
    try { d.ampMsg = await fn(p, pm) || ''; }
    catch (e) { d.ampMsg = T(e.message === 'bad' ? 'amp_bad' : 'amp_to'); if (e.message === 'bad' || e.message === 'to') d.amp = null; }
    ampBusy = false; renderAmps();
  }
  const ampLoad = () => ampRun(async (p, pm) => {
    const v = cfg.demo ? null : ampFromSel(st(p), pm);
    if (v) { st(p).amp = v; return ''; }
    await ampRead(p, pm);
  });
  async function ampSet(k, n) {
    const p0 = dev().id;
    if (!await ask(T('amp_q').replace('{n}', T('amp_' + k)).replace('{v}', n)) || dev().id !== p0) { renderAmps(); return; }
    await ampRun(async (p, pm) => {
      if (!cfg.demo && ampFromSel(st(p), pm)) return ampSetSel(p, pm, k, n);
      const z = (x, l) => String(x).padStart(l, '0');
      let a;
      if (pm) a = await exch(p, `W ${k === 't' ? 5022 : 5024} ${n}`, () => true);
      else {
        const ok = x => /ACK|NAK/i.test(x);
        a = await exch(p, k === 't' ? 'MNCHGC0' + z(n, 3) : 'MUCHGC' + z(n, 3), ok);
        // старые версии PI30 знают только MCHGC (до 99 A)
        if (k === 't' && isNak(a) && n < 100) a = await exch(p, 'MCHGC' + z(n, 3), ok);
      }
      await new Promise(f => setTimeout(f, cfg.demo ? 100 : 1500));
      const v = await ampRead(p, pm);
      return v[k] === n ? T('amp_ok').replace('{v}', n) : isNak(a) ? T('amp_nak') : T('amp_diff').replace('{v}', v[k]);
    });
  }
  function renderAmps() {
    const d = st(dev().id), a = d.amp;
    $('amps').innerHTML = [['u', 'lu'], ['t', 'lt']].map(([k, l]) => {
      const has = a && a[k] !== null, o = a ? [...new Set([...a[l], ...(has ? [a[k]] : [])])].sort((x, y) => x - y) : [];
      return `<label class="amp"><span>${esc(T('amp_' + k))}</span><select class="in" data-amp="${k}"${!a || ampBusy || (k === 'u' && glOn(d)) ? ' disabled' : ''}>${a ? (has ? '' : '<option value="" selected disabled>—</option>') + o.map(n => `<option value="${n}"${n === a[k] ? ' selected' : ''}>${n} A</option>`).join('') : '<option>—</option>'}</select></label>`;
    }).join('');
    $('ampread').disabled = ampBusy;
    $('ampmsg').textContent = d.ampMsg || (glOn(d) ? T('gl_lock') : '');
  }
  // при первом открытии вкладки читаем значения сами
  function ampAuto() {
    renderAmps();
    const d = st(dev().id);
    if (!d.amp && !d.ampMsg && (cfg.demo || (isUp(dev()) && d.on !== 'offline'))) ampLoad();
  }

  let view = 'flow';
  // ---------- графики потребления ----------
  // История лежит на плате. Приложение просит её сообщением <p>/history/get, плата отвечает частями в <p>/history/data:
  // «номер ответа:номер части:1 — последняя:текст». Последний ответ хранится на телефоне, чтобы графики открывались без связи.
  const HKEY = 'sf_hist', UT = new Proxy({}, { get: (_, k) => T(k) });
  const HR = { id: '', t: 0, tries: 0, err: '' };     // текущий запрос: инвертор, когда отправлен, сколько попыток, ошибка
  let HC = {}; try { HC = JSON.parse(localStorage.getItem(HKEY) || '{}') || {}; } catch (e) { }
  const histOf = id => cfg.demo ? { at: Date.now(), h: demoHist() } : HC[id];
  function histAsk() {
    const dv = dev(); if (cfg.demo || !isUp(dv) || st(dv.id).on === 'offline') return;
    HR.t = Date.now(); HR.tries++; pub('history/get', '1');
  }
  // раз в секунду, пока открыта вкладка: первый запрос, повтор без ответа, обновление раз в 5 минут
  function histTick() {
    if (view !== 'use' || document.hidden || cfg.demo) return;
    const id = dev().id, now = Date.now(), c = HC[id];
    if (HR.id !== id) Object.assign(HR, { id, t: 0, tries: 0, err: '' });
    if (HR.tries) {
      if (now - HR.t < (HR.err ? 60000 : 12000)) return;
      if (HR.tries >= 2 && !HR.err) { HR.err = 'us_err'; usRender(); return; }
      histAsk();
    } else if (!c || now - Math.max(c.at, HR.t) > 300000) histAsk();
  }
  function onHist(dv, msg) {
    const m = /^(\d+):(\d+):([01]):/.exec(msg); if (!m) return;
    const d = st(dv.id), seq = +m[2];
    if (seq === 0) d.hb = { n: m[1], k: 0, s: '' };
    const b = d.hb; if (!b || b.n !== m[1] || b.k !== seq) { d.hb = null; return; }
    b.k++; b.s += msg.slice(m[0].length);
    if (m[3] !== '1') { if (HR.id === dv.id) HR.t = Date.now(); return; }
    d.hb = null; let h; try { h = JSON.parse(b.s); } catch (e) { return; }
    const mine = HR.id === dv.id;
    if (h.wait || !h.today) { if (mine) { HR.tries = 2; HR.err = 'us_wait'; HR.t = Date.now(); } }
    else {
      HC[dv.id] = { at: Date.now(), h }; for (const k in HC) if (!cfg.devs.some(x => x.id === k)) delete HC[k];
      try { localStorage.setItem(HKEY, JSON.stringify(HC)); } catch (e) { }
      if (mine) { HR.tries = 0; HR.err = ''; HR.t = Date.now(); }
    }
    if (dv === dev() && view === 'use') usRender();
  }
  let dhist = null;
  function demoHist() {
    if (dhist) return dhist;
    const now = new Date(), tz = -now.getTimezoneOffset() * 60, step = 600, last = Math.floor(now / 1000 / step), p = [], pk = t => (t.getUTCFullYear() - 2000) << 9 | (t.getUTCMonth() + 1) << 5 | t.getUTCDate();
    for (let i = last - 287; i <= last; i++) { const h = ((i * step + tz) / 3600) % 24, pv = Math.max(0, Math.round(2400 * Math.sin((h - 7) / 11 * Math.PI))) * (h > 7 && h < 18), ld = Math.round(500 + 250 * Math.sin(i / 5) + (h > 18 && h < 22 ? 1300 : 0) + (h > 7 && h < 9 ? 900 : 0)), b = Math.round(pv > ld ? Math.min(pv - ld, 1500) : h > 18 ? -ld * .6 : 0); p.push([ld, Math.max(0, ld + b - pv), pv, b]); }
    const day = k => { const w = 1 + .25 * Math.sin(k * 1.7); return [1180 * w, 520 * w, 840 * (1 + .4 * Math.sin(k)), 410, 330].map(Math.round); }, T0 = +now + tz * 1000, days = [], mo = {};
    for (let k = 60; k > 0; k--) { const e = day(k), q = pk(new Date(T0 - k * 864e5)); days.push([q, ...e]); const m = mo[q >> 5] || (mo[q >> 5] = [0, 0, 0, 0, 0]); e.forEach((v, i) => { m[i] += v; }); }
    const x = p.map((r, i) => { const g = i > 205 && i < 219 ? 0 : Math.round(229 + 5 * Math.sin(i / 17) + 2 * Math.sin(i / 3)), s = 62 + 26 * Math.sin((i - 150) / 46); const inv = [Math.round(s - 3), Math.round(2550 + s * 1.3)]; return i % 3 ? [g, null, null, ...inv] : [g, Math.round(s), Math.round(2560 + s * 1.3), ...inv]; });
    return dhist = { v: 1, tz, step, t0: (last - 287) * step, p, x, today: [pk(new Date(T0)), 642, 281, 505, 240, 160], days, months: Object.keys(mo).map(k => [+k, ...mo[k]]) };
  }

  // порядок рядов — как в данных платы; цвета (в index.html) проверены на различимость, в том числе при дальтонизме
  const US = [['load', 'var(--u1)'], ['grid', 'var(--u2)'], ['pv', 'var(--u3)'], ['chg', 'var(--u4)'], ['dis', 'var(--u5)']];
  let usMode = 'd', usOff = 0, usData = null, usErr = '', usView = null;
  let usOn = { d: ['load', 'grid', 'pv'], m: ['load', 'grid'], y: ['load', 'grid'] };
  try { const v = JSON.parse(localStorage.getItem('sf_use_on')) || {}; for (const k in usOn) if (Array.isArray(v[k])) usOn[k] = v[k].filter(x => US.some(s => s[0] === x)); } catch (e) { }
  const usLoc = () => cfg.lang === 'uk' ? 'uk-UA' : cfg.lang === 'ru' ? 'ru-RU' : 'en-GB';
  const usFmt = (y, m, d, o) => { const s = new Intl.DateTimeFormat(usLoc(), {...o, timeZone: 'UTC'}).format(Date.UTC(y, m - 1, d)).replace(/\s+[гр]\.$/, ''); return s[0].toUpperCase() + s.slice(1); };
  const usUnp = v => [2000 + (v >> 9), v >> 5 & 15, v & 31];
  const usNum = (v, d) => v == null ? '—' : v.toLocaleString(usLoc(), {minimumFractionDigits: d, maximumFractionDigits: d});
  const usKwh = v => usNum(v, v != null && v >= 100 ? 0 : v != null && v >= 10 ? 1 : 2);

  // данные выбранного периода: подписи по X, значения рядов, итог
  function usPeriod() {
    const t = UT, D = usData, td = usUnp(D.today[0]), c = a => a.slice(1).map(v => v / 100);
    const add = (a, b) => a.map((v, i) => v + b[i]);
    if (usMode === 'd') {
      const day0 = Date.UTC(td[0], td[1] - 1, td[2]) / 1000, start = day0 - usOff * 86400, dt = new Date(start * 1000);
      const n = Math.round(86400 / D.step), rows = Array.from({length: n}, () => null), x = D.x ? rows.slice() : null;
      D.p.forEach((r, i) => {
        const k = Math.floor((D.t0 + i * D.step + D.tz - start) / D.step);
        if (r && k >= 0 && k < n) rows[k] = [r[0], r[1], r[2], r[3] == null ? null : Math.max(0, r[3]), r[3] == null ? null : Math.max(0, -r[3])].map(v => v == null ? null : v / 1000);
        if (x && D.x[i] && k >= 0 && k < n) x[k] = D.x[i];
      });
      const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate(), key = (y - 2000) << 9 | m << 5 | d;
      const rec = usOff ? D.days.find(x => x[0] === key) : D.today;
      const hm = k => { const s = k * D.step; return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(s % 3600 / 60).padStart(2, '0'); };
      return {rows, x, total: rec ? c(rec) : null, max: 1, title: ({ 0: t.us_today + ', ', 1: t.us_yest + ', ' }[Math.floor((Date.now() / 1000 + D.tz) / 86400) - start / 86400] || '') + usFmt(y, m, d, {day: 'numeric', month: 'long'}),
        sub: t.us_pow, line: true, lbl: k => `${hm(k)}–${hm(k + 1)}`, csv: hm, unit: t.us_kw, dec: 2, head: t.us_time, ticks: [0, 6, 12, 18, 24].map(h => [h * 3600 / D.step, h + ':00']), file: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`};
    }
    if (usMode === 'm') {
      const all = [...D.days, D.today], ms = [...new Set(all.map(x => x[0] >> 5))].sort((a, b) => b - a), ym = ms[usOff], y = 2000 + (ym >> 4), m = ym & 15;
      const n = new Date(Date.UTC(y, m, 0)).getUTCDate(), rows = Array.from({length: n}, () => null);
      all.forEach(x => { if (x[0] >> 5 === ym) { const i = (x[0] & 31) - 1; rows[i] = rows[i] ? add(rows[i], c(x)) : c(x); } });
      const rec = D.months.find(x => x[0] === ym), cur = D.today[0] >> 5 === ym;
      let total = rec ? c(rec) : null; if (cur) total = total ? add(total, c(D.today)) : c(D.today);
      return {rows, total, max: ms.length - 1, title: usFmt(y, m, 1, {month: 'long', year: 'numeric'}), sub: t.us_bd, lbl: k => usFmt(y, m, k + 1, {day: 'numeric', month: 'long'}), csv: k => `${y}-${String(m).padStart(2, '0')}-${String(k + 1).padStart(2, '0')}`,
        unit: t.us_kwh, dec: 2, head: t.us_date, ticks: [1, 5, 10, 15, 20, 25, 30].filter(d => d <= n).map(d => [d - .5, String(d)]), file: `${y}-${String(m).padStart(2, '0')}`};
    }
    const mm = {}; D.months.forEach(x => { mm[x[0]] = c(x); });
    const cy = D.today[0] >> 5; mm[cy] = mm[cy] ? add(mm[cy], c(D.today)) : c(D.today);
    const ys = [...new Set(Object.keys(mm).map(k => k >> 4))].sort((a, b) => b - a), y = ys[usOff], rows = Array.from({length: 12}, (_, i) => mm[y << 4 | i + 1] || null);
    return {rows, total: rows.filter(Boolean).reduce((a, b) => a ? add(a, b) : b, null), max: ys.length - 1, title: String(2000 + y), sub: t.us_bm, lbl: k => usFmt(2000 + y, k + 1, 1, {month: 'long', year: 'numeric'}), csv: k => `${2000 + y}-${String(k + 1).padStart(2, '0')}`,
      unit: t.us_kwh, dec: 1, head: t.us_date, ticks: Array.from({length: 12}, (_, i) => [i + .5, usFmt(2000 + y, i + 1, 1, {month: 'short'}).replace('.', '').slice(0, 3)]), file: String(2000 + y)};
  }

  // графики под основным, только для дня: напряжение сети и данные BMS. Ряды — usData.x, точки те же, что в usData.p
  // имя, цвет, делитель, знаков после запятой, через сколько секунд без данных рвать линию
  const USX = [['gv', 'var(--u2)', 1, 0, 0], ['soc', 'var(--u1)', 1, 0, 25200], ['bv', 'var(--u4)', 100, 1, 25200], ['isoc', 'var(--u1)', 1, 0, 0], ['ibv', 'var(--u4)', 100, 1, 0]];
  // заряд и напряжение АКБ — из выбранного источника: BMS или инвертор
  const usSrc = ([k]) => k === 'gv' || (k[0] === 'i') === batInv(dev() && st(dev().id));
  const usXv = (P, i, j) => { const r = P.x && P.x[i], q = USX.indexOf(j); return r && r[q] != null ? r[q] / j[2] : null; };
  function usExtra(P) {
    const t = UT, el = $('us-x'), list = P.x ? USX.map((s, i) => ({s, v: P.x.map(r => r && r[i] != null ? r[i] / s[2] : null)})).filter(q => usSrc(q.s) && q.v.some(v => v != null)) : [];
    el.innerHTML = list.map(({s, v}) => `<div class=note style="margin:14px 0 4px">${t['us_x' + s[0]]}</div><div class=uschart id=us-x-${s[0]} style="min-height:150px"></div>${s[0] === 'gv' && v.includes(0) ? `<div class=note>${t.us_outh}</div>` : ''}`).join('');
    if (P.x && batInv(st(dev().id)) && !list.some(q => q.s[0][0] === 'i')) el.innerHTML += `<div class=note style="margin:14px 0 4px">${t.us_ifw}</div>`;
    list.forEach(({s, v}) => usLine($('us-x-' + s[0]), P, s, v));
  }
  function usLine(box, P, [k, col, , dec, gap], v) {
    const t = UT, n = v.length, W = Math.max(240, box.clientWidth), H = 150, L = 34, R = 8, TP = 8, B = 22, pw = W - L - R, ph = H - TP - B, out = x => k === 'gv' && x === 0;
    const q = v.filter(x => x != null && !out(x)), pad = k === 'gv' ? 3 : .2, mn = q.length ? Math.min(...q) - pad : 220, mx = q.length ? Math.max(...q) + pad : 240;
    const raw = (mx - mn) / 3, e10 = 10 ** Math.floor(Math.log10(raw)), st = /soc$/.test(k) ? 25 : Math.max(k === 'gv' ? 5 : .1, [1, 2, 5, 10].map(x => x * e10).find(x => x >= raw - 1e-9));
    const lo = /soc$/.test(k) ? 0 : Math.floor(mn / st + 1e-9) * st, hi = /soc$/.test(k) ? 100 : Math.ceil(mx / st - 1e-9) * st, X = i => L + i / n * pw, Y = x => TP + ph - (x - lo) / (hi - lo) * ph;
    let g = '', c = null, last = 0; const segs = [], mg = gap / usData.step;
    for (let x = lo; x <= hi + 1e-6; x += st) g += `<line x1=${L} x2=${W - R} y1=${Y(x)} y2=${Y(x)} class=${x > lo ? 'usgl' : 'usax'} /><text x=${L - 5} y=${Y(x) + 4} text-anchor=end>${usNum(x, st < 1 ? 1 : 0)}</text>`;
    P.ticks.forEach(([x, s], i) => { g += `<text x=${X(x)} y=${H - 5} text-anchor=${i ? i === P.ticks.length - 1 ? 'end' : 'middle' : 'start'}>${s}</text>`; });
    v.forEach((x, i) => {
      if (out(x)) { g += `<rect x=${X(i).toFixed(2)} y=${TP} width=${(pw / n).toFixed(2)} height=${ph} fill="#e5484d" opacity=.3 shape-rendering=crispEdges />`; c = null; return; }
      if (x == null) { if (!gap) c = null; return; }
      if (!c || (gap && i - last > mg)) segs.push(c = []);
      c.push([X(i + .5), Y(x), i]); last = i;
    });
    segs.forEach(s => {
      if (s.length > 1) g += `<path d="M${s.map(a => a[0].toFixed(1) + ' ' + a[1].toFixed(1)).join('L')}" fill=none stroke="${col}" stroke-width=2 stroke-linejoin=round stroke-linecap=round />`;
      s.forEach((a, j) => { if (s.length === 1 || (gap && (a[2] - (s[j - 1] || a)[2] > 1 || (s[j + 1] || a)[2] - a[2] > 1))) g += `<circle cx=${a[0].toFixed(1)} cy=${a[1].toFixed(1)} r=2.5 fill="${col}" />`; });
    });
    box.setAttribute('role', 'img'); box.setAttribute('aria-label', `${t['us_x' + k]}, ${P.title}`);
    box.innerHTML = `<svg width=${W} height=${H} viewBox="0 0 ${W} ${H}">${g}<g class=uxc></g></svg><div class="ustip hide"></div>`;
    const tip = box.querySelector('.ustip'), cur = box.querySelector('.uxc'), off = () => { tip.classList.add('hide'); cur.innerHTML = ''; };
    box.onpointermove = box.onpointerdown = ev => {
      const p = Math.floor((ev.clientX - box.getBoundingClientRect().left - L) / pw * n); let i = -1;
      if (p >= 0 && p < n) for (let d = 0; d <= (gap ? 9 : 0) && i < 0; d++) i = v[p - d] != null ? p - d : v[p + d] != null ? p + d : -1;   // точки BMS редкие — берём ближайшую
      if (i < 0) { off(); return; }
      const x = X(i + .5), o = out(v[i]);
      cur.innerHTML = `<line x1=${x} x2=${x} y1=${TP} y2=${TP + ph} class=uscr />` + (o ? '' : `<circle cx=${x} cy=${Y(v[i])} r=4 fill="${col}" class=usdot />`);
      tip.innerHTML = `<b>${o ? t.us_out : usNum(v[i], dec) + (/soc$/.test(k) ? ' %' : ' ' + (cfg.lang === 'en' ? 'V' : 'В'))}</b> · ${P.lbl(i)}`;
      tip.classList.remove('hide'); tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x < W / 2 ? x + 12 : x - tip.offsetWidth - 12)) + 'px';
    };
    box.onpointerleave = off;
  }

  function usRender() {
    const t = UT, d0 = dev(), hh = histOf(d0.id); usData = hh && hh.h; usErr = usData ? '' : HR.err;
    txt('us-upd', usData ? `${T('updated')}: ${new Date(hh.at).toLocaleString(usLoc(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${HR.err && HR.id === d0.id ? ' · ' + T('us_noans') : ''}` : '');
    document.querySelectorAll('[data-usm]').forEach(b => { const on = b.dataset.usm === usMode; b.classList.toggle('cur', on); b.setAttribute('aria-pressed', on); });
    const box = $('us-chart');
    if (!usData) { box.innerHTML = `<div class=usmsg>${usErr ? t[usErr] : !isUp(d0) ? t.mq_off : t.us_load_}</div>`; ['us-prev', 'us-next', 'us-csv'].forEach(i => { $(i).disabled = true; }); $('us-tiles').innerHTML = $('us-x').innerHTML = $('us-table').innerHTML = $('us-note').textContent = $('us-sub').textContent = ''; $('us-title').textContent = '—'; return; }
    const P = usView = usPeriod(), on = usOn[usMode];
    $('us-csv').disabled = false; $('us-prev').disabled = usOff >= P.max; $('us-next').disabled = usOff <= 0;
    $('us-title').textContent = P.title; $('us-sub').textContent = P.sub;
    $('us-tiles').innerHTML = US.map(([k, col], i) => `<button type=button data-uss=${k} class="${on.includes(k) ? '' : 'off'}" aria-pressed=${on.includes(k)}><span><i style="background:${col}"></i>${t['us_' + k]}</span><b>${usKwh(P.total && P.total[i])}<small> ${t.us_kwh}</small></b></button>`).join('');
    document.querySelectorAll('[data-uss]').forEach(b => b.onclick = () => {
      const k = b.dataset.uss, a = usOn[usMode]; usOn[usMode] = a.includes(k) ? a.filter(x => x !== k) : [...a, k];
      try { localStorage.setItem('sf_use_on', JSON.stringify(usOn)); } catch (e) {}
      usRender(); document.querySelector(`[data-uss=${k}]`).focus({preventScroll: true});
    });
    // график
    const ser = US.map(([k, col], i) => ({k, col, i})).filter(s => on.includes(s.k)), n = P.rows.length;
    const has = P.rows.some(r => r), vals = P.rows.flatMap(r => r ? ser.map(s => r[s.i] || 0) : []);
    $('us-note').textContent = has && !usData.days.length ? t.us_new : '';
    const W = Math.max(240, box.clientWidth), H = 230, L = 34, R = 8, TP = 10, B = 24, pw = W - L - R, ph = H - TP - B;
    const mx = Math.max(...vals, P.line ? .5 : 1), raw = mx / 4, e10 = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(x => x * e10).find(x => x >= raw - 1e-9), top = st * Math.ceil(mx / st - 1e-9);
    const X = v => L + v / n * pw, Y = v => TP + ph - v / top * ph, dg = st < .1 ? 2 : st % 1 ? 1 + (st * 10 % 1 > 1e-6) : 0;
    let g = '';
    for (let v = 0; v <= top + 1e-9; v += st) g += `<line x1=${L} x2=${W - R} y1=${Y(v)} y2=${Y(v)} class=${v ? 'usgl' : 'usax'} /><text x=${L - 5} y=${Y(v) + 4} text-anchor=end>${usNum(v, dg)}</text>`;
    P.ticks.forEach(([x, s], i) => { if (usMode === 'y' && W < 420 && i % 2) return; g += `<text x=${X(x)} y=${H - 6} text-anchor=${P.line ? (i ? i === P.ticks.length - 1 ? 'end' : 'middle' : 'start') : 'middle'}>${s}</text>`; });
    if (P.line) {
      ser.slice().reverse().forEach(s => {
        const segs = []; let c = null;
        P.rows.forEach((r, i) => { const v = r && r[s.i]; if (v == null) { c = null; return; } if (!c) segs.push(c = []); c.push([X(i + .5), Y(v)]); });
        segs.forEach(q => {
          if (q.length < 2) { g += `<circle cx=${q[0][0]} cy=${q[0][1]} r=2.5 fill="${s.col}" />`; return; }
          const p = q.map(a => a[0].toFixed(1) + ' ' + a[1].toFixed(1)).join('L');
          if (s.k === 'load') g += `<path d="M${p}L${q[q.length - 1][0].toFixed(1)} ${Y(0)}L${q[0][0].toFixed(1)} ${Y(0)}Z" fill="${s.col}" opacity=.12 />`;
          g += `<path d="M${p}" fill=none stroke="${s.col}" stroke-width=2 stroke-linejoin=round stroke-linecap=round />`;
        });
      });
    } else if (ser.length) {
      const slot = pw / n, gw = Math.min(slot * .8, ser.length * 24), gap = gw / ser.length > 6 ? 2 : gw / ser.length > 3 ? 1 : 0, bw = gw / ser.length - gap;
      P.rows.forEach((r, i) => r && ser.forEach((s, j) => {
        const v = r[s.i]; if (!(v > 0)) return;
        const x = X(i + .5) - gw / 2 + j * (bw + gap) + gap / 2, y = Math.min(Y(v), Y(0) - 1), h = Y(0) - y, q = Math.min(4, bw / 2, h);
        g += `<path d="M${x.toFixed(1)} ${Y(0)}v${(q - h).toFixed(1)}q0 ${-q} ${q} ${-q}h${(bw - 2 * q).toFixed(1)}q${q} 0 ${q} ${q}V${Y(0)}Z" fill="${s.col}" />`;
      }));
    }
    box.setAttribute('role', 'img'); box.setAttribute('aria-label', `${P.sub}, ${P.title}`);
    box.innerHTML = `<svg width=${W} height=${H} viewBox="0 0 ${W} ${H}">${g}<g id=us-cur></g></svg>${has ? '' : `<div class="usmsg over">${t.us_none}</div>`}<div class="ustip hide" id=us-tip></div>`;
    // подсказка под пальцем или мышью
    let idx = -1;
    const pick = i => {
      const tip = $('us-tip'), cur = $('us-cur'); if (!tip) return;
      idx = i; const r = P.rows[i];
      if (i < 0 || !r) { tip.classList.add('hide'); cur.innerHTML = ''; return; }
      const x = X(i + .5);
      cur.innerHTML = P.line ? `<line x1=${x} x2=${x} y1=${TP} y2=${Y(0)} class=uscr />` + ser.filter(s => r[s.i] != null).map(s => `<circle cx=${x} cy=${Y(r[s.i])} r=4 fill="${s.col}" class=usdot />`).join('')
        : `<rect x=${X(i)} y=${TP} width=${pw / n} height=${ph} class=usband />`;
      tip.innerHTML = `<b>${P.lbl(i)}</b>` + ser.map(s => `<div><span><i style="background:${s.col}"></i>${t['us_' + s.k]}</span><em>${usNum(r[s.i], P.dec)} ${P.unit}</em></div>`).join('');
      tip.classList.remove('hide');
      const tw = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(W - tw, x < W / 2 ? x + 12 : x - tw - 12)) + 'px';
    };
    const at = ev => { const q = box.getBoundingClientRect(); const i = Math.floor((ev.clientX - q.left - L) / pw * n); pick(i >= 0 && i < n ? i : -1); };
    box.onpointermove = box.onpointerdown = at; box.onpointerleave = () => pick(-1); box.onblur = () => pick(-1);
    box.onkeydown = ev => {
      const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0; if (!d) return; ev.preventDefault();
      let i = idx < 0 ? (d > 0 ? -1 : n) : idx; do i += d; while (i >= 0 && i < n && !P.rows[i]); if (i >= 0 && i < n) pick(i);
    };
    usExtra(P); const xs = P.x ? USX.filter(usSrc) : [];
    $('us-table').innerHTML = `<table><tr><th>${P.head}</th>${US.map(([k]) => `<th>${t['us_' + k]}</th>`).join('')}${xs.map(s => `<th>${t['us_x' + s[0]]}</th>`).join('')}</tr>${P.rows.map((r, i) => r || (P.x && P.x[i]) ? `<tr><td>${P.csv(i)}</td>${(r || US.map(() => null)).map(v => `<td>${usNum(v, 2)}</td>`).join('')}${xs.map(s => `<td>${usNum(usXv(P, i, s), s[3])}</td>`).join('')}</tr>` : '').join('')}</table><p class=note>${P.unit}</p>`;
  }
  function usInit() {
    $('us-seg').innerHTML = [['d', 'us_day'], ['m', 'us_month'], ['y', 'us_year']].map(([k, n]) => `<button type="button" data-usm="${k}">${esc(T(n))}</button>`).join('');
    document.querySelectorAll('[data-usm]').forEach(b => b.onclick = () => { usMode = b.dataset.usm; usOff = 0; usRender(); });
    $('us-prev').setAttribute('aria-label', T('us_prev')); $('us-next').setAttribute('aria-label', T('us_next'));
    $('us-prev').onclick = () => { usOff++; usRender(); }; $('us-next').onclick = () => { usOff--; usRender(); };
    $('us-get').onclick = () => { HR.err = ''; HR.tries = 0; if (HR.id !== dev().id) HR.id = dev().id; histAsk(); if (cfg.demo) return; usRender(); };
    $('us-csv').onclick = () => {
      const P = usView, t = UT; if (!P) return; const xs = P.x ? USX.filter(usSrc) : [];
      const txt = [[P.head, ...US.map(([k]) => `${t['us_' + k]}, ${P.unit}`), ...xs.map(s => t['us_x' + s[0]])], ...P.rows.map((r, i) => (r || (P.x && P.x[i])) && [P.csv(i), ...(r || US.map(() => null)).map(v => v == null ? '' : v.toFixed(3).replace('.', ',')), ...xs.map(s => { const v = usXv(P, i, s); return v == null ? '' : String(v).replace('.', ','); })]).filter(Boolean)].map(r => r.map(c => `"${c}"`).join(';')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + txt], {type: 'text/csv'})); a.download = `energy-${P.file}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
  }
  let usRs = 0; addEventListener('resize', () => { clearTimeout(usRs); usRs = setTimeout(() => { if (view === 'use') usRender(); }, 150); });

  function render() {
    const dv = dev(); if (!dv) return;
    const d = st(dv.id), v = vals(d), age = d.ts ? Math.round((Date.now() - d.ts) / 1000) : null;
    const mq = conn(dv).mq;
    // статус в шапке
    let cls = 'wait', s = T('mq_conn');
    if (cfg.demo) { cls = 'on'; s = T('demo'); }
    else if (mq === 'auth') { cls = 'off'; s = T('mq_auth'); }
    else if (mq === 'err') { cls = 'off'; s = T('mq_err'); }
    else if (mq === 'off') { cls = 'off'; s = T('mq_off'); }
    else if (mq === 'on') {
      if (d.on === 'offline') { cls = 'off'; s = T('offline'); }
      else if (age !== null && age < 45) { cls = 'on'; s = `${T('online')} · ${age} ${T('s_ago')}`; }
      else { cls = 'wait'; s = age === null ? '…' : `${age} ${T('s_ago')}`; }
    }
    $('sdot').className = 'dot ' + cls; txt('stxt', s);
    // баннер
    const bn = $('bn'); let b = null;
    if (cfg.demo) b = ['info', T('demo_on')];
    else if (!cred(dv).user || !dv.p) b = ['info', T('nocfg')];
    else if (d.on === 'offline') b = ['bad', T('offline')];
    else if (mq === 'on' && (age === null || age > 60)) b = ['info', T('nodata')];
    else if (d.j.inv_ok === 0) b = ['bad', T('nolink')];
    else if (v.gridOk === false) b = ['bad', T('light_off_b')];
    else if (glOver(d)) b = ['bad', T('gl_over_b')];
    bn.className = 'banner' + (b ? ' ' + b[0] : ' hide'); bn.textContent = b ? b[1] : '';
    if (view === 'flow') { renderFlow(d, v); renderBmsFlow(d, v); renderLog(); }
    if (view === 'data') renderData(d, v);
    if (view === 'ctl') renderCtl(d);
    histTick(); bmsTick(); appTick();
  }

  // ---------- MQTT ----------
  const TXT = new Set(['command_answer', 'update_result', 'firmware_version', 'firmware_board', 'grid_limit_state', 'bms_state', 'bms_errors']);
  function onMsg(key, topic, buf, pkt) {
    const msg = buf.toString();
    for (const dv of cfg.devs) {
      const p = dv.p; if (!p || credKey(dv) !== key || !topic.startsWith(p + '/')) continue;
      const d = st(dv.id), parts = topic.slice(p.length + 1).split('/');
      // ESPHome публикует текстовые датчики в <p>/sensor/…, а не в <p>/text_sensor/…
      if (parts[0] === 'sensor' && parts[2] === 'state' && (TXT.has(parts[1]) || (msg && num(msg) === null))) parts[0] = 'text_sensor';
      const r = parts.join('/');
      if (r === 'state') { try { d.j = JSON.parse(msg); d.ts = Date.now(); ampSync(dv); if (!(pkt && pkt.retain)) gridLog(dv, vals(d).gridOk, d.ts); } catch (e) { } }
      else if (r === 'status') d.on = msg;
      else if (r === 'history/data') { onHist(dv, msg); continue; }
      else if (parts[0] === 'app' && parts.length === 2) { appMsg(d, parts[1], msg); if (parts[1] === 'log') continue; }
      else if (r === 'grid_log') d.gl = boardLog(msg);
      else if (r === 'breaker') { try { const x = JSON.parse(msg); if (x && typeof x === 'object') d.br = { ...x, at: Date.now() }; } catch (e) { } }
      // во время установки плата молчит; если она снова прислала состояние со старой версией — установить не удалось
      else if (r === 'update/firmware/state') { try { d.fu = JSON.parse(msg) || {}; } catch (e) { d.fu = {}; } const w = d.fw; if (w && w.busy === 'fw_s2' && !(pkt && pkt.retain) && Date.now() - w.at > 5000 && d.fu.installed_version && d.fu.installed_version === d.t.firmware_version) w.bad = w.bad || Date.now(); }
      else if (parts[0] === 'sensor' && parts[2] === 'state') { d.s[parts[1]] = num(msg); if (parts[1] === 'bms_data_age') d.bmsT = Date.now(); }
      else if (parts[0] === 'switch' && parts[2] === 'state') { const was = glOn(d); d.sw[parts[1]] = msg; if (was !== glOn(d) && dv === dev() && view === 'ctl') renderAmps(); }
      else if (parts[0] === 'number' && parts[2] === 'state') d.n[parts[1]] = num(msg);
      else if (parts[0] === 'binary_sensor' && parts[2] === 'state') d.b[parts[1]] = msg;
      else if (parts[0] === 'select' && parts[2] === 'state') { d.sel[parts[1]] = msg; if (/charging_current$/.test(parts[1])) ampSync(dv); }
      else if (parts[0] === 'text_sensor' && parts[1] !== 'command_answer' && parts[2] === 'state') {
        d.t[parts[1]] = msg;
        // итог прошлого обновления плата тоже повторяет, поэтому ждём сначала run, потом причину неудачи
        const w = d.fw; if (parts[1] === 'update_result' && w && w.busy && !(pkt && pkt.retain)) { if (msg === 'run') w.run = 1; else if (w.run && msg !== 'idle') w.res = msg; }
      }
      else if (r === 'text_sensor/command_answer/state') { d.ans = msg; if (wait && wait.p === dv.id && msg) wait.f(msg); }
      if (dv === dev()) render();
    }
  }
  function connect() {
    for (const o of conns.values()) if (o.c) { try { o.c.end(true); } catch (e) { } }
    conns = new Map();
    if (cfg.demo || !cfg.url || typeof mqtt === 'undefined') { render(); return; }
    for (const dv of cfg.devs) if (dv.p && cred(dv).user && !conns.has(credKey(dv))) open(dv);
    render();
  }
  function open(first) {
    const key = credKey(first), { user, pass } = cred(first), o = { c: null, mq: 'conn' };
    conns.set(key, o);
    const set = m => { o.mq = m; if (conns.get(key) === o) render(); };
    try {
      o.c = mqtt.connect(cfg.url, {
        username: user, password: pass, clientId: 'solarflow-' + Math.random().toString(16).slice(2, 10),
        keepalive: 30, reconnectPeriod: 5000, connectTimeout: 15000, clean: true, protocolVersion: 4
      });
    } catch (e) { o.mq = 'err'; return; }
    o.c.on('connect', () => {
      const subs = new Set();
      for (const dv of cfg.devs) if (dv.p && credKey(dv) === key) for (const s of ['state', 'status', 'grid_log', 'breaker', 'app/state', 'app/found', 'app/meta', 'app/log', 'history/data', 'sensor/+/state', 'select/+/state', 'switch/+/state', 'binary_sensor/+/state', 'text_sensor/+/state', 'number/+/state', 'update/+/state']) subs.add(`${dv.p}/${s}`);
      if (subs.size) o.c.subscribe([...subs], { qos: 0 });
      set('on');
    });
    o.c.on('message', (t, b, k) => { if (conns.get(key) === o) onMsg(key, t, b, k); });
    // «токен отклонён» держим на экране, пока подключение не удастся
    o.c.on('reconnect', () => { if (o.mq !== 'auth') set('conn'); });
    o.c.on('offline', () => { if (o.mq !== 'auth') set('off'); });
    o.c.on('error', e => set(e && (e.code === 4 || e.code === 5) ? 'auth' : 'err'));
  }

  // ---------- демо ----------
  let demoT = null;
  function demoTick() {
    for (const dv of cfg.devs) {
      const d = st(dv.id), t = Date.now() / 1000, pv = Math.max(0, 1800 + 600 * Math.sin(t / 40)), load = 900 + 300 * Math.sin(t / 17);
      const batA = (pv - load) / 26.4, gridOk = Math.sin(t / 90) > -0.6;
      d.j = { grid_v: gridOk ? 229.8 : 0, grid_hz: gridOk ? 50 : 0, out_v: 230.1, out_hz: 50, out_w: Math.round(load), out_va: Math.round(load * 1.08), load_pct: Math.round(load / 42),
        bus_v: 392, bat_v: 26.4 + batA / 40, bat_a: +batA.toFixed(1), bat_chg_a: Math.max(batA, 0), bat_dis_a: Math.max(-batA, 0), bat_pct: 78, temp_c: 41,
        pv_v: 96.5, pv_a: +(pv / 96.5).toFixed(1), pv_w: Math.round(pv), mode: gridOk ? 'Line' : 'Battery', out_prio: d.sel.output_priority || 'Solar (SUB)',
        chg_prio: d.sel.charger_priority || 'Solar first', solar_charging: pv > load, grid_charging: false, grid_fail: !gridOk, grid_ok: gridOk ? 1 : 0, warnings: false, faults: false };
      Object.assign(d.s, { daily_pv_energy: 6.42, daily_grid_energy: 1.18, daily_load_energy: 5.37, daily_charge_energy: 2.9, daily_discharge_energy: 1.75,
        bms_soc: 78, bms_capacity: 81.9, bms_voltage: 26.4, bms_current: +batA.toFixed(1), bms_power: Math.round(batA * 26.4), bms_t1: 24, bms_t2: 26, bms_cells: 8, bms_cycles: 84, bms_min_cell: 3.298, bms_max_cell: 3.304, bms_cell_delta: .006, bms_data_age: 95 });
      for (let i = 1; i < 9; i++) d.s['bms_cell_' + i] = 3.297 + i * .0008;
      d.bmsT = Date.now(); d.sel.bms_interval = d.sel.bms_interval || '30min'; d.sel.bms_type = d.sel.bms_type || 'JK'; d.t.bms_state = 'ok';
      d.b = { bms_charge_mos: 'ON', bms_discharge_mos: 'ON', bms_balancing: 'OFF' };
      d.sw.grid_limit = d.sw.grid_limit || 'ON'; d.n = { grid_power_limit: 5000, grid_limit_margin: 500, grid_limit_delay: 180, grid_charge_ceiling: 60, ...d.n };
      d.br = { st: 'ok', src: 'wifi', en: 1, on: 1, ovp: 2650, lvp: 1750, ocp: 1000, opp: 26500, al: 'off', kwh: 1568.6, hz: 50, pf: .97, t: 33, ...d.br, v: gridOk ? 229.8 : 0, a: +(load / 230).toFixed(2), w: Math.round(load), at: Date.now() };
      if (!d.br.on) d.br.a = d.br.w = 0;
      if (!d.ap) {
        d.ap = { v: 1, r: '', hist: 1, bms: 'C8:47:80:12:34:56', bk: { st: 'ok', poll: 1, ctl: 1, rem: 1, wifi: 1, addr: '', lan: { id: 'bf0123456789abcdefgh', ip: '192.168.1.50', v: 34, k: 1 }, set: '9=0;101=432;102=8120;107=1;108=6;109=2;110=30;111=1;112=0;116=0;117=1;125=5;126=1;136=0;137=1;138=2;139=0;140=0;143=10' } };
        Object.assign(d.sel, { input_voltage_range: 'UPS', battery_source: 'BMS', protocol_mode: 'Auto', uart_tx_pin: 'GPIO18', uart_rx_pin: 'GPIO17' }); d.t.protocol = 'PI30 · 2400';
        Object.assign(d.sw, { buzzer: 'ON', overload_bypass: 'OFF', power_saving: 'OFF', lcd_return_to_default: 'ON', overload_restart: 'ON', over_temperature_restart: 'ON', backlight: 'ON', alarm_on_source_loss: 'ON', fault_code_record: 'ON', debug_log: 'OFF' });
        d.n = { ...d.n, battery_bulk_voltage: 28.2, battery_float_voltage: 27, 'battery_cut-off_voltage': 22, battery_back_to_grid_voltage: 23, battery_back_to_discharge_voltage: 27 };
        d.meta = { 'select/protocol_mode': ['Auto', 'PI30', 'Modbus', 'PI18'], 'select/uart_tx_pin': ['GPIO17', 'GPIO18'], 'select/uart_rx_pin': ['GPIO17', 'GPIO18'], 'number/battery_bulk_voltage': [24, 29.2, .1] };
        d.log = '[D][uart_debug] <<< "QPIGS"\n[D][uart_debug] >>> "(230.0 50.0 …"\n';
      }
      d.t.firmware_board = 's3'; d.t.firmware_version = d.t.firmware_version || '1.12.1';
      d.t.grid_limit_state = d.sw.grid_limit === 'ON' ? gridOk ? 'full' : 'outage' : 'off'; d.s.grid_limit_changes = 7;
      d.on = 'online'; d.ts = Date.now();
    }
    render();
  }
  function setDemo(on) {
    cfg.demo = on; saveCfg(); clearInterval(demoT);
    if (on) { demoTick(); demoT = setInterval(demoTick, 2000); } else { for (const k in D) delete D[k]; }
    $('demo').classList.toggle('red', on); connect();
  }

  // ---------- настройки: форма ----------
  function devRow(dv, i) {
    return `<div class="devrow" data-i="${i}" style="grid-template-areas:'n p x' 'k k x'">
      <input class="in" style="grid-area:n" data-f="n" aria-label="${esc(T('name'))}" placeholder="${esc(T('name'))}" value="${esc(dv.n)}">
      <input class="in" style="grid-area:p" data-f="p" aria-label="${esc(T('prefix'))}" placeholder="${esc(T('prefix'))}" value="${esc(dv.p)}" autocapitalize="off" spellcheck="false">
      <input class="in" style="grid-area:k" data-f="k" type="password" aria-label="${esc(T('tok'))}" placeholder="${esc(T('tok'))}" value="${esc(dv.k || '')}" autocomplete="new-password" spellcheck="false">
      <button type="button" style="grid-area:x" data-del="${i}" aria-label="delete">×</button></div>`;
  }
  let draft = [];
  function fillSettings() {
    $('s-url').value = cfg.url; $('s-user').value = cfg.user; $('s-pass').value = cfg.pass;
    draft = cfg.devs.map(x => ({ ...x }));
    drawDevs();
  }
  function readDevs() {
    document.querySelectorAll('.devrow').forEach(r => { const d = draft[+r.dataset.i]; r.querySelectorAll('[data-f]').forEach(e => d[e.dataset.f] = e.value.trim()); });
  }
  function drawDevs() { $('devs').innerHTML = draft.map(devRow).join(''); }
  function fillDevSelect() {
    $('dev').innerHTML = cfg.devs.map((d, i) => `<option value="${i}"${i === cfg.cur ? ' selected' : ''}>${esc(d.n || d.p || '—')}</option>`).join('');
  }
  function applyLang() {
    document.documentElement.lang = cfg.lang === 'uk' ? 'uk' : cfg.lang;
    document.querySelectorAll('[data-t]').forEach(e => e.textContent = T(e.dataset.t));
    document.querySelectorAll('[data-w]').forEach(e => e.textContent = W(e.dataset.w));
    $('langs').innerHTML = [['ru', 'Русский'], ['uk', 'Українська'], ['en', 'English']].map(([k, n]) => `<button type="button" data-l="${k}" class="${k === cfg.lang ? 'cur' : ''}">${n}</button>`).join('');
    buildFlow(); renderQuick(); renderUi(); renderAmps(); renderUp(); usInit(); render();
  }

  // ---------- обновление приложения ----------
  let upVer = 0, upBusy = false, upMsg = '', upAt = 0;
  const verOf = t => +((/const APP_VER = (\d+)/.exec(t) || [])[1] || 0);
  function renderUp() {
    $('up').classList.toggle('hide', !(upVer > APP_VER));
    $('uptxt').textContent = upMsg && upVer > APP_VER ? T(upMsg) : T('up_new').replace('{v}', upVer);
    $('upgo').textContent = T(upBusy ? 'up_wait' : 'up_do'); $('upgo').disabled = upBusy;
    $('upver').textContent = T('up_ver').replace('{v}', APP_VER) + (upMsg && !(upVer > APP_VER) ? ' · ' + T(upMsg) : '');
  }
  async function upCheck(manual) {
    if (upBusy || (!manual && Date.now() - upAt < 300000)) return;
    upAt = Date.now();
    try {
      const q = await fetch('app.js', { cache: 'no-store' }), v = q.ok ? verOf(await q.text()) : 0;
      if (!v) throw 0;
      upVer = v; upMsg = manual && v <= APP_VER ? 'up_last' : '';
    } catch (e) { if (manual) upMsg = 'up_err'; }
    renderUp();
  }
  async function upGo() {
    if (upBusy) return;
    upBusy = true; upMsg = ''; renderUp();
    try {
      // качаем файлы мимо кэша браузера, чтобы после перезапуска открылась именно новая версия
      const rs = await Promise.all(['app.js', './', 'index.html', 'mqtt.min.js', 'manifest.webmanifest'].map(f => fetch(f, { cache: 'reload' })));
      if (rs.some(x => !x.ok) || verOf(await rs[0].text()) <= APP_VER) throw 0;
      if ('serviceWorker' in navigator) { const g = await navigator.serviceWorker.getRegistration(); if (g) await g.update().catch(() => { }); }
      location.reload();
    } catch (e) { upBusy = false; upMsg = 'up_fail'; renderUp(); }
  }

  // ---------- события ----------
  $('upgo').addEventListener('click', upGo);
  $('fw-go').addEventListener('click', fwGo);
  $('fw-chk').addEventListener('click', () => { const d = st(dev().id), b = fwBoard(d); if (d.fw && !d.fw.busy) d.fw.msg = ''; if (b) fwLoad(b); });
  $('lgmore').addEventListener('click', () => { lgAll = !lgAll; renderLog(); });
  $('upchk').addEventListener('click', () => upCheck(true));
  document.querySelector('nav').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    view = b.dataset.v;
    document.querySelectorAll('nav button').forEach(x => x.classList.toggle('act', x === b));
    document.querySelectorAll('.view').forEach(x => x.classList.toggle('act', x.id === 'v-' + view));
    if (view === 'set') fillSettings();
    if (view === 'ctl') ampAuto();
    if (view === 'use') usRender();
    render(); scrollTo(0, 0);
  });
  $('dev').addEventListener('change', e => { cfg.cur = +e.target.value; saveCfg(); renderQuick(); renderUi(); usOff = 0; render(); if (view === 'ctl') ampAuto(); if (view === 'use') usRender(); });
  $('ui').addEventListener('change', e => {
    const k = e.target.dataset.ui; if (!k) return;
    const p = dev().id, h = { ...((cfg.hide || {})[p] || {}) };
    if (e.target.checked) delete h[k]; else h[k] = 1;
    cfg.hide = { ...(cfg.hide || {}), [p]: h }; saveCfg(); render();
  });
  $('us-on').addEventListener('change', e => { cfg.charts = e.target.checked; saveCfg(); navUse(); });
  $('v-ctl').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.o || b.dataset.c) {
      const val = b.dataset.o || b.dataset.c;
      if (b.classList.contains('cur')) return;
      if (!await ask(T('confirm_set').replace('{v}', val))) return;
      if (pub(`select/${b.dataset.o ? 'output_priority' : 'charger_priority'}/command`, val) === false) $('ans').textContent = T('mq_off');
    } else if (b.dataset.q) { $('cmdi').value = b.dataset.q; $('cmdi').focus(); }
  });
  $('bmsc').addEventListener('change', e => {
    const id = e.target.id, r = id === 'bmsint' ? pub('select/bms_interval/command', e.target.value) : id === 'bmstype' ? pub('select/bms_type/command', e.target.value) : id === 'bmson' ? pub('switch/bms_polling/command', e.target.checked ? 'ON' : 'OFF') : 0;
    if (r === false) { bmsSig = ''; renderBms(st(dev().id)); $('bmsc').querySelector('.note').textContent = T('mq_off'); }
  });
  $('bmsc').addEventListener('click', e => { if (e.target.id === 'bmsget' && pub('button/bms_refresh/command', 'PRESS') === false) $('bmsc').querySelector('.note').textContent = T('mq_off'); });
  $('glc').addEventListener('input', e => { if (e.target.id !== 'gl-on') { glDirty = true; st(dev().id).glMsg = ''; } });
  for (const id of ['brx', 'bmsx', 'invc', 'prc', 'brdc']) {
    const el = $(id);
    el.addEventListener('click', e => { const b = e.target.closest('button[data-x]'); if (b) xAct(b.dataset.x, b); });
    el.addEventListener('change', e => { if (e.target.dataset.x) xAct(e.target.dataset.x, e.target); });
    el.addEventListener('input', e => { const k = e.target.dataset.xn; if (k) xo()[k] = e.target.value; });
    el.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.xd; if (k) X.open[k] = e.target.open; }, true);
  }
  $('brc').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'br-go') brRelay(); else if (b.dataset.br) brLimit(b.dataset.br); });
  $('brc').addEventListener('input', e => { const k = e.target.id.slice(3); if (BR.some(q => q[0] === k)) { brDirty.add(k); st(dev().id).brMsg = ''; } });
  $('glc').addEventListener('change', e => { if (e.target.id === 'gl-on') glToggle(e.target.checked); });
  $('glc').addEventListener('click', e => { if (e.target.id === 'gl-save') glSave(); });
  $('ampread').addEventListener('click', ampLoad);
  $('amps').addEventListener('change', e => { const k = e.target.dataset.amp; if (k) ampSet(k, +e.target.value); });
  $('cmdf').addEventListener('submit', async e => {
    e.preventDefault(); if (ampBusy) return;
    const c = $('cmdi').value.trim(); if (!c) return;
    if (/^(P|W\s|M|F|MUCHGC|MCHGC|MNCHGC|PCVV|PBFT|PBCV|PBDV|PSDV|PGR|POP|PCP)/.test(c) && !await ask(T('confirm_cmd').replace('{v}', c))) return;
    st(dev().id).ans = '';
    $('ans').textContent = pub('text/command/command', c) === false ? T('mq_off') : T('sent');
  });
  $('adddev').addEventListener('click', () => { readDevs(); draft.push({ n: '', p: '', t: 'pi' }); drawDevs(); });
  $('devs').addEventListener('click', e => { const i = e.target.dataset.del; if (i === undefined) return; readDevs(); draft.splice(+i, 1); drawDevs(); });
  $('setf').addEventListener('submit', e => {
    e.preventDefault(); readDevs();
    cfg.url = $('s-url').value.trim() || 'wss://mqtt.flespi.io';
    cfg.user = $('s-user').value.trim(); cfg.pass = $('s-pass').value;
    cfg.devs = draft.filter(d => d.p).map(d => ({ n: d.n || d.p, p: d.p.replace(/\/+$/, ''), t: d.t === 'pm' ? 'pm' : 'pi', k: d.k || '', id: d.id }));
    if (!cfg.devs.length) cfg.devs = [{ n: '', p: '', t: 'pi' }];
    ensureIds();
    if (cfg.cur >= cfg.devs.length) cfg.cur = 0;
    for (const k in D) delete D[k];
    if (cfg.demo) { cfg.demo = false; clearInterval(demoT); $('demo').classList.remove('red'); }
    saveCfg(); fillDevSelect(); fillSettings(); renderQuick(); renderUi(); connect();
    document.querySelector('nav [data-v="flow"]').click();
  });
  $('demo').addEventListener('click', () => setDemo(!cfg.demo));
  $('langs').addEventListener('click', e => { const l = e.target.dataset.l; if (!l) return; cfg.lang = l; saveCfg(); applyLang(); if (view === 'set') { readDevs(); drawDevs(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { bmsOpenAt = Date.now(); upCheck(); } });
  setInterval(() => { if (!document.hidden) upCheck(); }, 1800000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !cfg.demo) for (const o of conns.values()) if (o.c && !o.c.connected) o.c.reconnect(); });
  setInterval(render, 1000);

  // ---------- старт ----------
  fillDevSelect(); applyLang(); navUse();
  if (cfg.demo) setDemo(true); else connect();
  upCheck();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
    navigator.serviceWorker.register('sw.js').catch(() => { });
}
