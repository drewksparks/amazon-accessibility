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

    private boolean clickSend(AccessibilityNodeInfo node) {
        if (node == null) return false;
        String label = node.getText() + " " + node.getContentDescription();
        if (label.contains("Send to Drew") && node.isEnabled() && node.isClickable() &&
                node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true;
        for (int i = 0; i < node.getChildCount(); i++) {
            if (clickSend(node.getChild(i))) return true;
        }
        return false;
    }

    private void activateSend(UiAutomation ui) {
        for (int i = 0; i < 50; i++) {
            if (clickSend(ui.getRootInActiveWindow())) return;
            SystemClock.sleep(200);
        }
        throw new AssertionError("No accessible Send to Drew action");
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            UiAutomation ui = getUiAutomation();
            app = (Fixture) startActivitySync(new Intent(getTargetContext(), Fixture.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            if (app.getResources().getConfiguration().fontScale < 1.99f) throw new AssertionError("Font scale");
            String ready = "document.querySelector('.family-share')?.textContent==='Send to Drew'"
                    + " && document.querySelector('#buy-now-button').disabled"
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
            activateSend(ui);
            for (int i = 0; i < 50 && app.count == 0; i++) SystemClock.sleep(200);
            String expected = "Drew, what do you think of this?\n\nSample\n$15\nSize: 2 Pack\nQuantity: 1"
                    + "\nView on Amazon\nhttps://www.amazon.com/dp/B000000001";
            if (app.count != 1 || !expected.equals(app.draft)) throw new AssertionError("Draft " + app.draft);
            result.putString("result", "WEBVIEW_PASSED");
            finish(Activity.RESULT_OK, result);
        } catch (Throwable problem) {
            result.putString("error", android.util.Log.getStackTraceString(problem));
            finish(Activity.RESULT_CANCELED, result);
        }
    }
}
