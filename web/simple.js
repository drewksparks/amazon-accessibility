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
  `;
  (document.head || document.documentElement).append(style);

  // Catch unlabelled experiments only on short leaf nodes. Never remove a
  // product container, a variation selector, a price or a purchase control.
  const scope = '[data-component-type="s-search-result"],#dp,#dp-container,#imageBlock,#buybox';
  const selectors = 'span,p,button,a,[role=button],h3,div';
  function trim(el) {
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
  new MutationObserver(records => {
    for (const r of records) for (const node of r.addedNodes) clean(node);
  }).observe(document.documentElement,{childList:true,subtree:true});
})();
