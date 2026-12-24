#!/bin/sh
# Compila y firma el APK con las herramientas de Ubuntu/Debian:
#   apt install aapt zipalign apksigner dalvik-exchange android-sdk-platform-23 default-jdk
set -e
cd "$(dirname "$0")"
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
OUT=build/apk; mkdir -p $OUT/cls $OUT/gen
aapt package -f -m -J $OUT/gen -M AndroidManifest.xml -S res -I $JAR
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -d $OUT/cls $OUT/gen/app/fan/secrethitler/R.java src/app/fan/secrethitler/*.java 2>&1 | grep -v -i -E "^warning|^note|warnings$" || true
dalvik-exchange --dex --min-sdk-version=23 --output=$OUT/classes.dex $OUT/cls
aapt package -f -M AndroidManifest.xml -S res -A assets -I $JAR -0 webp -0 woff2 -0 arsc -0 mp3 -F $OUT/u.apk
(cd $OUT && aapt add u.apk classes.dex >/dev/null)
zipalign -f 4 $OUT/u.apk $OUT/a.apk
[ -f firma.jks ] || keytool -genkeypair -keystore firma.jks -storepass secreto -keypass secreto -alias app -keyalg RSA -keysize 3072 -validity 20000 -dname "CN=Secret Hitler no oficial"
apksigner sign --ks firma.jks --ks-pass pass:secreto --ks-key-alias app --min-sdk-version 23 --out build/SecretHitler.apk $OUT/a.apk
apksigner verify --min-sdk-version 23 -v build/SecretHitler.apk | head -5
ls -la build/SecretHitler.apk
