(() => {
  if (!['https://www.amazon.com','https://amazon.com'].includes(location.origin)
      || window.familyShareInstalled || window.familySharePending) return false;
  const result = '[data-component-type="s-search-result"],.s-result-item[data-asin]';
  const card = ':is('+result+',.a-carousel-card,.a-carousel > li,li[data-asin],article[data-asin],[data-index][data-asin],[data-cy="product-card"],[data-component-type="s-product-card"],[data-testid="product-card"])';
  const productLinks = 'a[href*="/dp/"],a[href*="/gp/product/"],a[href*="/gp/aw/d/"]';
  const headings = '[data-cy="title-recipe"] h2,h2,[data-product-title],.s-title,[data-cy="title-recipe"],[role=heading]';
  const off = new Set((window.document?.documentElement.getAttribute('data-family-off') || '').split(' '));
  const guard = !off.has('guard');
  const valid = id => typeof id === 'string' && /^[A-Z0-9]{10}$/.test(id);
  const excluded = () => /^\/(?:gp\/(?:cart|buy)|cart|checkout)(?:\/|$)/.test(location.pathname);
  const productPath = (url = location) => ['https://www.amazon.com','https://amazon.com'].includes(url.origin)
    && url.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:\/|$)/)?.[1];
  const controls = 'input:not([type=hidden]),button,a,[role=button],.a-button,.a-button-text';
  function action(el) {
    const label = String(el.getAttribute('aria-label') || el.value || el.textContent || '')
      .trim().replace(/\s+/g,' ').toLowerCase();
    if (el.matches('#add-to-cart-button,[name="submit.add-to-cart"],[data-action="add-to-cart"],#sticky-add-to-cart-button,#sticky-atc-button')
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
  const skip = '#sc-recommendations,#sc-cart-recommendations,[data-name*="recommend" i],.sc-list-item-saved,#sc-saved-cart,#sc-saved-for-later,.sc-saved-item,[data-name="Saved for later" i],.a-carousel-card,[data-csa-c-slot-id*="recommend" i],.sc-list-item-removed,.sc-list-item-deleted,[data-removed="true"]';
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
  const own = (host,selector) => [...host.querySelectorAll(selector)].find(el=>el.closest(card) === host);
  function listingId(host) {
    // An explicitly blank ASIN often means a recycled row is still loading.
    if (host.hasAttribute('data-asin')) return host.dataset.asin;
    const ids = new Set();
    for (const el of host.querySelectorAll(productLinks+',[data-asin]')) {
      if (el.closest(card) !== host) continue;
      const linked = el.matches('a') && productPath(el);
      if (linked) ids.add(linked);
      if (el.hasAttribute('data-asin')) ids.add(el.dataset.asin);
    }
    if (ids.size === 1) return [...ids][0];
  }
  // Hidden fields are legitimate ASIN carriers, but a hidden copy of a
  // purchase form or an inactive offer is not the current selection.
  const offer = '[id^="snsAccordionRow" i],[data-a-name="sns" i],[data-a-name="subscribeAndSave" i],#newAccordionRow,[id^="oneTimePurchase" i],[data-a-name="oneTimePurchase" i]';
  const selectedRadio = 'input[type=radio]:checked,[role=radio][aria-checked=true]';
  const visible = el => !!el && !el.closest('[hidden],[aria-hidden=true],.aok-hidden,[data-family-muted]') &&
    !!el.getClientRects().length && getComputedStyle(el).visibility === 'visible';
  function current(el) {
    if (!visible(el) || el.closest(card + ',.a-carousel-card,' + cartRows)) return false;
    const row = el.closest(offer);
    return !row || !row.querySelector('input[type=radio],[role=radio]') || !!row.querySelector(selectedRadio);
  }
  function productRoot() {
    return [...document.querySelectorAll('#dp,#dp-container')].find(visible) || document;
  }
  function productId(root) {
    const path = productPath();
    if (!path && !root.querySelector('#productTitle')) return null;
    const ids = new Set();
    for (const input of root.querySelectorAll('input#ASIN,#buybox input[name="ASIN"],#buyNow input[name="ASIN"]')) {
      if (!input.value || input.closest('[hidden],[aria-hidden=true],.aok-hidden')) continue;
      if (current(input.parentElement)) ids.add(input.value);
    }
    // A selected variant can legitimately differ from the initial URL.
    return ids.size > 1 ? null : ids.values().next().value || path;
  }
  function selectedRows() {
    const rows = [];
    const seen = new Set();
    const hasRoot = !!document.querySelector(cartRoots);
    for (const row of document.querySelectorAll(cartRows)) {
      if (row.closest(skip) || row.parentElement.closest(cartRows) || !visible(row)) continue;
      if (hasRoot ? !row.closest(cartRoots) : !row.matches('.sc-list-item,[data-cart-item]')) continue;
      const flags = ['data-selected','data-isselected','data-is-selected']
        .map(name=>row.getAttribute(name)?.toLowerCase()).filter(v=>v != null);
      if (flags.some(v=>v === '0' || v === 'false')) continue;
      if (flags.some(v=>v !== '1' && v !== 'true')) return null;
      const inputs = [...row.querySelectorAll('input[type=checkbox],[role=checkbox]')]
        .filter(el=>!el.closest('[id*="gift" i],[class*="gift" i],[name*="gift" i],[aria-label*="gift" i],.sc-product-protection-plan,.sc-product-coupon,[name*="warranty" i],[name*="coupon" i]'));
      const controls = inputs.filter(el=>el.closest('.sc-item-selection-checkbox,.sc-list-item-checkbox') ||
        el.matches('[name*="isChecked" i],[name*="active" i],[name*="select" i],[data-itemid],[aria-label^="Select" i],[role=checkbox]'));
      if (!controls.length && inputs.length && !flags.length) {
        if (inputs.some(el=>el.checked && !el.disabled)) return null;
        continue;
      }
      const checked = controls.filter(el=>!el.disabled && !el.indeterminate && el.getAttribute('aria-disabled') !== 'true' &&
        (el.matches('input') ? el.checked : el.getAttribute('aria-checked') === 'true'));
      if (checked.length !== controls.length) {
        if (checked.length || flags.length) return null;
        continue;
      }
      const key = row.dataset.itemid || row.dataset.itemId;
      if (key && seen.has(key)) continue;
      if (key) seen.add(key);
      rows.push(row);
    }
    return rows;
  }
  function priceOf(root,product) {
    const candidates = product
      ? ['#corePriceDisplay_desktop_feature_div .priceToPay,#corePrice_feature_div .a-price,#corePriceDisplay_mobile_feature_div .a-price,' +
         '#priceblock_ourprice,#priceblock_dealprice,#price_inside_buybox,#apex_offerDisplay_desktop .priceToPay,' +
         '#apex_offerDisplay_mobile .priceToPay,#buybox .a-price,.priceToPay,#price_feature_div .a-price']
      : ['.sc-product-price','.sc-item-price-block .a-price','[data-cy="price-recipe"] .a-price','.a-price'];
    for (const selector of candidates) {
      const prices = new Set();
      for (const el of root.querySelectorAll(selector)) {
        if (el.closest('.a-text-price,del,s') || !(product ? current(el) : visible(el))) continue;
        if (!product && (root.matches(card) ? el.closest(card) !== root : el.closest('.a-carousel-card'))) continue;
        const whole = text(el.querySelector('.a-price-whole')).replace(/\.$/,'');
        const cents = text(el.querySelector('.a-price-fraction'));
        const split = /^\d+(?:,\d{3})*$/.test(whole) && /^\d{2}$/.test(cents);
        // A partially updated fraction must never become more dollars.
        const value = split ? '$'+whole+'.'+cents :
          text(el.querySelector('.a-offscreen')) || (el.querySelector('.a-price-fraction') ? '' : text(el));
        const match = value.match(/^\$\s*\d+(?:,\d{3})*(?:\.\d{1,2})?$/);
        if (match) prices.add(match[0].replace(/\s/g,''));
      }
      if (prices.size) return prices.size === 1 ? [...prices][0] : '';
    }
    const raw = root.dataset?.price;
    return !product && /^\d+(?:\.\d{1,2})?$/.test(raw || '') ? '$'+raw : '';
  }
  function quantity(root,kind) {
    const product = kind === 'product';
    const selectors = product
      ? '#quantity,#buybox [name="quantity"],#quantity_feature_div .a-dropdown-prompt'
      : '.sc-quantity-textfield,select[name="quantity"],input[name="quantity"],[data-testid="quantity"],' +
        '.sc-quantity-label + span,.sc-quantity-stepper [data-a-selector="value"],.sc-quantity-dropdown .a-dropdown-prompt';
    const controls = [...root.querySelectorAll(selectors)].filter(el=>product ? current(el) :
      visible(el) && (kind !== 'listing' || el.closest(card) === root));
    const values = new Set(controls.map(el=>clean(el.value ?? text(el)).replace(/^(?:qty|quantity)\s*:?\s*/i,'')));
    if (!values.size && root.dataset?.quantity) values.add(clean(root.dataset.quantity));
    if (!values.size) return kind === 'listing' ? '1' : '';
    const [value] = values;
    return values.size === 1 && /^[1-9]\d{0,3}$/.test(value) ? value : '';
  }
  // The recap and Messages use exactly the same fields. Re-read on tap
  // because the page can update a select's value without a DOM mutation.
  function selection(root) {
    const fields = new Map();
    const selectors = '[id^="variation_"] .selection,#twister .selection,#twister-plus-inline-twister .selection,.inline-twister-dim-title-value,[id^="variation_"] select';
    for (const choice of root.querySelectorAll(selectors)) {
      if (!current(choice)) continue;
      const value = text(choice.matches('select') ? choice.selectedOptions[0] : choice);
      const box = choice.closest('[id^="variation_"],.inline-twister-row,.a-section');
      const title = box?.querySelector('label,.a-form-label,.inline-twister-dim-title');
      const label = text(title).replace(/:.*$/,'').trim();
      if (title?.contains(choice) && !text(title).includes(':')) continue;
      if (!value || value.length > 120 || /^(select|choose|see options)\b/i.test(value)) continue;
      if (label && fields.has(label) && fields.get(label) !== value) return null;
      fields.set(label || choice,value);
    }
    const options = [...fields].map(([key,val])=>typeof key === 'string' ? key+': '+val : val);
    const qty = quantity(root,'product');
    return {options,qty};
  }
  function explicitOptions(root) {
    const values = new Set();
    for (const opt of root.querySelectorAll('.sc-product-variation,.sc-product-variation-item,[data-selected-option],.s-variation-selected,[data-cy="variation-recipe"] [aria-checked=true]')) {
      if (opt.querySelector('.sc-product-variation-item') || !visible(opt)) continue;
      if (root.matches(card) && opt.closest(card) !== root) continue;
      const value = clean(opt.getAttribute('data-selected-option') || opt.getAttribute('aria-label') || text(opt));
      if (value && !/^(select|choose|see options)\b/i.test(value)) values.add(value);
    }
    for (const [key,label] of [['selectedSize','Size'],['selectedColor','Color'],
        ['selectedPackCount','Pack count'],['selectedModel','Model']]) {
      const value = clean(root.dataset[key]);
      if (value && value.length <= 80 && !values.has(value)) values.add(label+': '+value);
    }
    return [...values];
  }

  // Use explicit page fields only. Leave the original full title and link untouched.
  function summarize(host,actionAnchor) {
    const heading = first(host,['[data-cy="title-recipe"] h2','h2','[data-product-title]']);
    const anchor = heading?.closest('a,button,[role=button]') || heading;
    let note = [...host.querySelectorAll('.family-options')].find(el=>el.closest(card) === host);
    const values = explicitOptions(host);
    if (!anchor || anchor === actionAnchor || anchor.closest(card) !== host || anchor === host || !visible(anchor) ||
        !values.length || values.length > 4 || values.join(' ').length > 120) {
      note?.remove();
      return;
    }
    if (!note) {
      note = document.createElement('div');
      note.className = 'family-options';
    }
    const line = values.join(' · ');
    if (note.textContent !== line) note.textContent = line;
    if (anchor.nextElementSibling !== note) anchor.after(note);
  }
  function item(root,kind) {
    const product = kind === 'product';
    if (product) root = productRoot();
    const listing = kind === 'listing';
    const link = listing ? own(root,productLinks) : !product && root.querySelector(productLinks);
    const id = product ? productId(root) : listing ? listingId(root) : root.dataset.asin || (link && productPath(link));
    if (!valid(id)) return null;
    const title = product ? [...root.querySelectorAll('#productTitle,#title h1,h1#title')].find(current) :
      listing ? own(root,'h2,[data-product-title]') || own(root,headings) : first(root,[
      '.sc-product-title .a-truncate-full','.sc-product-title','.sc-product-link h2','.sc-product-title-text','.sc-product-link .a-truncate-full',
      '[data-cy="title-recipe"] h2','h2','[data-product-title]']);
    // While a listing is being recycled, its title/photo can still link to
    // the old item. Wait for the explicit product identifiers to agree.
    if (listing) {
      const links = [title?.closest('a[href]'), title?.querySelector('a[href]'),
        own(root,'img.s-image,img')?.closest('a[href]')];
      for (const a of links) {
        const linked = a && productPath(a);
        if (linked && linked !== id) return null;
      }
    }
    const name = text(title) || clean(title?.getAttribute('aria-label') ||
      (!product && (link?.getAttribute('aria-label') || (listing ? own(root,'img.s-image,img') : root.querySelector('img.sc-product-image'))?.alt)));
    let options, qty;
    if (product) {
      const chosen = selection(root);
      if (!chosen) return null;
      options = chosen.options.join(', ');
      qty = chosen.qty;
    } else {
      options = explicitOptions(root).join(', ');
      qty = quantity(root,kind);
    }
    if (options.length > 300) return null;
    return {id,name:name.slice(0,220),price:priceOf(root,product),options,qty};
  }
  function refreshSelection(anchor) {
    let recap = document.getElementById('family-selection');
    const root = productRoot();
    const chosen = document.getElementById('family-simple') && visible(anchor) && root.querySelector('#productTitle') &&
      !anchor.parentElement.closest('button,a,label,[role=button]') && selection(root);
    if (!chosen?.options.length || chosen.options.length > 5) {
      recap?.remove();
      return;
    }
    const lines = chosen.options.slice();
    if (chosen.qty) lines.push('Quantity: '+chosen.qty);
    if (!recap) {
      recap = document.createElement('div');
      recap.id = 'family-selection';
    }
    const summary = lines.join('\n');
    if (recap.textContent !== summary) recap.textContent = summary;
    if (anchor.previousElementSibling !== recap) anchor.before(recap);
  }
  let port, candidate, expected, receive, updateButtons, timeout, unavailable = false;
  function connect(event) {
    if (event.source !== null || !expected || event.data !== expected || !event.ports?.length) return;
    event.stopImmediatePropagation();
    expected = null;
    const incoming = candidate = event.ports[0];
    // A transferred port alone does not prove the other end is still alive.
    incoming.onmessage = message => {
      if (candidate !== incoming || typeof message.data !== 'string' || !clean(message.data)) return;
      clearTimeout(timeout);
      window.removeEventListener('message',connect,true);
      delete window.familySharePending;
      window.familyShareInstalled = true;
      port = incoming;
      port.onmessage = receive;
      receive(message);
      port.postMessage('ready');
    };
  }
  function install() {
    const style = document.createElement('style');
    style.textContent = '[data-family-replaced]{display:none!important} .family-share{display:block!important;' +
      'position:static!important;clear:both;width:100%!important;max-width:100%;box-sizing:border-box;' +
      'height:auto!important;min-height:52px;padding:10px 6px;margin:6px 0;background:#143f63;color:white;' +
      'border:2px solid #092842;font:bold max(18px,1.1rem)/1.25 sans-serif;white-space:normal!important;' +
      'overflow-wrap:anywhere;border-radius:16px;touch-action:manipulation}' +
      '.family-share:focus-visible{outline:3px solid #006699;outline-offset:2px}';
    style.textContent += `
      .family-share[data-hint]::after {
        display:block;content:attr(data-hint);font:normal max(16px,.75rem)/1.25 sans-serif;margin-top:4px
      }
      html:not([data-family-off~="contrast"]) .family-share {
        background:#08365a!important;color:white!important;border-color:#05243c!important
      }
      .family-share:disabled {opacity:.8}
      .family-share[data-sticky] {margin:0;padding:6px;min-height:48px}
      .family-share[data-sticky]::after {display:none}
      .family-share[data-sticky="fixed"] {
        position:fixed!important;inset:auto 0 0!important;z-index:1000
      }
      [data-family-sticky-host],[data-family-sticky-host] :is(div,form,section):has(.family-share[data-sticky="bar"]) {
        height:auto!important;max-height:none!important;min-height:48px
      }
      .family-options {
        font:600 max(18px,.9rem)/1.35 sans-serif;color:#123b58;background:#edf6fc;
        padding:4px 8px;margin:4px 0;overflow-wrap:anywhere;white-space:normal;box-sizing:border-box
      }
      [data-family-cart] :is(.sc-action-undo,[data-action="undo-delete"],#sc-continue-shopping,
        .sc-list-item-removed,.sc-list-item-deleted,.sc-continue-shopping)
        :is(button,a,input[type=submit]), [data-family-cart] :is(button,a)[data-family-recovery] {
        min-height:52px!important;min-width:52px;box-sizing:border-box;max-width:100%;
        padding:8px 12px!important;white-space:normal!important;overflow-wrap:anywhere;
        font-size:max(18px,1rem)!important;font-weight:700;touch-action:manipulation;
      }
      [data-family-cart] a[data-family-recovery] {
        display:inline-flex;align-items:center;color:#08365a!important;background:#eff6fa;
        border:2px solid #08365a;border-radius:12px;margin-block:6px;text-decoration:underline;
      }
      #family-previous {background:#fff4ce;color:#392907;padding:10px;font-size:max(18px,1rem);
        white-space:pre-line;overflow-wrap:anywhere;margin:6px 0}
      .family-status {display:block;box-sizing:border-box;width:100%;padding:8px 10px;
        background:#eff6fa;color:#143f63;font:inherit;line-height:1.35;overflow-wrap:anywhere;white-space:normal}
      .family-settings {overflow-wrap:anywhere;display:block;min-height:48px;max-width:100%;margin:8px auto;padding:8px 16px;
        background:white;color:#143f63;border:2px solid #143f63;border-radius:12px;font:inherit;white-space:normal}
      [data-family-cart]:not([data-family-off~="promos"]) :is(#sc-saved-cart,#sc-saved-for-later,#sc-recommendations,#sc-cart-recommendations,
        #sc-upsell,#sc-attach-warranty,#sc-gift-wrap,#sc-gift-option,#sc-cart-upsell,#sc-buy-box-gift-checkbox,
        .sc-list-item-save-for-later,.sc-action-save-for-later,.sc-action-share,.sc-action-compare,
        .sc-product-gift-wrap,.sc-product-delivery-promise-upsell,.sc-product-promo,.sc-product-coupon,
        .sc-product-protection-plan,.sc-product-badge,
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
    let recipient = '', revision = 0;
    function label(kind) {
      if (!port && unavailable) return 'Go back and reopen to share';
      if (kind === 'settings') return 'Sharing settings';
      if (kind === 'options') return 'Shopping settings';
      if (kind === 'cart') return recipient ? 'Send my cart to '+recipient : 'Share cart';
      if (!recipient && kind === 'product') return 'Share product';
      return recipient ? 'Send to '+recipient : 'Share item';
    }
    function showLabel(btn) {
      const kind = btn.dataset.familyKind;
      const title = label(kind);
      btn.disabled = !port;
      btn.setAttribute('aria-busy',String(!port && !unavailable));
      btn.textContent = title;
      btn.setAttribute('aria-label',title);
      if (port && (kind === 'listing' || kind === 'product')) {
        btn.dataset.hint = kind === 'listing' ? 'Review in Messages' : 'Review the text in Messages before sending.';
        btn.setAttribute('aria-description',btn.dataset.hint);
      }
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
      btn.className = kind === 'settings' || kind === 'options' ? 'family-settings' : 'family-share';
      btn.dataset.familyKind = kind;
      showLabel(btn);
      btn.addEventListener('click',e => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.isTrusted || !port) return;
        share(kind,host);
      });
      return btn;
    }
    function share(kind,host) {
      if (kind === 'settings' || kind === 'options') return postOnce(kind);
      if (kind === 'product' && recheck()) {
        const root = productRoot();
        const key = JSON.stringify([productId(root),selection(root)]);
        if (saved.review !== key) {
          saved.review = key;
          saved.time = performance.now();
          previous.focus();
          return;
        }
        if (performance.now()-saved.time < 1200) return;
        saved = null;
        previous.remove();
      }
      const cart = kind === 'cart';
      if (cart !== isCart() || (!cart && excluded())) return;
      const rows = cart ? selectedRows() : [];
      if (!rows || (cart && JSON.stringify(rows.map(rowKey)) !== lastSelection)) {
        scanCart();
        return postOnce('check-cart');
      }
      const items = cart ? rows.map(row=>item(row,'cart')) : [item(host,kind)];
      if (!items.length || items.some(x=>!x)) {
        postOnce(cart ? 'check-cart' : 'check-item');
        return;
      }
      postOnce(JSON.stringify({kind,recipient,revision,items}),
        JSON.stringify([kind,recipient,revision,items.map(x=>[x.id,x.qty,x.options])]));
    }
    receive = event => {
      if (typeof event.data !== 'string') return;
      // Only the native end of this port can request a tap from the app's
      // bottom bar. Re-read the page just as for an inline product tap.
      if (event.data === 'tap-product') {
        if (productPath() && ask.isConnected && !document.hidden) share('product');
        return;
      }
      // Native settings use a revision so changing a number under the
      // same display name invalidates already-open shopping pages.
      const update = event.data.match(/^(\d+)\n(.*)$/);
      revision = update ? Number(update[1]) : 0;
      recipient = clean(update ? update[2] : event.data).slice(0,32);
      updateButtons();
    };
    updateButtons = () => {
      // These buttons can be detached when the recipient changes.
      const buttons = new Set([spare,ask,sticky,settings,optionsButton,...cartButtons.values(),...document.querySelectorAll('[data-family-kind]')]);
      buttons.forEach(showLabel);
    };
    // display:none alone leaves the default submitter active on Enter.
    // Track only the controls we disable and restore them on DOM reuse.
    const guarded = new Map();
    function suppress(anchor) {
      if (!anchor.hasAttribute('data-family-replaced')) anchor.setAttribute('data-family-replaced','');
      const owned = guarded.get(anchor) || new Set();
      guarded.set(anchor,owned);
      for (const el of owned) {
        if (!anchor.contains(el)) {
          el.disabled = false;
          owned.delete(el);
        }
      }
      const buttons = 'button,input[type=submit],input[type=image]';
      const targets = anchor.matches(buttons) ? [anchor] : anchor.querySelectorAll(buttons);
      for (const el of targets) {
        if (el.disabled) continue;
        el.disabled = true;
        owned.add(el);
      }
    }
    function release(anchor) {
      if (!guarded.has(anchor)) return;
      anchor.removeAttribute('data-family-replaced');
      for (const el of guarded.get(anchor)) el.disabled = false;
      guarded.delete(anchor);
    }
    function preventReplaced(e) {
      let el = e.type === 'submit' ? e.submitter : e.target;
      while (el && !guarded.has(el)) el = el.parentElement;
      if (!el) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    window.addEventListener('submit',preventReplaced,true);
    window.addEventListener('click',preventReplaced,true);
    function position(btn,anchor,after = false) {
      if ((after ? anchor.nextElementSibling : anchor.previousElementSibling) === btn) return;
      const focused = document.activeElement === btn;
      if (after) anchor.after(btn);
      else anchor.before(btn);
      if (focused) btn.focus({preventScroll:true});
    }
    // Limit only repeated taps on the same explicit action. Repeated quantity
    // increments, selection changes and ordinary navigation remain untouched.
    const repeat = new WeakMap();
    window.addEventListener('click',e=>{
      if (!e.isTrusted) return;
      const el = e.target.closest('#add-to-cart-button,.sc-action-delete button,.sc-action-delete input,' +
        '.sc-action-undo button,.sc-action-undo a,[data-action="undo-delete"],[data-family-recovery="undo"]');
      if (!el || !visible(el) || guarded.has(el)) return;
      const row = el.closest(cartRows + ',.sc-list-item-removed,.sc-list-item-deleted');
      const key = row ? JSON.stringify(rowKey(row)) : productId(productRoot());
      if (!key) return;
      const last = repeat.get(el);
      const now = performance.now();
      if (last && last.key === key && now-last.time < 800) {
        e.preventDefault();
        e.stopImmediatePropagation();
      } else repeat.set(el,{key,time:now});
    },true);
    const rowKey = row=>[row.dataset.itemid,row.dataset.itemId,row.dataset.asin,
      row.dataset.asin ? '' : row.querySelector('a[href*="/dp/"],a[href*="/gp/product/"],a[href*="/gp/aw/d/"]')?.pathname];
    let lastSelection;
    const cartButtons = new Map();
    const settings = makeButton('settings');
    const optionsButton = makeButton('options');
    const status = document.createElement('div');
    status.className = 'family-status';
    status.id = 'family-cart-status';
    status.setAttribute('role','status');
    status.setAttribute('aria-atomic','true');
    // Keep the original controls and event handlers. Never invent an undo
    // request or navigate to a guessed URL after a deletion.
    function recovery(inCart) {
      for (const el of document.querySelectorAll('[data-family-recovery]')) {
        if (!inCart || !/^(undo|undo delete|keep shopping|continue shopping)$/i.test(text(el)))
          el.removeAttribute('data-family-recovery');
      }
      if (!inCart) return;
      for (const el of document.querySelectorAll('.sc-action-undo :is(a,button),.sc-list-item-removed :is(a,button),.sc-list-item-deleted :is(a,button),[data-action="undo-delete"],a[href]')) {
        if (el.closest('[hidden],[aria-hidden=true]') || el.hasAttribute('data-family-recovery')) continue;
        if (/^undo( delete)?$/i.test(text(el)) && el.closest('.sc-action-undo,.sc-list-item-removed,.sc-list-item-deleted,[data-action="undo-delete"]')) {
          el.dataset.familyRecovery = 'undo';
        } else if (el.matches('a[href]') && el.origin === location.origin && /^(keep|continue) shopping$/i.test(text(el))) {
          el.dataset.familyRecovery = 'continue';
          if (!el.childElementCount && !el.hasAttribute('aria-label') && text(el) !== 'Keep shopping') el.textContent = 'Keep shopping';
        }
      }
    }
    function scanCart() {
      const anchors = new Set();
      const inCart = isCart();
      document.documentElement.toggleAttribute('data-family-cart',inCart);
      recovery(inCart);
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
        if (anchors.has(a)) continue;
        btn.remove();
        release(a);
        cartButtons.delete(a);
      }
      for (const a of anchors) {
        if (guard) suppress(a);
        const btn = cartButtons.get(a) || makeButton('cart');
        // Even a hidden template can be the form's default submitter.
        // Guard it without inserting a second visible share action.
        if (a.closest('[hidden],[aria-hidden=true],.aok-hidden') || a.style.display === 'none') btn.remove();
        else position(btn,a);
        cartButtons.set(a,btn);
      }
      const selection = inCart ? selectedRows() : [];
      const rows = selection || [];
      lastSelection = selection && JSON.stringify(rows.map(rowKey));

      const firstAnchor = [...cartButtons.values()].find(btn=>btn.getClientRects().length);
      const fallback = root && !firstAnchor && rows.length;
      const target = firstAnchor || root;
      if (!target) status.remove();
      else {
        const count = rows.length;
        const summary = !selection ? 'Check your selected items before sharing.' :
          !count ? 'Select an item to share.' :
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
      if (settings.isConnected) position(optionsButton,settings,true);
      else optionsButton.remove();
    }
    const spare = makeButton('cart');
    const listings = new Map();
    function listingAnchor(host) {
      for (const selector of ['[data-cy="price-recipe"],.a-price:not(.a-text-price)',headings,productLinks]) {
        const node = own(host,selector);
        if (!node) continue;
        // Do not put a button inside a product link or outside its own card.
        const row = node.closest('.a-row,[data-cy="price-recipe"]');
        const target = row && host.contains(row) && row !== host ? row : node;
        const anchor = target.closest('a,button,[role=button],label') || target;
        if (anchor !== host && anchor.closest(card) === host && visible(anchor)) return anchor;
      }
    }
    function scanListing(host,enabled) {
      // Cloning a row copies button markup without the live click listener.
      // Only keep the instance we created for this exact result.
      const old = listings.get(host);
      for (const btn of host.querySelectorAll('[data-family-kind="listing"]')) {
        if (btn !== old?.button && btn.closest(card) === host) btn.remove();
      }
      let anchor, replace = false;
      const search = /^\/(?:s|gp\/aw\/s)(?:\/|$)/.test(location.pathname);
      if (enabled && host.isConnected && host.matches(card) && (host.matches(result) || search) &&
          valid(listingId(host)) &&
          !host.closest('[hidden],[aria-hidden=true],.aok-hidden')) {
        for (const el of host.querySelectorAll(controls + ',[data-action="add-to-cart"]')) {
          if (el.closest(card) !== host || el.classList.contains('family-share')) continue;
          const kind = action(el);
          if (!kind) continue;
          const target = slot(el);
          if (target === host || target.closest(card) !== host || target.parentElement.closest('a,button,[role=button],label') ||
              target.closest('[hidden],[aria-hidden=true],.aok-hidden') || target.style.display === 'none') continue;
          if (kind === 'cart') {
            anchor = target;
            replace = true;
            break;
          }
          if (kind === 'options') anchor = target;
        }
        // MShop layers direct children of the result on top of its photo.
        anchor ||= listingAnchor(host);
        summarize(host,anchor);
      }
      else own(host,'.family-options')?.remove();
      if (old && (old.anchor !== anchor || old.replace !== replace)) {
        release(old.anchor);
        old.button.remove();
        listings.delete(host);
      }
      if (!anchor) return;
      if (replace) suppress(anchor);
      const button = listings.get(host)?.button || makeButton('listing',host);
      position(button,anchor,true);
      listings.set(host,{button,anchor,replace});
    }

    let productGuards = new Set();
    let stickyHost;
    const ask = makeButton('product');
    const sticky = makeButton('product');
    // Preserve the page's own selection on Back. Never click a swatch, edit a
    // purchase form or silently share changed options after a cached return.
    let saved;
    const previous = document.createElement('div');
    previous.id = 'family-previous';
    previous.setAttribute('role','status');
    previous.tabIndex = -1;
    function remember() {
      if (previous.isConnected || !ask.isConnected || !productPath()) return;
      const root = productRoot();
      const chosen = selection(root);
      if (chosen && (chosen.options.length || chosen.qty)) {
        saved = {url:location.href, id:productId(root), chosen:JSON.stringify(chosen),
          lines:chosen.options.concat(chosen.qty ? ['Quantity: '+chosen.qty] : [])};
      }
    }
    function recheck() {
      if (!saved || saved.url !== location.href || !ask.isConnected) {
        previous.remove();
        return false;
      }
      const root = productRoot();
      if (saved.id === productId(root) && saved.chosen === JSON.stringify(selection(root))) {
        delete saved.review;
        previous.remove();
        return false;
      }
      const message = 'Your choices changed. Before, you picked:\n'+saved.lines.join('\n')+
        '\nCheck this item. Tap Send again if everything looks right.';
      if (previous.textContent !== message) previous.textContent = message;
      const anchor = document.getElementById('family-selection') || ask;
      if (anchor.previousElementSibling !== previous) anchor.before(previous);
      return true;
    }
    window.addEventListener('pagehide',e=>{if (e.persisted) remember();});
    document.addEventListener('visibilitychange',()=>{if (document.hidden) remember(); else schedule();});
    document.addEventListener('change',e=>{
      if (e.isTrusted && e.target.closest('#quantity,#buybox [name="quantity"],#twister,[id^="variation_"]')) saved = null;
    },true);
    function stickySlot(anchor) {
      for (let el = anchor; el && el !== document.body; el = el.parentElement) {
        const pos = getComputedStyle(el).position;
        if (pos === 'fixed' || pos === 'sticky') return el;
      }
      return anchor.closest('[id*="sticky" i],[class*="sticky" i],[data-cy*="sticky" i]');
    }
    function scanProduct(enabled) {
      const next = new Set();
      let primary, fallback, bar, container, detail;
      // Amazon sometimes clones the entire form, including our disabled
      // placeholder. Clones have neither the port nor a live click handler.
      for (const btn of document.querySelectorAll('[data-family-kind="product"]')) {
        if (btn !== ask && btn !== sticky) btn.remove();
      }
      if (enabled) {
        const scope = productRoot();
        for (const el of document.querySelectorAll(controls + ',[data-action="add-to-cart"],#buyNow_feature_div,#buyNow')) {
          if (el.closest(card + ',.family-share,[id^="sims-"],[data-csa-c-slot-id*="recommend" i],#similarities_feature_div,#sponsoredProducts_feature_div')) continue;
          const kind = action(el);
          if (kind !== 'cart' && kind !== 'buy') continue;
          const anchor = slot(el);
          if (anchor.parentElement.closest('a,button,[role=button],label') ||
              anchor.querySelector('#quantity,#productTitle,select,[role=switch],input[type=radio]') ||
              [...next].some(other=>other.contains(anchor))) continue;
          const floating = stickySlot(anchor);
          if (!scope.contains(anchor) && !floating && !anchor.closest('#buybox,#add-to-cart-button,#buy-now-button')) continue;
          // Suppressed controls have no rects. Test the surrounding offer
          // too, so hiding a submitter never alternates with restoring it.
          const active = current(anchor.parentElement) && !anchor.matches('[hidden],[aria-hidden=true],.aok-hidden') &&
            anchor.style.display !== 'none' && anchor.style.visibility !== 'hidden';
          if (kind === 'buy') {
            if (el.matches('#buyNow_feature_div,#buyNow') && [...el.querySelectorAll(controls)]
                .some(child => action(child) === 'buy')) continue;
            if (anchor.querySelector('#add-to-cart-button,[name="submit.add-to-cart"]')) continue;
            if (guard) next.add(anchor);
            if (!fallback && active && !floating) fallback = anchor;
          } else {
            next.add(anchor);
            if (!active) continue;
            if (floating) {
              if (!bar) {
                bar = anchor;
                if (anchor !== floating) container = floating;
                sticky.dataset.sticky = container ? 'bar' : 'fixed';
              }
            } else if (!primary || (!primary.closest('#buybox') && anchor.closest('#buybox')) ||
                (!primary.matches('#add-to-cart-button') && anchor.matches('#add-to-cart-button'))) primary = anchor;
          }
        }
        if (!primary && !fallback && productPath()) {
          // Listings without a buy box still have a shareable product link.
          detail = ['#availability','#corePrice_feature_div','#productTitle','#title h1']
            .map(selector=>scope.querySelector(selector)).find(current);
          detail = detail?.closest('a,button,[role=button]') || detail;
          if (!current(detail)) detail = null;
        }
      }
      for (const target of productGuards) if (!next.has(target)) release(target);
      for (const target of next) suppress(target);
      productGuards = next;
      if (container !== stickyHost) {
        stickyHost?.removeAttribute('data-family-sticky-host');
        stickyHost = container;
        stickyHost?.setAttribute('data-family-sticky-host','');
      }
      if (bar) position(sticky,bar);
      else sticky.remove();
      if (primary || fallback) position(ask,primary || fallback);
      else if (detail) {
        // The recap belongs between the detail and the button.
        if (detail.nextElementSibling === previous) detail = previous;
        if (detail.nextElementSibling?.id === 'family-selection') detail = detail.nextElementSibling;
        position(ask,detail,true);
      } else ask.remove();
      refreshSelection(ask);
      if (!enabled || saved?.url !== location.href) saved = null;
      recheck();
    }

    // Keep per-card work proportional to changed listings. Navigation and
    // entering/leaving a cart invalidate the entire set of eligible cards.
    let pending = false, full = true, lastPage, wasCart = false, wasProduct = false;
    const dirty = new Set();
    function scan() {
      pending = false;
      const inCart = isCart();
      const enabled = !inCart && !excluded();
      const product = enabled && !!(productPath() || document.querySelector('#productTitle'));
      if (full || lastPage !== location.href || wasCart !== inCart) {
        listings.forEach((_,host)=>dirty.add(host));
        if (enabled) document.querySelectorAll(card).forEach(host=>dirty.add(host));
      }
      if (inCart || wasCart) scanCart();
      for (const host of dirty) scanListing(host,enabled);
      dirty.clear();
      if (product || wasProduct) scanProduct(product);
      full = false;
      lastPage = location.href;
      wasCart = inCart;
      wasProduct = product;
    }
    function schedule() {
      if (!pending) {
        pending = true;
        requestAnimationFrame(scan);
      }
    }
    function collect(node) {
      if (node.nodeType !== 1) return;
      if (node.matches(card) || listings.has(node)) dirty.add(node);
      node.querySelectorAll(card).forEach(host=>dirty.add(host));
    }
    new MutationObserver(records=>{
      let refresh = false;
      for (const r of records) {
        const target = r.target.nodeType === 3 ? r.target.parentElement : r.target;
        if (!target) continue;
        const host = target.closest(card);
        if (host) dirty.add(host);
        if (listings.has(target)) dirty.add(target);
        if (r.type === 'childList') {
          r.removedNodes.forEach(collect);
          r.addedNodes.forEach(collect);
        } else if (r.type === 'attributes' && ['hidden','aria-hidden','class'].includes(r.attributeName) && !host) {
          if (r.attributeName !== 'class' || /\baok-hidden\b/.test(r.oldValue) || target.classList.contains('aok-hidden')) collect(target);
        }
        if (r.attributeName === 'class' || r.attributeName === 'style') {
          if (!wasCart && !wasProduct && !host) continue;
          if (wasCart && !guarded.has(target) && !target.closest(cartRoots+','+cartRows) && !target.querySelector(cartRoots+','+cartRows)) continue;
        }
        refresh = true;
      }
      if (refresh || dirty.size) schedule();
    }).observe(document.documentElement, {
      childList:true, characterData:true, subtree:true, attributes:true, attributeOldValue:true,
      attributeFilter:['data-asin','data-component-type','data-family-replaced','value','aria-label','aria-checked',
        'checked','disabled','aria-disabled','data-selected-option','data-selected-size','data-selected-color','data-selected-model','data-selected-pack-count','data-selected','data-isselected','data-is-selected',
        'data-removed','hidden','aria-hidden','class','style','id','name','href','data-action','data-cy','data-testid']
    });
    document.addEventListener('change',schedule,true);
    document.addEventListener('input',schedule,true);
    const reset = ()=>{ full = true; schedule(); };
    window.addEventListener('popstate',reset);
    window.addEventListener('pageshow',reset);
    window.addEventListener('resize',schedule);
    scan();
  }
  // Register before scanning. The native page callbacks can retry without
  // installing a second observer or accepting a port from an older offer.
  window.familySharePending = key => {
    if (port || !/^family-port-\d+$/.test(key)) return false;
    candidate?.close();
    candidate = null;
    expected = key;
    return true;
  };
  window.addEventListener('message', connect, true);
  if (window.document) {
    timeout = setTimeout(()=>{
      if (port) return;
      unavailable = true;
      updateButtons();
    },6000);
    install();
  }
  return true;
})();
