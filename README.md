# Amazon Accessibility

Experimental Amazon Shopping patches for Morphe. Derived from
[Mobile Enhancement Patches](https://github.com/semicoloncolonel/mobile-enhancement-patches/tree/518bd7ff5904049cdbdfa7b1b8a26a24f313057c)
by semicoloncolonel under GPL-3.0. See LICENSE and NOTICE. December 23-24, 2026 changes
extract Amazon, trim the shared filters and build files, and add the patches below.

**Current release [0.6.0](https://raw.githubusercontent.com/drewksparks/amazon-accessibility/main/patches-0.6.0.mpp)** · [Morphe source](https://raw.githubusercontent.com/drewksparks/amazon-accessibility/main/patches-bundle.json)

Refresh the source in Morphe, confirm version **0.6.0**, then patch the compatible Amazon Shopping app and install the result. Refreshing the source alone leaves the installed app unchanged. Use the same local signing key for an update.

Bundle SHA-256 is `62d13398b4524f497ce3bcc5b79b87f91570dd7640b83793d913a39a30ee2ba4`. [Build and verification](https://github.com/drewksparks/amazon-accessibility/actions/runs/51630910745)

**Unreleased changes** replace recognized product Add to cart buttons with **Send to Drew**, including the scrolling bottom bar. Sharing covers more search cards and retries automatically during page load. If it stays unavailable, go back and reopen the item. Prices show a decimal between separate dollars and cents. Messages drafts contain just the product details and links. Version 0.6.0 still has the earlier behavior.

## Sharing one item

1. On a search result or product page, tap **Send to Drew**. For a specific size or color, open the product and choose it first.
2. On first use, confirm the display name and enter the mobile number. You can do this ahead of time under **Cart → Sharing settings**.
3. Check the text in Messages. Tap Send there when ready, or go back to keep shopping. Opening the draft never sends it or places an order.

The display name replaces Drew if you change it. Each draft includes the product title, displayed price, readable choices, quantity and a direct Amazon link. Pack size and order quantity are separate. Listings assume one unless a quantity is shown. Unclear prices or quantities are labeled. Conflicting product details can stop the draft until the page finishes loading. Long messages may be split or converted to MMS by your messaging app.

**Send my cart to Drew** opens a draft for selected, loaded product rows. Scroll to load a long cart first. Two units of one product count as one row. Rows with no selection control or flag are treated as active. Saved items and recommendations are excluded. If the selection changes during a tap, review the count and try again. Quantity, selection and deletion remain available. The patch highlights **Undo** and **Keep shopping** only where Amazon provides the corresponding action.

The number stays in Android app preferences and goes to Messages when drafting. The page receives the display name and a revision so a number change invalidates stale drafts. There is no SMS permission, automatic sending or sharing history. Repeated identical taps on sharing or settings within 1.2 seconds are ignored. If a page cannot connect, go back and reopen it.

## Setup and controls

For the full experience, include **Large text layout**, **Shopping assistant**, **Simple browsing** and **Hide sponsored listings** when patching. **Disable AI** remains optional. These patches target US Amazon Shopping. The declared versions are 32.20.2.100, 32.20.0.100 and 32.19.0.100 (full APKM). Layouts and experiments vary even within one version.

Open **Cart → Shopping settings** to change local preferences. All seven options start enabled. Save and open a new page to see changes. Cached pages can retain old settings. Switches only affect patches included in the installed build.

| Setting | What it does |
| --- | --- |
| Simplified shopping | Keeps typed search, Home, Cart and recent browsing. Simplifies recognized shortcuts and expands highlights. Adds a **View photos** button for recognized loaded images while keeping the original gallery. |
| Extra-large search photos | Shows taller photos above three-line titles on narrow results pages up to 600 CSS pixels wide. |
| High-contrast buttons | Increases contrast on the sharing and photo controls. |
| Reduce motion | Reduces transitions in recognized shopping controls and stops autoplay in identified promotional videos. |
| Hide sponsored listings | Filters known ad placements, including late arrivals. Some layout shifts can still occur. |
| Hide promotional clutter | Hides recognized timers, financing offers and recommendations. **Show deals and suggestions** reveals filtered Home cards. |
| Hide Buy Now and checkout | Hides and guards recognized Buy Now and checkout controls, including implicit keyboard submission. Turning it off requires confirmation. |

**These patches cannot guarantee that purchases are blocked.** Sharing replaces recognized Add to cart controls on search and product pages. A card needs a clear Amazon product ID or direct product link. Open the item if the button is missing. The patch never selects a purchase mode. Active and unclear recurring offers should remain visible. Check any subscription terms on the device.

Large text layout emphasizes current prices, availability and delivery. Explicit model, size, color or pack details may appear below a search title. The patch keeps the full title for sharing and never guesses choices from its wording. When a cached search loses its position, it tries once to restore the tapped result. User input cancels the correction. On a cached product page, changed choices can trigger a review before sharing. These checks use temporary page memory and do not save browsing history.

## Build

This repo includes no Amazon APK or signing key. Enable Actions on the fork and run **Amazon patch bundle** manually if needed. Download the .mpp artifact from a successful run. For local builds use JDK 17, Android SDK and GitHub Packages read credentials in GITHUB_ACTOR and GITHUB_TOKEN. Run `python3 generate.py` after web edits, then `bash gradlew clean :patches:buildAndroid`. Do not commit credentials.

## Validation

Run `python3 tests/bundle.py` after building to check the archive, manifest and embedded scripts. Run `node tests/share.mjs` for the simulated message path. With Python Playwright and Chromium installed, run `python3 tests/listings.py` for the offline fixtures. They cover 260–412 CSS pixel widths, large text, 250 results, delayed and recycled content, lost connectivity, recurring offers, photos, cart selection, repeated taps and keyboard submission.

CI also runs a synthetic Android 15 WebView with 200% text zoom and font scale 2.0. It checks Back, rotation, accessible actions, a captured draft and settings. It has no Internet permission. It does not run Amazon, send a text or verify TalkBack speech.

### Pixel 9a check before handoff

1. Try a spare device first. Set display and font size to maximum. Check typed search, long titles, prices, late results, Back and rotation. Confirm the list stays put if you start scrolling.
2. Check prices with cents on a horizontal result and its product page. Choose a two-pack with quantity one. Verify the choices, availability, delivery, photos, reviews and any recurring charge. Scroll to the reviews and check **Send to Drew** on the bottom bar. With TalkBack on, listen to the button label and review hint. Check focus after closing the viewer.
3. Tap **Send to Drew**. Check the recipient, details and variant link in Messages. Cancel, return and retry. Confirm nothing was sent. Try a selected cart with one unchecked item. Test Buy Now and checkout suppression only on offline fixtures.
4. Change one setting, save, and reopen a page. Verify the recipient and purchase guards are unchanged. If reporting a layout issue, crop or redact all personal details.

### Recovery

For a layout problem, change one display setting and reopen the page. For a broken shopping flow, stop using the affected build. Keep the previous working installation package and its signing key private. The previous bundle is [0.5.0](https://raw.githubusercontent.com/drewksparks/amazon-accessibility/845f49c1a56c45bcb7b7cae1324235d9eee9e80a/patches-0.5.0.mpp), which predates the new safeguards. Its SHA-256 is `4d147fba5078694451b2f7b28b19f2380faad0f9f8a213aaa0f7187c8982eb5b`.

To rebuild the previous setup, use the same compatible Amazon version, prior bundle and local app signing key. Only install in place if Android accepts it. A different signature or downgrade can block installation. Uninstalling can erase local settings and sign-in data. Recheck the recipient and draft before handing the phone back.
