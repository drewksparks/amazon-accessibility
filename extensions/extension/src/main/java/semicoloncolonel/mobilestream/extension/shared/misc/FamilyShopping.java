package semicoloncolonel.mobilestream.extension.shared.misc;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.ContextWrapper;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.text.InputType;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.Toast;
import java.lang.ref.WeakReference;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.WeakHashMap;
import java.util.regex.Pattern;

public final class FamilyShopping {
    static Uri origin(WebView view) {
        if (view == null || view.getUrl() == null) return null;
        Uri url = Uri.parse(view.getUrl());
        String host = url.getEncodedAuthority();
        if (!"https".equals(url.getScheme()) ||
                !("www.amazon.com".equals(host) || "amazon.com".equals(host))) return null;
        return Uri.parse("https://" + host);
    }

    public static void layout(WebView view) {
        if (origin(view) != null) view.evaluateJavascript(ShoppingOptions.configure(preferences(view.getContext()), Scripts.LAYOUT), null);
    }

    public static void simple(WebView view) {
        if (origin(view) == null || !ShoppingOptions.enabled(preferences(view.getContext()), "simple")) return;
        view.evaluateJavascript(ShoppingOptions.configure(preferences(view.getContext()), Scripts.SIMPLE), null);
        view.post(() -> watchHeader(view));
    }

    // Page commit and page finished may run back to back. Watch a single
    // window for late toolbar inflation, then stop listening after 12s.
    private static final WeakHashMap<View, HeaderWatch> WATCHES = new WeakHashMap<>();

    private static void watchHeader(WebView web) {
        if (!web.isAttachedToWindow() || origin(web) == null) return;
        View root = web.getRootView();
        HeaderWatch old = WATCHES.get(root);
        if (old != null) {
            if (!web.isShown() && old.visible()) return;
            old.stop();
        }
        HeaderWatch watch = new HeaderWatch(web, root);
        WATCHES.put(root, watch);
        root.getViewTreeObserver().addOnGlobalLayoutListener(watch);
        root.postDelayed(watch.finish, 12000L);
        watch.run();
    }

    private static final class HeaderWatch implements ViewTreeObserver.OnGlobalLayoutListener, Runnable {
        final WeakReference<WebView> owner;
        final WeakReference<View> window;
        final Runnable finish = () -> {
            run();
            stop();
        };
        boolean pending;

        HeaderWatch(WebView web, View root) {
            owner = new WeakReference<>(web);
            window = new WeakReference<>(root);
        }
        boolean visible() {
            WebView web = owner.get();
            return web != null && web.isShown();
        }
        public void onGlobalLayout() {
            View root = window.get();
            if (!pending && root != null && WATCHES.get(root) == this) {
                pending = root.postDelayed(this, 600L);
            }
        }
        public void run() {
            pending = false;
            View root = window.get();
            WebView web = owner.get();
            if (root == null || WATCHES.get(root) != this) return;
            if (web == null || !web.isAttachedToWindow() || web.getRootView() != root || origin(web) == null) {
                stop();
                return;
            }
            if (!web.isShown() || root.getWidth() <= 0 || root.getHeight() <= 0) return;
            restoreReusedControls(root);
            int[] point = new int[2];
            root.getLocationOnScreen(point);
            int bottom = point[1] + root.getHeight() * 3 / 4;
            hideSearchExtras(root, point[0], point[1] + root.getHeight() / 4,
                    root.getWidth(), false, point);
            findBar(root, bottom, root.getWidth());
        }
        void stop() {
            View root = window.get();
            if (root == null || WATCHES.get(root) != this) return;
            WATCHES.remove(root);
            root.removeCallbacks(this);
            root.removeCallbacks(finish);
            ViewTreeObserver tree = root.getViewTreeObserver();
            if (tree.isAlive()) tree.removeOnGlobalLayoutListener(this);
        }
    }

