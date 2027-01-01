#!/usr/bin/env bash
# Checks that the database left on the Android emulator by the Maestro flows
# can't be read without its key (DKLBS-9). It needs access to the app's files:
# either `adb root` or a debuggable build.
set -euo pipefail

app=org.diakonialabs.myc
text='Iglesia de Prueba' # Written by .maestro/create-church.yaml
folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT

adb shell am force-stop "$app"
for file in myc.db myc.db-wal; do
  path="/data/data/$app/databases/$file"
  adb exec-out "cat $path 2>/dev/null || run-as $app cat $path 2>/dev/null" > "$folder/$file"
done

if [ ! -s "$folder/myc.db" ] && [ ! -s "$folder/myc.db-wal" ]; then
  echo 'The database was not found.' >&2
  exit 1
fi
if grep -aqE "SQLite format 3|$text" "$folder"/*; then
  echo 'The database is not encrypted.' >&2
  exit 1
fi
echo 'The database is encrypted.'
