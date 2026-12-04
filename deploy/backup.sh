#!/bin/sh
# Tägliches Backup von /var/lib/conjuga in ein privates Git-Repo (siehe README → „Sicherung“).
# Ziel-Repo und SSH-Schlüssel kommen aus /etc/conjuga-backup.env:
#   BACKUP_REPO=git@github.com:<name>/<repo>.git
#   BACKUP_KEY=/root/.ssh/backup_ed25519
set -eu
DATA=${CONJUGA_DATA:-/var/lib/conjuga}
DIR=${BACKUP_DIR:-/var/backups/conjuga}
: "${BACKUP_REPO:?BACKUP_REPO fehlt (/etc/conjuga-backup.env)}"
export GIT_SSH_COMMAND="ssh -i ${BACKUP_KEY:-/root/.ssh/backup_ed25519} -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"

if [ ! -d "$DIR/.git" ]; then
  mkdir -p "$DIR"
  git -C "$DIR" init -q -b main
  git -C "$DIR" remote add origin "$BACKUP_REPO"
fi
git -C "$DIR" config user.name "Raspberry Pi"
git -C "$DIR" config user.email "pi-backup@localhost"

# Datenstand spiegeln (gelöschte Dateien verschwinden auch im Backup; History behält sie)
rm -rf "$DIR/data"
mkdir -p "$DIR/data"
cp -a "$DATA/." "$DIR/data/"
find "$DIR/data" -name '*.tmp' -delete

git -C "$DIR" add -A
if git -C "$DIR" diff --cached --quiet; then
  echo "Keine Änderungen seit dem letzten Backup."
else
  git -C "$DIR" commit -q -m "Backup $(date '+%Y-%m-%d %H:%M')"
fi
git -C "$DIR" push -q origin main
echo "Backup ok: $(git -C "$DIR" log -1 --format='%s')"