    // Specific visual-search descriptions are useful on their own. Generic
    // camera, scan and voice icons also need a recognized search container.
    private static final Pattern EXTRA = Pattern.compile(
            "\\b(camera|lens|voice|mic|microphone|visual|barcode|scanner|scan|photo|picture|snap)\\b");
    private static final Pattern DIRECT = Pattern.compile(
            "\\b(amazon lens|visual search|search (with|using|by) (a |an |your )?(image|photo|picture|camera|voice)|"
            + "(camera|voice|image|photo|picture) search|scan (a |the )?barcode)\\b");
    private static final Pattern PROTECTED = Pattern.compile(
            "\\b(back|exit|cancel|clear|gallery|preview|previous|next|keyboard|close|results|query|edit|input|textfield|text)\\b");
    private static final Pattern BAR = Pattern.compile(
            "search_?(bar|box|field|header|container|toolbar|widget|view|layout)|nav_search|typeahead");

    private static boolean shortcut(String id, String label, boolean inBar) {
        String name = id.replace('_', ' ');
        if (PROTECTED.matcher(name + " " + label).find() || label.startsWith("search for ")) return false;
        if (DIRECT.matcher(name).find() || DIRECT.matcher(label).matches() || id.contains("amazonlens")) return true;
        if (!inBar && !id.contains("search")) return false;
        return EXTRA.matcher(name).find() || EXTRA.matcher(label).matches() || id.contains("camerabutton") || id.contains("voicesearch")
                || id.contains("visualsearch") || id.contains("searchcamera");
    }

    private static String resourceName(View v) {
        if (v.getId() > 0) {
            try {
                return v.getResources().getResourceEntryName(v.getId()).toLowerCase(Locale.US);
            } catch (android.content.res.Resources.NotFoundException ignored) { }
        }
        return "";
    }

    // Amazon can repurpose a toolbar view between screens. Remember only
    // views we actually hid, never the query, label text or browsing state.
    private static final WeakHashMap<View, WeakReference<View>> HIDDEN = new WeakHashMap<>();

    private static String shortcutLabel(View view) {
        CharSequence description = view.getContentDescription();
        if (description == null && android.os.Build.VERSION.SDK_INT >= 26) {
            description = view.getTooltipText();
        }
        return description == null ? "" : description.toString().trim().toLowerCase(Locale.US);
    }

    private static void hideControl(View target, View icon) {
        if (target.getVisibility() != View.VISIBLE) return;
        HIDDEN.put(target, icon == null ? null : new WeakReference<>(icon));
        target.setVisibility(View.GONE);
    }

