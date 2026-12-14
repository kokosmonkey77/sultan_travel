'use strict';

/* Sultan Travel — destinations page: country rows from /api/countries. */
(function () {
  const host = document.querySelector('[data-dest-rows]');
  if (!host) return;

  let countries = [];
  let view = 'loading';

  const pick = (item, field) => item[`${field}_${ST.lang}`] || item[`${field}_ru`] || '';

  function stateMarkup(titleKey, textKey, withRetry) {
    return `
      <div class="dest-state">
        <span class="dest-state__mark" aria-hidden="true">✦</span>
        <p class="dest-state__title">${ST.esc(ST.t(titleKey))}</p>
        ${textKey ? `<p class="dest-state__text">${ST.esc(ST.t(textKey))}</p>` : ''}
        ${withRetry ? `<button class="btn btn-outline" type="button" data-dest-retry>${ST.esc(ST.t('common.retry'))}</button>` : ''}
      </div>`;
  }

  function renderSkeleton() {
    view = 'loading';
    host.setAttribute('aria-busy', 'true');
    host.innerHTML = Array.from({ length: 3 }).map((_, index) => `
      <div class="dest-row dest-row--skeleton ${index % 2 ? 'dest-row--reverse' : ''}" aria-hidden="true">
        <div class="dest-row__media dest-skel__media skel"></div>
        <div class="dest-row__body dest-skel__body">
          <span class="skel dest-skel__line dest-skel__line--sm"></span>
          <span class="skel dest-skel__line dest-skel__line--title"></span>
          <span class="skel dest-skel__line dest-skel__line--wide"></span>
          <span class="skel dest-skel__line dest-skel__line--mid"></span>
          <span class="skel dest-skel__line dest-skel__line--meta"></span>
        </div>
      </div>`).join('');
  }

  function rowMarkup(country, index) {
    const name = pick(country, 'name');
    const tagline = pick(country, 'tagline');
    const description = pick(country, 'description');
    const code = String(country.code || '');
    const href = `./catalog.html?country=${encodeURIComponent(code)}`;
    const count = Math.max(0, Number(country.offers_count) || 0);
    const numericPrice = Number(country.min_price);
    const hasPrice = Number.isFinite(numericPrice) && numericPrice > 0;
    const reverse = index % 2 === 1;

    return `
      <article class="dest-row reveal ${reverse ? 'dest-row--reverse' : ''}" style="--d:${Math.min(index, 4) * 70}ms">
        <a class="dest-row__media media" href="${href}" aria-label="${ST.esc(name)}">
          <img src="${ST.esc(country.image)}" alt="${ST.esc(name)}${tagline ? ` — ${ST.esc(tagline)}` : ''}" loading="lazy" data-fallback>
          <span class="dest-row__note">${ST.esc(ST.t('why2.title'))}</span>
        </a>
        <div class="dest-row__body">
          <div class="dest-row__top">
            <p class="eyebrow">${ST.esc(tagline)}</p>
            <span class="dest-row__index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
          </div>
          <h2 class="dest-row__name"><a href="${href}">${ST.esc(name)}</a></h2>
          ${description ? `<p class="dest-row__desc">${ST.esc(description)}</p>` : ''}
          <div class="dest-row__meta">
            ${hasPrice ? `
              <span class="dest-row__from">${ST.esc(ST.t('common.from'))}</span>
              <strong class="dest-row__price">${ST.money(numericPrice)}</strong>
              <span class="dest-row__divider" aria-hidden="true"></span>` : ''}
            <span class="dest-row__offers">${ST.esc(ST.formatT('dest.offers', { n: count }))}</span>
          </div>
          <a class="link-underline dest-row__cta" href="${href}">
            <span>${ST.esc(ST.t('dest.explore'))}</span>
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </a>
        </div>
      </article>`;
  }

  function renderRows() {
    if (!countries.length) {
      renderEmpty();
      return;
    }
    view = 'ready';
    host.setAttribute('aria-busy', 'false');
    host.innerHTML = countries.map(rowMarkup).join('');
    ST.observeReveals(host);
  }

  function renderError() {
    view = 'error';
    host.setAttribute('aria-busy', 'false');
    host.innerHTML = stateMarkup('common.error', null, true);
  }

  function renderEmpty() {
    view = 'empty';
    host.setAttribute('aria-busy', 'false');
    host.innerHTML = stateMarkup('catalog.emptyTitle', 'catalog.emptyText', false);
  }

  async function loadCountries() {
    renderSkeleton();
    try {
      const data = await ST.api('/api/countries');
      countries = data && Array.isArray(data.countries) ? data.countries : [];
      renderRows();
    } catch (error) {
      console.error('destinations: countries failed', error);
      renderError();
    }
  }

  host.addEventListener('click', (event) => {
    if (event.target.closest('[data-dest-retry]')) loadCountries();
  });

  ST.onLang(() => {
    if (view === 'ready') renderRows();
    else if (view === 'error') renderError();
    else if (view === 'empty') renderEmpty();
  });

  ST.ready(loadCountries);
})();
