# roguelike

「ダンジョンパレード」（名前の正本は src/data/strings.ja.js の GAME_NAME）。階層式ローグライク。倒したモンスターが個体値つきで仲間になる。
**仕様は `GAME-DESIGN.md`**（頭の「今の仕様の索引」から、必要な章だけ読む）。フェーズは `docs/ROADMAP.md`。

## 並行開発の分担

- Claude Code はモンスター追加、スキルのリワーク、クラス・装備・パッシブ、戦闘ロジック・AI・バランス調整を担当する。
- Codex は戦闘エフェクト、キャラクターモーション、グラフィック、エフェクトテスト画面、描画パフォーマンス改善を担当する。
- Codex は codex --profile fx-design / fx-build / fx-light で起動する
- Codex は Claude Code の担当領域を無断で変更しない。担当をまたぐ変更が必要な場合は、変更箇所と理由を示して事前に許可を得る。既存の未コミット変更は保持する。
- 描画は既存の戦闘イベントや共通の演出設定を使い、モンスターやスキルの個別 ID による分岐を極力避ける。新規コンテンツにも使える既定の演出を用意する。

## 構成
- `src/main.js` … 起動。シード決定、入力の接続、描画ループ
- `src/start.js` … 冒険の始め方（?seed と開発用の ?debug の読み取り）
- `src/core/` … 純粋なゲームロジック。中心は `reduce(state, action) → state`
- `src/data/` … 種族・アイテム・確率・色・数値・日本語の文言
- `src/data/waves.js`・`src/data/waves/` … モンスターの弾の一覧と、1 弾 1 ファイルの定義。足し方は docs/ARCHITECTURE.md「モンスターの足し方」
- `src/data/themes/` … 景色（床・壁・飾りの絵とパレット、舞う粒、出てくる階）。1 景色 1 ファイル、一覧は `index.js`
- `src/data/sprites/` … ドット絵（16×16、大ボスとぬし専用モンスターは 32×32 の文字列＋パレット、@kit/pixel で描く）。**絵のデータは大きいので、絵を編集するとき以外は読まない。** 中身の一覧は `index.js` だけ見ればよい
- `src/input/` … 入力の振り分け（入口は router.js。クリック・自動移動・重ねた画面の操作）。main.js から使う
- `src/data/save-keys.js`・`src/input/saves.js` … 保存キーの名前（正本）と、保存先をまとめて開く処理。保存の形を変えるときは docs/ARCHITECTURE.md「保存の互換」
- `src/core/body.js` … 体の大きさ（大物は 2×2）。駒どうしの距離・隣接・重なりは chebyshev や x・y の比較ではなく、ここの distance・canReach・covers を使う
- `src/core/corridors.js`・`waypoints.js`・`doors.js` … 通路のつなぎ方、道しるべ（チェックポイント）、大物が入口をあける処理（GD 53 章）
- `src/core/objective.js`・`entrances.js`・`ways.js`（まだ先がある所。GD 217 章）・`data/first-steps.js`・`ui/notes.js`・`ui/ground.js`・`ui/map-marks.js` … 初めての人のための表示（目的・動けない理由・床と壁・入口の印・地図の印。GD 214 章。印の絵と凡例は `data/map-view.js`。GD 238 章）
- `src/core/ally-support.js` … 味方越しの援護の相手（一直線と、部屋の外の曲がった列。GD 224 章）
- `src/core/sleep-watch.js` … 敵が眠っている間の仲間の補助と立ち位置（GD 250 章）
- `src/core/ally-danger.js`・`data/ally-danger.js` … 仲間が危ない知らせと、倒れた原因（GD 216 章）。`hurtParty` には原因（blame・blameSkill）を渡す
- `src/ui/log-view.js`・`data/log-view.js`・`core/unit-name.js` … ログの見せ方と、ログに出す名前（GD 228 章）。`pushLog` の文には monsterName でなく unitName を使う
- `src/ui/ally-phone.js` … スマホの仲間欄（GD 226 章）。PC と、マウスで使う狭い画面は `ui/allies.js`。どちらを出すかは `ui/ally-panel.js` が決める
- `src/input/order-pick.js`・`ui/ally-order.js`・`ui/departure-party.js` … 仲間の順番を、並べたい順に押して決める（GD 248 章）。冒険中と出発前で共通
- `src/ui/layout.js`・`data/view.js` の PHONE … 画面の並べ方と、スマホだけの大きさ（GD 246 章）。スマホだけ変える値は、applyLayout が付ける CSS の変数で渡す
- `src/ui/board-input.js` … 盤面のスワイプ・クリックと、2 本指か右ドラッグで見渡す操作（GD 251 章）。見渡してよいかは `input/clicks.js` の look、ずらす範囲は `ui/camera.js` の lookOffset
- `src/core/class-lock.js` … 仲間のクラスのロックと解放（GD 220 章）。加入・復活のクラス選びは queueClass でなく askClass を使う
- `src/core/class-advice.js`・`data/class-advice.js` … おすすめのクラスと理由（GD 232 章）。特性を足したら TALENT_POINTS に 1 件書く
- `src/data/heroes.js`・`core/hero-kit.js`・`core/step-in.js`・`ui/hero-pick.js`・`ui/hero-kit.js`・`ui/fx-slash.js` … 主人公ごとの特性・専用技・弱点と、選ぶ画面（GD 249 章）。1 人足すときは HERO_KITS に 1 件書き、core で id を見比べない
- `src/core/hero-swap.js`・`ui/fx-wind.js` … 主人公と仲間の入れ替わり（風の交代・追い風）と、その風（GD 249.3）。主人公が仲間のマスへ入る処理は、必ず swapPlaces を使う
- `src/core/quarry.js`・`core/hero-mate.js` … けしかけた敵（仲間の狙いの優先。quarryOf・quarryFirst）と、最初から連れている仲間（GD 249.4）
- `src/data/hero-arts.js`・`core/hero-arts.js`・`core/beat.js`・`core/art-choice.js`・`input/art-pick.js` … 専用技のあとに出せる大技（GD 249.5）。最大 HP を一時的に変える印は beat.js だけが付け外しする。技のボタンから行動を作るときは skillAction を使う
- `src/data/choice-sound.js`・`ui/selection-sound.js`・`ui/choice-sound-list.js` … 決定音の 3 段階と、操作との対応・試聴（GD 273 章）。行動か窓の操作を足したら ACTION_SOUNDS か UI_SOUNDS に 1 件書く
- `src/data/join-sound.js`・`ui/join-sound.js`・`ui/join-sound-list.js` … 仲間になった音の 6 種類と、相手の見分け方・試聴（GD 274 章）
- `src/data/art-fx.js`・`data/art-sound.js`・`ui/art-timing.js`・`ui/art-show.js`・`ui/art-draw.js` … 大技の演出と音（GD 249.7）。大技を足したら ART_LOOKS と ART_SFX に 1 件ずつ書く。試すときは `?debug=art-<大技の id>`（`src/debug-art.js`）
- `src/core/first-skill.js`・`data/first-skill.js` … 冒険の始めに選ぶ最初の技（GD 223 章）。選択は levelChoice（Lv1）で待つ。技を使う前の印（当たる敵・当たらない敵）は `core/skill-choice.js` の skillReach
- `src/core/hero-title.js`・`data/hero-title.js`・`ui/title-badge.js` … 名乗る称号の判定と札（GD 221 章）。称号を出すときは必ずこの札を使う
- `src/core/checkpoint.js`・`src/input/ending.js` … 倒れたときに最後に触れた道しるべからやり直す（GD 96 章）
- `src/core/final-party.js`・`core/defeats.js`・`data/ending.js`・`ui/end-screen.js`・`ui/final-cards.js`・`ending.css` … 最終パーティー、ゲームオーバーの記録、終了画面（GD 261 章）。カードは終了画面と冒険の記録で同じ部品
- `src/data/burn.js`・`core/poison.js` … 炎上の数値と、毒と炎上のダメージ（GD 262 章）。段階は `core/skills.js` の burnStage で読む。技の説明を画面に出すときは `data/skill-desc.js` の skillDesc（主人公は heroDesc）を通す
- `src/core/hero-push.js` … 主人公の押す技と壁当て（GD 263 章）。押せるか（braced）と止まるマスは、実際の処理と使う前の表示（pushViews）で同じ関数を使う
- `src/core/skill-chain.js` … 技つなぎの連続の回数とバフ（GD 265 章）。数値は `data/passives.js` の CHAIN。回復量を足す処理では `core/passive-effects.js` の healPower に回復する者を渡す（体力 3 個の効果が掛かる）
- `src/core/kindle.js` … 炎上の燃え移り（爆炎と燃え広がり。GD 262 章）
- `src/data/burn-aura.js`・`ui/burn-aura.js` … 炎上の足元の炎（GD 262 章）。試すときは fx-lab の「炎上比較」。炎上の effect の出来事には stage と unit を必ず付ける
- `src/core/buffs.js` … 能力アップ・ダウンの重ねがけ（GD 63 章）。`unit.buff`・`state.boost` は直接書かず addBuff・addBoost を使う
- `src/core/lords.js`・`data/lords.js` … ぬし専用モンスター（通常のぬし nushi.js とは別。住みか・警告・予告攻撃。GD 91 章）
- `src/data/elites.js`・`core/elite.js`・`core/elite-fury.js` … 特殊個体のぬし（巣窟の中ボス。印は nushi でなく elite）と、本気の予告（GD 277 章）。中ボスを足したら ELITES に 1 件書く。ぬしの数に入れるかは countsAsNushi で見る
- `src/ui/fx-hint.js`・`core/vision.js` の bossInView … ボスの案内（面・ヒント）は、主人公から見える間だけ出す（GD 255 章）。event の hint には by（元の敵の id）を必ず付ける
- `src/core/collection.js`・`data/collection.js`・`input/collection.js`・`ui/dex-collect.js`・`dex.css` … 図鑑のマップと BGM（GD 269 章）。景色を足したら MAP_DESC、曲を足したら `data/music/names.js` に 1 件書く。聞き直しは `ui/sound.js` の listen
- `src/core/map-warp.js`・`data/map-warp.js`・`input/map-warp.js`・`ui/map-warp.js` … 大きい地図の印を押して、一度着いた場所のそばへ飛ぶ（GD 257 章）。地図に印の出る動かない場所を足したら、mapSpots と noteArrival に足す
- `src/ui/map-lens.js`・`ui/map-gesture.js` … 大きい地図の拡大と、画面と地図の位置の計算（GD 61 章）。描画と押した判定は必ず map-lens.js を使う
- `src/ui/window-wait.js`・`input/wait-block.js` … 戦いの演出が終わるまで、自動で開く窓を待たせる（GD 256 章）。自動で開く窓を足したら windowDue で分かるようにし、`screen.holding()` の間は出さない
- `src/core/crit-streak.js` … 主人公の会心が続いた数（実績用。GD 245 章）
- `src/core/nushi-notice.js`・`data/nushi-notice.js`・`input/nushi-notice.js`・`ui/nushi-notice.js` … ぬしの登場の知らせ（GD 225 章。対面は窓、気配は操作を止めない札）。出たばかりの窓を連打で閉じない待ちは `input/open-guard.js`
- `src/core/hunger.js`・`core/hunger-mind.js`・`data/hunger-mind.js`・`input/hunger.js`・`ui/hunger-guide.js`・`ui/hunger-mind.js` … 満腹度の案内の窓と、空腹の演出（GD 236 章）。演出は state を変えず、`view.mind` に置く。窓や演出を待たせる条件は `input/free-screen.js`
- `src/input/level-pick.js`・`ui/level-choice.js` … レベルアップの窓（能力の変化・選択・能力ポイントを 1 枚で。GD 35.1・227 章）。選ぶものがないときの札は `ui/ally-growth.js`、消える時計と盤面に届かせない処理は `ui/growth-clock.js`（GD 240 章）
- `src/ui/pick-card.js`・`data/pick-text.js` … 身につけるものを選ぶ 2 行の選択肢（GD 241 章）。主人公が覚える技かパッシブを足したら、pick-text.js に短い文も 1 つ書く
- `src/input/offer-pick.js`・`ui/offer.js` … 仲間の申し出の入力と窓（GD 231 章）。Esc では閉じない。選択肢と並びは offerChoices
- `src/core/no-join.js`・`data/no-join.js` … 設定「仲間にしない」（GD 258 章）。行動の noJoin を見て、そのターンに出た申し出を窓と同じ処理で断る。申し出の種類を足したら declineAll にも足す
- `src/ui/passive-table.js`・`data/passives.js` の short と total … ステータスのパッシブの表（GD 235 章）。パッシブを足したら short と total も書く（効果が 2 つなら、2 つめの量は side。GD 264 章）。長い文の折り返しは `ui/phrase.js`
- `src/ui/achievement-view.js`・`ui/achievements.js`・`achievements.css` … 実績画面の中身（窓の枠を知らない部品。GD 239 章）。実績を足したら短い条件 brief、ON / OFF できる効果なら passive も、続きものなら `data/achievement-chains.js` の組にも書く（GD 259 章）。回数を重ねる段は `data/achievement-steps.js`、数え方は `core/achievement-counts.js`（GD 260 章）
- `src/ui/monster-card.js` … 仲間のカード（GD 200・237 章）。並べるときは aligned を付けて cardGrid に入れると、段とボタンがそろう（見出しのあるカードと並べるときは、全部に headed）
- `src/ui/title-screen.js`・`title-menu.js`・`title-asks.js`・`title-stage.js` … タイトルのメニュー、「仲間と記録」と続きが消える確認の窓、歩く隊列（GD 247 章）。開いている窓は `view.titleMenu`。「仲間と記録」は冒険中も「記録」ボタンで開き、見るだけ（GD 252 章）
- `src/ui/window.js`・`tabs.js`・`windows.css` … 窓の共通の枠とタブ（GD 243 章）。**窓を足すときは createWindow を使い**、test/window.test.js の一覧にも足す。盤面の上の小さな窓の位置は `ui/menu-place.js` の createSpot、ボタンの印の絵は `data/ui-icons.js`
- `src/core/traits.js` … 敵の行動の特徴（眠り・撃つ・逃げる。GD 28 章）。種族の `trait` で決まる
- `src/ui/` … 描画のみ。演出は core の `state.events`（そのターンの事実）から `ui/fx.js` が作る
- `test/` … core と data（と ui の DOM を使わない計算 `ui/cell-names.js`・`ui/camera.js`・`ui/sheet-text.js`・`ui/phrase.js`・`ui/fx.js`・`ui/fx-timing.js`・`ui/hero.js`・`ui/facing.js`・`ui/scenery.js`・`ui/play-text.js`・`ui/key-text.js`・`ui/layout.js`・`ui/ground.js` の groundAt・`ui/map-marks.js` の markRows・`ui/title-list.js` の titleRows・`ui/title-menu.js`・`ui/title-paths.js`・`ui/card-model.js`・`ui/ally-phone.js`・`ui/log-view.js`・`ui/rank-aura.js`・`ui/ss-aura.js` の ssEmbers・`ui/burn-aura.js`・`ui/status-bar.js` の hpBar・`ui/effects.js` の一覧と文・`ui/gear-list.js` の gearRows・`ui/nushi-look.js`・`ui/changelog.js` の changelogDays・`ui/achievements.js` の achievementRows・`ui/achievement-queue.js`・`ui/records.js` の scoreRows と runHeading・`ui/dungeon-pick.js` の nextChoice・`ui/foe-hp.js` の foeBar と bossBar）のテスト
- `scripts/perf.js` … 視界・経路探索・描画ループの処理時間の目安（`node apps/games/roguelike/scripts/perf.js [シードの数]`）
- `scripts/simulate.js` … 自動プレイのシミュレーション（`node apps/games/roguelike/scripts/simulate.js [N] [最初のシード] [boss [Lv]]`。core だけを使う調整の目安。boss を付けるとボス戦だけを各ボス N 回）
- `scripts/balance.js` … バランスの計測（`npm run balance`）。慎重に進む自動プレイを回し、`docs/BALANCE.md` の自動の部分を作り直す。試しと前後の比較は `trial`・`compare`（使い方はスキル `/balance`）。スレッドと JSON は `balance-run.js`、差の判定は `balance-compare.js`。遊び方は `bot.js`・`bot-items.js`、目標値は `balance-targets.js`、仲間のクラスのロックなどの条件は `balance-conditions.js`、1 階の敵の 1 ターンの最大ダメージは `balance-threat.js`、主人公の特性・技・大技を使えた数は `balance-hero.js`、技つなぎを続けた数は `balance-chain.js`、優秀な仲間を連れて行く条件（`mates=best`）は `balance-mates.js`、記録のまとめ（`sum`）は `balance-sum.js`
- `sprites.html` … 全部の絵と色違いを並べる開発用ページ（ゲーム本体・アプリ一覧からはリンクしない）
- `monster-gallery/` … 公開用のモンスター素材一覧。系統ごとに通常色の代表コマを掲載する

