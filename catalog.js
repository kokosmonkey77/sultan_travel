'use strict';

/* Sultan Travel — catalogue page: live filters, URL state, offer grid. */
(function () {
  const SORTS = ['', 'price_asc', 'price_desc', 'new'];

  const form = document.querySelector('[data-filters]');
  const host = document.querySelector('[data-results]');
  if (!form || !host) return;

  const countriesHost = form.querySelector('[data-country-filters]');
  const sortSelect = document.querySelector('[data-sort]');
  const countNodes = document.querySelectorAll('[data-results-count]');
  const badgeNodes = document.querySelectorAll('[data-filter-badge]');

  const panel = document.querySelector('[data-filter-panel]');
  const overlay = document.querySelector('[data-filter-overlay]');
  const openButton = document.querySelector('[data-open-filters]');
  const closeButton = document.querySelector('[data-close-filters]');
  const applyButton = document.querySelector('[data-apply-filters]');
  const media = window.matchMedia('(max-width: 1024px)');

  const initial = new URLSearchParams(window.location.search);
  const initialStars = (initial.get('stars') || '').trim();
  const initialSort = (initial.get('sort') || '').trim();

  const state = {
    country: (initial.get('country') || '').trim().toUpperCase(),
    stars: ['5', '4', '3', '2', '1'].includes(initialStars) ? initialStars : '',
    sort: SORTS.includes(initialSort) ? initialSort : ''
  };

  let countries = [];
  let offers = [];
  let view = 'loading';
  let requestSeq = 0;
  let requestController = null;
  let debounceTimer = null;
  let drawerOpen = false;

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  function renderCountries() {
    if (!countriesHost) return;
    const total = countries.reduce((sum, item) => sum + (Number(item.offers_count) || 0), 0);
    const all = `
      <label class="catalog-country catalog-country--all">
        <input type="radio" name="country" value="" ${state.country ? '' : 'checked'}>
        <span class="catalog-country__mark" aria-hidden="true"></span>
        <span class="catalog-country__name">${ST.esc(ST.t('search.anyCountry'))}</span>
        <span class="catalog-country__count">${total}</span>
      </label>`;

    const rows = countries.map((country) => {
      const code = String(country.code || '');
      const name = country[`name_${ST.lang}`] || country.name_ru || code;
      const count = Math.max(0, Number(country.offers_count) || 0);
      return `
        <label class="catalog-country">
          <input type="radio" name="country" value="${ST.esc(code)}" ${state.country === code ? 'checked' : ''}>
          <span class="catalog-country__mark" aria-hidden="true"></span>
          <span class="catalog-country__name">${ST.esc(name)}</span>
          <span class="catalog-country__count">${count}</span>
        </label>`;
    }).join('');

    countriesHost.innerHTML = all + rows;
  }

  function updateBadge() {
    let count = 0;
    if (state.country) count += 1;
    if (state.stars) count += 1;

    badgeNodes.forEach((node) => {
      node.textContent = String(count);
      node.hidden = count === 0;
    });

    if (openButton) {
      if (count > 0) openButton.setAttribute('title', ST.formatT('catalog.filtersCount', { n: count }));
      else openButton.removeAttribute('title');
    }
  }

  function renderActiveStates() {
    form.querySelectorAll('input[name="country"]').forEach((input) => {
      input.checked = input.value === state.country;
    });
    form.querySelectorAll('input[name="stars"]').forEach((input) => {
      input.checked = input.value === state.stars;
    });
    if (sortSelect) sortSelect.value = state.sort;
    updateBadge();
  }

  function setCount(number) {
    const text = ST.formatT('catalog.results', { n: number });
    countNodes.forEach((node) => { node.textContent = text; });
  }

  function setCountText(text) {
    countNodes.forEach((node) => { node.textContent = text; });
  }

  function renderLoading() {
    view = 'loading';
    host.setAttribute('aria-busy', 'true');
    host.innerHTML = ST.skeletonCards(4);
    setCountText(ST.t('common.loading'));
  }

  function renderError() {
    view = 'error';
    host.setAttribute('aria-busy', 'false');
    setCountText('—');
    host.innerHTML = `
      <div class="catalog-state">
        <span class="catalog-state__mark" aria-hidden="true">✦</span>
        <p class="catalog-state__title">${ST.esc(ST.t('common.error'))}</p>
        <button class="btn btn-outline" type="button" data-retry>${ST.esc(ST.t('common.retry'))}</button>
      </div>`;
  }

  function renderEmpty() {
    view = 'empty';
    host.setAttribute('aria-busy', 'false');
    setCount(0);
    host.innerHTML = `
      <div class="catalog-state">
        <span class="catalog-state__mark" aria-hidden="true">✦</span>
        <p class="catalog-state__title">${ST.esc(ST.t('catalog.emptyTitle'))}</p>
        <p class="catalog-state__text">${ST.esc(ST.t('catalog.emptyText'))}</p>
        <button class="btn btn-outline" type="button" data-empty-reset>${ST.esc(ST.t('catalog.reset'))}</button>
      </div>`;
  }

  function renderOffers() {
    if (!offers.length) {
      renderEmpty();
      return;
    }
    view = 'offers';
    host.setAttribute('aria-busy', 'false');
    host.innerHTML = offers.map((offer) => ST.offerCard(offer)).join('');
    host.querySelectorAll('.offer-card').forEach((card, index) => {
      card.style.setProperty('--d', `${Math.min(index, 6) * 55}ms`);
    });
    ST.observeReveals(host);
    setCount(offers.length);
  }

  /* ------------------------------------------------------------------ */
  /* Data                                                                */
  /* ------------------------------------------------------------------ */

  function buildQuery() {
    const params = new URLSearchParams();
    if (state.country) params.set('country', state.country);
    if (state.stars) params.set('stars', state.stars);
    if (state.sort) params.set('sort', state.sort);
    return params.toString();
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.country) params.set('country', state.country);
    if (state.stars) params.set('stars', state.stars);
    if (state.sort) params.set('sort', state.sort);
    const query = params.toString();
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    } catch {
      /* history may be unavailable in sandboxed previews */
    }
  }

  async function loadCountries() {
    try {
      const data = await ST.api('/api/countries');
      countries = data && Array.isArray(data.countries) ? data.countries : [];
    } catch (error) {
      console.error('catalog: countries failed', error);
      countries = [];
    }
    if (countries.length && state.country) {
      const known = countries.some((country) => String(country.code || '').toUpperCase() === state.country);
      if (!known) state.country = '';
    }
    renderCountries();
    updateBadge();
  }

  async function loadOffers() {
    const seq = ++requestSeq;
    if (requestController) requestController.abort();
    const controller = new AbortController();
    requestController = controller;

    renderLoading();
    try {
      const data = await ST.api(`/api/offers?${buildQuery()}`, { signal: controller.signal });
      if (seq !== requestSeq) return;
      offers = data && Array.isArray(data.offers) ? data.offers : [];
      renderOffers();
    } catch (error) {
      if (error.name === 'AbortError' || seq !== requestSeq) return;
      console.error('catalog: offers failed', error);
      renderError();
    } finally {
      if (seq === requestSeq) requestController = null;
    }
  }

  function queueLoad(delay = 250) {
    window.clearTimeout(debounceTimer);
    requestSeq += 1;
    if (requestController) {
      requestController.abort();
      requestController = null;
    }
    host.setAttribute('aria-busy', 'true');
    debounceTimer = window.setTimeout(() => {
      syncUrl();
      loadOffers();
    }, delay);
  }

  function resetFilters() {
    state.country = '';
    state.stars = '';
    renderActiveStates();
    queueLoad(0);
  }

  /* ------------------------------------------------------------------ */
  /* Drawer                                                              */
  /* ------------------------------------------------------------------ */

  function setDrawer(open) {
    if (!panel) return;
    if (open && !media.matches) return;
    const wasOpen = drawerOpen;
    const nextOpen = Boolean(open && media.matches);
    drawerOpen = nextOpen;

    document.body.classList.toggle('catalog-filters-open', nextOpen);
    panel.classList.toggle('is-open', nextOpen);
    if (overlay) overlay.hidden = !nextOpen;

    if (media.matches) {
      panel.setAttribute('aria-hidden', nextOpen ? 'false' : 'true');
    } else {
      panel.removeAttribute('aria-hidden');
    }

    if (nextOpen) {
      window.setTimeout(() => {
        if (drawerOpen) closeButton?.focus({ preventScroll: true });
      }, 90);
    } else if (wasOpen && media.matches) {
      openButton?.focus({ preventScroll: true });
    }
  }

  function syncDrawerMode() {
    if (!panel) return;
    if (media.matches) {
      panel.setAttribute('aria-hidden', drawerOpen ? 'false' : 'true');
    } else {
      setDrawer(false);
      panel.removeAttribute('aria-hidden');
    }
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  form.addEventListener('submit', (event) => event.preventDefault());

  form.addEventListener('change', (event) => {
    const input = event.target;
    if (input.matches('input[name="country"]')) {
      state.country = input.value;
      updateBadge();
      queueLoad();
      return;
    }
    if (input.matches('input[name="stars"]')) {
      state.stars = input.value;
      updateBadge();
      queueLoad();
      return;
    }
  });

  sortSelect?.addEventListener('change', () => {
    state.sort = SORTS.includes(sortSelect.value) ? sortSelect.value : '';
    queueLoad(0);
  });

  form.addEventListener('click', (event) => {
    if (event.target.closest('[data-reset-filters]')) resetFilters();
  });

  host.addEventListener('click', (event) => {
    if (event.target.closest('[data-retry]')) loadOffers();
    else if (event.target.closest('[data-empty-reset]')) resetFilters();
  });

  openButton?.addEventListener('click', () => setDrawer(true));
  closeButton?.addEventListener('click', () => setDrawer(false));
  applyButton?.addEventListener('click', () => setDrawer(false));
  overlay?.addEventListener('click', () => setDrawer(false));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drawerOpen) setDrawer(false);
  });

  panel?.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || !drawerOpen) return;
    const focusables = Array.from(panel.querySelectorAll('button, input, select, a[href]'))
      .filter((element) => !element.disabled && element.getClientRects().length > 0);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', syncDrawerMode);
  } else if (typeof media.addListener === 'function') {
    media.addListener(syncDrawerMode);
  }

  ST.onLang(() => {
    renderCountries();
    renderActiveStates();
    if (view === 'offers') renderOffers();
    else if (view === 'empty') renderEmpty();
    else if (view === 'error') renderError();
    else if (view === 'loading') setCountText(ST.t('common.loading'));
  });

  /* ------------------------------------------------------------------ */
  /* Init                                                                */
  /* ------------------------------------------------------------------ */

  ST.ready(async () => {
    renderLoading();
    renderActiveStates();
    syncDrawerMode();
    await loadCountries();
    renderActiveStates();
    syncUrl();
    loadOffers();
  });
})();
