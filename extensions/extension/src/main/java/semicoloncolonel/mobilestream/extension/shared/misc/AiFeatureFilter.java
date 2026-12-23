package semicoloncolonel.mobilestream.extension.shared.misc;

import android.util.Log;
import android.webkit.WebView;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * "Disable AI" for the shopping apps (opt-in).
 *
 * Each app switches its AI features with its own remote flags. The patches
 * call into this class at the top of each app's flag reader, and the reader
 * answers "off" for the AI flags listed here. Every other flag is read as
 * usual.
 *
 * Everything is decided on-device; nothing is sent anywhere by this class.
 */
@SuppressWarnings("unused")
public final class AiFeatureFilter {
    private static final String TAG = "MSP-AI";

    private static final Set<String> logged = Collections.synchronizedSet(new HashSet<>());

    private AiFeatureFilter() {
    }

    private static boolean logOff(String key) {
        if (logged.add(key)) {
            Log.i(TAG, "turned off " + key);
        }
        return true;
    }

    /**
     * Amazon: the Rufus assistant's weblabs (RUFUS_*, ASK_RUFUS lens entry) and the Amazon Pay
     * AI assistant. They are answered with the control treatment "C", which leaves the
     * feature off.
     */
    public static boolean isAmazonAiWeblab(String name) {
        if (name == null) {
            return false;
        }
        return (name.startsWith("RUFUS_") || name.contains("_RUFUS_") || name.contains("AI_ASSISTANT"))
                && logOff(name);
    }

    private static final String MOBILE_WEBLAB = "com.amazon.weblab.mobile.IMobileWeblab";
    private static final String CONTROL_TREATMENT = "C";

    /** Calls a no-argument method of IMobileWeblab or its result through the interface. */
    private static Object callInterface(Object target, String interfaceName, String method) throws Exception {
        Class<?> type = Class.forName(interfaceName, false, target.getClass().getClassLoader());
        return type.getMethod(method).invoke(target);
    }

    private static boolean isAmazonAiWeblabObject(Object weblab) {
        try {
            return isAmazonAiWeblab((String) callInterface(weblab, MOBILE_WEBLAB, "getName"));
        } catch (Throwable t) {
            return false;
        }
    }

    /** Replaces IMobileWeblab.getTreatmentAssignment() at app call sites. */
    public static String amazonTreatmentAssignment(Object weblab) throws Throwable {
        if (isAmazonAiWeblabObject(weblab)) {
            return CONTROL_TREATMENT;
        }
        try {
            return (String) callInterface(weblab, MOBILE_WEBLAB, "getTreatmentAssignment");
        } catch (java.lang.reflect.InvocationTargetException e) {
            throw e.getCause();
        }
    }

    /**
     * Replaces IMobileWeblab.getTreatmentAndRecordTrigger() at app call sites. For an AI weblab
     * the real result is wrapped, so its getTreatment() reports the control treatment.
     */
    public static Object amazonTreatmentAndRecordTrigger(Object weblab) throws Throwable {
        Object real;
        try {
            real = callInterface(weblab, MOBILE_WEBLAB, "getTreatmentAndRecordTrigger");
        } catch (java.lang.reflect.InvocationTargetException e) {
            throw e.getCause();
        }
        if (real == null || !isAmazonAiWeblabObject(weblab)) {
            return real;
        }
        ClassLoader loader = real.getClass().getClassLoader();
        Class<?> resultType = Class.forName(MOBILE_WEBLAB + "TreatmentAndTriggerResult", false, loader);
        return java.lang.reflect.Proxy.newProxyInstance(loader, new Class<?>[]{resultType},
                (proxy, method, args) -> {
                    if (method.getName().equals("getTreatment") && method.getParameterTypes().length == 0) {
                        return CONTROL_TREATMENT;
                    }
                    try {
                        return method.invoke(real, args);
                    } catch (java.lang.reflect.InvocationTargetException e) {
                        throw e.getCause();
                    }
                });
    }

}
