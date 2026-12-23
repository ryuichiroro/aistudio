# aistudio

ゲームやツールなど複数の Web プロジェクトを 1 リポジトリで管理するワークスペース。実行時依存ゼロ。開発時はビルドなし。公開時だけ esbuild でまとめる。

- 公開ページ: https://ryuichiroro.github.io/aistudio/
- ダンジョンパレード: https://ryuichiroro.github.io/aistudio/apps/games/roguelike/ … 仲間モンスターと連携して挑む、ターン制ローグライク

## 開発
- `npm run dev` … ローカル配信
- `npm run site` … 公開用の `_site` を作って配信
- `npm test` / `npm run check` … テスト / 型検査
- `npm run sync` … import map を生成

構成とルールは [CLAUDE.md](CLAUDE.md)、仕組みは [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)、進行は [docs/ROADMAP.md](docs/ROADMAP.md)。
