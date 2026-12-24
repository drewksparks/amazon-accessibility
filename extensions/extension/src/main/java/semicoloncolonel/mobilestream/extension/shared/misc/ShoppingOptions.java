package semicoloncolonel.mobilestream.extension.shared.misc;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.widget.Toast;

/** Device-local preferences. No phone number or browsing data enters the page configuration. */
final class ShoppingOptions {
    private static final String[] KEYS = {
        "simple", "photos", "contrast", "motion", "sponsored", "promos", "guard"
    };
    private static final String[] LABELS = {
        "Simplified shopping", "Extra-large search photos", "High-contrast buttons",
        "Reduce motion", "Hide sponsored listings", "Hide promotional clutter",
        "Hide Buy Now and checkout"
    };

    private ShoppingOptions() {}

    static boolean enabled(SharedPreferences prefs, String key) {
        return prefs.getBoolean("option." + key, true);
    }

    // Keep a single set of options for the life of the document. Never reload
    // a cart or a submitted form just because the settings changed.
    static String configure(SharedPreferences prefs, String script) {
        StringBuilder off = new StringBuilder();
        for (String key : KEYS) {
            if (!enabled(prefs, key)) off.append(key).append(' ');
        }
        return "if (['https://www.amazon.com','https://amazon.com'].includes(location.origin)"
                + " && !document.documentElement.hasAttribute('data-family-off'))"
                + " document.documentElement.setAttribute('data-family-off','" + off + "');\n" + script;
    }

    static void show(Activity activity, SharedPreferences prefs, Runnable recipient) {
        boolean[] selected = new boolean[KEYS.length];
        for (int i = 0; i < KEYS.length; i++) selected[i] = enabled(prefs, KEYS[i]);
        new AlertDialog.Builder(activity)
                .setTitle("Shopping settings")
                .setMultiChoiceItems(LABELS, selected, (dialog, index, value) -> selected[index] = value)
                .setNeutralButton("Recipient", (dialog, which) -> recipient.run())
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Save", (dialog, which) -> {
                    if (enabled(prefs, "guard") && !selected[KEYS.length - 1]) {
                        new AlertDialog.Builder(activity)
                                .setTitle("Show purchase buttons?")
                                .setMessage("Buy Now and checkout will be available on new pages. These can start a purchase.")
                                .setNegativeButton("Cancel", null)
                                .setPositiveButton("Show buttons", (warning, ok) -> save(activity, prefs, selected))
                                .show();
                    } else {
                        save(activity, prefs, selected);
                    }
                }).show();
    }

    private static void save(Activity activity, SharedPreferences prefs, boolean[] selected) {
        SharedPreferences.Editor editor = prefs.edit();
        for (int i = 0; i < KEYS.length; i++) editor.putBoolean("option." + KEYS[i], selected[i]);
        editor.apply();
        Toast.makeText(activity, "Saved. Changes apply when you open a new page.", Toast.LENGTH_LONG).show();
    }
}
