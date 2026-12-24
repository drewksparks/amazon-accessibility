(() => {
  if (!['https://www.amazon.com','https://amazon.com'].includes(location.origin)
      || document.getElementById('family-simple')) return;
  if (/^\/(?:gp\/(?:cart|buy)|cart|checkout)(?:\/|$)/.test(location.pathname)) return;
  const off = new Set((document.documentElement.dataset.familyOff || '').split(' '));
  if (off.has('simple')) return;
  const promos = !off.has('promos');
  const style = document.createElement('style');
  style.id = 'family-simple';
  style.textContent = `
    :is([data-component-type="s-search-result"],#dp,#dp-container,#imageBlock,#imageBlock_feature_div,#main-image-container) :is(
      [aria-label="Share" i], [aria-label^="Share this" i], [aria-label="Like" i],
      [aria-label^="Add to list" i], [aria-label^="Add to wish list" i], [aria-label^="Save to list" i],
      [data-action="a-share"], [data-action="add-to-list"], [data-action="s-add-to-list"],
      .a-icon-share, .s-image-overlay-heart,
      [data-cy="rufus-recipe"], [data-action*="rufus" i]
    ),
    #share_feature_div,#socialShare_feature_div,#socialShare,#shareDPLink,#shareLink,
    #add-to-wishlist-button-group,#wishListMainButton,#add-to-wishlist-button,
    #addToList_feature_div,#wishlistButton_feature_div,#imageBlockVariations_feature_div .a-icon-heart,
    #rufus_feature_div,[id^="rufus"][id$="_feature_div" i],#askDPSearch_feature_div,
    #askATFLink,#ask_feature_div,
    ${promos ? `
    [data-component-type="s-search-result"] :is(.s-social-proof-text,.s-product-insights,
      [data-cy="social-proof-recipe"],[data-cy="installment-recipe"]),
    #dp-ads-center-promo_feature_div,#sims-consolidated-1_feature_div,
    #productDetails_upsell_feature_div,#attachAccessoryInstallments_feature_div,
    #attach-warranty-pane,#attach-warranty-display,#warranty_feature_div,#protectionPlan_feature_div,
    #installmentCalculator_feature_div,#installmentPayment_feature_div,#monthlyPayments_feature_div,
    #paymentPlan_feature_div,#payOverTime_feature_div,#creditNewCustomer_feature_div,
    #primeDPUpsell_feature_div,#primeUpsell_feature_div,#giftCardUpsell_feature_div,
    ` : ''}
    #nav-bottom-bar [aria-label="Menu" i],#nav-bottom-bar #nav-hamburger-menu,
    [role="tablist"][aria-label*="bottom" i] [aria-label="Menu" i] {display:none!important}
    ${promos ? `
    #brandStoreLink,#brandStore_feature_div,
    #bylineInfo[href*="/stores/"],#bylineInfo_feature_div a[href*="/stores/"],
    #shipsFromSoldBy_feature_div,#tabular-buybox,#tabular_buybox,#merchant-info,#merchantInfoFeature_feature_div,
    #tabularBuybox_feature_div,#sims-fbt,#purchase-sims-feature,#purchase-sims-feature_div,
    #similarities_feature_div,#similaritiesWidget_feature_div,#frequentlyBoughtTogether_feature_div,
    #customersAlsoBought_feature_div,
    [id^="sims-consolidated-"],[id^="sims-fbt-"],[id^="sims-p13n-"],
    [id*="protectionPlan" i][id$="_feature_div"],[id*="warranty" i][id$="_feature_div"],
    [id*="installment" i][id$="_feature_div"],[id*="financing" i][id$="_feature_div"],
    #attach-warranty,#attach-warranty-section,#attach-warranty-feature-div,#attach-warranty-pane-container,
    #paymentPlans_feature_div,#monthlyPayment_feature_div,#buyNowPayLater_feature_div,
    ` : ''}
    [data-family-muted] {display:none!important}
    ${promos ? `
    :is(#dp,#dp-container,[data-component-type="s-search-result"],#gw-layout)
      :is(#dealCountdownTimer,#dealCountdownTimer_feature_div,.deal-countdown-timer,
      [data-cy="deal-countdown-recipe"],[data-cy="deal-badge-recipe"],
      #creditCardBanner,#floatingPromoBanner,#promotionalOverlay_feature_div,#recommendations_feature_div,
      [data-cy="recommendations-recipe"],#sims-complementary_feature_div,#sims-consolidated-2_feature_div):not(:has(
        input,select,.a-price,#quantity,#availability,#deliveryBlockMessage,#productTitle,
        #add-to-cart-button,[role=alert],[role=switch],[id^="variation_"],[id^="sns" i],
        .a-icon-star,.a-icon-star-small,[data-component-type="s-search-result"],
        #customerReviews,#acrCustomerReviewText,[data-cy="reviews-block"],[aria-live]
      )) {display:none!important}
    ` : ''}
    /* Only hide a recurring alternative beside an explicitly selected one-time
       offer. CSS follows live input state even when a script changes it.
       Unknown, active and subscription-only offers retain their full terms. */
    :is(#dp,#dp-container,#buybox) :is(div,fieldset,section):has(>
      :is(#newAccordionRow,[id^="oneTimePurchase" i],[data-a-name="oneTimePurchase" i])
      :is(input[type=radio]:checked,[role=radio][aria-checked=true]))
      > :is([id^="snsAccordionRow" i],[data-a-name="sns" i],[data-a-name="subscribeAndSave" i]):has(
          input[type=radio]:not(:checked),[role=radio][aria-checked=false]
        ):not(.a-accordion-active,[aria-expanded=true],[aria-checked=true]):not(:has(
          input:checked,[aria-checked=true],[aria-expanded=true],.a-accordion-active,
          .family-share,#add-to-cart-button,#quantity,[name="submit.add-to-cart"]
        )) {display:none!important}
    ${promos ? `
    :is(#dp,#dp-container) :is(#primeDPUpsell,#primeUpsell,#primeExclusiveUpsell_feature_div,
      #creditCardUpsell_feature_div,#creditCardMarketplace_feature_div,#points_feature_div,
      #giftCardBalance_feature_div,#giftOptions_feature_div,#addToRegistry_feature_div,
      #addToIdeaList_feature_div,#socialProofing_feature_div,#socialProofingAsinFaceout_feature_div,
      #purchase-sims-feature,#purchase-sims-feature_div,#sims-consolidated-1_feature_div,
      #product-comparison_feature_div,
      #comparison_table_feature_div,#compareSimilarItems_feature_div,#sims-bundle_feature_div,
      #shopTheLook_feature_div,#brandStory_feature_div,#aplusBrandStory_feature_div,
      #customerQuestions_feature_div,#askFromAskWidget,#ask-btf_feature_div,
      #reportAnIssue_feature_div,#tellAFriend_feature_div,
      #dp-ads-endcap_feature_div,#dp-ads-center-promo_feature_div,#productAds_feature_div):not(:has(
        #productTitle,#add-to-cart-button,.family-share,#quantity,#twister,[id^="variation_"],
        [id^="snsAccordionRow" i],#buybox,#productDescription,#feature-bullets
      )) {display:none!important}
    ` : ''}
    [data-family-subscription]:has(
      input[type=checkbox]:not(:checked):not(:indeterminate),
      [role=switch][aria-checked=false],[role=checkbox][aria-checked=false]
    ):not(:has(input:checked,input:indeterminate,[aria-checked=true],[aria-checked=mixed],
      [aria-pressed=true],input[type=radio],.family-share,#quantity,#add-to-cart-button)) {
      display:none!important;
    }
    #family-selection {
      display:block;box-sizing:border-box;width:100%;max-width:100%;margin:8px 0;padding:8px 12px;
      background:#eff6fa;color:#143f63;font-size:max(18px,1rem);font-weight:600;line-height:1.35;
      white-space:pre-line;overflow-wrap:anywhere;text-align:left;
    }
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
      :is(button,[role=button],a,input[type=image]):not(:has(input,textarea,[contenteditable])):is(
        #nav-voice-search,#nav-camera-search,#nav-search-lens,
        [aria-label="Microphone" i],[aria-label="Camera" i],[aria-label="Amazon Lens" i],
        [aria-label="Camera search" i],[aria-label="Voice search" i],[aria-label="Visual search" i],
        [aria-label="Search by voice" i],[aria-label="Search with camera" i],
        [title="Camera search" i],[title="Voice search" i],
        [data-action="voice-search" i],[data-action="camera-search" i],
        :not([aria-label]):has([alt="camera" i],[alt="voice" i])),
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
  const selectors = 'span,p,button,a,[role=button],[role=heading],h2,h3,h4,div,th,td,li';
  const details = '#productOverview_feature_div,#featurebullets_feature_div,#feature-bullets,#productDetails_expanderSectionTablesSection,#topHighlights_feature_div,#productFactsDesktopExpander,#productFactsMobileExpander,#productDescription_feature_div';
  const textOf = el => (el?.textContent || '').replace(/\s+/g,' ').trim();
  const recurring = '[id^="sns" i],[id*="subscribeAndSave" i],[data-a-name="sns" i],[data-a-name="subscribeAndSave" i]';
  const keep = recurring + ',[role=switch],input[type=checkbox],input[type=radio],[role=radio],[data-family-subscription],#quantity,[name="submit.add-to-cart"],[id^="variation_"],#productTitle,#buybox,#add-to-cart-button,.family-share,#ASIN,#twister,select,#imageBlock,#productDescription,#feature-bullets,.a-price.priceToPay';
  function mute(el) {
    if (el && !el.matches(keep) && !el.querySelector(keep)) el.setAttribute('data-family-muted','');
  }
  function simplify(el) {
    const text = textOf(el);
    if (!text || text.length > 165 || el.closest('h1,#productTitle,#family-preview,#family-selection,#productDescription,#feature-bullets,[data-family-muted]')) return;
    if (el.closest('#dp,#dp-container,#buybox') && !el.closest('[id^="variation_"],#twister')) {
      if (/^(?:add to auto buy|save this item)$/i.test(text)) {
        return mute(el.closest('.a-button,button,a,[role=button]') || el);
      }
      if (/^(?:customers usually keep this|competitively priced item|looking for specific info|other sellers on amazon)\b/i.test(text)) {
        const block = el.closest('.a-cardui,.a-box,section,[id$="_feature_div"],.a-accordion-row-container');
        return mute(block && !block.querySelector('input[type=radio],.a-price,[role=switch],input[type=checkbox]') ? block : el);
      }
    }
    if (/^(?:sponsored products related to this item|related items to explore|customers who viewed this item also viewed|more from this brand|discover similar items|similar brands on amazon|similar products|similar items to consider|other sellers on amazon|add accessories|bundle these items|shop the brand|from the brand|shop similar items|save with used|you may also like|buy it again|frequently purchased together)\b/i.test(text)
        && el.closest('h2,h3,h4,[role=heading],.a-cardui-header')) {
      return mute(el.closest('[id$="_feature_div"],.a-cardui,.a-carousel-container,section,[data-cel-widget]') || el);
    }
    if (/^visit (?:the )?.*store$/i.test(text)) return mute(el.closest('a') || el);
    if (/^(?:top highlights|about this item)$/i.test(text)) {
      const part = el.closest('[id$="_feature_div"],.a-expander-container,section,.a-cardui');
      if (part && !part.querySelector('#buybox,#productTitle')) part.setAttribute('data-family-details','');
    }
    if (/^(?:protection plans?|add (?:a )?protection plan|customers (?:who .+ also (?:bought|viewed)|also (?:bought|viewed|considered))|frequently bought together|buy it with|you might also like|related products|similar items|more items to explore|inspired by your browsing history|products related to this item|compare with similar items)\b/i.test(text)) {
      mute(el.closest('[id$="_feature_div"],[data-cel-widget],.a-carousel-container,.a-cardui,section,.a-accordion-row-container') || el);
    } else if (/^pay over time (?:at|with) [0-9.]+% APR[.]?$/i.test(text)) {
      // Month names and per-month prices also occur in delivery and recurring terms.
      if (el.matches('.a-row,p') && !el.closest('[data-family-subscription],#twister,[id^="variation_"]')) mute(el);
    } else if (/^(?:ships from|sold by|ships from and sold by)\b/i.test(text)) {
      const block = el.closest('table,ul,.a-cardui,[id$="_feature_div"],section,.a-section');
      if (block && /ships from/i.test(textOf(block)) && /sold by/i.test(textOf(block))) mute(block);
      else mute(el.closest('tr,li,.a-row') || el);
    }
  }
  // A separate Subscribe & Save switch can sit outside the purchase accordion.
  // Mark only a dedicated card with its own exact heading and one switch.
  // The stylesheet, not an observed click, determines the current ON/OFF state.
  const switchSelector = '[role=switch],[role=checkbox],input[type=checkbox]';
  const cardSelector = '.a-cardui,.a-box,.a-section,section,[id$="_feature_div"],[data-cel-widget]';
  function updateSubscriptionCards() {
    const offers = document.querySelector('#productTitle') && document.querySelector(
      '#add-to-cart-button,[name="submit.add-to-cart"],#newAccordionRow,[id^="oneTimePurchase" i]'
    );
    const cards = new Set();
    for (const toggle of offers ? document.querySelectorAll(switchSelector) : []) {
      const product = toggle.closest('#dp,#dp-container,#buybox');
      if (!product || toggle.closest('.a-carousel-card,[data-component-type="s-search-result"]')) continue;
      for (let box = toggle.parentElement; box && box !== product; box = box.parentElement) {
        if (!box.matches(cardSelector)) continue;
        if (box.querySelectorAll(switchSelector).length !== 1 || box.querySelector(
          '#productTitle,#quantity,#twister,[id^="variation_"],.a-price,.family-share,select,' +
          'input[type=radio],input[type=submit],#add-to-cart-button,[name="submit.add-to-cart"]'
        )) break;
        if (textOf(box).length > 550) break;
        if ([...box.querySelectorAll('h2,h3,h4,[role=heading],label,strong,b,span,div')].some(
          el => /^subscribe\s*(?:&|and)\s*save:?$/i.test(textOf(el))
        )) {
          cards.add(box);
          break;
        }
      }
    }
    for (const el of document.querySelectorAll('[data-family-subscription]')) {
      if (!cards.has(el)) el.removeAttribute('data-family-subscription');
    }
    for (const el of cards) {
      if (!el.hasAttribute('data-family-subscription')) el.setAttribute('data-family-subscription','');
    }
  }
  function refreshDetails() {
    updateSubscriptionCards();
    document.querySelectorAll(details).forEach(part=>{ if (!part.hasAttribute('data-family-details')) part.setAttribute('data-family-details',''); });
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
    // Skip our excerpt when the original paragraph is already beside the
    // photos. Ignore our own controls when deciding what comes next.
    let next = photo?.nextElementSibling;
    while (next?.matches('#family-preview,.family-browse-button')) next = next.nextElementSibling;
    const adjacent = next?.matches('#productDescription,#productDescription_feature_div') &&
      next.contains(source) && source.getClientRects().length && getComputedStyle(source).visibility === 'visible';
    if (!photo || !text || adjacent || !document.querySelector('#productTitle') || photo.closest('a,button') ||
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
    if (el.closest(recurring) || el.closest('[data-family-subscription],#family-selection')) return;
    if (promos && (!el.childElementCount || el.matches('h2,h3,h4,[role=heading],a,p,.a-row')) && el.closest(scope) && !el.closest('h1,#productTitle,select,.family-share')) simplify(el);
    if (!promos || el.childElementCount || !el.closest(scope) || el.closest('h1,h2,.a-price,#productTitle,select,.family-share')) return;
    const text = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g,' ').trim();
    if (text.length > 120) return;
    if (/^(?:[\d,.]+[km]?\+? bought in past month|share(?: this (?:product|item))?|like|add to (?:wish )?list|save to list|select plan|ask rufus|ask a question|compare with similar items)$/i.test(text)) {
      const target = el.closest('button,a,[role=button]') || el;
      if (!target.querySelector('input,select,.a-price,.family-share') && target.textContent.trim().length <= 120) mute(target);
    }
  }
  function clean(root) {
    if (root.nodeType !== 1) return;
    if (root.matches(selectors)) trim(root);
    root.querySelectorAll(selectors).forEach(trim);
  }
  // Stop unsolicited playback only in positively identified ad media.
  // Keep gallery controls, user-started playback and product demonstrations.
  if (!off.has('motion')) {
    const promotional = '.sbv-video-single-product,.sbv-ad-content-container,[data-ad-id],[data-cy="promo-video"]';
    const protect = '#imageBlock,#imageBlock_feature_div,#main-image-container,#productDescription,#feature-bullets';
    function quiet(video) {
      if (!video.autoplay || !video.closest(promotional) || video.closest(protect)) return;
      video.autoplay = false;
      video.pause();
    }
    document.querySelectorAll('video[autoplay]').forEach(quiet);
    document.addEventListener('play',e=>{ if (e.target instanceof HTMLVideoElement) quiet(e.target); },true);
    new MutationObserver(records=>{
      for (const r of records) {
        if (r.type === 'attributes' && r.target instanceof HTMLVideoElement) quiet(r.target);
        for (const node of r.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node instanceof HTMLVideoElement) quiet(node);
          else node.querySelectorAll('video[autoplay]').forEach(quiet);
        }
      }
    }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['autoplay']});
  }
  updateSubscriptionCards();
  document.querySelectorAll(scope).forEach(clean);
  refreshDetails();
  document.addEventListener('change',scheduleDetails,true);
  window.addEventListener('pageshow',scheduleDetails);
  new MutationObserver(records => {
    // A reused row must be classified from its new content, even when
    // Amazon changes only a text node. Don't leave stock or terms muted.
    const changed = new Set();
    for (const r of records) {
      const parent = r.target.nodeType === 3 ? r.target.parentElement : r.target;
      const muted = parent?.closest('[data-family-muted]');
      if (muted) {
        muted.removeAttribute('data-family-muted');
        changed.add(muted);
      }
      if (parent?.matches('.a-row,p')) changed.add(parent);
      for (const node of r.addedNodes) {
        if (node.nodeType === 1) changed.add(node);
        else if (node.parentElement) changed.add(node.parentElement);
      }
    }
    changed.forEach(clean);
    scheduleDetails();
  }).observe(document.documentElement,{childList:true,characterData:true,subtree:true});
})();
