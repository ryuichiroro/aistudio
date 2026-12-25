# 素材の出どころ

同梱している素材と、元になったものの記録。状態は、作り手か利用条件を示す記録、または制作者の確認があるものだけ「確認済み」とし、記録がなければ「不明」と書く。推測では埋めない。
他者の素材を足したら、ここと `LICENSE`、`apps/games/roguelike/src/data/credits.js` に書く。

**制作者りゅうの確認（2026-12-22）**: 元になる画像は渡していない。開発に使った AI（Codex か Claude Code）が描いた。下の表では「制作者の確認」と書く。

| 素材 | 作り方 | 根拠 | 状態 |
|---|---|---|---|
| 主人公 3 人の描き直しの原本（`art-archive/hero-remake/`） | 2026-12-23 に、制作者りゅうの依頼で Claude（claude.ai のプロジェクトのスレッド）が描いた。りゅうが案を選び、色記号の文字にして HERO3A の依頼文に入れた。外部の画像は使っていない | 制作者の確認と HERO3A のコミット | 確認済み |
| 銀髪の剣士の 32×32（`src/data/sprites/hero-swordsman.js`） | 正面は上の原本と同じ絵。横・斜め・後ろ・歩き・攻撃は、原本の色と高さに合わせて Claude Code が描いた | HERO3A のコミット | 確認済み |
| 若葉の旅人の 32×32（`src/data/sprites/hero-traveler.js`） | 正面は上の原本と同じ絵。横・斜め・後ろ・歩き・攻撃は、原本の色と高さに合わせて Claude Code が描いた | HERO3B のコミット | 確認済み |
| 緋色の魔物使いの 32×32（`src/data/sprites/hero-tamer.js`） | 正面は上の原本と同じ絵。横・斜め・後ろ・歩き・攻撃は、原本の色と高さに合わせて Claude Code が描いた | HERO3C のコミット | 確認済み |
| 主人公 2 人の以前の 32×32 の元絵（剣士は `art-archive/hero-32x32/swordsman.js` の SILVER、旅人は `art-archive/hero-32x32/traveler.js` の AMBER） | 2026-12-18 の G11 で、比較画面（sprites.html#design）と一緒に追加。開発に使った AI が描いた。Codex と Claude Code のどちらが描いたかは分からない | 制作者の確認。`7ed9f2e`（追加） | 確認済み |
| 主人公 2 人の以前の横顔・背面・歩きなど（`art-archive/hero-32x32/hero-frames.js`、旅人は `art-archive/hero-32x32/traveler.js`） | 上の元絵の色と形に、横顔と背面の専用の絵を重ねて作る。開発に使った AI が描いた。どちらが描いたかは分からない | 制作者の確認。`cdafe5c`（追加）・`99b168f`・`657c64b`・`b760987` | 確認済み |
| 王家の宝石庫とヤシの浜辺の絵（`src/data/themes/gem-vault.js`・`palm-shore.js`）と BGM 4 曲（`src/data/music/normal3.js`） | 2 景色の絵と BGM 4 曲。2026-12-23 に制作者りゅうの依頼で Claude（claude.ai のプロジェクトのスレッド）が作った。外部の素材と既存の曲は使っていない | 制作者の確認と STAGE1 のコミット | 確認済み |
| 星見の神殿と歯車の機関城の絵（`src/data/themes/star-shrine.js`・`gear-keep.js`）と BGM 2 曲（`src/data/music/normal4.js`） | 2 景色の絵と BGM 2 曲。2026-12-25 に制作者りゅうの依頼で Claude（claude.ai のプロジェクトのスレッド）が作った。外部の素材と既存の曲は使っていない | 制作者の確認と STAGE2 のコミット | 確認済み |
| そのほかのドット絵（モンスター・景色・道具など）と合成音 | 元になる画像は渡していない。絵は開発に使った AI が描いた。音は音声ファイルを使わず、コードで合成する。全コミット文を「提供」「画像をもとに」「参考画像」で検索し（2026-12-22）、当たったのはヴィンナギ試遊版の `38e0ddc` だけ | 制作者の確認とコミット文の検索 | 確認済み |
| フォント M PLUS Rounded 1c・DotGothic16（ロゴ） | 公開フォントから、ロゴに使う文字だけを抜き出した。SIL OFL 1.1 | `bb401dd`（表記を追加） | 確認済み |
| フォント M PLUS Rounded 1c の Medium と Bold（画面の文字。`fonts/game-text-*.woff2`） | Google Fonts の公式 GitHub（google/fonts `bc0a790` の `ofl/mplusrounded1c`、Version 1.060）から、使う文字だけを抜き出した。SIL OFL 1.1 | DESIGN2B のコミット。手順は下 | 確認済み |
| 乱数 mulberry32（`packages/rng`） | Tommy Ettinger 作の公開コードと同じ計算。CC0 1.0。出典はコードのコメント | `2c0f773`（追加） | 確認済み |
| 視界計算（`packages/fov`） | 前の実装（`3aa63c8`）は参照元の記録がなかったため、2026-12-22 の REL2 で Claude Code が書き直した。前の結果と同じことを `packages/fov/test/golden.json` で確かめる | REL2 のコミット | 確認済み |

試遊版は REL4 で削除。絵は 38e0ddc の履歴にだけ残る。

## 画面の文字の書体を作り直すには
新しい文言の漢字が書体になければ `test/fonts.test.js` が失敗する（遊ぶ人には、端末の書体で出る）。道具はリポジトリの依存に足さず、外の空のフォルダに入れる。

1. 空のフォルダで `npm init -y` と `npm i subset-font@2`。同じフォルダに、google/fonts の `ofl/mplusrounded1c` から `MPLUSRounded1c-Medium.ttf` と `MPLUSRounded1c-Bold.ttf` を置く
2. リポジトリで `node apps/games/roguelike/scripts/font-chars.js <フォルダ>/chars.txt`（かな・英数字・記号・JIS 第 1 水準の漢字と、src に書いてある文字）
3. フォルダに次の `make.mjs` を置いて `node make.mjs` を実行し、できた 2 つを `apps/games/roguelike/fonts/` に上書きする。合計は 1.3MB まで

```js
import subsetFont from "subset-font";
import { readFileSync, writeFileSync } from "node:fs";
for (const weight of ["Medium", "Bold"]) {
  const font = await subsetFont(readFileSync(`MPLUSRounded1c-${weight}.ttf`), readFileSync("chars.txt", "utf8"), { targetFormat: "woff2", noHinting: true });
  writeFileSync(`game-text-${weight.toLowerCase()}.woff2`, font);
}
```

OFL の条件: 著作権表示とライセンス全文を同梱する（`fonts/OFL-MPlusRounded1c.txt`）、フォントだけを売らない、変えたものも OFL のままにする。この書体に予約された名前（Reserved Font Name）はない。元の書体にない ⚙ ⚠ ✋ ✦ 🏅 👤 📖 は、端末の書体で出る。

## 不明のものを確認済みにするには
作った人か入手元と、販売物に使ってよいことが分かる記録（制作時のやりとり、配布ページ、許諾の文面）を確かめ、表に書く。確かめられなければ描き直す。
