'use strict';

/* Sultan Travel — offer details and WhatsApp ordering. */
(function () {
  const state = {
    offer: null,
    related: [],
    date: ''
  };

  const $ = (id) => document.getElementById(id);

  const ICONS = {
    flight: '<path d="M3 13.5 21 4l-5.5 17-3.5-6.5L3 13.5Z"/><path d="m12 14.5 9-10.5"/>',
    hotel: '<path d="M4 20V9l8-4 8 4v11"/><path d="M8 20v-5h8v5M9 10h.01M15 10h.01"/>',
    transfer: '<path d="M3 15h18M5 15l1.5-5h11L19 15v3H5v-3Z"/><circle cx="8" cy="18" r="1.4"/><circle cx="16" cy="18" r="1.4"/>',
    breakfast: '<path d="M5 9h11v3a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V9Z"/><path d="M16 10h2a2 2 0 0 1 0 4h-2M4 21h14"/>',
    dinner: '<path d="M8 3v18M5 3v5a3 3 0 0 0 6 0V3M17 3v18M17 3c-2 2-2 5-2 7h2"/>',
    all_inclusive: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    wi_fi: '<path d="M2.5 8.5a15 15 0 0 1 19 0M5.5 12a10 10 0 0 1 13 0M8.5 15.5a5.5 5.5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>',
    kids_club: '<circle cx="12" cy="9" r="4"/><path d="M12 13v8M8 17h8M6 6 4 4M18 6l2-2"/>',
    spa: '<path d="M12 20c3-2.5 6-4.5 8-8-3 0-6 1-8 4-2-3-5-4-8-4 2 3.5 5 5.5 8 8Z"/><path d="M12 20V9M12 9c0-2 1.5-4 3-5-1 3 0 4 0 5M12 9c0-2-1.5-4-3-5 1 3 0 4 0 5"/>',
    baggage: '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V4h6v3M9 11v5M15 11v5"/>'
  };

  function icon(key) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[key] || ICONS.hotel}</svg>`;
  }

  function localized(offer, field) {
    return offer[`${field}_${ST.lang}`] || offer[`${field}_ru`] || '';
  }

  function countryName(offer) {
    return offer[`country_${ST.lang}`] || offer.country_ru || '';
  }

  function renderFacts() {
    const offer = state.offer;
    const next = offer.departures && offer.departures[0];
    $('offer-facts').innerHTML = `
      <div class="offer-fact">
        <span>${ST.t('offer.facts.duration')}</span>
        <strong>${offer.days} ${ST.t('common.days')}</strong>
      </div>
      <div class="offer-fact">
        <span>${ST.t('offer.facts.stars')}</span>
        <strong>${offer.stars}★</strong>
      </div>
      <div class="offer-fact">
        <span>${ST.t('offer.facts.departure')}</span>
        <strong>${next ? ST.fmtDateShort(next) : '—'}</strong>
      </div>`;
  }

  function renderTicketDetails() {
    const text = String(localized(state.offer, 'included_details') || '').trim();
    const details = $('offer-inclusion-details');
    details.textContent = text;
    details.hidden = !text;
    $('offer-ticket-details-section').hidden = !text;
  }

  function renderPrivileges() {
    const offer = state.offer;
    const lines = String(localized(offer, 'privileges') || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    $('offer-privileges').innerHTML = lines.map((line) => `<li>${ST.esc(line)}</li>`).join('');
    $('offer-privileges-section').hidden = !lines.length;
  }

  function renderDates() {
    const offer = state.offer;
    const wrap = $('offer-dates');
    if (!offer.departures.length) {
      wrap.innerHTML = '<p class="offer-description">—</p>';
      return;
    }
    wrap.innerHTML = offer.departures.map((date) => `
      <button class="date-pill ${date === state.date ? 'is-active' : ''}" type="button" data-date="${date}">
        ${ST.fmtDateShort(date)}
      </button>`).join('');
  }

  function updateDatePills() {
    document.querySelectorAll('#offer-dates [data-date]').forEach((pill) => {
      pill.classList.toggle('is-active', pill.dataset.date === state.date);
    });
  }

  function whatsappOrderUrl(offer) {
    const destination = [offer.country_ru, offer.resort_ru].filter(Boolean).join(', ');
    const subject = [destination, offer.hotel].filter(Boolean).join(' — ');
    const date = state.date ? ST.fmtDateShort(state.date) : 'дату уточню';
    const message = `Здравствуйте! Хочу узнать подробнее о билете «${subject}».\nДата вылета: ${date}.\nПродолжительность: ${offer.days} дней.\nЦена в каталоге: ${ST.money(offer.price)} за человека.\nПодскажите, пожалуйста, актуальную стоимость, условия и наличие.`;
    return `https://wa.me/996990250955?text=${encodeURIComponent(message)}`;
  }

  function renderBookingPanel() {
    const panel = $('booking-panel');
    const offer = state.offer;
    if (!offer) return;
    panel.innerHTML = `
      <div class="booking-panel__head">
        <div class="booking-panel__kicker"><span>${ST.esc(ST.t('offer.package'))}</span>${offer.featured ? `<span class="chip chip--soft">${ST.esc(ST.t('common.guestFavourite'))}</span>` : ''}</div>
        <div class="booking-panel__price"><strong>${ST.money(offer.price)}</strong><span>${ST.esc(ST.t('common.perPerson'))}</span></div>
      </div>
      <div class="booking-panel__body booking-panel__body--simple">
        <div class="booking-contact-facts">
          <div><span>${ST.esc(ST.t('offer.facts.duration'))}</span><strong>${offer.days} ${ST.esc(ST.t('common.days'))}</strong></div>
          <div><span>${ST.esc(ST.t('offer.facts.departure'))}</span><strong>${state.date ? ST.esc(ST.fmtDateShort(state.date)) : '—'}</strong></div>
        </div>
        <a class="btn btn-gold btn-block booking-whatsapp" href="${ST.esc(whatsappOrderUrl(offer))}" target="_blank" rel="noopener noreferrer">
          <span>${ST.esc(ST.t('offer.book'))}</span>
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <p class="booking-contact-note">${ST.esc(ST.t('offer.contactHint'))}</p>
      </div>`;
  }

  function renderVideos() {
    const section = $('offer-videos-section');
    const host = $('offer-videos');
    const videos = Array.isArray(state.offer.videos) ? state.offer.videos : [];
    host.innerHTML = videos.map((src) => `<video controls preload="metadata" playsinline src="${ST.esc(src)}"></video>`).join('');
    section.hidden = videos.length === 0;
  }

  function renderOffer() {
    const offer = state.offer;
    if (!offer) return;
    const country = countryName(offer);
    const resort = localized(offer, 'resort');

    const hero = $('offer-hero-bg');
    hero.src = offer.image;
    hero.alt = `${offer.hotel}, ${resort}`;

    const crumb = $('offer-crumb-country');
    crumb.textContent = country;
    crumb.href = `./catalog.html?country=${encodeURIComponent(offer.country_code)}`;

    $('offer-hero-eyebrow').textContent = `${country} · ${resort}`;
    $('offer-title').textContent = offer.hotel;
    $('offer-hero-meta').innerHTML = `
      ${ST.stars(offer.stars)}
      <span class="meta-dot"></span>
      <span>${ST.esc(resort)}</span>
      <span class="meta-dot"></span>
      <span>${offer.days} ${ST.esc(ST.t('common.days'))}</span>`;

    renderFacts();
    renderVideos();
    const description = localized(offer, 'description');
    $('offer-description').textContent = description || `${country} · ${resort}`;
    renderTicketDetails();
    renderPrivileges();
    renderDates();
    renderBookingPanel();
    if (state.related.length) renderRelated();

    const root = $('offer-root');
    root.hidden = false;
    $('offer-loading').hidden = true;
    $('offer-error').hidden = true;
    document.title = `${offer.hotel} — Sultan Travel`;
    ST.observeReveals(root);
  }

  function renderRelated() {
    const section = $('related-section');
    const grid = $('related-grid');
    if (!state.related.length) {
      section.hidden = true;
      return;
    }
    grid.innerHTML = state.related.map((offer) => ST.offerCard(offer)).join('');
    section.hidden = false;
    ST.observeReveals(grid);
  }

  async function loadRelated() {
    try {
      const data = await ST.api('/api/offers?limit=20');
      const all = (data.offers || []).filter((offer) => offer.id !== state.offer.id);
      const sameCountry = all.filter((offer) => offer.country_code === state.offer.country_code);
      const others = all.filter((offer) => offer.country_code !== state.offer.country_code);
      state.related = [...sameCountry, ...others].slice(0, 3);
      renderRelated();
    } catch (err) {
      console.error(err);
    }
  }

  function showErrorState() {
    $('offer-loading').hidden = true;
    $('offer-root').hidden = true;
    $('offer-error').hidden = false;
    document.title = `Sultan Travel — ${ST.t('offer.notFound')}`;
  }

  function bindDatePills() {
    $('offer-dates').addEventListener('click', (event) => {
      const pill = event.target.closest('[data-date]');
      if (!pill) return;
      state.date = pill.dataset.date;
      updateDatePills();
      renderBookingPanel();
    });
  }

  async function init() {
    bindDatePills();
    const pathMatch = window.location.pathname.match(/^\/offer\/(\d+)/);
    const id = pathMatch ? pathMatch[1] : new URLSearchParams(window.location.search).get('id');
    if (!id) {
      showErrorState();
      return;
    }
    try {
      const data = await ST.api(`/api/offers/${encodeURIComponent(id)}`);
      state.offer = data.offer;
      state.date = state.offer.departures[0] || '';
      renderOffer();
      loadRelated();
    } catch (err) {
      console.error(err);
      showErrorState();
    }

    ST.onLang(() => {
      if (!state.offer) return;
      renderOffer();
      if (state.related.length) renderRelated();
    });
  }

  ST.ready(init);
})();
