'use strict';

/* Sultan Travel — homepage: destinations, featured packages, hero search. */
(function () {
  let countries = [];
  let featured = [];

  const destGrid = () => document.getElementById('dest-grid');
  const featuredGrid = () => document.getElementById('featured-grid');
  const countrySelect = () => document.getElementById('search-country');

  function localized(country, field) {
    return country[`${field}_${ST.lang}`] || country[`${field}_ru`] || '';
  }

  function fillCountrySelect() {
    const select = countrySelect();
    if (!select) return;
    const previous = select.value;
    select.innerHTML = `<option value="">${ST.esc(ST.t('search.anyCountry'))}</option>` + countries
      .map((country) => `<option value="${ST.esc(country.code)}">${ST.esc(localized(country, 'name'))}</option>`)
      .join('');
    if (countries.some((country) => country.code === previous)) select.value = previous;
  }

  function renderDestinations() {
    const grid = destGrid();
    if (!grid) return;
    if (!countries.length) {
      grid.innerHTML = `<p class="section-sub" style="grid-column:1/-1">${ST.esc(ST.t('catalog.emptyTitle'))}</p>`;
      return;
    }
    grid.innerHTML = countries.map((country) => {
      const name = localized(country, 'name');
      const tagline = localized(country, 'tagline');
      const offers = Number(country.offers_count) || 0;
      const price = country.min_price ? `${ST.t('common.from')} ${ST.money(country.min_price)}` : '';
      return `
        <a class="dest-card reveal" href="./catalog.html?country=${encodeURIComponent(country.code)}">
          <img src="${ST.esc(country.image)}" alt="${ST.esc(name)}" loading="lazy" data-fallback>
          <span class="dest-card__arrow" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none"><path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
          <div class="dest-card__content">
            <span class="dest-card__tagline">${ST.esc(tagline)}</span>
            <h3>${ST.esc(name)}</h3>
            <span class="dest-card__count">${ST.esc(price)}${price ? ' · ' : ''}${ST.esc(ST.formatT('dest.offers', { n: offers }))}</span>
          </div>
        </a>`;
    }).join('');
    ST.observeReveals(grid);
  }

  function renderHeroTicket() {
    const card = document.getElementById('home-hero-ticket');
    if (!card) return;
    const offer = featured[0];
    card.hidden = !offer;
    const visual = card.closest('.hero-visual');
    if (visual) visual.hidden = !offer;
    if (!offer) return;
    const country = offer[`country_${ST.lang}`] || offer.country_ru || '';
    const resort = offer[`resort_${ST.lang}`] || offer.resort_ru || '';
    const image = document.getElementById('home-hero-image');
    image.src = offer.image || '';
    image.alt = `${offer.hotel}, ${country}`;
    document.getElementById('home-hero-country').textContent = country;
    document.getElementById('home-hero-hotel').textContent = offer.hotel || '';
    document.getElementById('home-hero-meta').textContent = `${offer.days} ${ST.t('common.days')} · ${offer.stars}★${resort ? ` · ${resort}` : ''}`;
    document.getElementById('home-hero-price').textContent = `${ST.t('common.from')} ${ST.money(offer.price)}`;
    card.href = `./offer.html?id=${encodeURIComponent(offer.id)}`;
  }

  function renderFeatured() {
    const grid = featuredGrid();
    if (!grid) return;
    if (!featured.length) {
      renderHeroTicket();
      grid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:30px 0">
          <p class="section-sub" style="margin:0 auto 16px">${ST.esc(ST.t('catalog.emptyTitle'))}</p>
          <button class="btn btn-ghost" type="button" data-featured-retry>${ST.esc(ST.t('common.retry'))}</button>
        </div>`;
      grid.querySelector('[data-featured-retry]')?.addEventListener('click', loadFeatured);
      return;
    }
    renderHeroTicket();
    grid.innerHTML = featured.map((offer) => ST.offerCard(offer)).join('');
    ST.observeReveals(grid);
  }

  async function loadCountries() {
    try {
      const data = await ST.api('/api/countries');
      countries = data.countries || [];
      fillCountrySelect();
      renderDestinations();
    } catch (err) {
      console.error(err);
      ST.toast(ST.t('common.error'), 'error');
      renderDestinations();
    }
  }

  async function loadFeatured() {
    const grid = featuredGrid();
    if (grid) {
      grid.innerHTML = ST.skeletonCards(4);
    }
    try {
      const primary = await ST.api('/api/offers?featured=1&limit=4');
      featured = primary.offers || [];
      if (featured.length < 4) {
        const fallback = await ST.api('/api/offers?limit=4');
        const seen = new Set(featured.map((offer) => offer.id));
        for (const offer of fallback.offers || []) {
          if (featured.length >= 4) break;
          if (!seen.has(offer.id)) {
            featured.push(offer);
            seen.add(offer.id);
          }
        }
      }
      renderFeatured();
    } catch (err) {
      console.error(err);
      ST.toast(ST.t('common.error'), 'error');
      renderFeatured();
    }
  }

  function bindSearch() {
    const form = document.getElementById('hero-search');
    if (!form) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const params = new URLSearchParams();
      for (const [key, value] of data.entries()) {
        if (String(value).trim()) params.set(key, String(value).trim());
      }
      window.location.href = `./catalog.html${params.toString() ? `?${params.toString()}` : ''}`;
    });
  }

  ST.ready(() => {
    bindSearch();
    loadCountries();
    loadFeatured();
    ST.onLang(() => {
      fillCountrySelect();
      renderDestinations();
      renderFeatured();
    });
  });
})();
