# Amazon Accessibility

Experimental Amazon Shopping patches for Morphe. Derived from
[Mobile Enhancement Patches](https://github.com/semicoloncolonel/mobile-enhancement-patches/tree/518bd7ff5904049cdbdfa7b1b8a26a24f313057c)
by semicoloncolonel under GPL-3.0. See LICENSE and NOTICE. December 23, 2026 changes
extract Amazon, trim the shared filters and build files, and add the two patches below.

* **Large text layout** lets titles wrap and gives search cards a full row at widths up to 480 CSS pixels. It preserves system text scaling.
* **Ask Drew** replaces search Add to cart with Send to Drew. On product pages, Ask Drew sits above Add to cart and Buy Now is hidden. See options and product Add to cart stay available. On first use, enter the mobile number in the Android dialog. Check the recipient before sending. The number lives in the app's private preferences, outside the WebView. Clearing app data also resets it and signs you out. The page passes only the product ID to Android. Messages opens a draft with a clean product link. No permission to send SMS is requested.

* **Simple browsing** shows a short description under recognized product galleries, opens highlights, tightens spacing and hides recognized recommendations, seller blocks, financing, protection plans, social controls and shopping prompts. It keeps typed search and targets camera and voice shortcuts. It also looks for a labeled menu tab after Cart in the native bottom bar. Disable this patch to restore those controls.

The web changes target US Amazon content. The layout varies by experiment and app version. These patches are not a purchase lock. Listings without recognized markup may be missed. The inherited Hide sponsored listings and optional Disable AI patches remain available.

## Build

This repo includes no Amazon APK or signing key. Enable Actions on the fork and run **Amazon patch bundle** manually if needed. Download the .mpp artifact from a successful run. For local builds use JDK 17, Android SDK and GitHub Packages read credentials in GITHUB_ACTOR and GITHUB_TOKEN. Run `python3 generate.py` after web edits, then `bash gradlew clean :patches:buildAndroid`. Do not commit credentials.

## Validation

Run `node tests/share.mjs` for the simulated message path. With Python Playwright and its Chromium installed, run `python3 tests/listings.py` for offline fixture tests. These cannot establish app compatibility.

Try a spare device first. The inherited targets are 32.20.2.100, 32.20.0.100 and 32.19.0.100 (full APKM). Enable Large text layout, Ask Drew and Simple browsing. On the Pixel 9a set display size and font to maximum. Check long names, prices, scroll-loaded results, selected sizes and colors, Back, and TalkBack. Verify the draft links to the correct variant, cancel the draft, and check that nothing was sent. Capture cropped screenshots of remaining clipping with account details hidden. A patched app has a different signature and may require removing the original app, losing local data.
