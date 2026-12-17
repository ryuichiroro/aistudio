# aistudio ワークスペース

ゲームやツールなど複数の Web プロジェクトを 1 リポジトリで管理する。最小構成で始め、必要になったら育てる。返答は日本語。
実行時依存ゼロ・ビルドなし。ES Modules + JSDoc、型検査は tsc(checkJs)、テストは node --test。開発用依存は typescript のみ。
開発環境は Windows 11 + PowerShell。スクリプトは Node で書き、シェルコマンドに頼らない。改行は LF。

## 構成
- `apps/games/roguelike/` … 最初のプロジェクト（固有のルールはその CLAUDE.md）
- `packages/<名前>/` … 共有パッケージ `@kit/<名前>`。入口は `src/index.js`、README 冒頭に API 要約
- `scripts/` … dev-server.js, sync.js, test.js, check.js（共通処理は lib/workspace.js）
- `docs/ARCHITECTURE.md` … 共有の仕組み・育て方・決定ログ ／ `docs/ROADMAP.md` … フェーズ ／ `docs/BALANCE.md` … ローグライクのバランスの計測と提案

## ルール
1. **作る前に packages を探す。** 各 README 冒頭の API 要約を見てから書く
2. **共有の基準:** 特定プロジェクトの中身を知らないコードは packages へ。迷うものはアプリ内に置き、2 つ目の利用者が出たら移す。コピーでの使い回しは禁止
3. **依存の向き:** apps → packages の一方向のみ。アプリ間の import、packages → apps は禁止
4. **空の入れ物を先に作らない。** フォルダ・パッケージ・スクリプトは必要になったフェーズで作る
5. import map は手書き禁止。`npm run sync` で package.json の依存から生成する
6. packages を変えたら全体の `npm test` と `npm run check`
7. 1 ファイル 300 行以内。公開関数には JSDoc（シグネチャだけで使い方が分かるように）

## コマンド
- `npm run dev` … ローカル配信
- `npm test [-- <名前>]` … テスト。成功時 1 行、失敗時は失敗箇所のみ
- `npm run check` … tsc(checkJs)。出力方針は test と同じ
- `npm run sync` … import map を生成
- `npm run ai` … Windows Terminal を 2 画面で開く（左 Claude Code＋dev サーバ・右 Codex）。デスクトップの aistudio.cmd はこれを呼ぶだけ
- `npm run balance` … ローグライクの自動プレイで `docs/BALANCE.md` の計測の部分を作り直す

## 規約
- コミットは Conventional Commits。スコープはパッケージ名かアプリ名（例: `feat(rng): ...`, `fix(roguelike): ...`）
- テストは各パッケージ/アプリの `test/*.test.js`
- 手順はスキル `/phase`。読まない: node_modules, dist, package-lock.json, バイナリ素材
