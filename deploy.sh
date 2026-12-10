#!/usr/bin/env bash
set -euo pipefail

SERVER="root@168.144.19.33"
REMOTE_DIR="/var/www/qwinbot"
LOCAL_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Uploading QwinBot to $SERVER..."
rsync -avz --delete \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='.git' \
  --exclude='.DS_Store' \
  --exclude='backup_qwinbot_assets' \
  --exclude='.whatsapp-auth-*' \
  --exclude='data' \
  "$LOCAL_DIR/" "$SERVER:$REMOTE_DIR/"

echo "Building & restarting on server..."
ssh "$SERVER" "cd $REMOTE_DIR && npm install && npm run build && pm2 restart qwinbot-web"

echo "Live! -> https://qweenel.in"
