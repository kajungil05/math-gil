#!/bin/bash
# 사용법: SDK=<build-tools 폴더> JAR=<android.jar> KEYDIR=<서명 키 폴더> tools/build.sh
# release.json 의 버전으로 download/math-gil.apk 와 download/version.json 을 만든다.
set -euo pipefail
cd "$(dirname "$0")/.."; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
VC=$(python3 -Ic 'import json;print(json.load(open("release.json"))["versionCode"])'); VN=$(python3 -Ic 'import json;print(json.load(open("release.json"))["versionName"])')
node tools/check.js
mkdir -p "$T/assets" "$T/cls" "$T/dex" download; cp -r app/www "$T/assets/www"
"$SDK/aapt2" compile --dir app/res -o "$T/res.zip"
"$SDK/aapt2" link -o "$T/a.apk" -I "$JAR" --manifest app/AndroidManifest.xml -A "$T/assets" --min-sdk-version 24 --target-sdk-version 34 --version-code "$VC" --version-name "$VN" "$T/res.zip"
javac -nowarn -source 8 -target 8 -encoding UTF-8 -classpath "$JAR" -d "$T/cls" $(find app/java -name '*.java')
"$SDK/d8" --release --min-api 24 --lib "$JAR" --output "$T/dex" $(find "$T/cls" -name '*.class')
(cd "$T/dex" && zip -q "$T/a.apk" classes.dex)
"$SDK/zipalign" -f 4 "$T/a.apk" "$T/b.apk"
"$SDK/apksigner" sign --ks "$KEYDIR/math-gil.jks" --ks-pass "file:$KEYDIR/pass.txt" --out download/math-gil.apk "$T/b.apk"
rm -f download/math-gil.apk.idsig
python3 -I - <<'P'
import json,hashlib
r=json.load(open('release.json'));b=open('download/math-gil.apk','rb').read()
# 버전마다 파일 이름을 달리해, 깃허브가 옛 파일을 잠시 보여 주는 동안에도 어긋나지 않게 한다
name='math-gil-%s.apk'%r['versionName'];open('download/'+name,'wb').write(b)
r.update(apk='https://raw.githubusercontent.com/kajungil05/math-gil/main/download/'+name,size=len(b),sha256=hashlib.sha256(b).hexdigest())
json.dump(r,open('download/version.json','w'),ensure_ascii=False,indent=2)
P
