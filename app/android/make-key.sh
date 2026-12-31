#!/usr/bin/env bash
# Google Play のアップロード鍵を作り、GitHub の Secrets に入れる。スマホのブラウザから Google Cloud Shell で動かせる。docs/app.md を参照
# 鍵とパスワードは画面に出さず、~/pyro-upload/ に控えを残す
set -euo pipefail
umask 077
repo=kt3kstudio/pyro dir=$HOME/pyro-upload
key=$dir/upload.jks pass=$dir/password.txt
command -v keytool >/dev/null || { echo "keytool (Java) がありません"; exit 1; }
command -v gh >/dev/null || { echo "GitHub CLI を入れます"; sudo apt-get update -qq; sudo apt-get install -y -qq gh; }

mkdir -p "$dir"
if [ -f "$key" ]; then
  echo "前に作った鍵を使います: $key"
else
  openssl rand -hex 24 | tr -d '\n' > "$pass"
  PASS=$(cat "$pass") keytool -genkeypair -keystore "$key" -storetype PKCS12 -alias upload -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=kt3k studio" -storepass:env PASS -keypass:env PASS 2>/dev/null
  echo "鍵を作りました: $key"
fi
PASS=$(cat "$pass") keytool -list -keystore "$key" -alias upload -storepass:env PASS >/dev/null

# すでにログインしていればそのまま使う。ここでログインしたときだけ、最後にログアウトする
login=
if ! gh auth status -h github.com >/dev/null 2>&1; then
  echo "GitHub にログインします。出てくる8文字のコードを https://github.com/login/device に入れてください"
  gh auth login -h github.com -p https --web; login=1
fi
base64 < "$key" | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64 -R "$repo"
gh secret set ANDROID_KEYSTORE_PASSWORD -R "$repo" < "$pass"
gh secret set ANDROID_KEY_PASSWORD -R "$repo" < "$pass"
printf upload | gh secret set ANDROID_KEY_ALIAS -R "$repo"
gh secret list -R "$repo" | grep ANDROID_
if [ -n "$login" ]; then gh auth logout -h github.com; fi
echo "できました。控えは $dir にあります。Cloud Shell は120日使わないと消えるので、手元に残すなら: cloudshell download $key $pass"
