#!/bin/sh
cd "$(dirname "$0")" || exit 1
(sleep 2; open http://localhost:8080 2>/dev/null || xdg-open http://localhost:8080 2>/dev/null) &
node server.js
