# aistudio ワークスペース

ゲームやツールなど複数の Web プロジェクトを 1 リポジトリで管理する。最小構成で始め、必要になったら育てる。返答は日本語。
実行時依存ゼロ。開発時はビルドなし。公開時だけ esbuild でまとめる。ES Modules + JSDoc、型検査は tsc(checkJs)、テストは node --test。開発用依存は typescript と esbuild だけ。
開発環境は Windows 11 + PowerShell。スクリプトは Node で書き、シェルコマンドに頼らない。改行は LF。

## 構成
- `apps/games/roguelike/` … 最初のプロジェクト（固有のルールはその CLAUDE.md）
- `packages/<名前>/` … 共有パッケージ `@kit/<名前>`。入口は `src/index.js`、README 冒頭に API 要約
- `scripts/` … dev-server.js, sync.js, test.js, check.js, pages.js（公開用の _site を作る）（共通処理は lib/workspace.js）
- `docs/ARCHITECTURE.md` … 共有の仕組み・育て方・決定ログ ／ `docs/ROADMAP.md` … フェーズ ／ `docs/BALANCE.md` … ローグライクのバランスの計測と提案
- `docs/history/` … フェーズごとの経緯（計測・変更の一覧）。文書の役割は `docs/ARCHITECTURE.md`
- `docs/design-review/` … ユーザーが用意したデザイン候補のローカル共有先。候補の確認を依頼されたら、ここに置かれた画像を参照する。Git と公開サイトの対象外。

## ルール
1. **作る前に packages を探す。** 各 README 冒頭の API 要約を見てから書く
2. **共有の基準:** 特定プロジェクトの中身を知らないコードは packages へ。迷うものはアプリ内に置き、2 つ目の利用者が出たら移す。コピーでの使い回しは禁止
3. **依存の向き:** apps → packages の一方向のみ。アプリ間の import、packages → apps は禁止
4. **空の入れ物を先に作らない。** フォルダ・パッケージ・スクリプトは必要になったフェーズで作る
5. import map は手書き禁止。`npm run sync` で package.json の依存から生成する
6. packages を変えたら全体の `npm test` と `npm run check`
7. 1 ファイル 300 行以内。公開関数には JSDoc（シグネチャだけで使い方が分かるように）
8. フェーズの確認画像は `docs/design-review/phase-screenshots/<フェーズ名>/` に置く。`C:\` の直下に新しいフォルダを作らない。難易度の計測は新しく clone せず、`.balance/repo`（計測用の clone。Git の対象外）を最新にして使い回す。
9. **検証で起動するブラウザは必ず消音する。** Chrome・Edge の起動引数に `--mute-audio` を付ける（`--headless` でもゲームの音は PC から鳴る）。一時的なスクリプトも同じ。引数を渡せない道具で開くときは、操作を始める前にゲームの設定で音を切る。終わったら自分が起動したブラウザを必ず閉じる。

## コマンド
- `npm run dev` … ローカル配信
- `npm run site` … 公開用の `_site` を作り、公開と同じ `/aistudio/` の下で配信する
- `npm test [-- <名前>]` … テスト。成功時 1 行、失敗時は失敗箇所のみ
- `npm run check` … 行数（src の JS は 300 行まで。`src/data/sprites/` は除く）と tsc(checkJs)。出力方針は test と同じ
- `npm run sync` … import map を生成
- `npm run ai` … Windows Terminal を 2 画面で開く（左 Claude Code＋dev サーバ・右 Codex）。デスクトップの aistudio.cmd はこれを呼ぶだけ
- `npm run balance` … ローグライクの自動プレイで `docs/BALANCE.md` の計測の部分を作り直す。試しと前後の比較は `trial`・`compare`（スキル `/balance`）
- `npm run gallery` … ローグライクの公開用モンスター素材一覧（monster-gallery/）のうち、絵・名前が変わった系統を作り直す

## 規約
- コミットは Conventional Commits。スコープはパッケージ名かアプリ名（例: `feat(rng): ...`, `fix(roguelike): ...`）
- テストは各パッケージ/アプリの `test/*.test.js`
- 手順はスキル `/phase`。読まない: node_modules, dist, package-lock.json, バイナリ素材
- スキルの `model` は、先頭に `/名前` と打って呼んだそのターンだけ効く（Claude が自動で使うと今のモデルのまま。auto モードなどでも変わらないことがある）。`effort` もそのターンだけ

## トークン消費の最適化（Claude Code・Codex 共通）

開発品質を最優先とし、品質を維持できる範囲でトークン消費を抑える。

- 調査は関連ファイルを優先し、不要な全文読み込みを避ける。調査済みの内容は必要がある場合だけ再確認する。長大なログは必要な箇所に絞って確認する。
- コードの変更は必要な範囲に限定し、既存コードの不要な書き直しを避ける。
- 進捗報告は簡潔にし、完了報告は原則 10 行以内とする。成功したテストの詳細な列挙は不要。
- 不要な設計書や管理ファイルを増やさない。同じ情報を複数の文書に重複して記載せず、必要に応じて記載元を参照する。
- 単純な作業では過剰な設計検討を避ける。複雑な設計、原因不明の不具合、重要な仕様変更には十分な調査と検討を行う。

トークン節約を理由に、以下の作業を省略しない。

- 必要なコード調査と既存仕様との整合性確認
- 自動テスト、型チェック、必要な動作検証
- 不具合の根本原因の調査
- データ保護と安全性の確認
