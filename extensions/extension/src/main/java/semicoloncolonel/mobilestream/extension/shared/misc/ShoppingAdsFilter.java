package semicoloncolonel.mobilestream.extension.shared.misc;

import android.util.Log;

/**
 * "Hide sponsored listings" for the shopping apps.
 *
 * Hides recognized ad markup locally in US Amazon WebViews.
 */
@SuppressWarnings("unused")
public final class ShoppingAdsFilter {
    private static final String TAG = "MSP-ADS";

    private ShoppingAdsFilter() {
    }

    /**
     * Amazon draws search results and product pages as web pages. Sponsored products there are
     * marked by Amazon's own markup: the ad holder and sponsored-label classes in search
     * results, the sponsored-products and ad-placement sections on product pages, and the
     * ad frames used for sponsored brands and video.
     */
    private static final String[] AMAZON_SPONSORED = {
            // Search results
            ".s-result-item.AdHolder",
            ".s-result-item:has(.puis-sponsored-label-text)",
            ".s-result-item:has([data-component-type=\"sp-sponsored-result\"])",
            ".s-result-item:has(.sbv-ad-content-container)",
            ".s-result-item:has([data-ad-feedback])",
            ".sbv-video-single-product",
            // Product pages
            "#sponsoredProducts_feature_div",
            "#sponsoredProducts2_feature_div",
            "[id^=\"sp_detail\"]",
            ".sponsored-products-detail-mobile",
            "[cel_widget_id*=\"sp_atf\"]",
            "[cel_widget_id*=\"sp_btf\"]",
            "[cel_widget_id*=\"adplacements\"]",
            // A sponsored card in a product page carousel, such as "Deals" under "Customers who
            // bought this": its products are hidden above, and its title and disclosure remain.
            "[class*=\"mosaic-container\"][class*=\"widgetContainer\"]:has([class*=\"sponsored-disclosure\"])",
            // Carousels and ad frames anywhere
            ".a-carousel-card:has(.p13n-sc-sponsored-label)",
            ".a-carousel-card:has([data-ad-placement-metadata])",
            "[data-ad-id]",
            ".amzn-safe-frame-container",
            "[id^=\"ape_\"]",
    };

    /*
     * The style rule hides each sponsored item. On the home page an ad can be the only content of
     * a card, and hiding the ad leaves the empty card behind (issue 135). After each change to the
     * page, an element that shows nothing but hidden ads is hidden too: no text of its own, and
     * every child is an ad, markup with no box, or another such element. A child with a size and
     * no children, such as a loading placeholder, counts as content, so a card still loading
     * stays. The walk stops at the first element that shows anything else, and at 900 pixels.
     */
    private static final String HIDE_AMAZON_SPONSORED = "(function () {\n"
            + "  if (location.origin !== 'https://www.amazon.com' && location.origin !== 'https://amazon.com') return;\n"
            + "  if (document.getElementById('msp-hide-sponsored')) { return; }\n"
            + "  var sel = " + jsString(android.text.TextUtils.join(",", AMAZON_SPONSORED)) + ";\n"
            + "  var style = document.createElement('style');\n"
            + "  style.id = 'msp-hide-sponsored';\n"
            + "  style.textContent = sel + '{display:none !important}[data-msp-collapsed]{display:none !important}';\n"
            + "  (document.head || document.documentElement).appendChild(style);\n"
            + "  var SKIP = {SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, LINK: 1, META: 1};\n"
            + "  function onlyAds(el) {\n"
            + "    for (var n = el.firstChild; n; n = n.nextSibling) {\n"
            + "      if (n.nodeType === 3 && n.nodeValue.trim()) { return false; }\n"
            + "    }\n"
            + "    for (var i = 0; i < el.children.length; i++) {\n"
            + "      var c = el.children[i];\n"
            + "      if (SKIP[c.tagName] || c.matches(sel) || c.hasAttribute('data-msp-collapsed')) { continue; }\n"
            + "      if (getComputedStyle(c).display === 'none') { continue; }\n"
            + "      if (c.children.length === 0) {\n"
            + "        var r = c.getBoundingClientRect();\n"
            + "        if ((r.width > 0 && r.height > 0) || c.textContent.trim()) { return false; }\n"
            + "        continue;\n"
            + "      }\n"
            + "      if (!onlyAds(c)) { return false; }\n"
            + "    }\n"
            + "    return true;\n"
            + "  }\n"
            + "  var queued = new Set();\n"
            + "  var frame = 0;\n"
            + "  function collect(root) {\n"
            + "    if (root.nodeType !== 1) { return; }\n"
            + "    var ad = root.closest(sel);\n"
            + "    if (ad) { queued.add(ad); }\n"
            + "    root.querySelectorAll(sel).forEach(function (el) { queued.add(el); });\n"
            + "  }\n"
            + "  function collapse() {\n"
            + "    frame = 0;\n"
            + "    queued.forEach(function (ad) {\n"
            + "      if (!ad.isConnected || !ad.matches(sel)) { return; }\n"
            + "      if (ad.closest('[data-msp-collapsed]')) { return; }\n"
            + "      var box = null;\n"
            + "      for (var p = ad.parentElement; p && p !== document.body; p = p.parentElement) {\n"
            + "        if (p.getBoundingClientRect().height > 900 || !onlyAds(p)) { break; }\n"
            + "        box = p;\n"
            + "      }\n"
            + "      if (box) { box.setAttribute('data-msp-collapsed', ''); }\n"
            + "    });\n"
            + "    queued.clear();\n"
            + "  }\n"
            // Recheck only changed subtrees. Collapse before the next paint
            // instead of leaving each new ad container blank for 300ms.
            + "  new MutationObserver(function (records) {\n"
            + "    records.forEach(function (r) {\n"
            + "      var box = r.target.closest('[data-msp-collapsed]');\n"
            + "      if (box) { box.removeAttribute('data-msp-collapsed'); collect(box); }\n"
            + "      else if (r.type === 'attributes') {\n"
            + "        var ad = r.target.closest(sel);\n"
            + "        if (ad) { queued.add(ad); }\n"
            + "      }\n"
            + "      else { r.addedNodes.forEach(collect); }\n"
            + "    });\n"
            + "    if (queued.size && !frame) { frame = requestAnimationFrame(collapse); }\n"
            + "  }).observe(document.documentElement, {childList: true, subtree: true, attributes: true,\n"
            + "    attributeFilter: ['class','id','data-component-type','data-ad-id','data-ad-feedback',\n"
            + "      'data-ad-placement-metadata','cel_widget_id']});\n"
            + "  collect(document.documentElement);\n"
            + "  collapse();\n"
            + "})();";

    private static String jsString(String value) {
        return "'" + value.replace("\\", "\\\\").replace("'", "\\'") + "'";
    }

    /** Amazon: hides sponsored products on the page the app's web view is showing. */
    public static void hideAmazonSponsored(android.webkit.WebView webView) {
        try {
            if (FamilyShopping.origin(webView) != null &&
                    ShoppingOptions.enabled(FamilyShopping.preferences(webView.getContext()), "sponsored")) {
                webView.evaluateJavascript(HIDE_AMAZON_SPONSORED, null);
            }
        } catch (Throwable t) {
            Log.w(TAG, "hide Amazon sponsored products failed: " + t);
        }
    }
}
