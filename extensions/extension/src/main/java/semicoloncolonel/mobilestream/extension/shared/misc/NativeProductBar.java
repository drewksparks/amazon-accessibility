package semicoloncolonel.mobilestream.extension.shared.misc;

import android.graphics.Rect;
import android.net.Uri;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.TextView;
import java.lang.ref.WeakReference;
import java.util.WeakHashMap;

/** The app can swap the navigation tabs for a native button outside the document. */
final class NativeProductBar implements ViewTreeObserver.OnPreDrawListener,
        View.OnAttachStateChangeListener, Runnable {
    private static final WeakHashMap<WebView, WeakReference<NativeProductBar>> BARS = new WeakHashMap<>();
    private final WebView web;
    private WebMessagePort port;
    private final String path;
    private View original;
    private int accessibility;
    private Button send;
    private boolean pending;
    private long nextCheck;

    private static String productPath(WebView web) {
        if (FamilyShopping.origin(web) == null) return null;
        String path = Uri.parse(web.getUrl()).getEncodedPath();
        return path != null && path.matches(".*/(?:dp|gp/product|gp/aw/d)/[A-Z0-9]{10}(?:/.*)?") ? path : null;
    }

    static void watch(WebView web, WebMessagePort port) {
        String path = productPath(web);
        WeakReference<NativeProductBar> ref = BARS.get(web);
        NativeProductBar old = ref == null ? null : ref.get();
        // Guard the button during connection retries. A duplicate page
        // callback must not discard an already working message channel.
        if (old != null && old.path.equals(path)) {
            if (port != null) {
                old.port = port;
                if (web.isAttachedToWindow()) old.onPreDraw();
            }
            return;
        }
        if (old != null) old.stop();
        if (path == null) return;
        NativeProductBar bar = new NativeProductBar(web, port, path);
        BARS.put(web, new WeakReference<>(bar));
        web.addOnAttachStateChangeListener(bar);
        if (web.isAttachedToWindow()) bar.onViewAttachedToWindow(web);
    }

    private NativeProductBar(WebView web, WebMessagePort port, String path) {
        this.web = web;
        this.port = port;
        this.path = path;
    }

    @Override public void onViewAttachedToWindow(View v) {
        web.getViewTreeObserver().addOnPreDrawListener(this);
        onPreDraw();
    }

    @Override public void onViewDetachedFromWindow(View v) {
        ViewTreeObserver observer = web.getViewTreeObserver();
        if (observer.isAlive()) observer.removeOnPreDrawListener(this);
        web.removeCallbacks(this);
        pending = false;
        restore();
    }

    private void stop() {
        BARS.remove(web);
        web.removeOnAttachStateChangeListener(this);
        onViewDetachedFromWindow(web);
    }

    @Override public boolean onPreDraw() {
        // A label change or slide animation can skip layout entirely. Coalesce
        // redraws while scrolling, with one last check after the last frame.
        if (!pending) pending = web.postDelayed(this, Math.max(0L, nextCheck - android.os.SystemClock.uptimeMillis()));
        return true;
    }

    private static boolean addToCart(View v) {
        CharSequence label = v instanceof TextView ? ((TextView) v).getText() : null;
        if (v instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) v;
            if (group.getChildCount() == 1 && group.getChildAt(0) instanceof TextView)
                label = ((TextView) group.getChildAt(0)).getText();
        }
        if (label == null || label.length() == 0) label = v.getContentDescription();
        return label != null && "Add to cart".equalsIgnoreCase(label.toString().trim());
    }

    // Require a wide, explicitly labelled action in the bottom navigation area.
    private View find(View v, Rect bounds, Rect box) {
        if (v instanceof WebView || v instanceof android.widget.AbsListView || v instanceof android.widget.ScrollView
                || v.getClass().getSimpleName().equals("RecyclerView") || v == send || v.getVisibility() != View.VISIBLE
                || v.getAlpha() == 0 || v.getWidth() < bounds.width() * 3 / 4
                || !v.getGlobalVisibleRect(box) || box.bottom < bounds.bottom - bounds.height() / 5) return null;
        if (v.isClickable() && (v.isEnabled() || v == original)
                && box.top >= bounds.bottom - bounds.height() / 4
                && box.width() >= bounds.width() * 3 / 4 && box.height() >= v.getHeight() - 1) {
            if (addToCart(v)) return v;
        }
        if (v instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) v;
            for (int i = group.getChildCount() - 1; i >= 0; i--) {
                View child = find(group.getChildAt(i), bounds, box);
                if (child != null) return child;
            }
        }
        return null;
    }

    @Override public void run() {
        pending = false;
        nextCheck = android.os.SystemClock.uptimeMillis() + 100L;
        if (!path.equals(productPath(web))) {
            stop();
            return;
        }
        View content = web.getRootView().findViewById(android.R.id.content);
        Rect bounds = new Rect(), box = new Rect();
        View action = content instanceof FrameLayout && web.isShown() && content.getGlobalVisibleRect(bounds)
                ? find(content, bounds, box) : null;
        if (action != original) restore();
        if (action == null) return;
        FrameLayout parent = (FrameLayout) content;
        if (send == null) {
            original = action;
            accessibility = action.getImportantForAccessibility();
            send = new Button(web.getContext());
            send.setAllCaps(false);
            send.setTextSize(18);
            send.setTextColor(0xffffffff);
            send.setBackgroundColor(0xff08365a);
            send.setPadding(4, 0, 4, 0);
            send.setOnClickListener(v -> {
                if (port == null || !web.isShown() || original == null || !original.isShown() || !addToCart(original)
                        || !path.equals(productPath(web))) return;
                try {
                    port.postMessage(new WebMessage("tap-product"));
                } catch (IllegalStateException closed) {
                    port = null;
                    send.setEnabled(false);
                    android.widget.Toast.makeText(web.getContext(), "Go back and reopen to share", android.widget.Toast.LENGTH_LONG).show();
                }
            });
        }
        // Leave Amazon's listener intact. Restore its control if recycled,
        // hidden, detached or navigated away from.
        if (action.isEnabled()) action.setEnabled(false);
        if (send.isEnabled() != (port != null)) send.setEnabled(port != null);
        action.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        String label = "Send to " + FamilyShopping.displayName(FamilyShopping.preferences(web.getContext()));
        if (!label.contentEquals(send.getText())) send.setText(label);
        int minHeight = Math.round(48 * web.getResources().getDisplayMetrics().density);
        int height = Math.max(minHeight, box.height());
        int left = box.left - bounds.left;
        int top = Math.min(bounds.height() - height, box.top - bounds.top);
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) send.getLayoutParams();
        if (lp != null && lp.leftMargin == left && lp.topMargin == top
                && lp.width == box.width() && lp.height == height) return;
        lp = new FrameLayout.LayoutParams(box.width(), height, Gravity.TOP | Gravity.LEFT);
        lp.leftMargin = left;
        lp.topMargin = top;
        if (send.getParent() == null) parent.addView(send, lp);
        else send.setLayoutParams(lp);
    }

    private void restore() {
        if (original == null) return;
        original.setImportantForAccessibility(accessibility);
        original.setEnabled(true);
        if (send.getParent() instanceof ViewGroup) ((ViewGroup) send.getParent()).removeView(send);
        send = null;
        original = null;
    }
}
