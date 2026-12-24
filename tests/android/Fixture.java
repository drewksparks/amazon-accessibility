package local.shopping.fixture;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.view.Gravity;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import semicoloncolonel.mobilestream.extension.shared.misc.FamilyShopping;

/** Test only. No Internet permission, Amazon app, account, phone number or external intents. */
public final class Fixture extends Activity {
    WebView web;
    volatile String draft;
    volatile int count;
    volatile boolean back;
    volatile boolean cart;
    Button bar;

    @Override public void startActivity(Intent intent) {
        if (Intent.ACTION_SENDTO.equals(intent.getAction())) {
            draft = intent.getStringExtra("sms_body");
            count++;
        } else throw new AssertionError("Unexpected activity");
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getSharedPreferences("family-shopping", MODE_PRIVATE).edit().clear()
                .putString("recipient", "fixture").apply();
        web = new WebView(this);
        setContentView(web);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setBlockNetworkLoads(true);
        web.getSettings().setTextZoom(200);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                FamilyShopping.layout(view);
                FamilyShopping.simple(view);
                FamilyShopping.share(view);
                FamilyShopping.share(view); // Simulate overlapping commit and finish callbacks.
            }
        });
        String base = "https://www.amazon.com/dp/B000000001";
        web.loadDataWithBaseURL(base, "<!DOCTYPE html><meta name=viewport content='width=device-width,initial-scale=1'>"
                // Drop the first channel before the page receives it. The native retry must recover unaided.
                + "<script>window.dropped=false;addEventListener('message',e=>{if(!dropped&&e.data.startsWith('family-port-'))"
                + "{window.dropped=true;e.stopImmediatePropagation();e.ports[0].close()}} ,true)</script>"
                + "<div id=dp><h1 id=productTitle>Sample</h1>"
                + "<div id=variation_size><label>Size:</label><span class=selection>2 Pack</span></div>"
                + "<span class='a-price priceToPay'>$<span class=a-price-whole>15<span class=a-price-decimal style='display:none'>.</span></span>"
                + "<span class=a-price-fraction>09</span></span><select id=quantity><option>1</option><option>2</option></select>"
                + "<button id=add-to-cart-button>Add to cart</button><button id=buy-now-button>Buy now</button></div>"
                + "<div style='height:200vh'></div>",
                "text/html", "utf-8", base);
    }

    void showBar() {
        bar = new Button(this);
        bar.setText("Add to Cart");
        bar.setOnClickListener(v -> cart = true);
        FrameLayout content = findViewById(android.R.id.content);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM);
        lp.bottomMargin = Math.round(32 * getResources().getDisplayMetrics().density);
        content.addView(bar, lp);
    }

    @Override public void onBackPressed() {
        // The synthetic host handles a same-document detail route. The real
        // Amazon app owns its native Back stack and needs separate validation.
        back = true;
        web.evaluateJavascript("history.back()", null);
    }
}
