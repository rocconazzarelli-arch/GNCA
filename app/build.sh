#!/bin/bash
# Costruisce "GNCA.app" (nativa macOS, nessuna dipendenza esterna). Uso: ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
APP="dist/GNCA.app"
rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

# 1) aggiorna regola (dalla demo) e pesi di tutte le emoji (nca.js verificato contro PyTorch)
cp ../demo/nca.js web/nca.js
(cd .. && python3 export_app_models.py)     # tutti i modelli allenati -> web/models.js
cp -R web "$APP/Contents/Resources/web"

# 2) icona: il geco su un quadrato arrotondato
python3 make_icon.py icon.iconset
iconutil -c icns icon.iconset -o "$APP/Contents/Resources/AppIcon.icns"
rm -rf icon.iconset

# 3) eseguibile
swiftc -O -o "$APP/Contents/MacOS/GNCA" main.swift -framework Cocoa -framework WebKit

cat > "$APP/Contents/Info.plist" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>GNCA</string>
  <key>CFBundleDisplayName</key><string>GNCA</string>
  <key>CFBundleIdentifier</key><string>local.nca.gnca</string>
  <key>CFBundleExecutable</key><string>GNCA</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
EOF
codesign --force --sign - "$APP" >/dev/null 2>&1 || true
echo "pronto: $(pwd)/$APP"
