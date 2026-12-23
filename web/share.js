(() => {
  if (!['https://www.amazon.com','https://amazon.com'].includes(location.origin)
      || window.familyShareInstalled) return false;
  const card = '[data-component-type="s-search-result"][data-asin]';
  const valid = id => typeof id === 'string' && /^[A-Z0-9]{10}$/.test(id);
  const excluded = () => /^\/(?:gp\/(?:cart|buy)|cart|checkout)(?:\/|$)/.test(location.pathname);
  const productPath = () => location.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:\/|$)/)?.[1];
  function productId() {
    const selected = document.querySelector('input#ASIN, #buybox input[name="ASIN"], #buyNow input[name="ASIN"]')?.value;
    const path = productPath();
    if (!path && !document.querySelector('#productTitle')) return null;
    return selected || path;
  }
  const controls = 'input:not([type=hidden]),button,a,[role=button],.a-button,.a-button-text';
  function action(el) {
    const label = (el.getAttribute('aria-label') || el.value || el.textContent || '')
      .trim().replace(/\s+/g,' ').toLowerCase();
    if (el.matches('#add-to-cart-button,[name="submit.add-to-cart"],[data-action="add-to-cart"]')
        || /^add to cart(?:\b|$)/.test(label)) return 'cart';
    if (el.matches('#buy-now-button,[name="submit.buy-now"],[name="submit.buyNow"],#buyNow_feature_div,#buyNow')
        || /^buy now(?:\b|$)/.test(label)) return 'buy';
    if (label === 'see options' || label === 'select options') return 'options';
  }
  function slot(el) {
    return el.closest('.a-button') || el.closest('button,a,[role=button]') || el;
  }
  function connect(event) {
    if (event.source !== null || event.data !== 'family-port-v1' || !event.ports.length) return;
    window.removeEventListener('message', connect);
    const port = event.ports[0];
    const style = document.createElement('style');
    style.textContent = '[data-family-replaced]{display:none!important} .family-share{display:block!important;' +
      'position:static!important;clear:both;width:100%!important;max-width:100%;box-sizing:border-box;' +
      'height:auto!important;min-height:52px;padding:10px 6px;margin:6px 0;background:#143f63;color:white;' +
      'border:2px solid #092842;font:bold max(18px,1.1rem)/1.25 sans-serif;white-space:normal!important;' +
      'overflow-wrap:anywhere;border-radius:16px;touch-action:manipulation}' +
      '.family-share:focus-visible{outline:3px solid #006699;outline-offset:2px}';
    (document.head || document.documentElement).append(style);
    const active = new Map();
    function scan() {
      const wanted = new Map();
      function place(el,host,replace) {
        if (!el) return;
        const anchor = slot(el);
        if (anchor.parentElement.closest('a,button,[role=button]')) return;
        if (replace && anchor.querySelector('#add-to-cart-button,[name="submit.add-to-cart"]') && !host) return;
        wanted.set(anchor,{host,replace});
      }
      if (!excluded()) document.querySelectorAll(card).forEach(host => {
        if (!valid(host.dataset.asin)) return;
        let options;
        for (const el of host.querySelectorAll(controls + ',[data-action="add-to-cart"]')) {
          if (el.closest(card) !== host || el.classList.contains('family-share')) continue;
          const kind = action(el);
          if (kind === 'cart') { place(el,host,true); return; }
          if (kind === 'options') options = el;
        }
        // Never append directly to the card. MShop layers its children over the picture.
        place(options || host.querySelector('[data-cy="price-recipe"],.a-price:not(.a-text-price)')?.closest('.a-row,[data-cy="price-recipe"]'),host,false);
      });
      if (!excluded() && valid(productId())) {
        const scope = document.querySelector('#dp, #dp-container') || document;
        const buys = new Set();
        let cart;
        for (const el of scope.querySelectorAll(controls + ',#buyNow_feature_div,#buyNow')) {
          if (el.closest(card + ',.a-carousel-card,[data-asin].s-result-item,.family-share')) continue;
          const kind = action(el);
          if (kind === 'buy') {
            if (el.matches('#buyNow_feature_div,#buyNow') && [...el.querySelectorAll(controls)]
                .some(child => action(child) === 'buy')) continue;
            const anchor = slot(el);
            if (![...buys].some(other => other.contains(anchor))) buys.add(anchor);
          } else if (kind === 'cart' && !cart) cart = el;
        }
        // Separate hiding Buy Now from positioning the single sharing action.
        if (cart) place(cart,null,false);
        for (const buy of buys) {
          if (cart && buy.contains(cart)) continue;
          place(buy,null,true);
          const entry = wanted.get(buy);
          if (entry && (cart || buy !== buys.values().next().value)) entry.hideOnly = true;
        }
      }
      for (const [anchor,record] of active) {
        const next = wanted.get(anchor);
        if (next && next.host === record.host && next.replace === record.replace
            && next.hideOnly === record.hideOnly
            && (record.hideOnly || (record.host ? anchor.nextElementSibling : anchor.previousElementSibling) === record.button)) continue;
        record.button?.remove();
        anchor.removeAttribute('data-family-replaced');
        active.delete(anchor);
      }
      for (const [anchor,{host,replace,hideOnly}] of wanted) {
        if (active.has(anchor)) continue;
        if (hideOnly) {
          anchor.setAttribute('data-family-replaced','');
          active.set(anchor,{host,replace,hideOnly});
          continue;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'family-share';
        button.textContent = host ? 'Send to Drew' : 'Ask Drew';
        button.addEventListener('click', e => {
          e.preventDefault();
          e.stopImmediatePropagation();
          const id = host ? host.dataset.asin : productId();
          if (e.isTrusted && !excluded() && valid(id)) port.postMessage(id);
        });
        if (replace) anchor.setAttribute('data-family-replaced','');
        if (host) anchor.after(button);
        else anchor.before(button);
        active.set(anchor,{host,replace,button});
      }
    }
    let pending = false;
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; scan(); });
    }
    new MutationObserver(schedule).observe(document.documentElement, {
      childList:true, subtree:true, attributes:true, attributeFilter:['data-asin','value','aria-label']
    });
    window.addEventListener('popstate',schedule);
    window.addEventListener('pageshow',schedule);
    scan();
  }
  window.addEventListener('message', connect);
  window.familyShareInstalled = true;
  return true;
})();
