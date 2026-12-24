# Amazon Accessibility

Experimental Amazon Shopping patches for Morphe. Derived from
[Mobile Enhancement Patches](https://github.com/semicoloncolonel/mobile-enhancement-patches/tree/518bd7ff5904049cdbdfa7b1b8a26a24f313057c)
by semicoloncolonel under GPL-3.0. See LICENSE and NOTICE. December 23-24, 2026 changes
extract Amazon, trim the shared filters and build files, and add the patches below.

* **Large text layout** puts the photo above a three-line title in recognized search results up to 600 CSS pixels wide. It preserves the underlying title, product links and system text scaling. On a cached search, it tries to bring the tapped result back if it went off screen. Touching or scrolling cancels that correction. Nothing is written to storage.
* **Shopping assistant** replaces search Add to cart with an item sharing button. Product pages show Ask [name] above the regular Add to cart and hide Buy Now. In the cart, Send Cart to [name] replaces recognized checkout controls. Quantity, selection and delete stay available. The draft includes checked active rows found in the loaded page, excluding saved items and recommendations. The live count shows selected product rows, so two units of one product count as one row. Scroll to load large carts first. Rows without a selection control or selection flag are treated as active. Check the draft in Messages before sending.
* **Setup** opens on the first share. Enter a display name and mobile number. Select Sharing settings in the cart to change them. Existing 0.3.x installs with a saved number default to Drew. The display name is visible to the webpage. The number stays in Android app preferences and is passed to Messages, never to page JavaScript.
* **Drafts** include the title, displayed price, readable options, quantity and a clean product link per item. Search results assume one unless a quantity is shown. Missing prices and unknown cart quantities are labeled. Check the details and recipient before sending. Long messages may be split or converted to MMS by your messaging app. Identical taps on sharing or settings within 1.2 seconds are ignored. No SMS permission or automatic sending. Opening a draft does not confirm that it was sent, so there is no shared-items history.
* **Simple browsing** keeps the usual search and navigation. It hides recognized Home promotions behind Show deals and suggestions while keeping the recent browsing section. It targets visible camera and voice shortcuts and the labeled menu tab after Cart. Custom-drawn controls can remain.
* **Product pages** show a short description, expand highlights and recap recognizable choices near the sharing button. Pack size and cart quantity are separate. Recognized upsells, comparisons, financing and inactive Subscribe & Save offers are hidden. The patch never selects a purchase mode. Active or unclear subscription terms should remain visible. Always verify the offer on the device.
* **View photos** opens a screen-sized viewer within the app for recognized, loaded product images. Use Previous, Next, Larger, Fit and Close. Other images, video and gestures remain available in the original gallery.
* **Hide sponsored listings** now checks newly loaded ad containers before the next paint. The initial page and some late changes may still shift. The app controls when the patch first runs.

The web changes target US Amazon content. The layout varies by experiment and app version. These patches are not a purchase lock. Listings without recognized markup may be missed. The inherited Hide sponsored listings and optional Disable AI patches remain available.

## Build

This repo includes no Amazon APK or signing key. Enable Actions on the fork and run **Amazon patch bundle** manually if needed. Download the .mpp artifact from a successful run. For local builds use JDK 17, Android SDK and GitHub Packages read credentials in GITHUB_ACTOR and GITHUB_TOKEN. Run `python3 generate.py` after web edits, then `bash gradlew clean :patches:buildAndroid`. Do not commit credentials.

## Validation

Run `node tests/share.mjs` for the simulated message path. With Python Playwright and its Chromium installed, run `python3 tests/listings.py` for all offline fixtures including large text, recurring offers, navigation, photos, ad removal, cart selection and duplicate taps. These cannot establish app compatibility.

Try a spare device first. The inherited targets are 32.20.2.100, 32.20.0.100 and 32.19.0.100 (full APKM). Enable Large text layout, Shopping assistant and Simple browsing. On the Pixel 9a set display size and font to maximum. Check long names, prices, scroll-loaded results, selected sizes and colors, Back, and TalkBack. Verify the draft links to the correct variant, cancel the draft, and check that nothing was sent. Capture cropped screenshots of remaining clipping with account details hidden. A patched app has a different signature and may require removing the original app, losing local data.
