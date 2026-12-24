package semicoloncolonel.mobilestream.extension.shared.misc;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.LinearLayout;
import android.widget.ScrollView;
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
        LinearLayout fields = new LinearLayout(activity);
        fields.setOrientation(LinearLayout.VERTICAL);
        float density = activity.getResources().getDisplayMetrics().density;
        int pad = Math.round(16 * density);
        fields.setPadding(pad, 0, pad, 0);
        CheckBox[] boxes = new CheckBox[KEYS.length];
        for (int i = 0; i < KEYS.length; i++) {
            CheckBox box = new CheckBox(activity);
            box.setText(LABELS[i]);
            box.setSingleLine(false);
            box.setMinHeight(Math.round(52 * density));
            box.setChecked(enabled(prefs, KEYS[i]));
            fields.addView(box);
            boxes[i] = box;
        }
        Button edit = new Button(activity);
        edit.setText("Change recipient");
        edit.setAllCaps(false);
        edit.setMinHeight(Math.round(52 * density));
        // Keep the unsaved shopping choices in place behind the recipient dialog.
        edit.setOnClickListener(button -> recipient.run());
        fields.addView(edit);
        ScrollView scroll = new ScrollView(activity);
        scroll.addView(fields);
        AlertDialog dialog = new AlertDialog.Builder(activity)
                .setTitle("Shopping settings")
                .setView(scroll)
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Save", null).show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(button -> {
            boolean[] selected = new boolean[boxes.length];
            boolean removingGuard = false;
            for (int i = 0; i < boxes.length; i++) {
                selected[i] = boxes[i].isChecked();
                if ("guard".equals(KEYS[i]) && !selected[i]) removingGuard = enabled(prefs, "guard");
            }
            Runnable apply = () -> {
                save(activity, prefs, selected);
                dialog.dismiss();
            };
            if (removingGuard) {
                new AlertDialog.Builder(activity)
                        .setTitle("Show purchase buttons?")
                        .setMessage("Buy Now and checkout will be available on new pages. These can start a purchase.")
                        .setNegativeButton("Cancel", null)
                        .setPositiveButton("Show buttons", (warning, ok) -> apply.run())
                        .show();
            } else {
                apply.run();
            }
        });
    }

    private static void save(Activity activity, SharedPreferences prefs, boolean[] selected) {
        SharedPreferences.Editor editor = prefs.edit();
        for (int i = 0; i < KEYS.length; i++) editor.putBoolean("option." + KEYS[i], selected[i]);
        editor.apply();
        Toast.makeText(activity, "Saved. Changes apply when you open a new page.", Toast.LENGTH_LONG).show();
    }
}
