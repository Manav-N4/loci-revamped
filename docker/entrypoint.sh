#!/bin/sh
set -e

# First start on a fresh volume: copy the committed seed into /data.
mkdir -p "$DATA_DIR/uploads"
if [ ! -f "$DATA_DIR/db.json" ]; then
  cp "$SEED_DIR/db.json" "$DATA_DIR/db.json"
  echo "LOCI: seeded $DATA_DIR/db.json"
fi

exec node server.js
