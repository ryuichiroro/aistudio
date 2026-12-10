# ROADMAP

## 進め方
- 実行順: P0 → P1 → P2 → P3 → P4 → P5。`/phase` 1 回で 1 フェーズ
- 完了したら本文の節を消し、「完了」に 1 行で畳む: `- [x] P0 土台 — YYYY-MM-DD`
- ゲームの仕様は `apps/games/roguelike/GAME-DESIGN.md`（GD）

## 完了
（まだなし）

## P0 土台
- [ ] ルート package.json: private, type: module, workspaces `["packages/*", "apps/*/*"]`, engines `node >=22`, devDependencies `typescript`, scripts `dev` / `test` / `check` / `sync`
- [ ] tsconfig.json、.gitattributes、.gitignore（node_modules, dist）、.editorconfig（UTF-8, LF, 2 スペース）
- [ ] scripts/dev-server.js、scripts/sync.js、scripts/test.js、scripts/check.js
- [ ] apps/games/roguelike/: package.json、index.html（import map の区切りコメント付き）、src/main.js

完了条件:
- `npm install` が成功し、依存は typescript のみ
- `npm run dev` で roguelike の空ページが開き、コンソールにエラーなし
- `npm run sync` が import map を書き込み、2 回目は変更なし
- `npm test` と `npm run check` がそれぞれ 1 行で成功を出す。わざと失敗させると失敗箇所だけ出て終了コード 1（確認後に戻す）

## P1 歩けるダンジョン
- [ ] @kit/rng: シード付き乱数（int, float, pick, shuffle, chance）。状態を数値で取得・復元できる
- [ ] @kit/grid: 座標、8 方向、距離（チェビシェフ）、範囲内判定
- [ ] @kit/input: キーボード（矢印・テンキー・WASD+QEZC）→ 抽象入力。購読/解除
- [ ] roguelike: ダンジョン生成（GD 4 章）、@ の 8 方向移動、壁と角抜けの判定、描画

完了条件:
- テスト: 同じシードで同じ乱数列・同じダンジョン、複数シードで全部屋が連結、移動と壁衝突
- ブラウザで @ がダンジョンを歩ける
- 各パッケージに README（冒頭に API 要約）とテスト。`npm run sync` で import map に 3 パッケージが入る

## P2 視界とモンスター
- [ ] @kit/fov: シャドウキャスティング
- [ ] @kit/pathfinding: A*（8 方向、通行判定を関数で渡す）
- [ ] roguelike: 視界と既知マップ、モンスター 4 種族、個体値とランク、色違い、行動（追跡・徘徊）、戦闘、日本語ログ、ゲームオーバー → 最初から（GD 5〜7 章）

完了条件:
- テスト: 視界（壁の裏が見えない）、経路探索（障害物回避・到達不能）、能力値の式、ランクの境界値、色違いの個体値下限 8、ダメージの範囲
- テスト: 同じシード + 同じ入力列で同じ結果、state が JSON 往復で同値
- ブラウザでモンスターと戦え、倒れるとゲームオーバー画面から最初に戻れる

## P3 1 回の冒険
- [ ] アイテム 4 種と持ち物（GD 9 章）、満腹度（GD 8 章）
- [ ] 階段で次の階へ、5 階にボス、クリア画面
- [ ] 経験値とレベルアップ（GD 5 章）

完了条件:
- 1F からボス撃破のクリア画面まで通しで遊べる
- テスト: 各アイテムの効果、満腹度の減少と 0 での HP 減少、レベルアップ、ボス撃破でクリア

## P4 仲間
- [ ] 倒したときの仲間判定（GD 10 章）、最大 3 体、満員時はあきらめる
- [ ] 追従と自動戦闘、仲間の経験値とレベルアップ、HP 0 で離脱、冒険終了で別れる
- [ ] 仲間一覧画面（種族・Lv・ランク・色違いの印）

完了条件:
- 倒した敵が仲間になり、ついてきて戦い、レベルアップする
- テスト: 仲間になる確率の式、上限 3 体、個体値の引き継ぎ、追従（プレイヤーから離れすぎない）、離脱
- 仲間一覧でランクと色違いが分かる

## P5 スマホ対応と公開
- [ ] @kit/input にタッチ（スワイプと仮想 8 方向パッド）を追加
- [ ] 画面サイズ対応（スマホ縦 360px〜PC）
- [ ] @kit/storage（例外を出さない localStorage、バージョン付き）を作り、ハイスコアを保存
- [ ] GitHub Pages で公開（ARCHITECTURE「公開」）、README に URL

完了条件:
- スマホ幅の縦画面でタッチだけで最後まで遊べる
- テスト: storage が localStorage なし・壊れた値・古いバージョンでも既定値を返す
- ハイスコアが再読み込み後も残る
- 公開 URL で遊べる