## 設計ルール
- **core は純粋。** DOM・`Math.random`・`localStorage`・`Date` 禁止。乱数は `@kit/rng`、その状態は state に数値で持つ
- 同じ state と action からは常に同じ結果。reduce は入力 state を変更しない
- **数値・色・文言はすべて src/data。** core / ui に直書きしない。色は @kit/styles のトークンだけを使う（ドット絵のパレットは除く）
- **ui は描画のみ。** 入力はアクション（例: `{ type: "move", dir }`）に変換して dispatch に渡す
- **状態は JSON 化できるプレーンなオブジェクト。** クラス・関数・Map/Set を入れない（あとで保存を足すため）
- 依存の向き: ui → core → data
- **キーの案内を含む文言は `{…}` で囲み、`ui/key-text.js` の setKeyText で出す**（GD 37.1・85。設定「キーの表示」が「常に表示」のときだけ出る）
- **ボタンは `ui/button.js` の createButton で作る**（GD 212。見た目は `buttons.css`、色は `data/design.js` の BUTTON、線の色を変えるのは setLine（GD 234）。例外は `test/button.test.js` の一覧に理由を書く）
- **遊びに関わる変更をしたら、`src/data/changelog.js` のいちばん上に日時（日本時間）と 1 行を足す**（タイトル画面の調整ログ。GD 89 章）
- **モンスターの絵を変更・追加したら、同じ変更で `npm run gallery` を実行し、`monster-gallery/` も更新する（忘れると test/gallery.test.js が失敗する）。** 掲載内容が変わる場合は、`index.html` の名前・ID・件数と画像サイズもシートに揃える。セルの背景色は暗色の輪郭が見える青灰色を使い、系統名と件数はページの見出しに置く。
- 名前・文言はオリジナル。既存作品の名称や決まり文句を使わない
- 「あとで足す」機能（GD 12 章）は作らない。ただし種族・階層・アイテムは data の追加だけで増やせる形にする
