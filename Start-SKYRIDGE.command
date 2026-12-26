#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if command -v python3 >/dev/null 2>&1; then
  exec python3 start-local.py
elif command -v python >/dev/null 2>&1; then
  exec python start-local.py
else
  echo "Python 3.7+ is required for local launch."
  echo "Install Python 3 or open the GitHub Pages URL directly in your browser."
  read -r -p "Press Enter to exit..."
  exit 1
fi
