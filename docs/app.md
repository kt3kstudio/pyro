# iOS / Android アプリ

Web 版のビルド `dist/` をそのまま同梱し、[gawa](https://github.com/kt3k/gawa) で WebView に出す。作りは [kt3k/shatranj](https://github.com/kt3k/shatranj) にならった。

| 場所 | 中身 |
| --- | --- |
| `app/ios` | SwiftUI の殻。XcodeGen で Xcode のプロジェクトを作る。iOS 16.4 以上 |
| `app/android` | Kotlin の殻。minSdk 24、targetSdk 36 |
| `src/host.ts` | ページから殻への頼み。`save.put` と `save.get` で、進み具合をアプリ自身の領域に控える。`haptic.clear` で、クリアしたときに震わせる。ブラウザでは控えは取らず、震わせるのは使える端末だけ |

- 通信はしない。フォントも、使う字だけに絞って `src/fonts/` に同梱している。文を直して字が足りなくなると `npm test` が落ちるので、`npm run fonts` で作り直す
- gawa の版は `package.json`、`app/ios/project.yml`、`app/android/gradle.properties` の3か所でそろえる。ずれると `npm test` が落ちる
- iOS は画面いっぱいに広げ、余白はページが `env(safe-area-inset-*)` で取る。Android は殻が余白を取る

## 公開したら変えられないもの

- アプリの ID `io.github.kt3kstudio.pyro`(iOS は `project.yml`、Android は `build.gradle.kts`)
- ページの出どころ `app://localhost` と `https://appassets.androidplatform.net`。変えると、WebView に保存した言語や音の設定が見えなくなる

## 端末で試す

main への push のたびに、GitHub Actions が作る。Actions の実行結果の Artifacts から取る。

- **Android**: `android app` の `Pyro.apk` を端末で開く。デバッグ署名の鍵は実行ごとに変わるので、上書きできないときは一度消してから入れる
- **iOS**: `ios app` の `Pyro.ipa` は署名がない。[Sideloadly](https://sideloadly.io/) などで、自分の Apple ID で署名して入れる。無料の Apple ID では7日で開けなくなる

手元で作る場合:

```sh
npm ci && npm run build
cd app/android && ./gradlew assembleDebug                      # JDK 17 と Android SDK
cd app/ios && xcodegen generate && open Pyro.xcodeproj         # Mac と Xcode
```

## ストアに出す

どちらも Actions から手で動かす。先にリポジトリの Secrets を入れる。

| ワークフロー | すること | Secrets |
| --- | --- | --- |
| `ios release` | 署名して App Store Connect に上げる。TestFlight に出る | `ASC_KEY_ID`、`ASC_ISSUER_ID`、`ASC_KEY_P8`、`APPLE_TEAM_ID` |
| `android release` | 署名した `Pyro.aab` を成果物に残し、Google Play の内部テストに上げる。公開前のアプリでは下書きになるので、Play Console で公開を押す | `ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD` |
| `store images` | `store/` の画像を、App Store と Google Play の掲載情報に登録する | iOS は上の `ASC_*` の3つ。Android は不要 |
| `store text` | App Store と Google Play の説明を、`store/listing/` の文章に差し替える | `store images` と同じ |

- iOS は、先に Apple Developer の Identifiers に ID を登録し、App Store Connect でアプリを作っておく。API キーの権限は Admin
- Android のアップロード鍵は、[Google Cloud Shell](https://shell.cloud.google.com) で `bash <(curl -fsSL https://raw.githubusercontent.com/kt3kstudio/pyro/main/app/android/make-key.sh)` を一度だけ動かして作る(スマホのブラウザでもできる)。4つの Secrets まで入る。リポジトリには入れない。なくしたときは、Play Console からアップロード鍵を取り替えられる
- プライバシーポリシーの URL は https://kt3kstudio.github.io/pyro/privacy.html 。データの収集は「なし」と答える
- ライセンスの表記は `public/licenses.txt`。アプリにも同梱され、方針とあわせてタイトルの下のボタンから読める。方針を変えるときは `public/privacy.html` と `src/locales/*.ts` の `privacyText` をそろえる
- アイコンは `scripts/icon.ts` がゲームの絵から作る。Play Store 用は `store/icon-512.png`
- 画面の画像は `scripts/store.ts` がゲームを動かして撮る。絵や画面を変えたら撮り直す

| 画像 | 大きさ | 使う所 |
| --- | --- | --- |
| `store/iphone/<言語>/` 7枚 | 1320×2868 | App Store の 6.9 インチ。小さい iPhone には縮めて使われる。iPad 用は、iPhone 専用のアプリなので要らない |
| `store/android/<言語>/` 7枚 | 1080×1920 | Google Play のスマホ用 |
| `store/feature-1024x500.png` | 1024×500 | Google Play のフィーチャー グラフィック |

### 画像を CI から登録する

`store images` を Actions から動かす。登録先(両方、iOS、Android)を選べる。`確かめるだけ` を付けたまま動かすと、鍵、登録先、画像だけを確かめ、ストアの中身は変えない。まずこれを通してから、外して動かす。

- 日本語と英語の画像を、`store/` の中身で丸ごと入れ替える。アプリ本体と審査への提出には触らない
- App Store では、サブタイトル、説明、キーワード、サポート URL のうち空の項目だけを、`store/listing/` の文章で埋める(説明は Google Play と同じ文)。アプリ名は変えない
- 登録済みの説明を書き換えるときは、`store/listing/` の `full_description.txt` を直して main に入れ、`store text` を動かす。`確かめるだけ` を付けたまま動かすと、消える行と増える行がログに出る
- Google Play では、題名や説明が空の項目だけを `store/listing/` の文章で埋める。日本語の欄がなければ作る。ストアで書いた文章は上書きしない
- 中身は `store/fastlane/Fastfile`。言語を足すときは、`scripts/store.ts` の `TEXT` と `FONT`、Fastfile の `IOS` と `PLAY` に足す
- **iOS**: App Store Connect に、まだ公開していない編集中の版が要る。最初の版はアプリを作るとできる。英語の欄がなければ画像と一緒に作られ、文章も入る
- **Android**: 先に Play Console でアプリを作り、`android release` の `Pyro.aab` を一度手で上げておく(内部テストでよい)
- 公開後の Android では、登録した画像がそのまま Google の審査に回り、通ると公開される。止めておきたいときは、Play Console の「公開の管理」を有効にする

Android は鍵を使わない。[kt3kstudio/iac](https://github.com/kt3kstudio/iac) が作ったサービスアカウント `play-pyro@kt3kstudio-apps.iam.gserviceaccount.com` を、main で動くワークフローだけが借りられる。Play Console で一度だけ、「ユーザーと権限」からこのメールアドレスを招待し、「アプリの権限」で Pyro に次を付ける。

- アプリ情報の閲覧
- ストアでの表示の管理
- テストトラックへのアプリのリリース(`android release` で使う)
- 未公開のアプリの編集、削除(アプリを公開するまで。ないと、最後の検証で断られる)

## 審査に出す前の答え

Actions の `store info` で、App Store Connect の項目のうち空のものだけを埋める。値は `store/fastlane/Fastfile` にまとめてある。最初は「確かめるだけ」が選ばれていて、今の値と入れる予定の値が見られる。審査には出さない。

- 埋める: カテゴリ、著作権、コンテンツの権利、プライバシーポリシーの URL、年齢区分、価格(無料)、配信する国、審査用の連絡先、ビルド
- 連絡先は個人の情報なので、Secrets の `REVIEW_FIRST_NAME`、`REVIEW_LAST_NAME`、`REVIEW_PHONE`(`+81` から)、`REVIEW_EMAIL` に入れる
- API キーでは答えられないので、画面で入れる: 「App のプライバシー」の質問(「データを収集しない」)、EU のデジタルサービス法の申告
