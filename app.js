(() => {
  'use strict';
  const config = window.SITE_CONFIG || {};
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const validServices = new Set(['general', 'buy', 'sell', 'exchange', 'check']);
  const allowedGoals = new Set(['consult_open', 'buyer_open', 'seller_open', 'exchange_open', 'check_open', 'phone_click', 'telegram_click', 'vk_click', 'lead_success']);
  const consentKey = 'shubartsov.analytics.v1';
  let analyticsLoaded = false;
  let analyticsAllowed = false;
  let submitting = false;
  let requestKey = null;
  let requestFingerprint = null;
  let previousFocus = null;

  const storage = {
    get() { try { return localStorage.getItem(consentKey); } catch { return null; } },
    set(value) { try { localStorage.setItem(consentKey, value); } catch { /* Выбор действует в текущем просмотре. */ } }
  };
  function goal(name) {
    if (allowedGoals.has(name) && analyticsAllowed && analyticsLoaded && typeof window.ym === 'function') {
      window.ym(config.metrikaId, 'reachGoal', name);
    }
  }
  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    previousFocus = document.activeElement;
    dialog.showModal();
    document.body.classList.add('modal-open');
  }
  $$('dialog').forEach((dialog) => {
    dialog.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', (event) => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    });
    dialog.addEventListener('close', () => {
      document.body.classList.remove('modal-open');
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    });
  });

  // Контакты берутся из одного публичного файла, без секретов.
  const phone = /^\+\d{10,15}$/.test(config.phone || '') ? config.phone : '+79113502019';
  const telegram = /^https:\/\/t\.me\/[a-zA-Z0-9_]{5,32}$/.test(config.telegram || '') ? config.telegram : 'https://t.me/shubartsov';
  const vk = /^https:\/\/(?:vk\.ru|vk\.com)\/[a-zA-Z0-9_.]{2,64}$/.test(config.vk || '') ? config.vk : 'https://vk.ru/andreyshubartsov';
  $$('[data-contact="phone"]').forEach((link) => {
    link.href = `tel:${phone}`;
    if (link.matches('.header-phone, .footer-phone, .contact-phone')) link.textContent = config.phoneDisplay || phone;
    if (link.classList.contains('dialog-phone')) link.textContent = `Позвонить ${config.phoneDisplay || phone}`;
    link.addEventListener('click', () => goal('phone_click'));
  });
  $$('[data-contact="telegram"]').forEach((link) => {
    link.href = telegram;
    link.addEventListener('click', () => goal('telegram_click'));
  });
  $$('[data-contact="vk"]').forEach((link) => {
    link.href = vk;
    link.addEventListener('click', () => goal('vk_click'));
  });
  $('#year').textContent = String(new Date().getFullYear());

  // Черновики не выдаются за отзывы и кейсы. Перед запуском их можно скрыть одним флагом.
  if (config.showDraftContent !== true) {
    $$('[data-draft]').forEach((item) => { item.hidden = true; });
    $$('.draft-explanation').forEach((item) => { item.hidden = true; });
    $$('[data-draft-section]').forEach((section) => {
      section.hidden = !section.querySelector('article:not([hidden])');
    });
    $$('[data-draft-nav]').forEach((link) => {
      const section = document.getElementById(link.hash.slice(1));
      link.hidden = !section || section.hidden;
    });
  }

  const menuToggle = $('.menu-toggle');
  const mobileMenu = $('#mobile-menu');
  function closeMenu() {
    mobileMenu.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
  }
  menuToggle.addEventListener('click', () => {
    const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
    mobileMenu.hidden = expanded;
    menuToggle.setAttribute('aria-expanded', String(!expanded));
    menuToggle.setAttribute('aria-label', expanded ? 'Открыть меню' : 'Закрыть меню');
  });
  mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });
  document.addEventListener('click', (event) => { if (!event.target.closest('.header')) closeMenu(); });
  window.matchMedia('(min-width:901px)').addEventListener('change', (event) => { if (event.matches) closeMenu(); });

  function endpointURL() {
    if (!config.leadEndpoint) return null;
    try {
      const url = new URL(config.leadEndpoint, location.href);
      const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      return url.protocol === 'https:' || (local && url.protocol === 'http:') ? url.href : null;
    } catch { return null; }
  }
  const endpoint = endpointURL();
  const formReady = Boolean(endpoint && config.privacyReady === true);
  const form = $('#lead-form');
  const formStatus = $('#form-status');
  $('#lead-fields').disabled = !formReady;
  $('#form-preview-note').hidden = formReady;
  $('#callback-option').hidden = !formReady;
  $('.form-bottom-note').hidden = !formReady;
  $('.form-disabled-link').hidden = formReady;
  if (!formReady) {
    $('.contact-form-panel').hidden = config.showDraftContent !== true;
    $('.contact-section').classList.toggle('contact-direct', config.showDraftContent !== true);
  }
  const serviceCopy = {
    general: ['Начнём с разговора', 'Можно рассказать о ситуации в целом или задать один вопрос.'],
    buy: ['Обсудим покупку', 'Расскажите о желаемой квартире, районе и примерном бюджете.'],
    sell: ['Обсудим продажу', 'Расскажите о квартире, ваших планах и желаемых сроках.'],
    exchange: ['Спланируем переезд', 'Обсудим продажу вашей квартиры и покупку следующей в одном плане.'],
    check: ['Обсудим проверку', 'Пришлите ссылку на найденную квартиру. Определим, какие документы понадобятся для проверки.']
  };
  $$('[data-consult]').forEach((button) => button.addEventListener('click', () => {
    const service = validServices.has(button.dataset.consult) ? button.dataset.consult : 'general';
    if (!submitting) {
      $('#service').value = service;
      if (formReady) {
        form.hidden = false;
        $('#form-success').hidden = true;
        $('.form-bottom-note').hidden = false;
      }
      formStatus.textContent = '';
      formStatus.classList.remove('error');
    }
    $('#dialog-title').textContent = serviceCopy[service][0];
    $('#dialog-context').textContent = serviceCopy[service][1];
    openDialog($('#consult-dialog'));
    goal({ buy: 'buyer_open', sell: 'seller_open', exchange: 'exchange_open', check: 'check_open' }[service] || 'consult_open');
  }));
  $('#callback-option').addEventListener('click', () => {
    if (!formReady) return;
    $('#consult-dialog').close();
    $('#contact').scrollIntoView({ behavior: 'instant', block: 'start' });
    $('#phone').focus({ preventScroll: true });
  });
  $('#phone').addEventListener('input', () => $('#phone').setCustomValidity(''));
  function normalizePhone(value) {
    let digits = value.replace(/\D/g, '');
    if (digits.length === 11 && digits[0] === '8') digits = `7${digits.slice(1)}`;
    if (digits.length === 10) digits = `7${digits}`;
    return /^7\d{10}$/.test(digits) ? `+${digits}` : null;
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!formReady || submitting) return;
    const phoneValue = normalizePhone($('#phone').value);
    if (!phoneValue) {
      $('#phone').setCustomValidity('Укажите российский номер: +7 и ещё 10 цифр.');
      $('#phone').reportValidity();
      return;
    }
    if (!form.reportValidity()) return;
    const fingerprint = JSON.stringify([phoneValue, $('#service').value, $('#contact-time').value]);
    if (fingerprint !== requestFingerprint) {
      requestKey = crypto.randomUUID();
      requestFingerprint = fingerprint;
    }
    const payload = {
      phone: phoneValue,
      service: $('#service').value,
      contactTime: $('#contact-time').value,
      consent: true,
      privacyVersion: config.privacyVersion,
      idempotencyKey: requestKey,
      website: $('#website').value
    };
    submitting = true;
    const button = $('.form-submit');
    button.disabled = true;
    button.textContent = 'Отправляем…';
    form.setAttribute('aria-busy', 'true');
    formStatus.classList.remove('error');
    formStatus.textContent = 'Пожалуйста, подождите.';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!response.ok) throw new Error(response.status === 429 ? 'rate-limit' : 'request-failed');
      const result = await response.json();
      if (result.ok !== true || typeof result.requestId !== 'string' || !result.requestId) throw new Error('invalid-response');
      form.hidden = true;
      $('.form-bottom-note').hidden = true;
      $('#form-success').hidden = false;
      $('#form-success h3').focus();
      form.reset();
      requestKey = null;
      requestFingerprint = null;
      goal('lead_success');
    } catch (error) {
      formStatus.classList.add('error');
      formStatus.textContent = error.message === 'rate-limit'
        ? 'Слишком много попыток. Попробуйте позже или свяжитесь напрямую.'
        : 'Не удалось подтвердить отправку. Повторите попытку или свяжитесь напрямую: по телефону, в Telegram или ВКонтакте.';
    } finally {
      clearTimeout(timeout);
      submitting = false;
      button.disabled = false;
      button.textContent = 'Заказать обратный звонок';
      form.removeAttribute('aria-busy');
    }
  });

  // В Метрику уходят только названия заранее определённых событий.
  // Счётчик загружается после согласия, без Вебвизора и содержимого полей.
  const metrikaId = Number(config.metrikaId);
  const hasMetrika = Number.isSafeInteger(metrikaId) && metrikaId > 0;
  function loadAnalytics() {
    if (!hasMetrika || analyticsLoaded || !analyticsAllowed) return;
    analyticsLoaded = true;
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const script = document.createElement('script');
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    script.async = true;
    document.head.appendChild(script);
    window.ym(metrikaId, 'init', { defer: true, webvisor: false, clickmap: false, trackLinks: false, trackHash: false, accurateTrackBounce: true, sendTitle: false });
    const trackingURL = new URL(location.origin + location.pathname);
    const search = new URLSearchParams(location.search);
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      const value = search.get(key);
      if (value && /^[a-zA-Z0-9_-]{1,80}$/.test(value) && !/\d{10}/.test(value)) trackingURL.searchParams.set(key, value);
    }
    let referrer = '';
    try { referrer = document.referrer ? new URL(document.referrer).origin : ''; } catch { /* Нет корректного источника. */ }
    window.ym(metrikaId, 'hit', trackingURL.href, { referer: referrer, title: 'Андрей Шубарцов — риелтор в Пскове' });
  }
  function setAnalytics(allow) {
    analyticsAllowed = allow && hasMetrika;
    storage.set(allow ? 'allowed' : 'denied');
    $('#cookie-banner').hidden = true;
    if ($('#analytics-dialog').open) $('#analytics-dialog').close();
    if (analyticsAllowed) loadAnalytics();
    else if (analyticsLoaded && window.ym) {
      window.ym(metrikaId, 'destruct');
      analyticsLoaded = false;
      // Применяем отзыв согласия к уже загруженной библиотеке.
      location.reload();
    }
  }
  $$('[data-analytics]').forEach((button) => button.addEventListener('click', () => setAnalytics(button.dataset.analytics === 'allow')));
  $$('[data-open-analytics]').forEach((button) => button.addEventListener('click', () => openDialog($('#analytics-dialog'))));
  if (!hasMetrika) {
    $('#analytics-description').textContent = 'Сейчас Яндекс.Метрика не подключена. Сайт не загружает аналитические счётчики. Настройки появятся здесь после подключения аналитики.';
    $('.analytics-actions [data-analytics="allow"]').hidden = true;
    $('.analytics-actions [data-analytics="deny"]').textContent = 'Понятно';
  } else {
    const consent = storage.get();
    if (consent === 'allowed') { analyticsAllowed = true; loadAnalytics(); }
    else if (consent !== 'denied') $('#cookie-banner').hidden = false;
  }
})();
