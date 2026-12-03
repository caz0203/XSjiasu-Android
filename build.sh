#!/data/data/com.termux/files/usr/bin/sh
# 文件下载助手 · Android 打包脚本
# 用法：sh build.sh   （在本目录执行）
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

NAME="文件下载助手"
PKG="com.shilian.linkharvest"
VER="3.8.1"
VC="29"
OUT="dist/FileDownloadAssistant-${VER}-android.apk"

echo "== 1. 编译 smali -> classes.dex =="
rm -f classes.dex
smali assemble smali -o classes.dex

echo "== 2. 编译资源 =="
rm -rf flat
mkdir -p flat
aapt2 compile --dir res -o flat

echo "== 3. 链接 -> base.apk =="
rm -f base.apk
aapt2 link -o base.apk \
  -I /system/framework/framework-res.apk \
  --manifest AndroidManifest.xml \
  --min-sdk-version 21 --target-sdk-version 34 \
  --version-code "$VC" --version-name "$VER" \
  --auto-add-overlay \
  flat/*.flat

echo "== 4. 组装（dex + assets + resources.arsc + manifest） =="
rm -rf stage
mkdir -p stage
cd stage
unzip -q ../base.apk
cp ../classes.dex classes.dex
mkdir -p assets
cp -r ../assets/* assets/
cd ..
rm -f dist/unsigned.apk
mkdir -p dist
cd stage
zip -q -r -X ../dist/unsigned.apk . -x '.*'
cd ..

echo "== 5. zipalign =="
rm -f dist/aligned.apk
zipalign -f -p 4 dist/unsigned.apk dist/aligned.apk

echo "== 6. 签名 =="
mkdir -p certs
if [ ! -f certs/key.pk8 ]; then
  echo "   ! 缺少 certs/key.pk8 与 certs/cert.pem"
  echo "   使用 AOSP testkey 作为默认签名密钥"
  cp ../certs/testkey.pk8 certs/key.pk8
  cp ../certs/testkey.x509.pem certs/cert.pem
fi
rm -f "$OUT"
apksigner sign --key certs/key.pk8 --cert certs/cert.pem --out "$OUT" dist/aligned.apk

echo "== 7. 校验 =="
apksigner verify --print-certs "$OUT" | head -6
aapt2 dump badging "$OUT" | head -4
ls -la "$OUT"
echo "== done: $OUT =="
