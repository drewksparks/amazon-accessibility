package local.shopping.fixture;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.UiAutomation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

public final class Check extends Instrumentation {
    private Fixture app;

    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        start();
    }

    private String js(String code) throws Exception {
        ArrayBlockingQueue<String> result = new ArrayBlockingQueue<>(1);
        runOnMainSync(() -> app.web.evaluateJavascript(code, result::offer));
        return result.poll(5, TimeUnit.SECONDS);
    }

    private void expect(String condition) throws Exception {
        for (int i = 0; i < 60; i++) {
            if ("true".equals(js(condition))) return;
            SystemClock.sleep(200);
        }
        throw new AssertionError(condition + " back=" + app.back +
                " state=" + js("[location.hash,innerWidth,innerHeight,document.documentElement.scrollWidth,document.querySelector('.family-share')?.textContent]"));
    }

    private boolean click(AccessibilityNodeInfo node, String target) {
        if (node == null) return false;
        String label = node.getText() + " " + node.getContentDescription();
        if (label.toLowerCase(java.util.Locale.ROOT).contains(target) && node.isEnabled() && node.isClickable() &&
                node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true;
        for (int i = 0; i < node.getChildCount(); i++) {
            if (click(node.getChild(i), target)) return true;
        }
        return false;
    }

    private void activate(UiAutomation ui, String label) {
        for (int i = 0; i < 50; i++) {
            if (click(ui.getRootInActiveWindow(), label.toLowerCase(java.util.Locale.ROOT))) return;
            SystemClock.sleep(200);
        }
        throw new AssertionError("No accessible action for " + label);
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            UiAutomation ui = getUiAutomation();
            app = (Fixture) startActivitySync(new Intent(getTargetContext(), Fixture.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            if (app.getResources().getConfiguration().fontScale < 1.99f) throw new AssertionError("Font scale");
            String ready = "window.dropped && document.querySelector('.family-share')?.textContent==='Send to Drew'"
                    + " && document.querySelector('#buy-now-button').disabled"
                    + " && document.querySelector('#add-to-cart-button').disabled"
                    + " && document.querySelector('.priceToPay').innerText==='$15.09'"
                    + " && document.documentElement.scrollWidth<=innerWidth";
            expect(ready);
            js("history.pushState(null,'','#detail')");
            expect("location.hash==='#detail'");
            sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_BACK);
            expect("location.hash==='' && " + ready);
            if (!app.back) throw new AssertionError("Native Back was not delivered");
            ui.setRotation(UiAutomation.ROTATION_FREEZE_90);
            expect("innerWidth>innerHeight && " + ready);
            ui.setRotation(UiAutomation.ROTATION_FREEZE_0);
            expect("innerHeight>innerWidth && " + ready);
            js("document.querySelector('.family-share').scrollIntoView({block:'center'})");
            activate(ui, "Send to Drew");
            for (int i = 0; i < 50 && app.count == 0; i++) SystemClock.sleep(200);
            String expected = "Sample\n$15.09\nSize: 2 Pack\nQuantity: 1"
                    + "\nhttps://www.amazon.com/dp/B000000001";
            if (app.count != 1 || !expected.equals(app.draft)) throw new AssertionError("Draft " + app.draft);
            js("history.replaceState(null,'','/dp/B000000002');"
                    + "document.querySelector('#quantity').value='2';scrollTo(0,document.body.scrollHeight)");
            runOnMainSync(app::showBar);
            for (int i = 0; i < 50 && app.bar.isEnabled(); i++) SystemClock.sleep(100);
            if (app.bar.isEnabled()) throw new AssertionError("Native cart still enabled");
            runOnMainSync(() -> {
                android.view.ViewGroup content = app.findViewById(android.R.id.content);
                android.view.View top = content.getChildAt(content.getChildCount() - 1);
                if (top instanceof android.widget.Button && "Send to Drew".contentEquals(((android.widget.Button) top).getText()))
                    top.performClick();
            });
            for (int i = 0; i < 50 && app.count == 1; i++) SystemClock.sleep(200);
            String changed = expected.replace("Quantity: 1", "Quantity: 2").replace("B000000001", "B000000002");
            if (app.cart || app.count != 2 || !changed.equals(app.draft))
                throw new AssertionError("Native bar draft " + app.draft);
            runOnMainSync(() -> app.bar.setText("Keep shopping"));
            for (int i = 0; i < 50 && !app.bar.isEnabled(); i++) SystemClock.sleep(100);
            if (!app.bar.isEnabled()) throw new AssertionError("Reused bar was not restored");
            runOnMainSync(() -> app.bar.setVisibility(android.view.View.GONE));
            // A local settings change should neither open a draft nor alter the recipient or guard.
            js("document.body.innerHTML='<div id=sc-active-cart></div>'");
            expect("document.querySelector('[data-family-kind=options]')?.textContent==='Shopping settings'");
            js("document.querySelector('[data-family-kind=options]').scrollIntoView({block:'center'})");
            activate(ui, "Shopping settings");
            activate(ui, "Simplified shopping");
            activate(ui, "Save");
            android.content.SharedPreferences prefs = app.getSharedPreferences("family-shopping", 0);
            for (int i = 0; i < 50 && prefs.getBoolean("option.simple", true); i++) SystemClock.sleep(200);
            if (prefs.getBoolean("option.simple", true) || !prefs.getBoolean("option.guard", false)
                    || !"fixture".equals(prefs.getString("recipient", "")) || app.count != 2)
                throw new AssertionError("Shopping settings were not saved independently");
            result.putString("result", "WEBVIEW_PASSED");
            finish(Activity.RESULT_OK, result);
        } catch (Throwable problem) {
            result.putString("error", android.util.Log.getStackTraceString(problem));
            finish(Activity.RESULT_CANCELED, result);
        }
    }
}
