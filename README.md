# Amazon Accessibility

Experimental Amazon Shopping patches for Morphe. Derived from
[Mobile Enhancement Patches](https://github.com/semicoloncolonel/mobile-enhancement-patches/tree/518bd7ff5904049cdbdfa7b1b8a26a24f313057c)
by semicoloncolonel under GPL-3.0. See LICENSE and NOTICE. December 23, 2026 changes
extract Amazon, trim the shared filters and build files, and add the patches below.

* **Large text layout** lets titles wrap and gives search cards a full row at widths up to 480 CSS pixels. It preserves system text scaling.
* **Shopping assistant** replaces search Add to cart with an item sharing button. Product pages show Ask [name] above the regular Add to cart and hide Buy Now. In the cart, Send Cart to [name] replaces recognized checkout controls. Quantity, selection and delete stay available. The draft includes checked active rows found in the loaded page, excluding saved items and recommendations. The live count shows selected product rows, so two units of one product count as one row. Scroll to load large carts first. Rows without a selection control or selection flag are treated as active. Check the draft in Messages before sending.
* **Setup** opens on the first share. Enter a display name and mobile number. Select Sharing settings in the cart to change them. Existing 0.3.x installs with a saved number default to Drew. The display name is visible to the webpage. The number stays in Android app preferences and is passed to Messages, never to page JavaScript.
* **Drafts** include the title, displayed price, readable options, quantity and a clean product link per item. Search results assume one unless a quantity is shown. Missing prices and unknown cart quantities are labeled. Check the details and recipient before sending. Long messages may be split or converted to MMS by your messaging app. No SMS permission or automatic sending.
* **Simple browsing** shows a short description under recognized product galleries, opens highlights, tightens spacing and hides recognized recommendations, seller blocks, financing, protection plans, social controls and shopping prompts. It keeps typed search and targets camera and voice shortcuts. It also looks for a labeled menu tab after Cart in the native bottom bar. Disable this patch to restore those controls.

The web changes target US Amazon content. The layout varies by experiment and app version. These patches are not a purchase lock. Listings without recognized markup may be missed. The inherited Hide sponsored listings and optional Disable AI patches remain available.

## Build

This repo includes no Amazon APK or signing key. Enable Actions on the fork and run **Amazon patch bundle** manually if needed. Download the .mpp artifact from a successful run. For local builds use JDK 17, Android SDK and GitHub Packages read credentials in GITHUB_ACTOR and GITHUB_TOKEN. Run `python3 generate.py` after web edits, then `bash gradlew clean :patches:buildAndroid`. Do not commit credentials.

## Validation

Run `node tests/share.mjs` for the simulated message path. With Python Playwright and its Chromium installed, run `python3 tests/listings.py` for offline fixture tests. These cannot establish app compatibility.

Try a spare device first. The inherited targets are 32.20.2.100, 32.20.0.100 and 32.19.0.100 (full APKM). Enable Large text layout, Shopping assistant and Simple browsing. On the Pixel 9a set display size and font to maximum. Check long names, prices, scroll-loaded results, selected sizes and colors, Back, and TalkBack. Verify the draft links to the correct variant, cancel the draft, and check that nothing was sent. Capture cropped screenshots of remaining clipping with account details hidden. A patched app has a different signature and may require removing the original app, losing local data.
