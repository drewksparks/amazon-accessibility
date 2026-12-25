(() => {
  if (!['https://www.amazon.com','https://amazon.com'].includes(location.origin)
      || document.getElementById('family-layout')) return;
  const card = '[data-component-type="s-search-result"]';
  const style = document.createElement('style');
  style.id = 'family-layout';
  style.textContent = `
    /* Emphasize Amazon's current prices without duplicating accessible text
       or accidentally highlighting a crossed-out list price. */
    :is(${card},#dp,#dp-container,#buybox,[data-family-cart]) :is(
      .a-price:not(.a-text-price),.sc-product-price,#priceblock_ourprice,#priceblock_dealprice
    ):not(del *,s *,.a-text-price *),
    :is(${card},#dp,#dp-container,#buybox,[data-family-cart]) .a-price:not(.a-text-price) .a-price-whole:not(del *,s *) {
      font-size:max(24px,1.15rem)!important;font-weight:700!important;
      line-height:1.25!important;height:auto!important;max-width:100%;font-variant-numeric:tabular-nums;
    }
    :is(${card},#dp,#dp-container,#buybox,[data-family-cart]) .a-price:not(.a-text-price)
      :is(.a-price-fraction,.a-price-symbol) {font-size:max(18px,.85rem)!important;top:auto!important}
    /* Once cents sit on the baseline, the usually hidden separator is essential. */
    .a-price:has(.a-price-fraction) .a-price-decimal, .a-price [data-family-decimal] {
      display:inline!important;position:static!important;visibility:visible!important;
      opacity:1!important;font:inherit!important;color:inherit!important;
    }
    .a-price .a-price-fraction {vertical-align:baseline!important;top:auto!important}
    :is(#availability,#availabilityInsideBuyBox_feature_div,#deliveryBlockMessage,
      #mir-layout-DELIVERY_BLOCK-slot-PRIMARY_DELIVERY_MESSAGE_LARGE,
      .sc-product-availability,.sc-product-delivery-promise,
      ${card} [data-cy="delivery-recipe"],${card} [data-cy="availability-recipe"]) {
      font-size:max(18px,1rem)!important;font-weight:600;line-height:1.4!important;
      white-space:normal!important;overflow-wrap:anywhere;
      padding-block:6px;max-height:none!important;height:auto!important;
    }
    :is(#availability,#deliveryBlockMessage,.sc-product-availability,
      [data-cy="delivery-recipe"],[data-cy="availability-recipe"]) :is(.a-size-small,.a-size-base) {
      font-size:inherit!important;line-height:inherit!important;white-space:normal!important
    }
    :is(#dp,#dp-container,#buybox,${card},[data-family-cart]) :is(
      #add-to-cart-button,select[name="quantity"],#quantity,.sc-action-delete :is(button,input),
      [data-a-selector="increment"],[data-a-selector="decrement"],.sc-item-selection-checkbox label,
      [id^="variation_"] :is(select,button)) {
      min-height:48px!important;min-width:min(48px,100%);max-width:100%;box-sizing:border-box;
      touch-action:manipulation
    }
    :is(#dp,#dp-container,#buybox,[data-family-cart]) :is(
      select#quantity,select[name="quantity"],[id^="variation_"] select) {
      font-size:max(18px,1rem)!important;line-height:1.3!important;height:auto!important;
    }
    :is(#dp,#dp-container,${card},[data-family-cart]) :is(a,button,input,select,[role=button]):focus-visible {
      outline:3px solid #075985!important;outline-offset:2px;scroll-margin-block:72px
    }
    html:not([data-family-off~="motion"]) {scroll-behavior:auto!important}
    html:not([data-family-off~="motion"]) :is(#dp,#dp-container,${card},#sc-active-cart,#gw-layout,
      .family-browse-button,.family-share) :is(.a-carousel,.a-carousel-viewport,.a-expander-content,
      .a-button,.s-image,.a-spinner-wrapper,[data-action="a-carousel-goto-page"]) {
      transition-duration:.01ms!important;animation-duration:.01ms!important;
      animation-iteration-count:1!important;scroll-behavior:auto!important
    }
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
      /* A video without loaded metadata defaults to 300px. Keep the page
         within the viewport without changing the original gallery controls. */
      :is(#dp,#dp-container) :is(#imageBlock,#imageBlock_feature_div,#main-image-container,
        #imageCarousel_feature_div,#image-block,[data-cy="promo-video"]) video:not(:fullscreen) {
        max-width:100%!important;box-sizing:border-box
      }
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
        height: clamp(168px, 76vw, 320px) !important;
        object-fit: contain !important;
        object-position: center !important;
        margin-block: 4px !important;
      }
      html[data-family-off~="photos"] ${card} img[data-family-part="photo"] {
        height:clamp(120px,48vw,192px)!important;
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

  // Some cards omit the separator altogether. Only join explicit adjacent
  // dollar and cent fields. Preserve Amazon's accessible price and literal dots.
  function decimal(price) {
    const whole = price.querySelector('.a-price-whole');
    const cents = price.querySelector('.a-price-fraction');
    const dot = price.querySelector('[data-family-decimal]');
    let next = whole?.nextSibling;
    while (next && (next === dot || (next.nodeType === 3 && !next.data.trim()))) next = next.nextSibling;
    if (!whole || !cents || next !== cents || !/^\d+(?:,\d{3})*$/.test(whole.textContent.trim()) ||
        !/^\d{1,2}$/.test(cents.textContent.trim()) || price.querySelector('.a-price-decimal')) {
      dot?.remove();
    } else if (!dot) {
      const separator = document.createElement('span');
      separator.setAttribute('data-family-decimal','');
      separator.setAttribute('aria-hidden','true');
      separator.textContent = '.';
      cents.before(separator);
    }
  }
  document.querySelectorAll('.a-price').forEach(decimal);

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
    const dirty = new Set();
    const prices = new Set();
    for (const record of records) {
      const target = record.target.nodeType === 3 ? record.target.parentElement : record.target;
      if (!target) continue;
      const price = target.closest('.a-price');
      if (price) prices.add(price);
      if (record.type === 'characterData') continue;
      if (record.type === 'attributes' && record.attributeName === 'class' &&
          !record.target.matches(card + ',img,[data-family-part],[data-family-stack]')) continue;
      const host = record.target.closest(card);
      if (host) dirty.add(host);
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches('.a-price')) prices.add(node);
        node.querySelectorAll('.a-price').forEach(el=>prices.add(el));
        if (node.matches(card)) dirty.add(node);
        node.querySelectorAll(card).forEach(result=>dirty.add(result));
      }
    }
    prices.forEach(decimal);
    if (narrow.matches) dirty.forEach(stack);
  }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,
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
      if (document.hidden || !narrow.matches || location.href !== tap.url) return;
      let result = tap.result;
      if (!result.isConnected) {
        // A cached list can redraw while away. Only restore an unambiguous
        // match and never jump to a different item in a reused card.
        const matches = [...document.querySelectorAll(card)].filter(el=>
          el.dataset.asin === tap.id && el.getClientRects().length);
        if (matches.length !== 1) return;
        result = matches[0];
      }
      if (result.dataset.asin !== tap.id) return;
      const box = result.getBoundingClientRect();
      if (box.height && (box.bottom <= 0 || box.top >= innerHeight)) {
        window.scrollBy({top:box.top-tap.top,behavior:'instant'});
      }
    }));
  }
  document.addEventListener('visibilitychange',()=>document.hidden ? leave() : restore());
  window.addEventListener('pagehide',e=>e.persisted ? leave() : forget());
  window.addEventListener('pageshow',e=>{ if (e.persisted) restore(); });
})();
