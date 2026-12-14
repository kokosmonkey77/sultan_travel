'use strict';

/* Sultan Travel — shared front-end utilities, chrome, i18n, animations. */
(function () {
  const LANGS = ['ru', 'en', 'ky'];
  const LANG_KEY = 'sultan_lang';
  const LOCALES = { ru: 'ru-RU', en: 'en-GB', ky: 'ky-KG' };
  const langListeners = new Set();
  let revealObserver = null;

  const dict = () => window.SULTAN_I18N || { ru: {}, en: {}, ky: {} };

  function getLang() {
    let saved = 'ru';
    try { saved = localStorage.getItem(LANG_KEY) || 'ru'; } catch { /* noop */ }
    if (!LANGS.includes(saved)) saved = 'ru';
    return saved;
  }

  let currentLang = getLang();

  function pluralSuffix(lang, n) {
    if (lang === 'ru') {
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) return 'one';
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'few';
      return 'many';
    }
    if (lang === 'en') return n === 1 ? 'one' : 'many';
    return 'many';
  }

  function t(key, vars) {
    const table = dict()[currentLang] || {};
    let lookup = key;
    if (vars && vars.n !== undefined) {
      const suffix = pluralSuffix(currentLang, Math.abs(Number(vars.n) || 0));
      if (table[`${key}.${suffix}`] !== undefined) lookup = `${key}.${suffix}`;
    }
    const fallback = (dict().ru || {})[lookup];
    let value = table[lookup] !== undefined ? table[lookup] : (fallback !== undefined ? fallback : lookup);
    if (vars && typeof value === 'string') {
      for (const [name, val] of Object.entries(vars)) {
        value = value.split(`{${name}}`).join(String(val));
      }
    }
    return value;
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(value) {
    const n = Math.round(Number(value) || 0);
    return '$' + n.toLocaleString('en-US');
  }

  function fmtDate(iso, opts) {
    if (!iso) return '';
    const date = new Date(`${iso}T12:00:00`);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat(LOCALES[currentLang] || 'ru-RU', {
      day: 'numeric', month: 'short', year: 'numeric', ...opts
    }).format(date);
  }

  function fmtDateShort(iso) {
    return fmtDate(iso, { year: undefined, month: 'short', day: 'numeric' });
  }

  function stars(count) {
    const n = Math.max(0, Math.min(5, Number(count) || 0));
    let html = '';
    for (let i = 1; i <= 5; i += 1) html += `<span class="${i <= n ? 'on' : ''}">★</span>`;
    return `<span class="stars" aria-label="${n} / 5">${html}</span>`;
  }

  function setLang(lang) {
    if (!LANGS.includes(lang) || lang === currentLang) {
      if (lang === currentLang) applyTranslations();
      return;
    }
    currentLang = lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch { /* noop */ }
    document.documentElement.lang = lang;
    applyTranslations();
    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      const active = btn.dataset.langBtn === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    langListeners.forEach((fn) => {
      try { fn(lang); } catch (err) { console.error(err); }
    });
    document.dispatchEvent(new CustomEvent('sultan:lang', { detail: { lang } }));
  }

  function onLang(fn) {
    langListeners.add(fn);
    return () => langListeners.delete(fn);
  }

  function applyTranslations(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
    });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', t(el.dataset.i18nAria));
    });
    root.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.setAttribute('title', t(el.dataset.i18nTitle));
    });
    const docKey = document.body && document.body.dataset.docTitle;
    if (docKey) document.title = t(docKey);
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function headerHtml() {
    return `
      <header class="site-header" data-site-header>
        <div class="container header-inner">
          <a class="brand" href="./index.html" aria-label="Sultan Travel">
            <span class="brand__mark" aria-hidden="true">
              <svg viewBox="0 0 44 44" fill="none">
                <path d="M22 3.2c-7.6 5.9-12 13.3-12 21.6V41h24V24.8c0-8.3-4.4-15.7-12-21.6Z" stroke="currentColor" stroke-width="1.1"/>
                <path d="M22 10.2V41M15.5 26.5h13" stroke="currentColor" stroke-width=".75" opacity=".7"/>
                <circle cx="22" cy="19.2" r="1.7" fill="currentColor"/>
              </svg>
            </span>
            <span class="brand__text">
              <span class="brand__name">SULTAN TRAVEL</span>
            </span>
          </a>

          <nav class="main-nav" aria-label="Primary">
            <a href="./destinations.html" data-i18n="nav.destinations" data-nav="destinations">Направления</a>
            <a href="./catalog.html" data-i18n="nav.packages" data-nav="catalog">Пакеты</a>
            <a href="./index.html#how" data-i18n="nav.how">Как это работает</a>
          </nav>

          <div class="header-actions">
            <div class="lang-switch" role="group" aria-label="Language">
              <button type="button" data-lang-btn="ru" aria-pressed="false">RU</button>
              <button type="button" data-lang-btn="en" aria-pressed="false">EN</button>
              <button type="button" data-lang-btn="ky" aria-pressed="false">KG</button>
            </div>
            <a class="btn btn-gold btn-sm header-cta" href="./catalog.html" data-i18n="nav.cta">Подобрать тур</a>
            <button class="menu-toggle" type="button" data-menu-toggle aria-label="Меню" aria-expanded="false">
              <span></span><span></span>
            </button>
          </div>
        </div>
      </header>

      <div class="mobile-overlay" data-mobile-overlay hidden></div>
      <aside class="mobile-menu" data-mobile-menu aria-hidden="true">
        <div class="mobile-menu__top">
          <a class="brand" href="./index.html" aria-label="Sultan Travel">
            <span class="brand__mark" aria-hidden="true">
              <svg viewBox="0 0 44 44" fill="none">
                <path d="M22 3.2c-7.6 5.9-12 13.3-12 21.6V41h24V24.8c0-8.3-4.4-15.7-12-21.6Z" stroke="currentColor" stroke-width="1.1"/>
                <path d="M22 10.2V41M15.5 26.5h13" stroke="currentColor" stroke-width=".75" opacity=".7"/>
                <circle cx="22" cy="19.2" r="1.7" fill="currentColor"/>
              </svg>
            </span>
            <span class="brand__text">
              <span class="brand__name">SULTAN TRAVEL</span>
            </span>
          </a>
          <button class="mobile-menu__close" type="button" data-menu-close aria-label="Закрыть">×</button>
        </div>
        <nav class="mobile-nav">
          <a href="./destinations.html" data-i18n="nav.destinations">Направления</a>
          <a href="./catalog.html" data-i18n="nav.packages">Пакеты</a>
          <a href="./index.html#how" data-i18n="nav.how">Как это работает</a>
        </nav>
        <div class="mobile-menu__bottom">
          <div class="lang-switch lang-switch--big" role="group" aria-label="Language">
            <button type="button" data-lang-btn="ru">RU</button>
            <button type="button" data-lang-btn="en">EN</button>
            <button type="button" data-lang-btn="ky">KG</button>
          </div>
          <a class="btn btn-gold" href="./catalog.html" data-i18n="nav.cta">Подобрать тур</a>
        </div>
      </aside>`;
  }

  function footerHtml() {
    return `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-top">
            <div class="footer-brand">
              <a class="brand brand--footer" href="./index.html" aria-label="Sultan Travel">
                <span class="brand__mark" aria-hidden="true">
                  <svg viewBox="0 0 44 44" fill="none">
                    <path d="M22 3.2c-7.6 5.9-12 13.3-12 21.6V41h24V24.8c0-8.3-4.4-15.7-12-21.6Z" stroke="currentColor" stroke-width="1.1"/>
                    <path d="M22 10.2V41M15.5 26.5h13" stroke="currentColor" stroke-width=".75" opacity=".7"/>
                    <circle cx="22" cy="19.2" r="1.7" fill="currentColor"/>
                  </svg>
                </span>
                <span class="brand__text">
                  <span class="brand__name">SULTAN TRAVEL</span>
                </span>
              </a>
              <p class="footer-tagline" data-i18n="footer.tagline">Путешествия с восточным гостеприимством</p>
              <p class="footer-about" data-i18n="footer.about">Авторские путешествия к любимым курортам.</p>
            </div>
            <div class="footer-col">
              <h4 data-i18n="footer.navTitle">Навигация</h4>
              <a href="./destinations.html" data-i18n="nav.destinations">Направления</a>
              <a href="./catalog.html" data-i18n="nav.packages">Пакеты</a>
              <a href="./index.html#how" data-i18n="nav.how">Как это работает</a>
            </div>
            <div class="footer-col">
              <h4 data-i18n="footer.contactsTitle">Контакты</h4>
              <a href="tel:+996990250955">+996 990 250 955</a>
            </div>
          </div>
          <div class="footer-bottom">
            <span data-i18n="footer.rights">© 2026 Sultan Travel. Все права защищены.</span>
          </div>
        </div>
      </footer>`;
  }

  function mountChrome() {
    const headerSlot = document.querySelector('[data-chrome-header]');
    if (headerSlot) headerSlot.innerHTML = headerHtml();
    const footerSlot = document.querySelector('[data-chrome-footer]');
    if (footerSlot) footerSlot.innerHTML = footerHtml();

    applyTranslations();

    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.langBtn === currentLang);
      btn.setAttribute('aria-pressed', btn.dataset.langBtn === currentLang ? 'true' : 'false');
      btn.addEventListener('click', () => setLang(btn.dataset.langBtn));
    });

    const header = document.querySelector('[data-site-header]');
    const solidStart = document.body.classList.contains('header-solid');
    if (solidStart && header) header.classList.add('is-scrolled');
    const onScroll = () => {
      if (!header) return;
      header.classList.toggle('is-scrolled', window.scrollY > 28 || solidStart);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const page = document.body.dataset.page;
    document.querySelectorAll('[data-nav]').forEach((link) => {
      if (link.dataset.nav === page) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'page');
      }
    });

    const toggle = document.querySelector('[data-menu-toggle]');
    const menu = document.querySelector('[data-mobile-menu]');
    const overlay = document.querySelector('[data-mobile-overlay]');
    const close = document.querySelector('[data-menu-close]');

    const setMenu = (open) => {
      document.body.classList.toggle('menu-open', open);
      if (menu) {
        menu.classList.toggle('is-open', open);
        menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      }
      if (overlay) overlay.hidden = !open;
      if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) document.querySelector('[data-menu-close]')?.focus();
    };

    toggle?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    close?.addEventListener('click', () => setMenu(false));
    overlay?.addEventListener('click', () => setMenu(false));
    menu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
    });

    observeReveals();
  }

  function observeReveals(root = document) {
    if (!('IntersectionObserver' in window)) {
      root.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-in'));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    }
    root.querySelectorAll('.reveal:not(.is-in)').forEach((el) => revealObserver.observe(el));
  }

  function initCounters() {
    const nodes = document.querySelectorAll('[data-count]');
    if (!nodes.length) return;
    const animate = (el) => {
      const target = Number(el.dataset.count);
      if (!Number.isFinite(target)) return;
      const suffix = el.dataset.suffix || '';
      const prefix = el.dataset.prefix || '';
      const start = performance.now();
      const duration = 1300;
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = Math.round(target * eased);
        el.textContent = `${prefix}${value}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      el.dataset.counted = '1';
    };
    if (!('IntersectionObserver' in window)) {
      nodes.forEach(animate);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !entry.target.dataset.counted) {
          animate(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    nodes.forEach((el) => io.observe(el));
  }

  function guardImages() {
    document.addEventListener('error', (event) => {
      const img = event.target;
      if (!(img instanceof HTMLImageElement)) return;
      if (!img.dataset.fallback) return;
      const holder = img.closest('.media, .offer-card__media, .figure, .admin-thumb');
      img.classList.add('is-broken');
      if (holder) holder.classList.add('has-broken-image');
    }, true);
  }

  function toast(message, type = 'success') {
    let host = document.querySelector('[data-toast-host]');
    if (!host) {
      host = document.createElement('div');
      host.setAttribute('data-toast-host', '');
      host.className = 'toast-host';
      document.body.appendChild(host);
    }
    const node = document.createElement('div');
    node.className = `toast toast--${type}`;
    node.innerHTML = `<span class="toast__dot"></span><span>${esc(message)}</span>`;
    host.appendChild(node);
    requestAnimationFrame(() => node.classList.add('is-in'));
    setTimeout(() => {
      node.classList.remove('is-in');
      setTimeout(() => node.remove(), 300);
    }, 3800);
  }

  async function api(path, options = {}) {
    if (options.signal && options.signal.aborted) throw new DOMException('Aborted', 'AbortError');
    if (options.method && options.method !== 'GET') throw new Error('Онлайн-бронирование отключено. Напишите нам в WhatsApp.');
    const url = new URL(path, window.location.href);
    const response = await fetch(new URL('./data/catalog.json', document.baseURI), { cache: 'no-cache' });
    if (!response.ok) throw new Error('Не удалось загрузить каталог предложений.');
    const catalog = await response.json();
    const activeOffers = (Array.isArray(catalog.offers) ? catalog.offers : []).filter((offer) => offer.status !== 'hidden');
    if (url.pathname.endsWith('/api/countries')) {
      const countries = (Array.isArray(catalog.countries) ? catalog.countries : []).map((country) => {
        const matches = activeOffers.filter((offer) => offer.country_code === country.code);
        return { ...country, offers_count: matches.length, min_price: matches.length ? Math.min(...matches.map((offer) => Number(offer.price) || 0)) : 0 };
      }).filter((country) => country.offers_count > 0);
      return { countries };
    }
    const offerMatch = url.pathname.match(/\/api\/offers\/(\d+)\/?$/);
    if (offerMatch) {
      const offer = activeOffers.find((item) => String(item.id) === offerMatch[1]);
      if (!offer) throw new Error('Пакет не найден.');
      return { offer };
    }
    if (url.pathname.endsWith('/api/offers')) {
      const params = url.searchParams;
      let offers = [...activeOffers];
      if (params.get('featured') === '1') offers = offers.filter((offer) => Number(offer.featured) === 1);
      if (params.get('country')) offers = offers.filter((offer) => offer.country_code === params.get('country'));
      if (params.get('q')) {
        const query = params.get('q').toLocaleLowerCase();
        offers = offers.filter((offer) => [offer.hotel, offer.resort_ru, offer.country_ru].some((value) => String(value || '').toLocaleLowerCase().includes(query)));
      }
      if (params.get('stars')) offers = offers.filter((offer) => Number(offer.stars) === Number(params.get('stars')));
      if (params.get('days')) {
        const ranges = { '3-5': [3, 5], '6-8': [6, 8], '9-12': [9, 12], '13+': [13, 60] };
        const range = ranges[params.get('days')];
        if (range) offers = offers.filter((offer) => Number(offer.days) >= range[0] && Number(offer.days) <= range[1]);
      }
      const maxPrice = Number(params.get('maxPrice'));
      if (maxPrice > 0) offers = offers.filter((offer) => Number(offer.price) <= maxPrice);
      const features = (params.get('features') || '').split(',').filter(Boolean);
      if (features.length) offers = offers.filter((offer) => features.every((feature) => (offer.inclusions || []).includes(feature)));
      if (params.get('sort') === 'price_asc') offers.sort((a, b) => Number(a.price) - Number(b.price));
      else if (params.get('sort') === 'price_desc') offers.sort((a, b) => Number(b.price) - Number(a.price));
      else if (params.get('sort') === 'new') offers.sort((a, b) => Number(b.id) - Number(a.id));
      else offers.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(a.id) - Number(b.id));
      const limit = Math.min(100, Math.max(1, Number(params.get('limit')) || 60));
      return { offers: offers.slice(0, limit) };
    }
    throw new Error('Неизвестный запрос каталога.');
  }

  function formatT(key, vars) {
    return t(key, vars);
  }

  function offerCard(offer, options = {}) {
    const lang = currentLang;
    const hotel = offer.hotel || '';
    const country = offer[`country_${lang}`] || offer.country_ru || '';
    const resort = offer[`resort_${lang}`] || offer.resort_ru || '';
    const href = `./offer.html?id=${encodeURIComponent(offer.id)}`;
    return `
      <article class="offer-card reveal ${options.className || ''}">
        <a class="offer-card__media media" href="${href}" aria-label="${esc(hotel)}">
          <img src="${esc(offer.image)}" alt="${esc(hotel)}, ${esc(resort)}" loading="lazy" data-fallback>
          <div class="offer-card__badges">${offer.featured ? `<span class="chip chip--gold">${esc(t('common.guestFavourite'))}</span>` : ''}</div>
          <span class="offer-card__country">${esc(country)}</span><span class="offer-card__glow" aria-hidden="true"></span>
        </a>
        <div class="offer-card__body"><p class="offer-card__resort">${esc(resort)}</p>
          <h3 class="offer-card__title"><a href="${href}">${esc(hotel)}</a></h3>
          <div class="offer-card__meta">${stars(offer.stars)}<span class="meta-dot"></span><span>${esc(offer.days)} ${esc(t('common.days'))}</span></div>
          <div class="offer-card__footer"><div class="price"><span class="price__label">${esc(t('common.perPerson'))}</span><span class="price__value">${money(offer.price)}</span></div>
            <a class="round-arrow" href="${href}" aria-label="${esc(t('common.details'))}"><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
          </div>
        </div>
      </article>`;
  }

  function skeletonCards(count = 4) {
    return Array.from({ length: count }).map(() => `
      <div class="offer-card offer-card--skeleton" aria-hidden="true">
        <div class="skel skel--media"></div>
        <div class="offer-card__body"><div class="skel skel--line"></div><div class="skel skel--line short"></div><div class="skel skel--line"></div></div>
      </div>`).join('');
  }

  function init() {
    document.documentElement.lang = currentLang;
    guardImages();
    mountChrome();
    initCounters();
  }

  window.ST = {
    LANGS, get lang() { return currentLang; }, t, formatT, setLang, onLang,
    applyTranslations, ready, esc, money, fmtDate, fmtDateShort, stars,
    offerCard, skeletonCards, observeReveals, initCounters, toast, api, moneyRaw: money
  };

  ready(init);
})();