    private static void restoreReusedControls(View root) {
        Iterator<Map.Entry<View, WeakReference<View>>> it = HIDDEN.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<View, WeakReference<View>> entry = it.next();
            View target = entry.getKey();
            if (target == null || target.getVisibility() != View.GONE) {
                it.remove();
                continue;
            }
            if (target.getRootView() != root) continue;
            if (entry.getValue() == null) {
                if (identifies(target, true, 6) && !identifies(target, false, 6)) continue;
            } else {
                View icon = entry.getValue().get();
                if (icon != null && icon.getRootView() == root && shortcut(resourceName(icon), shortcutLabel(icon), true)
                        && !PROTECTED.matcher(shortcutLabel(target)).find()
                        && tapTarget(icon, root.getWidth()) == target) continue;
            }
            it.remove();
            target.setVisibility(View.VISIBLE);
        }
    }

    // Never remove a composite search widget or a sibling button along with
    // the icon. Collapse its clickable wrapper only if it holds this one child.
    private static View tapTarget(View icon, int width) {
        View target = icon;
        while (!target.isClickable() && target.getParent() instanceof ViewGroup) {
            ViewGroup parent = (ViewGroup) target.getParent();
            if (parent instanceof WebView || parent.getChildCount() != 1 || parent.getWidth() > width / 3
                    || PROTECTED.matcher(resourceName(parent).replace('_', ' ') + " " + shortcutLabel(parent)).find()) break;
            target = parent;
        }
        return target.isClickable() ? target : icon;
    }

    private static void hideSearchExtras(View v, int left, int limit, int width, boolean inBar, int[] pos) {
        if (v instanceof WebView || v instanceof EditText || v.getVisibility() != View.VISIBLE) return;
        v.getLocationOnScreen(pos);
        if (pos[1] >= limit) return;
        String id = resourceName(v);
        ViewGroup group = v instanceof ViewGroup ? (ViewGroup) v : null;
        if (!inBar && group != null && v.getWidth() >= width / 2) {
            inBar = BAR.matcher(id).find();
            // Some toolbar layouts use generated container IDs. In a compact
            // row, a search input or search field sibling identifies the bar.
            if (!inBar && group.getHeight() <= width / 3) {
                for (int i = 0; i < group.getChildCount(); i++) {
                    View child = group.getChildAt(i);
                    if (child instanceof EditText || BAR.matcher(resourceName(child)).find()) {
                        inBar = true;
                        break;
                    }
                }
            }
        }
        if (v.getWidth() > 0 && v.getWidth() <= width / 3 && pos[0] + v.getWidth() / 2 >= left + width / 2
                && (group == null || group.getChildCount() == 0
                    || (group.getChildCount() == 1 && group.getChildAt(0) instanceof android.widget.ImageView))) {
            if (shortcut(id, shortcutLabel(v), inBar)) {
                hideControl(tapTarget(v, width), v);
                return;
            }
        }
        if (group != null) {
            for (int i = 0; i < group.getChildCount(); i++) {
                hideSearchExtras(group.getChildAt(i), left, limit, width, inBar, pos);
            }
        }
    }

    private static boolean findBar(android.view.View node, int bottom, int width) {
        if (!(node instanceof android.view.ViewGroup) || node instanceof WebView
                || node.getVisibility() != android.view.View.VISIBLE) return false;
        android.view.ViewGroup group = (android.view.ViewGroup) node;
        int n = group.getChildCount();
        if (n >= 2 && n <= 16 && group.getWidth() >= width * 3 / 4) {
            int[] pos = new int[2];
            group.getLocationOnScreen(pos);
            if (pos[1] >= bottom) {
                for (int i = 0; i < n; i++) {
                    android.view.View menu = group.getChildAt(i);
                    if (menu.getVisibility() != android.view.View.VISIBLE || menu.getWidth() <= 0
                            || menu.getWidth() > width / 3 || menu.getLeft() < group.getWidth() / 2
                            || !identifies(menu, true, 6) || identifies(menu, false, 6)) continue;
                    for (int j = 0; j < n; j++) {
                        android.view.View cart = group.getChildAt(j);
                        if (cart.getVisibility() == android.view.View.VISIBLE && cart.getWidth() > 0
                                && cart.getRight() <= menu.getLeft() && cart.getBottom() > menu.getTop()
                                && cart.getTop() < menu.getBottom() && identifies(cart, false, 6)) {
                            hideControl(menu, null);
                            return true;
                        }
                    }
                }
            }
        }
        for (int i = 0; i < n; i++) {
            if (findBar(group.getChildAt(i), bottom, width)) return true;
        }
        return false;
    }

    private static boolean identifies(android.view.View node, boolean menu, int depth) {
        String label = String.valueOf(node.getContentDescription()).toLowerCase(java.util.Locale.US);
        String id = resourceName(node);
        if (menu ? label.matches(".*\\b(menu|hamburger|more options|all departments)\\b.*")
                || id.contains("hamburger") || id.contains("menu_tab") || id.contains("tab_menu") || id.contains("nav_menu") || id.contains("more_tab")
                : label.contains("cart") || id.contains("cart")) return true;
        if (depth > 0 && node instanceof android.view.ViewGroup && !(node instanceof WebView)) {
            android.view.ViewGroup group = (android.view.ViewGroup) node;
            for (int i = 0; i < group.getChildCount(); i++) {
                if (identifies(group.getChildAt(i), menu, depth - 1)) return true;
            }
        }
        return false;
    }

    // WebView can deliver commit and finish back to back, or lose a callback
    // during navigation. A newer attempt supersedes any pending retries.
    private static final WeakHashMap<WebView, Object> CONNECTIONS = new WeakHashMap<>();
    private static long nextPort;

    public static void share(WebView view) {
        if (view == null || android.os.Build.VERSION.SDK_INT < 23) return;
        NativeProductBar.watch(view, null);
        Uri site = origin(view);
        if (site == null) return;
        Object attempt = new Object();
        CONNECTIONS.put(view, attempt);
        view.evaluateJavascript(ShoppingOptions.configure(preferences(view.getContext()), Scripts.SHARE), null);
        offerPort(view, site, attempt, 0);
    }

    private static void offerPort(WebView view, Uri site, Object attempt, int retry) {
        if (CONNECTIONS.get(view) != attempt || !site.equals(origin(view))) return;
        // Arm the next check *before* evaluating. A lost result, port, or
        // first recipient message must not leave the page waiting forever.
        if (retry < 3) view.postDelayed(() -> offerPort(view, site, attempt, retry + 1), 1200L);
        String key = "family-port-" + (++nextPort);
        view.evaluateJavascript("window.familyShareInstalled ? false : window.familySharePending?.('" + key + "')", waiting -> {
            if (CONNECTIONS.get(view) != attempt || !site.equals(origin(view))) return;
            if ("true".equals(waiting)) connect(view, site, key);
            else if ("false".equals(waiting)) CONNECTIONS.remove(view);
        });
    }

    private static void connect(WebView view, Uri site, String key) {
        NativeProductBar.waiting(view);
        WebMessagePort[] pair = view.createWebMessageChannel();
        WeakReference<WebView> owner = new WeakReference<>(view);
        pair[0].setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage message) {
                WebView web = owner.get();
                String request = message.getData();
                if (web == null || !site.equals(origin(web)) || request == null) return;
                if ("ready".equals(request)) {
                    NativeProductBar.watch(web, port);
                    return;
                }
                if (!web.isShown()) return;
                Context context = web.getContext();
                while (!(context instanceof Activity) && context instanceof ContextWrapper) {
                    context = ((ContextWrapper) context).getBaseContext();
                }
                if (!(context instanceof Activity)) context = web.getRootView().getContext();
                if (context instanceof Activity) {
                    Activity activity = (Activity) context;
                    if (!activity.isFinishing() && !activity.isDestroyed()) handle(activity, request, port);
                } else {
                    Toast.makeText(web.getContext(), "Can't open Messages here", Toast.LENGTH_SHORT).show();
                }
            }
        });
        view.postWebMessage(new WebMessage(key, new WebMessagePort[]{pair[1]}), site);
        sendLabel(pair[0], preferences(view.getContext()));
    }

    static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("family-shopping", Context.MODE_PRIVATE);
    }

    static String displayName(SharedPreferences prefs) {
        // 0.3.0 saved only a number and always addressed Drew.
        return prefs.getString("name", "Drew");
    }

    private static void sendLabel(WebMessagePort port, SharedPreferences prefs) {
        try {
            port.postMessage(new WebMessage(prefs.getLong("revision", 0L) + "\n" + displayName(prefs)));
        } catch (IllegalStateException ignored) {
            // This page was closed while the dialog was open.
        }
    }

    private static void handle(Activity activity, String request, WebMessagePort port) {
        SharedPreferences prefs = preferences(activity);
        if ("options".equals(request)) {
            ShoppingOptions.show(activity, prefs, () -> setup(activity, prefs, null, port));
            return;
        }
        boolean settings = "settings".equals(request);
        if ("check-item".equals(request)) {
            Toast.makeText(activity, "This item may still be loading. Open it and check your choices, then try again.", Toast.LENGTH_LONG).show();
            return;
        }
        if ("check-cart".equals(request)) {
            Toast.makeText(activity, "Select items and let the cart finish loading, then try again.",
                    Toast.LENGTH_LONG).show();
            return;
        }
        String body = null;
        if (!settings) {
            try {
                if (request.length() > 120000) throw new IllegalArgumentException();
                org.json.JSONObject payload = new org.json.JSONObject(request);
                if (!displayName(prefs).equals(payload.getString("recipient")) ||
                        prefs.getLong("revision", 0L) != payload.getLong("revision")) {
                    sendLabel(port, prefs);
                    Toast.makeText(activity, "Recipient changed. Check the name and tap again.", Toast.LENGTH_LONG).show();
                    return;
                }
                body = draftBody(payload);
            } catch (org.json.JSONException | IllegalArgumentException e) {
                Toast.makeText(activity, "I couldn’t read all the items. Try sharing one at a time.",
                        Toast.LENGTH_LONG).show();
                return;
            }
        }
        if (settings || prefs.getString("recipient", "").isEmpty()) setup(activity, prefs, body, port);
        else compose(activity, prefs.getString("recipient", ""), body);
    }

    private static String field(org.json.JSONObject row, String key, int max) {
        String value = row.optString(key, "").replaceAll("[\\p{Cntrl}\\p{Cf}]+", " ").trim();
        if (value.length() > max) throw new IllegalArgumentException();
        return value;
    }

    private static String draftBody(org.json.JSONObject data) throws org.json.JSONException {
        org.json.JSONArray items = data.getJSONArray("items");
        String kind = data.getString("kind");
        boolean cart = "cart".equals(kind);
        if (!cart && !"listing".equals(kind) && !"product".equals(kind)) throw new IllegalArgumentException();
        if (items.length() == 0 || (!cart && items.length() != 1)) throw new IllegalArgumentException();
        StringBuilder text = new StringBuilder();
        for (int n = 0; n < items.length(); n++) {
            org.json.JSONObject row = items.getJSONObject(n);
            String id = row.getString("id");
            String name = field(row, "name", 220);
            String price = field(row, "price", 32);
            String options = field(row, "options", 300);
            String qty = field(row, "qty", 4);
            ShoppingText.append(text, cart ? n + 1 : 0, id, name, price, options, qty);
        }
        return text.toString();
    }

    private static void setup(Activity activity, SharedPreferences prefs, String body, WebMessagePort port) {
        android.widget.LinearLayout fields = new android.widget.LinearLayout(activity);
        fields.setOrientation(android.widget.LinearLayout.VERTICAL);
        int pad = Math.round(18 * activity.getResources().getDisplayMetrics().density);
        fields.setPadding(pad, pad / 2, pad, 0);
        android.widget.TextView help = new android.widget.TextView(activity);
        help.setText("Check the name and number. You review the text in Messages before sending.");
        help.setTextSize(18);
        fields.addView(help);
        EditText name = new EditText(activity);
        name.setSingleLine(true);
        name.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        name.setHint("Display name");
        name.setText(displayName(prefs));
        EditText phone = new EditText(activity);
        phone.setInputType(InputType.TYPE_CLASS_PHONE);
        phone.setHint("Mobile number");
        phone.setText(prefs.getString("recipient", ""));
        name.setContentDescription("Recipient name");
        phone.setContentDescription("Mobile number");
        fields.addView(name);
        fields.addView(phone);
        android.widget.ScrollView scroll = new android.widget.ScrollView(activity);
        scroll.addView(fields);
        AlertDialog dialog = new AlertDialog.Builder(activity)
                .setTitle("Sharing settings")
                .setView(scroll).setNegativeButton("Cancel", null)
                .setPositiveButton(body == null ? "Save" : "Continue", null).show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(button -> {
            String label = name.getText().toString().trim().replaceAll("\\s+", " ");
            String value = phone.getText().toString().replaceAll("[ ().-]", "");
            if (label.isEmpty() || label.length() > 32 || label.matches(".*[\\p{Cntrl}\\p{Cf}].*")) {
                name.setError("Enter a name up to 32 characters");
                return;
            }
            if (!value.matches("[+]?[0-9]{10,15}")) {
                phone.setError("Enter a full mobile number");
                return;
            }
            prefs.edit().putString("name", label).putString("recipient", value)
                    .putLong("revision", prefs.getLong("revision", 0L) + 1L).apply();
            dialog.dismiss();
            sendLabel(port, prefs);
            if (body != null) compose(activity, value, body);
        });
    }

    private static void compose(Activity activity, String number, String body) {
        Intent draft = new Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", number, null));
        draft.putExtra("sms_body", body);
        try {
            activity.startActivity(draft);
        } catch (android.content.ActivityNotFoundException | SecurityException e) {
            Toast.makeText(activity, "Messages didn’t open. Check your texting app, then try again.", Toast.LENGTH_LONG).show();
        }
    }
}
