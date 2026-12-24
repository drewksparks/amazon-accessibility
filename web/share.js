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
  const cartRoots = '#sc-active-cart,#activeCartViewForm,#sc-cart-list,[data-name="Active Items"],[data-active-cart]';
  const cartRows = '.sc-list-item[data-asin],.sc-list-item[data-itemid],[data-cart-item],[data-itemid][data-asin],[data-item-id][data-asin],.sc-list-item-content[data-asin]';
  const skip = '#sc-recommendations,#sc-cart-recommendations,[data-name*="recommend" i],.sc-list-item-saved,#sc-saved-cart,#sc-saved-for-later,.sc-saved-item,[data-name="Saved for later" i],.a-carousel-card,[data-csa-c-slot-id*="recommend" i],.sc-list-item-removed,.sc-list-item-deleted,[data-removed="true"],[hidden],[aria-hidden="true"]';
  const isCart = () => !/^\/(?:gp\/buy|checkout)(?:\/|$)/.test(location.pathname) &&
    (/^\/(?:gp\/(?:aw\/c|cart)|cart)(?:\/|$)/.test(location.pathname) || !!document.querySelector(cartRoots));
  const clean = s => String(s || '').replace(/\s+/g,' ').trim();
  const text = node => clean(node?.textContent);
  function first(root,selectors) {
    for (const selector of selectors) {
      const el = root.querySelector(selector);
      if (el) return el;
    }
  }
  function selectedRows() {
    const rows = [];
    const seen = new Set();
    document.querySelectorAll(cartRows).forEach(row => {
      if (row.closest(skip) || row.parentElement.closest(cartRows) || !row.getClientRects().length) return;
      if (document.querySelector(cartRoots) ? !row.closest(cartRoots) : !row.matches('.sc-list-item,[data-cart-item]')) return;
      if (getComputedStyle(row).visibility !== 'visible') return;
      // Ignore gift and accessory checkboxes. Never treat an unfamiliar
      // selection control as checked simply because its label changed.
      const inputs = [...row.querySelectorAll('input[type=checkbox],[role=checkbox]')]
        .filter(el=>!el.closest('[id*="gift" i],[class*="gift" i],[name*="gift" i],[aria-label*="gift" i],.sc-product-protection-plan,.sc-product-coupon'));
      const check = inputs.find(el=>el.closest('.sc-item-selection-checkbox,.sc-list-item-checkbox') ||
        el.matches('[name*="isChecked" i],[name*="active" i],[name*="select" i],[data-itemid],[aria-label^="Select" i]')) || inputs[0];
      if (check) {
        if (check.disabled || check.getAttribute('aria-disabled') === 'true') return;
        if (check.matches('input') ? !check.checked : check.getAttribute('aria-checked') !== 'true') return;
      } else if (row.matches('[data-selected="0"],[data-selected="false"],[data-isselected="false"],[data-is-selected="false"],[data-is-selected="0"],[data-isselected="0"]')) return;
      const key = row.dataset.itemid || row.dataset.itemId;
      if (key && seen.has(key)) return;
      if (key) seen.add(key);
      rows.push(row);
    });
    return rows;
  }
  function priceOf(root,product) {
    const candidates = product
      ? ['#corePriceDisplay_desktop_feature_div .priceToPay','#corePrice_feature_div .a-price:not(.a-text-price)',
        '#corePriceDisplay_mobile_feature_div .a-price:not(.a-text-price)','#priceblock_ourprice','#priceblock_dealprice',
        '#price_inside_buybox','#apex_offerDisplay_desktop .priceToPay','#apex_offerDisplay_mobile .priceToPay',
        '#buybox .a-price:not(.a-text-price)','.priceToPay','#price_feature_div .a-price:not(.a-text-price)']
      : ['.sc-product-price','.sc-item-price-block .a-price:not(.a-text-price)','[data-cy="price-recipe"] .a-price:not(.a-text-price)','.a-price:not(.a-text-price)'];
    for (const selector of candidates) {
      for (const el of root.querySelectorAll(selector)) {
        if (el.closest('.a-text-price,del,s,.a-carousel-card,[data-family-muted]') ||
            (product && el.closest(card + ',' + cartRows))) continue;
        const whole = text(el.querySelector('.a-price-whole')).replace(/\.$/,'');
        const cents = text(el.querySelector('.a-price-fraction'));
        const value = text(el.querySelector('.a-offscreen')) ||
          (whole && cents ? '$'+whole+'.'+cents : text(el));
        const match = value.match(/\$\s*[\d,]+(?:\.\d{1,2})?/);
        if (match) return match[0].replace(/\s/g,'');
      }
    }
    const raw = root.dataset?.price;
    return /^\d+(?:\.\d{1,2})?$/.test(raw || '') ? '$'+raw : '';
  }
  function item(root,kind) {
    const product = kind === 'product';
    const inCart = kind === 'cart';
    const link = !product && root.querySelector('a[href*="/dp/"],a[href*="/gp/product/"],a[href*="/gp/aw/d/"]');
    const id = product ? productId() : root.dataset.asin || link?.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:\/|$)/)?.[1];
    if (!valid(id)) return null;
    const title = first(root,product ? ['#productTitle','#title h1','h1#title'] : [
      '.sc-product-title .a-truncate-full','.sc-product-title','.sc-product-link h2','.sc-product-title-text','.sc-product-link .a-truncate-full',
      '[data-cy="title-recipe"] h2','h2','[data-product-title]']);
    const name = text(title) || clean(title?.getAttribute('aria-label') || (!product && (link?.getAttribute('aria-label') || root.querySelector('img.s-image,img.sc-product-image')?.alt)));
    const options = new Set();
    const add = value => {
      const v = clean(value);
      if (v && v.length <= 120 && !/^(select|choose|see options)\b/i.test(v)) options.add(v);
    };
    if (product) {
      for (const choice of root.querySelectorAll('[id^="variation_"] .selection,#twister .selection,#twister-plus-inline-twister .selection,.inline-twister-dim-title-value,[id^="variation_"] select option:checked')) {
        const box = choice.closest('[id^="variation_"],.inline-twister-row,.a-section');
        const key = text(box?.querySelector('label,.a-form-label,.inline-twister-dim-title')).replace(/:$/,'');
        const val = text(choice);
        if (val) add(key && !key.includes(val) ? key+': '+val : val);
      }
    } else {
      for (const opt of root.querySelectorAll('.sc-product-variation,.sc-product-variation-item,[data-selected-option],.s-variation-selected,[data-cy="variation-recipe"] [aria-checked=true]')) {
        if (!opt.querySelector('.sc-product-variation-item')) add(opt.getAttribute('data-selected-option') || opt.getAttribute('aria-label') || text(opt));
      }
    }
    const q = first(root,product ? ['#quantity','#buybox [name="quantity"]','#quantity_feature_div .a-dropdown-prompt','#quantity_feature_div'] :
      ['[data-a-selector="value"]','.sc-quantity-textfield','select[name="quantity"]','input[name="quantity"]','[data-testid="quantity"]','.sc-quantity-label + span','.a-dropdown-prompt']);
    const qty = clean(q?.value || text(q) || root.dataset?.quantity).match(/\b[1-9]\d{0,3}\b/)?.[0] || (inCart ? '' : '1');
    return {id,name:name.slice(0,220),price:priceOf(root,product),options:[...options].join(', ').slice(0,300),qty};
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
    style.textContent += `
      .family-status {display:block;box-sizing:border-box;width:100%;padding:8px 10px;
        background:#eff6fa;color:#143f63;font:inherit;line-height:1.35;overflow-wrap:anywhere;white-space:normal}
      .family-settings {overflow-wrap:anywhere;display:block;min-height:48px;max-width:100%;margin:8px auto;padding:8px 16px;
        background:white;color:#143f63;border:2px solid #143f63;border-radius:12px;font:inherit;white-space:normal}
      [data-family-cart] :is(#sc-saved-cart,#sc-saved-for-later,#sc-recommendations,#sc-cart-recommendations,
        #sc-upsell,#sc-attach-warranty,#sc-gift-wrap,#sc-gift-option,#sc-cart-upsell,#sc-buy-box-gift-checkbox,
        .sc-list-item-save-for-later,.sc-action-save-for-later,.sc-action-share,.sc-action-compare,
        .sc-product-gift-wrap,.sc-product-delivery-promise-upsell,.sc-product-promo,.sc-product-coupon,
        .sc-product-protection-plan,.sc-product-subscription-upsell,.sc-product-badge,
        [id^="sims-"],[id^="sponsoredProducts"],[data-name="Saved for later" i]) {display:none!important}
      [data-family-cart] .sc-list-item {overflow-wrap:anywhere;min-width:0;padding-block:8px!important;margin-block:4px!important}
      [data-family-cart] .sc-product-title:has(.a-truncate-full) .a-truncate-cut {display:none!important}
      [data-family-cart] .sc-product-title .a-truncate-full {position:static!important;visibility:visible!important;opacity:1!important;display:block!important}
      [data-family-cart] :is(.sc-product-title,.sc-product-title .a-truncate,.sc-product-title .a-truncate-full) {white-space:normal!important;overflow-wrap:anywhere;
        line-height:1.35!important;height:auto!important;max-height:none!important;-webkit-line-clamp:unset!important}
      [data-family-cart] :is(.sc-action-delete button,.sc-action-delete input,[data-a-selector="increment"],
        [data-a-selector="decrement"]) {min-height:48px}
    `;
    (document.head || document.documentElement).append(style);
    let recipient = '';
    function label(kind) {
      if (kind === 'settings') return 'Sharing settings';
      if (kind === 'cart') return recipient ? 'Send Cart to '+recipient : 'Share cart';
      if (kind === 'product') return recipient ? 'Ask '+recipient : 'Share product';
      return recipient ? 'Send to '+recipient : 'Share item';
    }
    // One tap can reach two controls when a page is relaid out. Coalesce
    // only identical requests. Never intercept ordinary Amazon controls.
    let lastKey = '', lastTap = -Infinity;
    function postOnce(request,key = request) {
      const now = performance.now();
      if (key === lastKey && now - lastTap < 1200) return;
      lastKey = key;
      lastTap = now;
      port.postMessage(request);
    }
    function makeButton(kind,host) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = kind === 'settings' ? 'family-settings' : 'family-share';
      btn.dataset.familyKind = kind;
      btn.textContent = label(kind);
      btn.addEventListener('click',e => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.isTrusted) return;
        if (kind === 'settings') return postOnce('settings');
        const cart = kind === 'cart';
        if (cart !== isCart() || (!cart && excluded())) return;
        const items = cart ? selectedRows().map(row=>item(row,'cart')) : [item(host || document,kind)];
        if (!items.length || items.some(x=>!x)) {
          postOnce(cart ? 'check-cart' : 'check-item');
          return;
        }
        postOnce(JSON.stringify({kind,recipient,items}),
          JSON.stringify([kind,recipient,items.map(x=>[x.id,x.qty,x.options])]));
      });
      return btn;
    }
    port.onmessage = event => {
      if (typeof event.data !== 'string') return;
      recipient = clean(event.data).slice(0,32);
      // The fallback can be detached when the recipient changes.
      spare.textContent = label("cart");
      document.querySelectorAll('[data-family-kind]').forEach(btn=>{
        btn.textContent = label(btn.dataset.familyKind);
      });
    };
    const cartButtons = new Map();
    const settings = makeButton('settings');
    const status = document.createElement('div');
    status.className = 'family-status';
    status.id = 'family-cart-status';
    status.setAttribute('role','status');
    status.setAttribute('aria-atomic','true');
    function scanCart() {
      const anchors = new Set();
      const inCart = isCart();
      document.documentElement.toggleAttribute('data-family-cart',inCart);
      const root = inCart && document.querySelector(cartRoots);
      if (inCart) {
        for (const el of document.querySelectorAll('input[type=submit],button,a,[role=button],.a-button-text,[name="proceedToRetailCheckout"],#sc-buy-box-ptc-button,#sc-proceed-to-checkout-params-form [type=submit]')) {
          if (el.closest(skip) || el.closest('[data-family-kind]')) continue;
          const value = clean(el.getAttribute('aria-label') || el.value || el.textContent);
          if (!el.matches('#sc-buy-box-ptc-button,[name="proceedToRetailCheckout"],[name="proceedToCheckout"],#sc-proceed-to-checkout-params-form [type=submit]') &&
              !/^proceed to (?:retail )?checkout\b/i.test(value)) continue;
          const a = slot(el);
          if (a.parentElement.closest('a,button,[role=button]') || a.querySelector(cartRows)) continue;
          if (![...anchors].some(parent=>parent.contains(a))) anchors.add(a);
        }
      }
      for (const [a,btn] of cartButtons) {
        if (anchors.has(a) && btn.nextElementSibling === a) continue;
        btn.remove();
        a.removeAttribute('data-family-replaced');
        cartButtons.delete(a);
      }
      for (const a of anchors) {
        if (cartButtons.has(a)) continue;
        const btn = makeButton('cart');
        a.setAttribute('data-family-replaced','');
        a.before(btn);
        cartButtons.set(a,btn);
      }
      const rows = inCart ? selectedRows() : [];

      const firstAnchor = [...cartButtons.values()].find(btn=>btn.getClientRects().length);
      const fallback = root && !firstAnchor && rows.length;
      const target = firstAnchor || root;
      if (!target) status.remove();
      else {
        const count = rows.length;
        const summary = !count ? 'Select an item to share.' :
          count + (count === 1 ? ' product selected.' : ' products selected.') +
          ' Review the text in Messages. This won’t place an order.';
        if (status.textContent !== summary) status.textContent = summary;
        const before = fallback ? spare : target;
        if (fallback && root.previousElementSibling !== spare) root.before(spare);
        if (before.previousElementSibling !== status) before.before(status);
        for (const btn of [...cartButtons.values(),spare]) btn.setAttribute('aria-describedby',status.id);
      }
      if (!fallback) spare.remove();

      if (root) {
        if (root.nextElementSibling !== settings) root.after(settings);
      } else if (anchors.size) {
        const a = [...anchors][0];
        if (a.nextElementSibling !== settings) a.after(settings);
      } else if (inCart && document.querySelector('#sc-empty-cart,#sc-cart-column,#sc-cart-container')) {
        const empty = document.querySelector('#sc-empty-cart,#sc-cart-column,#sc-cart-container');
        if (empty.nextElementSibling !== settings) empty.after(settings);
      } else settings.remove();
    }
    const spare = makeButton('cart');
    const active = new Map();
    function scan() {
      scanCart();
      const wanted = new Map();
      function place(el,host,replace) {
        if (!el) return;
        const anchor = slot(el);
        if (anchor.parentElement.closest('a,button,[role=button]')) return;
        if (replace && anchor.querySelector('#add-to-cart-button,[name="submit.add-to-cart"]') && !host) return;
        wanted.set(anchor,{host,replace});
      }
      if (!isCart() && !excluded()) document.querySelectorAll(card).forEach(host => {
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
      if (!isCart() && !excluded() && valid(productId())) {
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
        const button = makeButton(host ? 'listing' : 'product',host);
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
      childList:true, subtree:true, attributes:true, attributeFilter:['data-asin','value','aria-label','aria-checked','checked','disabled','data-selected','data-isselected','data-is-selected','hidden','aria-hidden']
    });
    document.addEventListener('change',schedule,true);
    window.addEventListener('popstate',schedule);
    window.addEventListener('pageshow',schedule);
    scan();
  }
  window.addEventListener('message', connect);
  window.familyShareInstalled = true;
  return true;
})();
