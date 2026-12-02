#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
icon_dir=Sources/Assets.xcassets/AppIcon.appiconset
mkdir -p "$icon_dir"
sips -z 1024 1024 ../assets/app-icon-512.png --out "$icon_dir/AppIcon.png"
xcodegen generate
