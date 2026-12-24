(() => {
  if (!['https://www.amazon.com','https://amazon.com'].includes(location.origin)
      || document.getElementById('family-simple')) return;
  if (/^\/(?:gp\/(?:cart|buy)|cart|checkout)(?:\/|$)/.test(location.pathname)) return;
  const style = document.createElement('style');
  style.id = 'family-simple';
  style.textContent = `
    :is([data-component-type="s-search-result"],#dp,#dp-container,#imageBlock,#imageBlock_feature_div,#main-image-container) :is(
      [aria-label="Share" i], [aria-label^="Share this" i], [aria-label="Like" i],
      [aria-label^="Add to list" i], [aria-label^="Add to wish list" i], [aria-label^="Save to list" i],
      [data-action="a-share"], [data-action="add-to-list"], [data-action="s-add-to-list"],
      .a-icon-share, .s-social-proof-text, .s-product-insights, [data-cy="social-proof-recipe"],
      [data-cy="installment-recipe"], .s-variation-expander, .s-image-overlay-heart,
      [data-cy="rufus-recipe"], [data-action*="rufus" i]
    ),
    #share_feature_div,#socialShare_feature_div,#socialShare,#shareDPLink,#shareLink,
    #add-to-wishlist-button-group,#wishListMainButton,#add-to-wishlist-button,
    #addToList_feature_div,#wishlistButton_feature_div,#imageBlockVariations_feature_div .a-icon-heart,
    #rufus_feature_div,[id^="rufus"][id$="_feature_div" i],#askDPSearch_feature_div,
    #askATFLink,#ask_feature_div,#dp-ads-center-promo_feature_div,#sims-consolidated-1_feature_div,
    #productDetails_upsell_feature_div,#attachAccessoryInstallments_feature_div,
    #attach-warranty-pane,#attach-warranty-display,#warranty_feature_div,#protectionPlan_feature_div,
    #installmentCalculator_feature_div,#installmentPayment_feature_div,#monthlyPayments_feature_div,
    #paymentPlan_feature_div,#payOverTime_feature_div,#creditNewCustomer_feature_div,
    #primeDPUpsell_feature_div,#primeUpsell_feature_div,#giftCardUpsell_feature_div,
    #nav-bottom-bar [aria-label="Menu" i],#nav-bottom-bar #nav-hamburger-menu,
    [role="tablist"][aria-label*="bottom" i] [aria-label="Menu" i] {display:none!important}
    :is(#nav-search,[role="search"]) :is([aria-label*="voice" i],[aria-label*="camera" i],[aria-label*="amazon lens" i],[aria-label*="visual search" i]),
    #nav-voice-search,#nav-camera-search,#nav-search-lens,#brandStoreLink,#brandStore_feature_div,
    #bylineInfo[href*="/stores/"],#bylineInfo_feature_div a[href*="/stores/"],
    #shipsFromSoldBy_feature_div,#tabular-buybox,#tabular_buybox,#merchant-info,#merchantInfoFeature_feature_div,
    #tabularBuybox_feature_div,#sims-fbt,#purchase-sims-feature,#purchase-sims-feature_div,
    #similarities_feature_div,#similaritiesWidget_feature_div,#frequentlyBoughtTogether_feature_div,
    #customersAlsoBought_feature_div,#sp_detail,#sp_detail2,#sp_detail3,#sp_detail4,
    [id^="sims-consolidated-"],[id^="sims-fbt-"],[id^="sims-p13n-"],
    [id*="protectionPlan" i][id$="_feature_div"],[id*="warranty" i][id$="_feature_div"],
    [id*="installment" i][id$="_feature_div"],[id*="financing" i][id$="_feature_div"],
    #attach-warranty,#attach-warranty-section,#attach-warranty-feature-div,#attach-warranty-pane-container,
    #paymentPlans_feature_div,#monthlyPayment_feature_div,#buyNowPayLater_feature_div,
    [data-family-muted] {display:none!important}
    #bylineInfo,#bylineInfo_feature_div,#bylineInfo_feature_div *,[data-cy="brand-recipe"] {
      font-size:max(14px,.85rem)!important;font-weight:400!important;color:#555!important;
    }
    #title_feature_div,#bylineInfo_feature_div,#imageBlock_feature_div,#price_feature_div,
    #featurebullets_feature_div,#productDescription_feature_div,#productOverview_feature_div,
    #buybox_feature_div,#quantity_feature_div,#addToCart_feature_div,#buyNow_feature_div,
    [data-component-type="s-search-result"] .a-section {
      margin-block:4px!important;padding-block:2px!important;
    }
    /* Keep product links, badges, swatches and the sharing action intact. */
    :is(#nav-search-bar-form,#nav-search-keywords-container,#nav-search,[role=search],header form[action="/s"])
      :is(button,[role=button],a,input[type=image]):is([aria-label*="microphone" i],[title*="voice" i],
      [title*="camera" i],[aria-label*="voice" i],[aria-label*="camera" i],[aria-label*="lens" i],
      [data-action*="voice" i],[data-action*="camera" i],:has([alt*="camera" i],[alt*="voice" i])),
    :is(#nav-bottom-bar,#navFooterMobile,#nav-bottom-nav,[role=navigation],[role=tablist]):has([href*="/cart"],[aria-label*="cart" i])
      :is([aria-label="Open menu" i],[aria-label="Menu" i],[aria-label="Main menu" i],#nav-hamburger-menu),
    [data-component-type="s-search-result"] :is(button,[role=button],a:not([href*="/dp/"]),[role=switch])
      :is(.a-icon-heart,.s-heart-icon),
    [data-component-type="s-search-result"] :is(button,[role=button],a:not([href*="/dp/"]),[role=switch]):not(.family-share):is(
      [aria-label^="Save for later" i],[aria-label^="Add to your list" i],[aria-label^="Save this item" i],
      [aria-label^="Remove from list" i],[data-action*="wishlist" i],[data-action*="heart" i],
      :has(.a-icon-heart,.s-heart-icon,[class*="wishlist" i],[aria-label^="Add to list" i])),
    [data-component-type="s-search-result"] :is([data-cy="image-container"],.s-image-container,.s-product-image-container,
      .s-image-overlay,[data-cy="image-recipe"],.s-product-image):not(.family-share)
      :is(button,[role=button],a:not([href*="/dp/"])):not(.family-share):not(:has(img.s-image,input,select)):is(
      [aria-label^="More options" i],[aria-label^="Quick view" i],[aria-label^="Show more" i],
      [aria-label^="Save" i],[aria-label^="More actions" i],:has(.a-icon-dropdown,.a-icon-extender-expand,
      [class*="chevron" i],[class*="heart" i],svg:only-child):not([aria-label])) {display:none!important}
    [data-component-type="s-search-result"] :is(.a-section,.a-row,.a-spacing-base,.a-spacing-small,
      .a-spacing-medium,.a-spacing-top-base,.a-spacing-top-small,.a-spacing-top-medium,
      [data-cy$="-recipe"],form:has(.family-share)):not(.family-share) {
      margin-block:2px!important;padding-block:0!important;
    }
    [data-component-type="s-search-result"] :is(.a-section,.a-row,form,[data-cy$="-recipe"]):has(.family-share) {
      min-height:0!important;height:auto!important;justify-content:flex-start!important;row-gap:4px!important;
    }
    [data-component-type="s-search-result"] :is(.s-image-container,[data-cy="image-container"],.s-product-image-container) {
      min-height:0!important;align-self:start!important;
    }
    [data-component-type="s-search-result"] .family-share {margin-block:4px!important;min-height:52px!important}
    #productTitle {font-weight:600!important;line-height:1.25!important}
    #family-preview {margin:6px 0 10px;padding:0 12px;line-height:1.4;overflow-wrap:anywhere;color:inherit}
    [data-family-details] :is(.a-expander-content,.a-expander-partial-collapse-content,.a-truncate-full,
      .a-truncate,.a-expander-inner) {
      display:block!important;max-height:none!important;height:auto!important;overflow:visible!important;
      position:static!important;visibility:visible!important;opacity:1!important;white-space:normal!important;
    }
    [data-family-details] :is(.a-expander-content-fade,.a-truncate-cut,
      .a-expander-prompt,.a-icon-extender-expand,.a-icon-extender-collapse,[aria-label*="Alexa" i],
      [alt*="Alexa" i],[id*="alexa" i],[class*="alexa" i]) {display:none!important}
    [data-family-details] :is(td,th,li) {padding-block:3px!important;overflow-wrap:anywhere}
  `;
  (document.head || document.documentElement).append(style);

  // Catch unlabelled experiments only on short leaf nodes. Never remove a
  // product container, a variation selector, a price or a purchase control.
  const scope = '[data-component-type="s-search-result"],#dp,#dp-container,#imageBlock,#buybox';
  const selectors = 'span,p,button,a,[role=button],h2,h3,h4,div,th,td,li';
  const details = '#productOverview_feature_div,#featurebullets_feature_div,#feature-bullets,#productDetails_expanderSectionTablesSection,#topHighlights_feature_div,#productFactsDesktopExpander,#productFactsMobileExpander,#productDescription_feature_div';
  const textOf = el => (el?.textContent || '').replace(/\s+/g,' ').trim();
  const keep = '#productTitle,#buybox,#add-to-cart-button,.family-share,#ASIN,#twister,select,#imageBlock,#productDescription,#feature-bullets,.a-price.priceToPay';
  function mute(el) {
    if (el && !el.matches(keep) && !el.querySelector(keep)) el.setAttribute('data-family-muted','');
  }
  function simplify(el) {
    const text = textOf(el);
    if (!text || text.length > 165 || el.closest('h1,#productTitle,#family-preview,#productDescription,#feature-bullets,[data-family-muted]')) return;
    if (/^visit (?:the )?.*store$/i.test(text)) return mute(el.closest('a') || el);
    if (/^(?:top highlights|about this item)$/i.test(text)) {
      const part = el.closest('[id$="_feature_div"],.a-expander-container,section,.a-cardui');
      if (part && !part.querySelector('#buybox,#productTitle')) part.setAttribute('data-family-details','');
    }
    if (/^(?:protection plans?|add (?:a )?protection plan|customers (?:who .+ also (?:bought|viewed)|also (?:bought|viewed|considered))|frequently bought together|buy it with|you might also like|related products|similar items|more items to explore|inspired by your browsing history|products related to this item|compare with similar items)\b/i.test(text)) {
      mute(el.closest('[id$="_feature_div"],[data-cel-widget],.a-carousel-container,.a-cardui,section,.a-accordion-row-container') || el);
    } else if (/\bAPR\b|\$\s*[\d,.]+\s*\/(?:mo|month)\b|\bpay over time\b/i.test(text)) {
      const offer = el.closest('.a-row,p,.a-section,[id$="_feature_div"]');
      if (offer && textOf(offer).length < 230 && !offer.querySelector('.a-price:not(.a-text-price),#priceblock_ourprice')) mute(offer);
      else if (!el.closest('.a-price') && !el.querySelector('.a-price')) mute(el);
    } else if (/^(?:ships from|sold by|ships from and sold by)\b/i.test(text)) {
      const block = el.closest('table,ul,.a-cardui,[id$="_feature_div"],section,.a-section');
      if (block && /ships from/i.test(textOf(block)) && /sold by/i.test(textOf(block))) mute(block);
      else mute(el.closest('tr,li,.a-row') || el);
    }
  }
  function refreshDetails() {
    document.querySelectorAll(details).forEach(part=>part.setAttribute('data-family-details',''));
    document.querySelectorAll('[data-family-details]').forEach(part => {
      part.querySelectorAll('.a-expander-content,.a-expander-partial-collapse-content,.a-truncate-full').forEach(body => {
        body.removeAttribute('hidden');
        if (body.getAttribute('aria-hidden') === 'true') body.setAttribute('aria-hidden','false');
      });
      part.querySelectorAll('a,button,[role=button],.a-expander-header').forEach(toggle => {
        if (/^(?:see|show|read) (?:more|less)(?: about this item)?$/i.test(textOf(toggle))) mute(toggle);
      });
    });
    const photo = document.querySelector('#imageBlock_feature_div,#imageBlock,#main-image-container,#imageCarousel_feature_div,#image-block');
    const source = document.querySelector('#productDescription p,#productDescription_feature_div p')
      || document.querySelector('#productDescription')
      || document.querySelector('#feature-bullets li:not(.aok-hidden) .a-list-item,#featurebullets_feature_div li,#topHighlights_feature_div li');
    let preview = document.getElementById('family-preview');
    const text = textOf(source);
    if (!photo || !text || !document.querySelector('#productTitle') || photo.closest('a,button') ||
        !(photo.compareDocumentPosition(source) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      preview?.remove();
      return;
    }
    // Plain text only. Leave the full description and specs in their original sections.
    const brief = text.length > 240 ? text.slice(0,237).replace(/\s+\S*$/,'') + '…' : text;
    if (!preview) {
      preview = document.createElement('p');
      preview.id = 'family-preview';
    }
    if (preview.textContent !== brief) preview.textContent = brief;
    if (preview.parentElement !== photo.parentElement || preview.previousElementSibling !== photo) photo.after(preview);
  }
  let scheduled = false;
  function scheduleDetails() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; refreshDetails(); });
  }
  function trim(el) {
    if ((!el.childElementCount || el.matches('h2,h3,h4,a,p,.a-row')) && el.closest(scope) && !el.closest('h1,#productTitle,select,.family-share')) simplify(el);
    if (el.childElementCount || !el.closest(scope) || el.closest('h1,h2,.a-price,#productTitle,select,.family-share')) return;
    const text = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g,' ').trim();
    if (text.length > 120) return;
    if (/^(?:[\d,.]+[km]?\+? bought in past month|share(?: this (?:product|item))?|like|add to (?:wish )?list|save to list|select plan|ask rufus|ask a question|compare with similar items)$/i.test(text)) {
      const target = el.closest('button,a,[role=button]') || el;
      if (!target.querySelector('input,select,.a-price,.family-share') && target.textContent.trim().length <= 120) target.style.setProperty('display','none','important');
    }
  }
  function clean(root) {
    if (root.nodeType !== 1) return;
    if (root.matches(selectors)) trim(root);
    root.querySelectorAll(selectors).forEach(trim);
  }
  document.querySelectorAll(scope).forEach(clean);
  refreshDetails();
  new MutationObserver(records => {
    for (const r of records) for (const node of r.addedNodes) {
      if (node.nodeType === 3 && node.parentElement) trim(node.parentElement);
      else clean(node);
    }
    scheduleDetails();
  }).observe(document.documentElement,{childList:true,subtree:true});
})();
