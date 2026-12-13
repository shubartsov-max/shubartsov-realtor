/* Публичные настройки. Токены и пароли сюда добавлять нельзя. */
window.SITE_CONFIG = Object.freeze({
  phone: '+79113502019',
  phoneDisplay: '+7 (911) 350-20-19',
  telegram: 'https://t.me/shubartsov',
  vk: 'https://vk.ru/andreyshubartsov',
  // Макеты отзывов, кейсов и отключённой формы видны только в версии для просмотра.
  // После наполнения убрать data-draft с готовых карточек и выключить этот флаг.
  showDraftContent: true,
  // HTTPS-адрес отдельно размещённого обработчика из server/.
  leadEndpoint: '',
  // Включать после заполнения privacy.html и настройки места хранения заявок.
  privacyReady: false,
  privacyVersion: '2026-12-12',
  // Числовой ID счётчика. 0 — аналитика отключена.
  metrikaId: 0
});
