(() => {
  if (!['https://www.amazon.com','https://amazon.com'].includes(location.origin)
      || document.getElementById('family-layout')) return;
  const card = '[data-component-type="s-search-result"]';
  const style = document.createElement('style');
  style.id = 'family-layout';
  style.textContent = `
    #productTitle, #title_feature_div, #title,
    ${card} :is(h2, h2 a, h2 span, [data-cy="title-recipe"], .a-line-clamp-2, .a-line-clamp-3) {
      white-space: normal !important;
      overflow-wrap: anywhere !important;
      height: auto !important;
      max-height: none !important;
      line-height: 1.35 !important;
      -webkit-line-clamp: unset !important;
      overflow: visible !important;
    }
    ${card} {
      min-width: 0 !important;
      max-width: 100% !important;
      height: auto !important;
      box-sizing: border-box !important;
    }
    @media (max-width: 600px) {
      ${card}[hidden], ${card} [data-family-part][hidden], ${card} [data-family-stack][hidden] {
        display:none !important;
      }
      ${card} {
        width: 100% !important;
        flex: 0 0 100% !important;
        grid-column: 1 / -1 !important;
      }
      ${card} .a-section { min-width: 0 !important; }
      :is(.s-main-slot,.s-result-list,.s-search-results,.puisg-row):has(> ${card} ~ ${card}) {
        flex-wrap: wrap !important;
      }
      /* Reset only the path from the photograph to the title. Prices,
         variant controls and sharing buttons keep their own layout. */
      /* Keep this display rule weaker than all sponsored/hidden selectors. */
      :where(${card}[data-family-stack], ${card} [data-family-stack]) {
        display: flex !important;
      }
      ${card}[data-family-stack], ${card} [data-family-stack] {
        flex-direction: column !important;
        flex-wrap: nowrap !important;
        align-items: stretch !important;
        height: auto !important;
        max-height: none !important;
        min-height: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        padding-inline: 0 !important;
        margin-inline: 0 !important;
        box-sizing: border-box !important;
      }
      ${card} [data-family-part] {
        position: relative !important;
        inset: auto !important;
        float: none !important;
        transform: none !important;
        flex: 0 0 auto !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        max-height: none !important;
        min-height: 0 !important;
        height: auto !important;
        margin-inline: 0 !important;
        box-sizing: border-box !important;
      }
      ${card} [data-family-part="photo"] {
        display: block !important;
        padding: 0 !important;
        aspect-ratio: auto !important;
        order: -1 !important;
      }
      ${card} [data-family-part="details"] {
        padding-inline: 0 !important;
        overflow-wrap: anywhere !important;
      }
      ${card} img[data-family-part="photo"] {
        height: clamp(144px, 64vw, 264px) !important;
        object-fit: contain !important;
        object-position: center !important;
        margin-block: 4px !important;
      }
      ${card} [data-family-part="title"]:is(h2,[data-cy],[data-product-title]) {
        display: -webkit-box !important;
        -webkit-box-orient: vertical !important;
        -webkit-line-clamp: 3 !important;
        overflow: hidden !important;
        white-space: normal !important;
        overflow-wrap: anywhere !important;
        margin-block: 6px !important;
      }
      ${card} [data-family-part="title"] :is(a,span,.a-line-clamp-2,.a-line-clamp-3) {
        display: inline !important;
        white-space: normal !important;
        -webkit-line-clamp: unset !important;
      }
    }`;
  (document.head || document.documentElement).append(style);

  // Amazon changes the grid wrappers between searches. Locate the actual
  // split without copying, moving or replacing any interactive nodes.
  const narrow = matchMedia('(max-width: 600px)');
  function stack(result) {
    if (!narrow.matches || !result.isConnected) return;
    const title = result.querySelector('[data-cy="title-recipe"] h2,h2[data-cy="title-recipe"]')
      || result.querySelector('h2,[data-cy="title-recipe"],[data-product-title]');
    const image = result.querySelector('img.s-image') ||
      result.querySelector('[data-cy="image-container"] img,.s-image-container img,.s-product-image-container img,[data-cy="image-recipe"] img,a[href*="/dp/"] img:not(.a-icon)');
    const parts = new Map();
    let split;
    const hidden = '[hidden],[aria-hidden=true],.aok-hidden';
    const outside = result.parentElement?.closest(hidden);
    if (image && title && image.closest(hidden) === outside && title.closest(hidden) === outside &&
        image.closest(card) === result && title.closest(card) === result &&
        !image.contains(title) && !title.contains(image)) {
      split = image.parentElement;
      while (!split.contains(title)) split = split.parentElement;
      for (let el = image; el !== split; el = el.parentElement) parts.set(el,'photo');
      for (let el = title; el !== split; el = el.parentElement) parts.set(el,el === title ? 'title' : 'details');
    }
    // Remove stale markers if Amazon reuses an existing row for a new item.
    for (const el of result.querySelectorAll('[data-family-part],[data-family-stack]')) {
      if (el.closest(card) !== result) continue;
      if (!parts.has(el)) el.removeAttribute('data-family-part');
      if (el !== split) el.removeAttribute('data-family-stack');
    }
    if (split !== result) result.removeAttribute('data-family-stack');
    if (split && !split.hasAttribute('data-family-stack')) split.setAttribute('data-family-stack','');
    for (const [el,part] of parts) {
      if (el.dataset.familyPart !== part) el.dataset.familyPart = part;
    }
  }
  function all() { if (narrow.matches) document.querySelectorAll(card).forEach(stack); }
  all();
  narrow.addEventListener('change',all);
  new MutationObserver(records => {
    if (!narrow.matches) return;
    const dirty = new Set();
    for (const record of records) {
      if (record.type === 'attributes' && record.attributeName === 'class' &&
          !record.target.matches(card + ',img,[data-family-part],[data-family-stack]')) continue;
      const host = record.target.closest(card);
      if (host) dirty.add(host);
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(card)) dirty.add(node);
        node.querySelectorAll(card).forEach(result=>dirty.add(result));
      }
    }
    dirty.forEach(stack);
  }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,
    attributeFilter:['data-component-type','data-asin','data-cy','hidden','aria-hidden','class']});

  // A product can open in another native screen or leave this page cached.
  // Let normal scroll restoration win. Keep one tap in this document only.
  let saved;
  const forget = () => { saved = null; };
  for (const type of ['pointerdown','touchstart','wheel','keydown']) {
    window.addEventListener(type,forget,{capture:true,passive:true});
  }
  document.addEventListener('click',e=>{
    forget();
    if (!narrow.matches || !e.isTrusted || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ||
        !/^\/(?:s|gp\/aw\/s)(?:\/|$)/.test(location.pathname)) return;
    const link = e.target.closest('a[href]');
    const result = link?.closest(card);
    const id = result?.dataset.asin;
    if (!id || link.origin !== location.origin ||
        link.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:\/|$)/)?.[1] !== id) return;
    saved = {result,id,url:location.href,top:result.getBoundingClientRect().top,time:Date.now()};
  },true);
  function leave() {
    if (saved && !saved.away && Date.now()-saved.time < 3000) saved.away = true;
  }
  function restore() {
    const tap = saved;
    if (!tap?.away || document.hidden) return;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if (saved !== tap) return;
      forget();
      if (document.hidden || !narrow.matches || location.href !== tap.url ||
          !tap.result.isConnected || tap.result.dataset.asin !== tap.id) return;
      const box = tap.result.getBoundingClientRect();
      if (box.height && (box.bottom <= 0 || box.top >= innerHeight)) {
        window.scrollBy({top:box.top-tap.top,behavior:'instant'});
      }
    }));
  }
  document.addEventListener('visibilitychange',()=>document.hidden ? leave() : restore());
  window.addEventListener('pagehide',e=>e.persisted ? leave() : forget());
  window.addEventListener('pageshow',e=>{ if (e.persisted) restore(); });
})();
