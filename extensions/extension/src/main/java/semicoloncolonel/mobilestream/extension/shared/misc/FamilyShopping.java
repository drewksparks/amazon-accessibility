package semicoloncolonel.mobilestream.extension.shared.misc;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.ContextWrapper;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.text.InputType;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.Toast;
import java.lang.ref.WeakReference;

public final class FamilyShopping {
    private static Uri origin(WebView view) {
        if (view == null || view.getUrl() == null) return null;
        Uri url = Uri.parse(view.getUrl());
        String host = url.getEncodedAuthority();
        if (!"https".equals(url.getScheme()) ||
                !("www.amazon.com".equals(host) || "amazon.com".equals(host))) return null;
        return Uri.parse("https://" + host);
    }

    public static void layout(WebView view) {
        if (origin(view) != null) view.evaluateJavascript(Scripts.LAYOUT, null);
    }

    public static void simple(WebView view) {
        if (origin(view) == null) return;
        view.evaluateJavascript(Scripts.SIMPLE, null);
        view.post(() -> hideMenu(view));
        view.postDelayed(() -> hideMenu(view), 800L);
        view.postDelayed(() -> hideMenu(view), 2800L);
        view.postDelayed(() -> hideMenu(view), 6000L);
    }

    // Allow for late inflation of native controls. Never hide a tab by index alone.
    private static void hideMenu(WebView web) {
        if (!web.isAttachedToWindow() || origin(web) == null) return;
        android.view.View root = web.getRootView();
        int[] point = new int[2];
        root.getLocationOnScreen(point);
        hideSearchExtras(root, point[1] + root.getHeight() / 4, root.getWidth());
        findBar(root, point[1] + root.getHeight() * 3 / 4, root.getWidth());
    }

    // Never hide the search field or an unlabeled button by position alone.
    private static void hideSearchExtras(android.view.View v, int limit, int width) {
        if (v instanceof WebView || v.getVisibility() != android.view.View.VISIBLE) return;
        if ((v.isClickable() || v instanceof android.widget.ImageView)
                && !(v instanceof android.widget.EditText) && v.getWidth() > 0 && v.getWidth() < width / 4) {
            String label = String.valueOf(v.getContentDescription()).toLowerCase(java.util.Locale.US);
            String id = "";
            if (v.getId() > 0) {
                try {
                    id = v.getResources().getResourceEntryName(v.getId()).toLowerCase(java.util.Locale.US);
                } catch (android.content.res.Resources.NotFoundException ignored) { }
            }
            if (label.matches(".*(voice search|microphone|camera|scan barcode|search by voice|search with voice|search with your voice|camera search|search with camera|search with your camera|search by image|amazon lens|visual search).*")
                    || id.matches(".*(search.*(camera|voice|mic_|microphone|lens)|(camera|voice|lens|mic).*search|camera_button|voice_button|mic_button|amazon_lens).*")) {
                int[] pos = new int[2];
                v.getLocationOnScreen(pos);
                if (pos[1] < limit && pos[0] >= width / 2) {
                    v.setVisibility(android.view.View.GONE);
                    return;
                }
            }
        }
        if (v instanceof android.view.ViewGroup) {
            android.view.ViewGroup group = (android.view.ViewGroup) v;
            for (int i = 0; i < group.getChildCount(); i++) hideSearchExtras(group.getChildAt(i), limit, width);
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
                            menu.setVisibility(android.view.View.GONE);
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
        String id = "";
        if (node.getId() > 0) {
            try {
                id = node.getResources().getResourceEntryName(node.getId()).toLowerCase(java.util.Locale.US);
            } catch (android.content.res.Resources.NotFoundException ignored) { }
        }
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

    public static void share(WebView view) {
        Uri site = origin(view);
        if (site == null || android.os.Build.VERSION.SDK_INT < 23) return;
        view.evaluateJavascript(Scripts.SHARE, result -> {
            if (!"true".equals(result) || !site.equals(origin(view))) return;
            WebMessagePort[] pair = view.createWebMessageChannel();
            WeakReference<WebView> owner = new WeakReference<>(view);
            pair[0].setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
                @Override public void onMessage(WebMessagePort port, WebMessage message) {
                    WebView web = owner.get();
                    String request = message.getData();
                    if (web == null || !web.isShown() || !site.equals(origin(web))
                            || request == null) return;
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
            view.postWebMessage(new WebMessage("family-port-v1", new WebMessagePort[]{pair[1]}), site);
            sendLabel(pair[0], preferences(view.getContext()));
        });
    }

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("family-shopping", Context.MODE_PRIVATE);
    }

    private static String displayName(SharedPreferences prefs) {
        // 0.3.0 saved only a number and always addressed Drew.
        return prefs.getString("name", prefs.getString("recipient", "").isEmpty() ? "" : "Drew");
    }

    private static void sendLabel(WebMessagePort port, SharedPreferences prefs) {
        try {
            port.postMessage(new WebMessage(displayName(prefs)));
        } catch (IllegalStateException ignored) {
            // This page was closed while the dialog was open.
        }
    }

    private static void handle(Activity activity, String request, WebMessagePort port) {
        SharedPreferences prefs = preferences(activity);
        boolean settings = "settings".equals(request);
        if ("check-item".equals(request)) {
            Toast.makeText(activity, "Open the product and try again.", Toast.LENGTH_LONG).show();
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
                if (!displayName(prefs).equals(payload.getString("recipient"))) {
                    sendLabel(port, prefs);
                    Toast.makeText(activity, "Recipient changed. Check the name and tap again.", Toast.LENGTH_LONG).show();
                    return;
                }
                body = draftBody(payload);
            } catch (org.json.JSONException | IllegalArgumentException e) {
                Toast.makeText(activity, "Unable to read the selection. Try fewer items or reload the page.",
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
        StringBuilder text = new StringBuilder(cart
                ? "Can you look at these items in my cart?" : "What do you think of this?");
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
                .setMessage("The name appears on Amazon buttons. You send the text in Messages.")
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
            prefs.edit().putString("name", label).putString("recipient", value).apply();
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
            Toast.makeText(activity, "Could not open Messages", Toast.LENGTH_LONG).show();
        }
    }
}
