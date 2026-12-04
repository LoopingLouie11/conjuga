#!/bin/sh
# Tägliches Backup von /var/lib/conjuga in ein privates Git-Repo (siehe README → „Sicherung“).
# Ziel-Repo und SSH-Schlüssel kommen aus /etc/conjuga-backup.env:
#   BACKUP_REPO=git@github.com:<name>/<repo>.git
#   BACKUP_KEY=/root/.ssh/backup_ed25519
set -eu
DATA=${CONJUGA_DATA:-/var/lib/conjuga}
DIR=${BACKUP_DIR:-/var/backups/conjuga}
: "${BACKUP_REPO:?BACKUP_REPO fehlt (/etc/conjuga-backup.env)}"
STATUS="$DATA/.backup-status"   # für den Admin-Bereich der App (GET /api/admin/status)
LOG=$(mktemp)
status() { printf '{"t": %s, "ok": %s, "msg": "%s"}\n' "$(date +%s)" "$1" "$(printf '%s' "$2" | tr -d '"\\' | tr '\n' ' ' | cut -c1-280)" > "$STATUS.tmp" && chmod 644 "$STATUS.tmp" && mv "$STATUS.tmp" "$STATUS"; }
trap 'rc=$?; [ $rc -ne 0 ] && status false "Exit $rc: $(tail -n 3 "$LOG")"; rm -f "$LOG"' EXIT
exec 2>>"$LOG"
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
rm -f "$DIR/data/.backup-status"

git -C "$DIR" add -A
if git -C "$DIR" diff --cached --quiet; then
  echo "Keine Änderungen seit dem letzten Backup."
else
  git -C "$DIR" commit -q -m "Backup $(date '+%Y-%m-%d %H:%M')"
fi
git -C "$DIR" push -q origin main
MSG="$(git -C "$DIR" log -1 --format='%s')"
status true "$MSG"
echo "Backup ok: $MSG"
