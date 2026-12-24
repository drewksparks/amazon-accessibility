#!/usr/bin/env bash
set -euo pipefail
# Package an offline test activity with the real extension. All build products
# and the disposable test key stay outside the repository on the CI runner.
work=$(mktemp -d)
tools=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
platform="$ANDROID_HOME/platforms/android-35/android.jar"
mkdir -p "$work/classes" "$work/dex"
javac --release 17 -cp "$platform" -d "$work/classes" tests/android/*.java \
    $(find extensions/extension/src/main/java -name '*.java')
jar cf "$work/fixture.jar" -C "$work/classes" .
"$tools/d8" --min-api 28 --lib "$platform" --output "$work/dex" "$work/fixture.jar"
"$tools/aapt2" link -I "$platform" --manifest tests/android/AndroidManifest.xml -o "$work/base.apk"
(cd "$work/dex" && zip -q "$work/base.apk" classes.dex)
"$tools/zipalign" -f 4 "$work/base.apk" "$work/check.apk"
password=$(openssl rand -hex 16)
export password
keytool -genkeypair -keystore "$work/debug.jks" -storepass:env password -keypass:env password \
    -alias fixture -keyalg RSA -validity 1 -dname CN=Fixture
"$tools/apksigner" sign --ks "$work/debug.jks" --ks-pass env:password "$work/check.apk"
adb install -t "$work/check.apk"
adb shell settings put system font_scale 2.0
adb shell wm density 400
adb shell wm size 720x1440
adb shell am instrument -w local.shopping.fixture/.Check | tee "$work/result"
grep -Fq 'result=WEBVIEW_PASSED' "$work/result"
