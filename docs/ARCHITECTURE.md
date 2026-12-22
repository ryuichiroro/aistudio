# ARCHITECTURE

## 構成
```
/
├─ package.json          workspaces: ["packages/*", "apps/*/*"], engines.node >=22, devDependencies: typescript のみ
├─ tsconfig.json         allowJs, checkJs, noEmit, strict, module/moduleResolution: nodenext, lib: dom + es2023。対象は packages/*/src と apps/*/*/src
├─ .gitattributes        * text=auto eol=lf（画像・音声は binary）
├─ .editorconfig / .gitignore
├─ favicon.svg           全アプリ共通のアイコン（1 つだけ置き、各 index.html から相対パスで参照）
├─ apps/games/roguelike/ 最初のプロジェクト
├─ packages/<名前>/      @kit/<名前>（必要になったフェーズで作る）
├─ scripts/              dev-server.js, sync.js, test.js, check.js, lib/workspace.js（アプリ/パッケージ列挙の共通処理）
└─ docs/                 役割は下の「文書の役割」
```

### アプリの形
- `package.json`: name, private, type: module, displayName, description, `dependencies: {"@kit/x": "*"}`
- `index.html`: `<!-- importmap:start -->`〜`<!-- importmap:end -->` の間を sync が生成。`<link rel="icon" href="<ルートへの相対パス>/favicon.svg">` を書く
- `src/`, `test/`, `CLAUDE.md`（固有ルール）

### パッケージの形
- `package.json`: name `@kit/<名前>`, private, type: module, `exports: "./src/index.js"`, 依存は他の @kit のみ
- `README.md`: 冒頭数行に API 要約（関数名と引数・戻り値）
- `src/index.js`（唯一の入口）, `test/`

## 文書の役割
| 文書 | 書くこと |
|---|---|
| `apps/games/roguelike/GAME-DESIGN.md`（GD） | 今の仕様。頭の索引から引く。仕様を変えたら索引と、上書きした章の「古い仕様」の 1 行も直す |
| `docs/history/` | 経緯。フェーズごとの計測と変更の一覧。今の仕様の根拠にはしない |
| `docs/ROADMAP.md` | 予定と完了 |
| `src/data/changelog.js` | 遊ぶ人向けの変更の知らせ |
| `docs/ASSETS.md` | 素材の作り方・根拠・確認の状態 |
| この文書の決定ログ | 作り方の判断と理由 |

## 共有の仕組み
- **Node（テスト・型検査）:** npm workspaces が `node_modules/@kit/*` をリンクし、`import '@kit/rng'` で解決
- **ブラウザ:** 各アプリの index.html の import map で `@kit/*` → `packages/*/src/index.js` を解決
- **sync.js:** アプリの package.json の `@kit/*` 依存を推移的にたどり、index.html からの**相対パス**で import map を書き込む。相対パスなので dev-server でも GitHub Pages でも同じ HTML が動く
- **dev-server.js:** node:http でリポジトリルートを配信（MIME 対応）。`/` から roguelike へのリンク
- **test.js / check.js:** node:test の run() と tsc を包み、成功時 1 行・失敗時は失敗箇所だけを出す。test は名前で対象を絞れる
- **依存の向き:** apps → packages のみ。アプリ間、packages → apps は禁止（当面はレビューで守る）

## 公開（P5）
- GitHub Actions でリポジトリから node_modules・test・docs 等を除いたファイルを GitHub Pages にアップロード
- 階層はそのまま。ルート index.html から roguelike へリンク、アプリは `/apps/games/roguelike/`

## 保存の互換（SAVE1）
- **形を変えたら版（version）を上げ、migrate で前の版から直す。** 1 版ずつ直し、直したあとに今の形の検査（validate）を通す。前の版を読むテストを足す
- 途中セーブは `core/save.js` の `SAVE_STEPS` に「前の版 → 次の版」を足す。ほかの保存は `createStore` の `migrate` に渡す
- 版を上げずに、読み込み側で古い形を補う書き方は増やさない（今あるものはそのまま）
- キーの名前の正本は `apps/games/roguelike/src/data/save-keys.js`。名前を変えるときは `@kit/storage` の `moveKeys` で 1 回だけ写し、旧キーは消さない

## モンスターの足し方（DATA1）
1. `apps/games/roguelike/src/data/sprites/<名前>.js` に絵を書く
2. `src/data/waves/<名前>.js` に 1 弾分（種族・クラス・習得・攻撃の個性・ぬしの技と属性・説明）を書く。形は `src/data/waves.js` の `Wave`、見本は `waves/legend.js`
3. `src/data/waves.js` の `WAVES` に足す（import と 1 行）。まとめた表にはここから全部入る
4. `npm run gallery` で素材一覧を作り直し、`changelog.js` と GAME-DESIGN.md に書く
- 新しい解放条件は `achievements.js`、新しい特性は `talents.js` と core に足す。書き漏れ・重複・一覧への足し忘れは `test/waves.test.js` が見つける
- 前の形のファイル（newcomers*.js・boss-unlock.js・supporters.js）は、中身に手を入れるときに waves/ へ移す。表の並び順は変えない

## 育て方（今は作らない）
| きっかけ | 足すもの |
|---|---|
| 2 つ目のプロジェクトを作るとき | `templates/` と新規作成スクリプト（`npm run new`） |
| 〃 | 依存ルールの自動検査（未宣言 @kit・アプリ間・循環・プロジェクト外への相対 import） |
| 〃 | プロジェクト一覧ページ（package.json の displayName / description から生成） |
| 〃 | CI（test + check） |
| パッケージが 5 つを超えたとき | `npm run map`（全パッケージの公開関数を 1 行ずつ出す） |
| ROADMAP の決定が増えたとき | 古い決定を `docs/decisions-archive.md` へ |

## 決定ログ
- 2026-12-10 最小構成で始め、必要になったら足す — 空の入れ物の保守を避ける
- 2026-12-10 ビルドなし・実行時依存ゼロ、型は JSDoc + tsc — 保守を減らす
- 2026-12-10 Node は workspaces、ブラウザは import map — 同じ `@kit/*` 指定子で両方動く
- 2026-12-10 import map は sync が相対パスで生成 — 書き漏れ防止、dev と本番で HTML を変えない
- 2026-12-10 scripts に test.js / check.js — 成功 1 行・失敗箇所のみの出力でトークンを節約
- 2026-12-10 TypeScript 7（ネイティブ版）を採用 — 最新安定版で checkJs の動作を確認済み
- 2026-12-10 scripts と test/ は型検査の対象外 — @types/node を入れず開発用依存を typescript だけに保つため
- 2026-12-10 favicon はルートの favicon.svg 1 つを相対パスで参照 — 複製せず、dev-server でも Pages のサブパスでも 404 にならない
- 2026-12-10 @kit/rng は mulberry32、状態は 32bit 整数 1 つ — state に数値で入れて JSON 往復できる
- 2026-12-10 @kit/grid の方向は文字列名（"n"〜"nw"）— アクション・状態にそのまま入る
- 2026-12-10 @kit/input は割り当てを受け取り code → key の順で引く — キー割り当てはアプリの data、テンキーは NumLock に左右されない
- 2026-12-10 roguelike: 進めない移動は同じ state を返しターンを消費しない — 壁にぶつかっても損をしない
- 2026-12-10 @kit/fov は `isTransparent(p)` を受け取り見えるマスの `Point[]` を返す（再帰シャドウキャスティング・円形距離・有限の半径）— マスの中身を知らずに使い回せる
- 2026-12-10 @kit/pathfinding は `canPass(from, to)` を受け取る A*。同点は f → h → 追加順で決める — 角抜け禁止や駒の占有を呼び出し側で表せ、結果が決定的
- 2026-12-10 roguelike: 視界は「部屋なら壁を含む矩形、通路なら周囲 1 マス」の枠に @kit/fov を重ねる — GD の規則と「壁の裏は見えない」を両立
- 2026-12-10 roguelike: 能力値は state に持たず種族・個体値・Lv から毎回計算 — state を小さく保ち、式の調整が既存の個体にも効く
- 2026-12-10 roguelike: reduce は 1 ターン分の複製（draft）を書き換えて返す — 入力 state を変えずに手順どおり書ける
- 2026-12-10 roguelike: 最初からやり直す restart はゲームオーバー中だけ有効で、新しいシードは main.js が渡す — core を純粋に保つ
- 2026-12-11 @kit/pixel は文字列の絵＋パレット（null は透明）を受け取り、描画先は fillStyle/fillRect だけの ctx — 何の絵かを知らず、Node のテストではモックで色を確かめられる
- 2026-12-11 sync はアプリ直下の HTML のうち印のあるものすべてに import map を書く — 開発用ページも手書きにしない
- 2026-12-11 roguelike: 暗い（見たことがあるだけの）タイルと色違いはパレットの差し替えで表し、種族の文字・色の定義はやめて data/sprites に一本化 — 絵を 1 つに保ち、見た目の定義を二重にしない
- 2026-12-11 roguelike: 盤面は 1 マス 16px の整数倍で canvas に描き、倍率は画面幅に収まる最大（1〜4）。床と壁の模様は座標のハッシュで決める — ぼけず、state に見た目を入れない
- 2026-12-11 roguelike: 自然回復の端数は整数で持つ（毎ターン最大 HP を足し、fullTurns たまるごとに HP +1）— 小数の誤差なしに最大 HP によらず約 150 ターンで全回復
- 2026-12-11 roguelike: クリックの攻撃は向きに直して move と同じ処理に通す — ぶつかる攻撃と結果が必ず同じになり、隣でなければ state を変えない
- 2026-12-11 roguelike: 持ち物の開閉・モンスターのメニュー・調べた表示は state に入れず main.js / ui が持つ — ターンを使わない操作で state を変えない
- 2026-12-11 roguelike: 階段は tiles の TILE.stairs、ボスは種族データの boss: true と BOSS（Lv・個体値固定、色違いなし）で出す — 絵・通行・視界は既存の仕組みのまま
- 2026-12-11 roguelike: pushLog を core/log.js に分けた — actions（倒す）と progress（経験値）の循環 import を避ける
- 2026-12-11 roguelike: 難易度を data で調整（プレイヤー HP30/攻7/防5・成長 5/1.5/1.5、入場時の敵 4 体）— GD の目安では単純なボットが 1F で全滅、調整後は 73% がクリア・平均約 650 ターン
- 2026-12-11 roguelike: 敵と仲間の AI は「見えている候補から最も近い相手を選ぶ／隣なら攻撃・でなければ経路で近づく」を共有し、違いは候補の選び方と追従だけ — 同じ規則が両方に効く
- 2026-12-11 roguelike: 仲間の申し出は state.offer に入れ、返事（recruit）まではほかの行動を受け付けない。返事はターンを使わない — 保存しても返事待ちが失われず、加える／断るの選択を core で扱える
- 2026-12-11 roguelike: 仲間判定はだれが倒しても行い、経験値はプレイヤーと仲間全員が全額得る。返事待ちの間に倒した分は判定しない — 判定を 1 か所にまとめる
- 2026-12-11 roguelike: 盤面の占有の問い合わせを core/units.js に分けた — actions ↔ allies の循環 import を避ける
- 2026-12-11 roguelike: 経験値と自然回復はプレイヤーと仲間で同じ関数（applyExp・regenerate）を使う — 式を 1 つに保つ
- 2026-12-11 @kit/styles は色・フォント・角丸の JS 定数（CSS 変数は使わない）— canvas にもインライン style にもそのまま渡せる。アプリは役割 → トークンの対応を data に置く
- 2026-12-11 @kit/tooltip は 1 つの浮かせた要素を複数の target で使い回し、長押しで出したときは直後の click を target に届けない — 他のアプリでも使え、スマホで説明を見ようとしてアイテムを使ってしまわない
- 2026-12-11 roguelike: 盤面は枠いっぱいの canvas にピクセル単位でスクロールして描き、拡大率は短い辺に 11 マス入るデバイスピクセルの整数倍（1 マスは最大 64 CSS px）— 余白なく、どの DPR でもぼけない。横長は右、縦長は下に情報パネル
- 2026-12-11 roguelike: 仲間が通路で一列に並ぶ目標は「前の者のターンの初めの位置」を playTurn の中で決め、state には入れない — 保存する状態を増やさずに順番どおり並ぶ
- 2026-12-11 roguelike: ワープの判定はターンの終わりに 1 回。見えずに離れているターン数は仲間の hidden に持つ — 途中の動きに左右されず、保存しても数え直しにならない
- 2026-12-11 roguelike: 満員の入れ替えは recruit に replace（別れる仲間の id）を付けた 1 つの action。比較画面・確認の開閉は ui の view が持つ — core は結果だけを扱い、やめても state は変わらない
- 2026-12-11 roguelike: 装備欄（3 枠・空）と装備を持ち物に戻す returnEquipment を先に作り、お別れ・入れ替え・離脱から呼ぶ — P9 は中身を足すだけで戻し方がそろう
- 2026-12-11 roguelike: ステータス画面の中身は DOM を使わない ui/sheet-text.js で { title, lines } にし、自分・仲間・比較で共有 — 同じ部品で表示がそろい、Node でテストできる
- 2026-12-11 @kit/fx は「経過の割合 → 位置・透明度」の純粋関数とタイムライン（早送りの倍率つき）、reduceMotion だけ。描画先も時計も持たない — 他のゲームでも使え、Node で時間の計算をテストできる
- 2026-12-11 roguelike: core はそのターンの事実を state.events（攻撃・撃破・レベルアップ・回復・ボス部屋）に残し、演出は ui/fx.js が events から作る — ログの文から推測せず、core は演出を知らないまま
- 2026-12-11 roguelike: ボス部屋は state.bossRoom（部屋の矩形）で持ち、絵は ui が部屋と囲む壁のマスを差し替えて描く。タイルの種類は増やさない — 通行・視界・生成をそのまま使える
- 2026-12-11 roguelike: 階段の確認は state.stairsPrompt と stay。確認中にほかの行動をすると確認を閉じてその行動をする — 階段の上を歩いて通り抜けても止められない
- 2026-12-11 roguelike: 描画は requestAnimationFrame で回し、演出中とボス部屋のある階だけ毎フレーム、ほかは待機アニメのコマが変わったときだけ描く — 演出は滑らかに、普段は軽く
- 2026-12-11 roguelike: ボスを倒したときは ui が終了画面を endDelay だけ待たせる（state はすでにクリア）— 入力を止めずに最後の演出を見せる
- 2026-12-11 roguelike: 装備と奮い立ちを足した能力値は core/effective.js に集め、戦闘・回復・表示はそこを通す。素の能力値（stats.js）は式のまま — 補正の足し忘れを防ぎ、5 章の式を変えずに済む
- 2026-12-11 roguelike: 装備品もアイテムの表（effect: "equip"・slot・bonus・special）に入れ、出現は minFloor と重みで決める — data に 1 件足すだけで増やせ、拾う・持ち物・ツールチップの仕組みを共有
- 2026-12-11 roguelike: 奮い立ちはパーティ全体の state.boost（残りターンと倍率）、眠りは敵ごとの sleep — 一時的な効果を JSON の数値で持つ
- 2026-12-11 roguelike: アイテムのダメージは防御を無視する固定値で、倒せばプレイヤーが倒したことにする（経験値・仲間判定も同じ処理）— 説明どおりの数字になり、撃破の処理を 1 つに保つ
- 2026-12-11 roguelike: 階ごとの大きさ・部屋数・アイテム数は data/dungeon.js の FLOOR_LAYOUT 1 表にし、generateDungeon は行（layout）を受け取る — 階を足すのは表に 1 行足すだけ
- 2026-12-11 roguelike: 階層の倍率・中ボスの倍率は敵ごとの scale（数値）に持ち、monsterStats が掛ける。仲間になると scale 1 — 倍率の計算を 1 か所に保ち、保存しても同じ値
- 2026-12-11 roguelike: 中ボスは種族を増やさず、持ち場 home を持つ普通の敵。封印は「home を持つ敵が生きているか」で判定し、state にフラグを足さない — 倒した瞬間に必ず開き、食い違いが起きない
- 2026-12-11 roguelike: 封印中の descend はログだけでターンを使わない（no-op ではなく copy を返す）— 押したのに何も起きないように見せない
- 2026-12-11 roguelike: ミニマップと全体マップは ui/map-view.js の drawMap 1 つを大きさと full（アイテム・中ボスの印）で使い分け、開閉は ui の view.mapOpen — core を変えずターンも進まない
- 2026-12-11 roguelike: 自動プレイ scripts/simulate.js は core だけを使うボット（地図を知っている）。その結果で中ボスを Lv 階+2・×1.5 → 階+1・×1.25 に、入場時の敵を 4 → GD どおり 5 に — 数値は data のまま、目安として使う
- 2026-12-11 @kit/sound は音符データの解釈（純粋関数）と Web Audio の再生（効果音の合成・先読みでループする BGM・別々の音量）に分け、乱数は持たない — Node で解釈をテストでき、曲選びは使う側の乱数で行う
- 2026-12-11 roguelike: 効果音は ui/sound-cues.js が前後の state・action・events から決め、遅れは data/fx.js の演出の時間を使う（早送りの倍率も同じ）— core は音を知らず、演出とずれない
- 2026-12-11 roguelike: 曲選びは ui が Math.random で種をまいた専用の rng で行い、state は読むだけ — ゲームのシードと再現性に影響しない
- 2026-12-11 roguelike: 音の設定は @kit/storage に { bgm, se: { volume, muted } } で保存し、isSoundSettings で検査（壊れた値は既定値）。最初の pointerdown / keydown で unlock — ブラウザの自動再生の制限に合わせる
- 2026-12-11 roguelike: 途中セーブは state をそのまま毎ターン @kit/storage に保存し、読み込みは core/save.js の isSavedGame で形を検査（版違い・壊れた値は捨てる）— state が JSON という最初からの決まりを使い、変換コードを持たない
- 2026-12-11 roguelike: 仲間が主人公の攻撃・足踏み中に動かなかった原因は「仲間から 3 マス以内の敵だけと戦い、主人公から 3 マス以内なら待つ」条件。交戦の判定を主人公基準（engageRange 5）にし、待つ代わりに一列の追従をする — 主人公の行動に関係なく毎ターン動く
- 2026-12-11 roguelike: 一列の追従は state.trail（主人公の通った跡、最大 6 マス）の n 番目を目指す。n はターンの初めに主人公に近い順で、列の前から動かす — 部屋でも曲がり角でも真後ろに並び、遅れた仲間が詰まらない。trail を足したので途中セーブの版を 2 に
- 2026-12-11 roguelike: 後ろからの援護は「直線 2 マス先・間に味方 1 体」の判定 supportTarget と allyAttack の倍率で作り、攻撃の事実・演出・効果音は普通の攻撃と同じ — 新しい演出を足さずに済む
- 2026-12-11 roguelike: スキルは駒ごとに { id, cd } の配列、状態異常は ail（眠り・毒・足止めの残りターン）、能力アップは buff で持つ。名前・効果・習得候補は data/skills.js — data に 1 件足すだけで増やせ、保存もそのまま JSON
- 2026-12-11 roguelike: 出現時のスキルは「Lv1 から出現 Lv まで 1 つずつ習得判定した結果」と同じ作り方にする — 仲間のレベルアップと同じ関数で、同じシードなら同じスキル
- 2026-12-11 roguelike: スキルを使う判断は乱数を使わない決まった優先順（skill-ai.js）、効果の命中とダメージは通常の攻撃の式、演出と効果音は attack・heal・effect の事実に skill（名前を出す）を足すだけ — テストで使い分けを保証でき、新しい演出部品が要らない
- 2026-12-11 roguelike: 毒は HP 1 で止め、スキルの眠りは攻撃で覚める（眠り玉の深い眠りは別の sleep のまま）— 誰が倒したかの扱いを増やさず、P9 の道具の効き方も変えない。駒の形が変わったので途中セーブの版を 3 に
- 2026-12-11 roguelike: ボスは state.bossRoom の中だけで動く（徘徊しない。外にいたら部屋へ戻る）— 広いマップでボスが部屋を出て見つからず、クリアできない不具合を直す。保存済みの冒険でも次のターンから戻る
- 2026-12-11 sound: バックグラウンドでの停止は AudioContext の suspend / resume で行う（setPaused）— 時間ごと止まるので BGM は続きから鳴り、予約済みの音も後から鳴らない。止めている間の playEffect は捨てる
- 2026-12-11 sound: 止めるかの判断は shouldPause({ visible, focused, pauseOnBlur }) の純粋関数、見張りは watchPage（visibilitychange・blur・focus・pagehide・pageshow）。設定の pauseOnBlur は省略可（ない＝ON）なので、保存済みの音の設定は版を上げずにそのまま読める
- 2026-12-11 input: クリック位置 → マスの変換は pointToCell（スクロール・拡大・デバイスピクセル比を引数で受ける純粋関数）— 盤面を描くどのアプリでも使える
- 2026-12-11 roguelike: 自動移動は core/walk.js の walkStep（次の 1 歩）と walkStop（止まる理由）の純粋関数、くり返しは input/clicks.js のタイマー — 1 歩ずつ普通の move なので演出・保存・リプレイの仕組みはそのまま。「敵が見えた」は 1 歩前に見えていなかった敵だけ（見えている敵がいても歩き出せる）
- 2026-12-11 roguelike: 入力の振り分けを src/input/（clicks・commands）に分けて main.js を 300 行以内に — ui は描画のみのまま
- 2026-12-11 roguelike: 設定画面は音の設定と 1 つにまとめ、パッドの表示は別の保存（roguelike.controls）— 音の設定の版を上げずに足せ、@kit/sound は操作の設定を知らなくてよい
- 2026-12-11 roguelike: 外せないとき（持ち物がいっぱい）はログだけ足した state を返し、ターンを使わない — 理由が伝わり、損をしない
- 2026-12-11 roguelike: 投げる向きの選択・装備する相手の選択は ui の view が持ち、決まったら 1 つの action（use の dir / equip）にする — やめても state が変わらない
- 2026-12-11 pixel: 重ね絵は記号をそのまま使って合成し、同じ記号で色が違えば Error — 既存の Pixmap/Palette と描画キャッシュがそのまま使える。roguelike の重ね絵は 1 つのパレットにまとめて食い違いを防ぐ
- 2026-12-11 pixel: 取り付け位置は { x, y, pose? }、付ける絵は向きごとに絵と付け根を持つ — 攻撃で武器を振り上げるなど、コマで絵を替えられる
- 2026-12-11 roguelike: 主人公の向き・歩き・攻撃のコマは ui（ui/hero.js）が位置の変化と踏み込みの演出から決め、state には持たない — 見た目だけの情報で core を変えない
- 2026-12-11 roguelike: 主人公の向き（8 方向）は ui の view が持ち、action を渡す前に facingAfter で決める（壁で進めなくても向く）— 見た目だけの情報なので state と途中セーブの形を変えない
- 2026-12-11 roguelike: 描く向きは 5 種類、左側は flipX。取り付け位置の pose（down / overhead / front / back）で重ね絵を向きごとに替え、無い pose は default — 装備を足すときは使う pose の絵だけ描けばよい
- 2026-12-11 roguelike: 装備の特殊効果は通常の攻撃（と敵の通常の攻撃）にだけ効き、確率の判定はその装備を着けているときだけ乱数を進める（core/gear-effects.js）— 着けていなければ今までと同じ結果になり、既存のテストとシードの再現が崩れない
- 2026-12-11 roguelike: 投げる・放つアイテムは data の isAimed で見分け、P16 で足した効果は core/item-effects.js に分ける — items.js を 300 行以内に保ち、ui は向きの要るアイテムを effect 名で知らずに済む
- 2026-12-11 styles: 色のトークンに rare（珍しいもの）を足す — roguelike のレア装備の名前の色。役割の名前なので他のアプリでも使える
- 2026-12-11 roguelike: 主人公のスキルは仲間・敵と同じ SkillSlot と useSkill を使い、相手の決め方と主人公専用の効果だけ core/hero-skills.js に置く。返事待ちは skillOffer.who（"player" か仲間の id）にまとめ、忘れる選択の画面も共通 — 仕組みを 1 つに保つ
- 2026-12-11 roguelike: スキルの向きの選択は、投げる向きと同じ流れ（view.skillAim、移動の入力かクリックしたマスの方向）— 操作を覚え直さなくてよい
- 2026-12-11 roguelike: P17 の保有率の調整で、ツノウサの習得順を「飛び針 Lv2 → 岩くだき Lv4」に入れ替え — 出現時に最低 1 つ持つと 1F のツノウサが必ず岩くだき（攻撃 ×1.6）を持ち、1F で倒れる回数が 80 → 116 に増えたため（入れ替え後 72）
- 2026-12-11 roguelike: 「自動で拾う」の設定は ui が持ち、main.js の dispatch が移動の action に pickup を載せる（core は設定を知らない）。保存は 8 方向パッドと同じ操作の設定に足し、項目の無い前の版は既定値で埋めて読む — 版を上げずに既存の設定を残せる
- 2026-12-11 roguelike: 交換は swap action（give: 持ち物の位置か装備の枠）。いっぱいで装備を手放すときは、足元が同じ枠の装備品なら装備し、それ以外は選べない — 持ち物の上限を超えない
- 2026-12-11 roguelike: カメラは主人公を常に盤面の真ん中に置き、マップの外は何もない所の色で塗る（scrollOffset は端で止めない）
- 2026-12-11 pathfinding: 道のり（BFS の歩数の表）distanceField を足した。中ボスの部屋選び・予兆の距離に使う。ゲームを知らない汎用の処理なので packages に置く
- 2026-12-11 roguelike: 中ボスの置き場所は core/midboss-place.js。条件を満たす場所がなければ部屋を 1 マスずつ広げる（2000 階で前のやり方に戻る階は 0）。中ボスの部屋と予兆は state.midRoom / omen に持つ（SAVE.version 5）
- 2026-12-11 roguelike: 仲間の作戦・撤退・HP が減ったときの判断は core/tactics.js の allyMode にまとめ、ai.js の allyTurn はその結果で分ける。下がれないときと道をふさがれたときだけ隣の敵を攻撃する（下がるだけだと追われて何もせずに倒されたため）
- 2026-12-11 roguelike: reduce.js が 300 行を超えたため、1 ターンの流れ playTurn を core/turn.js に分けた
- 2026-12-11 roguelike: 景色は data/themes（1 景色 1 ファイル + index.js）。絵は使い捨ての生成スクリプトで模様を作って書き出したただのデータで、手で直せる。描画（ui/scenery.js）と core（core/scenery.js）は景色ごとの分岐を持たず、景色は data の追加だけで増やせる
- 2026-12-11 roguelike: 通れない飾りは TILE.block（通れないが視線は通す SEE_THROUGH_TILES）。置くたびに道のりの表で全部の通れるマスがつながるかを確かめる
- 2026-12-11 roguelike: 盤面の描画は画面に入るマスだけを調べる（boardRange）。マップを広げても描画の手間が増えない。舞う粒のために盤面を AMBIENT.frameMs ごとに描き直す
- 2026-12-11 roguelike: copyState が retreat を複製しておらず、入力 state を書き換えていた（P16b の不具合）。P18 で直した
- 2026-12-11 sound: フェードは曲ごとの GainNode（bus）で行い、playMusic / stopMusic の fadeMs で前の曲を下げながら次の曲を上げる。音量の計算 fadeLevel は純粋関数として公開し、テストする
- 2026-12-11 roguelike: 景色の曲は景色のデータの song（曲の名前）で決める。通常曲は名前 → 曲の表にし、ランダムに選ぶのはボス曲だけ（ゲームの乱数は使わない）
- 2026-12-11 roguelike: 専用の中ボスは種族（unique: true）+ data/midbosses.js の戦い方の設定。戦い方は core/midboss-ai.js の uniqueTurn にまとめ、敵の AI からは 1 行で呼ぶ。分裂した 2 体はどちらも持ち場（home）を持つので、封印の判定（home のいる敵がいるか）を変えずに済む
- 2026-12-11 roguelike: 自動プレイのボットは、通路で敵にふさがれると経路がなく足踏みし続けていた（広いマップで打ち切りが増えた原因）。駒を無視した経路で進む（敵のマスへは攻撃）ように直し、P18 の前後は直したボットで比べ直した
- 2026-12-11 roguelike: 大ボスの予告・形態・燭台は state に持つ（予告は monster.omen にマスと予告したターン、形態は種族そのものを差し替え、燭台は state.candles と monster.ward）。形態を種族の差し替えにしたので、絵・スキル・能力値・曲が data の追加だけで変わる
- 2026-12-11 roguelike: ボス曲は乱数で選ばず、そのときのボスの種族から決める（chooseMusic は state を読むだけになり、曲選び専用の乱数をやめた）
- 2026-12-12 roguelike: 景色の新種は Species.themes で出る景色を決め（その景色にだけ出て重み SPAWN.nativeWeight）、行動の特徴は Species.trait の 1 つ。眠り・撃つ・逃げるは core/traits.js、群れは出現（spawnMonsters が配列を返す）で扱う。最初の数・上限は群れも 1 体ずつ数える
- 2026-12-12 roguelike: 離れて撃つ敵は専用の攻撃を作らず、遠距離スキル（クールタイム 1〜2）を最初から覚え、狙える間は寄らない（holdsAim）。仲間にしても同じスキルで撃てる
- 2026-12-12 roguelike: 系統は data/lineages.js の一覧と Species.lineage（id）。ボス・中ボスにも付ける（図鑑の絞り込みで全種族を扱えるように）。開発用ページは一覧の順に種族を並べる
- 2026-12-12 roguelike: 図鑑は冒険の state に入れず、main.js が 1 手ごとに updateDex(図鑑, 前の state, 次の state) で更新して別キーに保存する（core/dex.js は純粋）。ボスの撃破ターン数の起点だけは core が敵に metTurn として書く（途中セーブで再開しても数え直さない）
- 2026-12-12 roguelike: ぬしは種族を増やさず個体の印（monster.nushi と二つ名の番号 title）。能力の倍率は scale に掛けて既存の計算に乗せ、専用の特技はスキルの 1 つとして足す。判定は出現のたびに乱数を必ず 1 回使う（ぬしになるかで乱数の列がずれないように）
- 2026-12-12 roguelike: ぬしの緊急曲は BOSS_SONGS の 1 曲として持ち、曲選び（chooseMusic）は「その階にぬしがいるか」を state から読むだけ。ボス部屋の曲が優先
- 2026-12-12 roguelike: 中ボスのギミックは 3 か所に分けた。戦い方のターン（midboss-styles.js）、攻撃を受けた・倒れた・床を踏んだときのフック（midboss-guard.js。actions.js と turn.js から呼ぶ）、床の糸と芽（state.marks。階に入ると消える）。状態はみな Monster の任意の欄で、JSON のまま
- 2026-12-12 roguelike: 倒せない相手（影）は「攻撃すると散って数ターンで戻る」にした。通路をふさがれて詰むのを防ぐため。仲間の AI は影・化けた姿・土の中を狙わない（aimable）
- 2026-12-12 roguelike: 大ボスの HP の関門は damageEnemy の入口（boss-gate.js の gateHit）でまとめて止める。ギミックごとの解除は unlockGate を呼ぶだけにし、関門の位置は BOSS_GATES の 1 か所
- 2026-12-12 roguelike: 暗闇・鱗粉の視界は visibleIndices に歩数の上限を足し、主人公の視界は partyView / sightLimit を通す（敵から主人公への視界は変えない）
- 2026-12-12 roguelike: simulate.js は進み（階・倒した数・中ボスと大ボスの HP と関門）が 300 ターン変わらなければ膠着として打ち切り、そのシードを出す。詰まりの発見を速くするため
- 2026-12-12 roguelike: 景色の色違いは景色を増やさず、色の変え方（data/themes/looks.js）からパレットを作る。state は景色の id（theme）と見た目の番号（look）を別に持ち、描画と階の名前だけが themeKey でまとめて引く。敵の出る景色や曲は id だけを見るので変わらない
- 2026-12-12 roguelike: 移動と攻撃を分けた。敵のマスへの move は bump: false なら state をそのまま返し、向きは ui だけが変える。bump を省くと攻撃（core の既定）で、設定の標準は ui が action に載せる
- 2026-12-12 roguelike: 乗った直後の確認で拾うのは pickup の free: true（playTurn を通さない）。確認中かどうかは core の state に持たず、ui の view.foot.asked だけが知る
- 2026-12-12 roguelike: levelUp の出来事は 1 レベルごとに能力の前後を載せ、まとめ（最初の前と最後の後）は ui/play-text.js がする。画面の順は レベルアップ → スキルの入れ替え → 仲間の申し出・階段 → アイテムの確認
- 2026-12-12 roguelike: main.js が 300 行に近づいたので、シードと ?debug の読み取りを src/start.js に分けた
- 2026-12-12 roguelike: monsters.js が 300 行を超えるので、中ボス・大ボスの種族を data/boss-species.js に分けた。一覧の SPECIES と speciesById は monsters.js のまま（使う側は変えない）
- 2026-12-12 roguelike: 景色の見分けやすさは、色の差（OKLab）と形の重なりをテストで確かめる。基準は P22 で目で点検した 6 景色の範囲なので、景色や色違いを足しても同じ基準で落ちる
- 2026-12-12 roguelike: 形態の変わる大ボスの図鑑は、どの姿の記録にも同じ値を付ける（formsOf）。食い違った古い記録は版を上げて捨てず、次の更新で多いほうの回数・短いほうのターン数に揃える
- 2026-12-12 roguelike: 盤面と情報パネルの大きさは、表示領域の大きさだけを受け取る layoutPlan が px で決める。中身の量（持ち物・仲間・ログ・パッド）は引数にないので拡大率に影響しない。縦長と低い横長ではタブにする
- 2026-12-12 roguelike: キーの表示は文言に {…} の印を付け、root の data-keys と CSS で切り替える。出すかは設定と「最後の操作がキーか」から決め、キーの割り当てには触らない。スマホでは設定によらず隠す
- 2026-12-12 roguelike: モンスターのカードは中身（ui/card-model.js、DOM なし）と描画（ui/monster-card.js）に分け、入れ替え画面と仲間のステータス画面で使い回す。重ねた画面は state か view が変わったときだけ作り直す（キーの表示の切り替えで、押している途中のボタンが消えないように）
- 2026-12-12 roguelike: 戦闘中の仲間の立ち位置は core/ally-fight.js が乱数なしで決める。入口とそのすぐ内側を「ふさぐと後ろが通れないマス」として扱い、攻撃できない仲間がほかにいれば避ける。近づけないターンの数 stuck は任意項目なので、途中セーブの版は上げない
- 2026-12-12 roguelike: バランスの計測は npm run balance（慎重に進む自動プレイ 1 種類、400 回）。docs/BALANCE.md は印の間だけを機械が書き、提案は手で書いて残す。目標値は scripts/balance-targets.js に置き、クリア率は 10〜25%。大ボスは落とし物を作らない
- 2026-12-12 roguelike: 床のアイテムは、階ごとの確率（RARITY_RATES）でレア度を決めてから同じレア度の中の重みで選ぶ。重みを足してもほかのレア度の出やすさが変わらない。敵の階層の倍率は一定の伸びでなく表（FLOOR_SCALE）
- 2026-12-12 roguelike: 最後に倒れた仲間は state.fallen（任意）に 1 体だけ覚え、帰り鈴で呼び戻す。使っても意味のないアイテムは useBlocked が理由を返し、ターンもアイテムも使わない。途中セーブの版は 12
- 2026-12-12 roguelike: 仲間の墓は state.graves（任意）に持ち、階を移ると消す。途中セーブは任意の項目が増えただけなので版を上げない。装備の付け外しは reduce の instant（複製して変えるだけ）で行い、ターンも乱数も進めない
- 2026-12-13 roguelike: 毒で倒れるようにし、敵は主人公が倒したことにする（12-11 の「HP 1 で止める」をやめた）— 毒をかけた者を覚えずに、経験値・仲間判定・ボスの関門を攻撃と同じ関数で扱える
- 2026-12-15 roguelike: 足元のアイテムを使うのは use の index に FOOT_INDEX（−1）を渡す。reduce は足元の 1 つを持ち物の最後の新しい枠へ移した state を作り（いっぱいでも）、持ち物と同じ useItem を通す — 向き・相手の選択も持ち物と同じ画面を使える
- 2026-12-15 roguelike: 装備の「主人公専用」はアイテムの heroOnly（今は該当なし）。入れ替えの引き継ぎ（inheritEquipment）は着けられるかの判定を引数で受け、テストで差し替える
- 2026-12-15 roguelike: 仲間のクラス選びとスキルの 2 択は state.allyPick（任意）1 つで待つ。待ちが重なったら ally.picks に数えて、答えるたびに nextAllyPick で次を出す。選ぶ画面はスキルの入れ替え画面（ui/learn.js）を使い回す
- 2026-12-15 roguelike: タンクの狙われやすさは、敵が相手を選ぶときの距離から taunt を引く（乱数を使わない）。クラスの伸びは成長率の倍率で、Lv1 の能力は変わらない
- 2026-12-15 roguelike: 授けの石のパッシブ選択は levelChoice を使い回し、level に PASSIVE_FINDS.level（0）を入れて見分ける。レベルアップの選択と重なっても pending の列で続けて出せる
- 2026-12-15 roguelike: ダンジョンごとの「1 階あたりの平均」は data/passives.js の PASSIVE_FINDS に段（from の階から）で持つ。今の冒険は current のダンジョン。まだ無いダンジョンの値も先に置いておき、作るときに current を切り替える
- 2026-12-18 roguelike: 選択は既存の保存枠と追加の classQueue・offerQueue を優先キューとして扱い、表示と reduce は currentChoice で同じ先頭を使う。派生した入れ替えを先に解決し、仲間の習得候補は順番が来てから抽選する
- 2026-12-18 roguelike: 復活は reviveAlly で加入時と同じ Lv・その Lv の累計経験値下限に合わせ、スキルを残す。クラス補正は role を置き換えて再計算し、復活後の HP の増減を引き継ぐ
- 2026-12-18 roguelike: ヴィンナギの両形態は丸めで 1 減るのを避けるため、種族データの finalHpRate を最大 HP の四捨五入後に掛ける
- 2026-12-18 roguelike: 通常攻撃と攻撃スキルの直接命中は partyDamage と partyHit を通す。追加・継続ダメージは効果を再判定せず、巻き込みは同じ技で同じ敵に重ならないようにする
- 2026-12-18 roguelike: 援護は ALLY_MOVE.supportRows の長さを越せる味方の数とし、従来の倍率に列別の倍率を掛ける。通路の遠距離スキルに限って前衛の援護対象も射線判定に渡す
- 2026-12-18 roguelike: P24 のヒントは input/tips.js が盤面と表示中の画面から決める。既読は @kit/storage で冒険とは別にブラウザに保存し、表示設定は既存の操作設定に追加する。途中セーブの形やゲームの乱数を変えない
- 2026-12-18 roguelike: P24 は P33b のクリア率 10〜25% を採用。1〜4 階の FOE_POWER と 4・5 階の FLOOR_SCALE だけを緩和し、大ボスの能力を維持した。同一シード各 400 回の比較は docs/BALANCE.md に記録
- 2026-12-18 roguelike: P44 は種族ごとの習得表と大ボスの固定技を各 1 枠だけ変更した。既存の技定義と保存済みスロットを維持し、敵と仲間の両方が同じ習得表を参照する
- 2026-12-18 roguelike: P45 は availableSkills で解禁済み・未習得の技を一意にする。2択が成立しない回は待ちを作らない。旧セーブと道しるべの1択は読み込み時に解消し、保存版は維持する。
- 2026-12-18 roguelike: P45 の広い通路は partyView と revealFrom が同じ幅補完処理を使う。連続する通路床の短い軸を幅とし、主人公と対象を結ぶ矩形に遮蔽物があれば補完しない。部屋や敵の視界は変更しない。
- 2026-12-18 roguelike: P45 のタンクは既存の経路探索を共有し、交換では座標だけを入れ替える。行動順と速度判定を保ち、任意の tankSwapTurn で複数タンクや2回行動でも連続交換を防ぐ。
- 2026-12-18 roguelike: P45 の新技12種は data/ally-skills.js に分けた。敵と共有する LEARNSETS を維持し、仲間の3・4枠目だけ種族技の不足を補う。習得判定と待ちの表示時に同じ候補抽出処理を使う。
- 2026-12-18 roguelike: G00 は fx-lab.html と src/fx-lab・src/data/fx-lab を Pages のコピー対象外にする。戦闘やセーブを動かさず、専用の設定からイベントを作って本編の createFx・actorPainter・drawOverlays・soundCues を使う。保存は roguelike.dev.fx-lab.presets のみ。
- 2026-12-18 roguelike: G00 の拡張時は再生時計を共有して設定別のステージを並べると A/B 比較ができる。属性・ボスの演出はイベント生成と本編の共通描画、環境光や HD-2D はステージの背景・合成部分に分ける。これらの拡張は未実装。
- 2026-12-18 roguelike: G01〜G05 は本編と fx-lab で攻撃・被弾・数字・撃破の描画と時刻を共有。会心は攻撃イベントに印がないため既存の会心文と命中文を照合する。撃破は直前の駒の絵と配色を再利用し、ゲーム乱数は使わない。
- 2026-12-18 roguelike: G04 を改修し、[攻撃イベント](EVENTS.md)の会心結果を本編と G00 で共有する。ヒットストップ中は盤面の描画時刻を固定し、命中点の演出と入力は進める。
- 2026-12-18 roguelike: 会心の火花と血しぶきは、G00 の粒子速度 3 倍の見た目を本編の既定値にする。G00 のスライダーは粒子速度を直接指定する。
- 2026-12-18 roguelike: P47 は技の違いを Skill の任意の項目（pierceDef・reach・all・spread と、既存の prey・finish・hitRate）で表し、技 id による分岐を作らない。条件つきの攻撃の判断は skill-ai.js の conditionOf にまとめ、仲間と敵で共有する。保存の形は変えない
- 2026-12-18 roguelike: G06〜G10 は既存の属性表から着弾・軌跡・波の見た目を選ぶ。回復・強化・弱体はイベント種別から描画し、本編と fx-lab が同じ時刻と描画関数を使う。
- 2026-12-18 roguelike: P48 の固有の戦い方は種族の style で決め、敵の番（foe-styles）・受けたとき（foe-guard）・仲間の番（ally-styles）に分けた。予告は大ボスと同じ m.omen、床は state.marks を使い、描画は種族 id でなく状態（fuse・stance・marks）とイベント（guard・counter・crash）で描き分ける
- 2026-12-18 roguelike: G11 は sprites.html#design で主人公の正面絵 A・B を選び、現行版と同じマス幅で比較する。選択はページ内だけで保持し、本編やセーブには反映しない。
- 2026-12-18 roguelike: G12a（旧 G12）の主人公の姿は名前と同様に端末の独立したキーで保存し、冒険の保存形式を維持。装備の重ね絵はドットと取り付け位置を32ドット用に変換し、姿・向き・ポーズ・装備別に合成結果を再利用する。
- 2026-12-18 roguelike: P49 の技の相性は主人公だけのものなので、敵・仲間と共有する Skill に入れず data/hero-synergy.js に分けた。好相性の判定・候補の重み・表示は同じ印（gives・wants）から求める。技のつながりは任意の player.flow に持ち、保存版は維持する。
- 2026-12-18 roguelike: P51 のボスの予告は、何ターンも先に知らせるものを含むので m.omen に打つターン（at）と続きの動き（then）を任意で足した。at があるものだけ仲間が歩数を数えてよける。大ボスの絵の登録は sprites/big-bosses.js に分けた。
- 2026-12-18 sound・roguelike: P52 で BGM の 1 音の再生を instrument.js に分け、楽器の形（余韻・明るさ・残響・左右）と合成の太鼓を足した。どれも任意なので、指定のない曲は今までどおり鳴る。曲の伴奏は和音の進行と型から作り（roguelike の data/music/arrange.js・backing.js）、手で書くのは旋律と和音だけにした。
- 2026-12-19 sound・roguelike: BGM の試聴・計測でゲームの音符解釈、楽器、固定ノイズを共有する。WAV は Chromium の OfflineAudioContext で合成する。結果と再現手順は [MUSIC.md](MUSIC.md) に記録する。
- 2026-12-19 roguelike: P61 のクリア記録とストックを途中セーブから分け、冒険 ID でクリアの重複を防ぐ。仲間の加入時個体値を保管し、出発時に独立した Lv1 の個体を作る。
- 2026-12-19 roguelike: G12 は作画寸法と占有マスを分けて定義し、主人公の 32×32 と 8 方向、既存の素材寸法を維持する（GD 179.1）。
- 2026-12-19 roguelike: G12 は記号パレットとコマごとの時間・付け位置を data に置き、本編と fx-lab で同じ描画と演出時刻を使う方針を決めた（GD 179.2〜179.6）。
- 2026-12-19 roguelike: G12b は選択・ステータスに元の 32×32 を使い、盤面は髪・服・手持ち品を残した 16×24 に縮める。足元をマス下辺に揃え、細くなった輪郭を 1 ドット補い、盤面用の服の影色を明るくして床と区別する。見た目の選択 ID と冒険データは引き継ぐ（GD 179.1）。
- 2026-12-19 roguelike: G12c は主人公の合成とキャッシュを武器枠に絞り、エピックのオーラは従来どおり全装備枠のレア度から判定する（GD 18・71 章）。
- 2026-12-19 pathfinding・roguelike: 自動プレイの計測を速くした。経路探索は数値の配列で作り直し、goal の側が閉じていれば早く打ち切る。旧実装は各パッケージの test/reference.js に残し、結果の完全一致をテストする。画面のない自動プレイは state.quiet でログを省く。計測の記録は .balance/（git には入れない）。
- 2026-12-20 roguelike: 主人公はマス上でも選択画面と同じ 32×32 を使い、輪郭だけ足す。縮めた 16×24 の絵では元の魅力が出ないため、ドットの大きさをモンスターに揃えること（G12b）より優先した。16×24 の素材は art-archive に残す（GD 179.1）。
- 2026-12-20 roguelike: 仲間になった大ボスは、ボスとは別 id の種族にする（data/boss-allies.js）。同じ id ではボス戦の AI・HP 倍率・成長 0 が仲間にも効くため。SPECIES には入れず、speciesById と LEARNSETS からだけ引く（GD 182 章）。
- 2026-12-20 roguelike: 大ボスの固有特性は、形態ごとに量の違う特性を TALENTS に並べ、kind で効き目をまとめる（core/boss-talents.js）。種族の talent に id を 1 つ書く形と、カード・図鑑の表示をそのまま使える（GD 183 章）。
- 2026-12-20 roguelike: 大ボスの申し出は、クリアしたあとの state に bossOffer として持ち、status は cleared のまま答える。遊びの途中の offer・隊・途中セーブに触れず、ストックの登録は候補を並べた state を既存の registerStock に渡す（GD 184 章）。
- 2026-12-20 roguelike: P67 の持ち帰りでは、既存の stockId を持つ仲間を core で登録不可と判定する。強化合成ではベース個体の出自を保ち、入れ替えで迎えた別個体には素材の出自を引き継がない（GD 12.2・176・177 章）。
- 2026-12-20 roguelike: P67 のストック由来の仲間は、クリア時の個体値の合計が元の枠より高い場合に限り、同じ ID の個体値だけを更新できる。判定は既存の ivTotal を使い、新規登録と合わせてクリアごとに 1 体まで選べる（GD 12.2）。
- 2026-12-20 roguelike: 盾の心得は一時効果反映後の防御を攻撃に加算し、加算後に攻撃の一時効果を掛ける。戦闘と表示で同じ能力値計算を使う（GD 171 章）。
- 2026-12-20 roguelike: G13 は既存の絵を6種のクリップに当てはめ、コマ時間・付け位置・配色差分を data で定義する。本編と fx-lab はコマ選択と描画を共有し、攻撃の決めを既存の命中・発射時刻に合わせる（GD 179.2〜179.6）。
- 2026-12-20 roguelike: G13 の足元影と仲間の緑の輪は同じ付け位置を使い、占有マスに応じて影を3段階にする。主人公の影はマス下端に揃えた32×32の絵に重なる高さに置き、従来の輪郭と武器表示を引き継ぐ（GD 179.4〜179.5）。
- 2026-12-20 roguelike: 選択音はクリック・タップ・キー入力ごとに1回だけ `@kit/sound` に渡す。画面の再描画に伴う開閉音を廃止し、入力の可否と結果に合わせて4種から選ぶ。ゲーム内の結果音は既存のイベント時刻を使う。操作一覧は [SELECTION-SOUNDS.md](SELECTION-SOUNDS.md)。
- 2026-12-20 roguelike: P68 の実績は冒険の外の記録なので reduce に入れず、input が毎ターンの events を純粋関数で判定し、別のキーに保存する。ダンジョンの違いは data/dungeons.js の表に集め、state には強敵のときだけ dungeon を持つ（通常の乱数列と途中セーブの形を変えない）。
- 2026-12-20 roguelike: P69 のダンジョンの種類は、core の記録の形を変えず、input が保存の直前に足す（読む側の検査は余分な項目を許す）。実績画面は記録・ストックと同じ重ねる画面の 1 種類にし、開閉と入力の経路を増やさない。
- 2026-12-20 roguelike: P70 の強敵の倍率も data/dungeons.js の表に足し、core は作るとき（createBoss）と倒したとき（foeExp）に読むだけにする。大ボスは HP の倍率を分け、攻撃を上げすぎずに戦いを長くする（GD 190 章）。
- 2026-12-20 roguelike: G14b の SS のオーラは絵を足さず、元の絵から outlineOutside で炎の形を作ってコマごとにキャッシュする。駒のオーラは ui/actor-aura.js にまとめ、盤面と fx-lab で共有する。カードは開いたままでも設定が効くよう、CSS 変数で炎と火の粉を切り替える（GD 191 章）。
- 2026-12-20 roguelike: P71 の SS の判定は events を増やさず、毎ターンの隊・倒れた仲間・大ボスの候補を見る（合成や再開した途中セーブも漏れない）。出発の枠数は実績の定義の departSlots に置き、core は数を受け取るだけにする（GD 188 章）。
- 2026-12-20 roguelike: P72 のぬしの累計は、仲間に加わった事実（events の recruit）を input が数え、実績と同じキーに足して保存する（累計のない前の保存もそのまま読める）。巣窟は通常の設定を展開して 2 項目だけ変え、必ず出すぬしは置いた雑魚から選んで敵の数を変えない（GD 192 章）。
- 2026-12-20 roguelike: P73 の合成の上がり幅は state の fuseUp に持たせる。冒険の開始・再開・やり直しと達成のときに input が実績から載せ、core と画面の見積もりは state だけを見る（GD 193 章）。
- 2026-12-20 roguelike: P74 の主人公の称号は fuseUp と同じく input が実績から state（heroTitle）に載せる。「頂」は合成値だけで決まるので state に足さない。ストックの始まる Lv は出発のときに渡し、保存データは変えない（GD 194 章）。
- 2026-12-20 roguelike: P76 の獲得 ID は input が冒険ごとに控え、途中セーブでは道しるべの巻き戻しから独立した項目に残す。終了画面の一覧は既存の実績定義と今回の ID から組み立てる。
- 2026-12-20 roguelike: P77 の仲間の極意は state の allyRate に持ち、仲間ごとの mastery に写す（allyPower は仲間だけを受け取るため）。前の版の保存を直せるよう、@kit/storage の createStore に migrate を足した（GD 195 章）。
- 2026-12-21 roguelike: G15 の隊列は図鑑の掲載種からタイトル専用のシード付き乱数で選ぶ。大ボスを含めて本編の仲間化の処理を通し、駒とランクの描画を本編と共有する。
- 2026-12-21 roguelike: G15 の歩行経路はキャンバスの実寸から引き、隊列の出入口を画面外に取る。同時に通る経路は画面内の区間の最短距離がキャラ2体分以上のものを選ぶ。
- 2026-12-21 roguelike: G15 はタイトルから開く既存の画面を共通の窓へ載せ替える。「戻る」と幕のクリックは既存の閉じる入力に渡す。
- 2026-12-21 roguelike: G16 は仲間一覧・カード・図鑑の絵を倍率ごとの固定枠で描く。絵とオーラを絶対配置の層に置き、枠で切り取る。実装は `220e6da`。
- 2026-12-21 roguelike: 「連れて帰った仲間」の表示文言は `src/data/strings.ja.js` に集める。従来の保存キーを使い、旧セーブの定型ログは表示時に読み替える。
- 2026-12-21 roguelike: G17 のゲーム名は `GAME_NAME`（src/data/strings.ja.js）を正本とし、静的な HTML・package.json・README の表記はテストで一致を確かめる。フォルダ名・パッケージ名は変えない。
- 2026-12-21 roguelike: P78 は大ボス撃破イベントにクリア確定時の同行者の生存条件を記録し、既存の実績処理で達成を保存する（GD 204 章）。
- 2026-12-21 roguelike: P78 の順番変更は達成済み実績から解放を判断し、冒険中は自動移動と同じ `visibleEnemies` を使う。並び順は途中セーブの `allies` の配列に残す（GD 204 章）。
- 2026-12-21 roguelike: G18 のタイトルロゴは `GAME_NAME` と同じ文字列を使い、CSS で金とピンクのグラデーションと輪郭を描く。見出し欄の幅に合わせて文字を縮める。
- 2026-12-21 roguelike: G18 の M PLUS Rounded 1c と DotGothic16 は、ロゴに使う文字を絞った WOFF2 をライセンスとともに同梱し、アプリから配信する。
- 2026-12-21 roguelike: G19 はギャラリーのセルと仲間一覧・カード・図鑑の絵の枠に同じ青灰色を使い、暗色の輪郭を出す。ギャラリーの系統見出しと件数は HTML にまとめる。
- 2026-12-21 sound: P11c はページが見える状態に戻ったときに AudioContext の再開を試す。Safari では再開しても音が出ないことがあるため、バックグラウンドから戻ったあとの最初の操作で AudioContext を作り直し、曲の位置と音量設定を引き継ぐ（GD 14.1）。
- 2026-12-21 roguelike: P79 の解放条件は図鑑の `bossesCleared` で形態をまとめて数える。既存記録からも実績を復元し、解放した弾を `state.bossUnlock` で出現抽選とタイトルの隊列へ渡す（GD 205 章）。
- 2026-12-21 roguelike: P79 の隊列特性は `state.allies` の順番を参照し、隣接や通路の判定はマップ上の位置を使う。攻撃・被ダメージ・敵の狙いの既存処理で種族の特性を適用する（GD 205 章）。
- 2026-12-21 roguelike: P80 は第1弾と同じ撃破記録で2種類目の実績を解放し、出現候補に第2弾を加える。画面では既存の未発見表示と実績カードを使う（GD 206 章）。
- 2026-12-21 roguelike: P80 の隊列特性による狙われやすさと引き寄せ距離は既存の戦闘処理で補正する。通路に残す味方の糸は所有者側の印と残り時間を床の印に持ち、通常の敵だけを足止めする（GD 206 章）。
- 2026-12-22 roguelike: P81 は既存の撃破記録で3種類目の実績を解放し、出現候補に第3弾を加える。隊列特性の回復は自然回復と同じターンの終わり、応援は攻撃の倍率、明かりは暗闇の大ボスの視界、拾い手は自動取得つきの移動で働かせ、手動の「拾う」は足元だけのままにする（GD 207 章）。
- 2026-12-22 roguelike: P82 は4種類目の大ボス撃破を既存の実績判定に追加し、第4弾を2〜4階で解放する。図鑑と実績は既存の表示を共用する（GD 208 章）。
- 2026-12-22 roguelike: P82 の磁力は射撃スキルの命中時に既存の引き寄せ処理を使う。根ざしの休息はターンの初めと終わりの位置を比べ、自然回復と同じ処理の中で隣の味方を回復する（GD 208 章）。
- 2026-12-22 roguelike: P83 は5種類目の大ボス撃破を既存の実績判定に追加し、保存済みの図鑑からも第5弾の解放を復元する（GD 209 章）。
- 2026-12-22 roguelike: P83 の隊列特性は既存の攻撃・軽減・復帰処理に補正を渡す。2回行動は既存の速さ判定を使い、短縮は通常のターン経過後に1枠だけ適用して残り1ターンで止める（GD 209 章）。
- 2026-12-22 workspace: CI1 で Pages の公開前に npm ci → npm test → npm run check を走らせ、失敗したら公開しない。Node は手元に揃えて 26。素材一覧（monster-gallery）はブラウザが要るので CI では作らず、鮮度は test/gallery.test.js で見る。使っていない旧素材 art-archive は公開しない。
- 2026-12-22 roguelike: SAVE1 の引っ越しは、失敗した回だけ保存先を旧キーに読み替える。値の残っている新キーは次の起動で上書きされないので、キーごとに新旧を選ぶ。引っ越し済みか読めないときは、旧キーを引き継げなくなるのを避けて保存しない。
- 2026-12-22 roguelike: 保存先は input/saves.js がまとめて開く — 引っ越しより先に読む保存と、旧キーへの読み替えから漏れる保存を作らない。
- 2026-12-22 roguelike: DATA1 の弾は表ごとではなく 1 体ごとにまとめて書き、表は data/waves.js が作る — 1 体の書き漏れがその場で見える。まだ移していないファイルも同じ一覧に並べ、表の並び順を 1 か所で決める。
- 2026-12-22 workspace: LINT1 で npm run check に src の JS の行数（300 行まで）を足した。例外は `src/data/sprites/` だけ — 絵の行数は絵の高さで決まり、分けると 1 枚の絵が散らばる。
- 2026-12-22 roguelike: 大きな型定義は型だけのファイル（core/game-state.js・core/monster-type.js・ui/fx-types.js・ui/render-types.js）に分け、元のファイルから引けるままにする — 実行時に読み込まれないので、公開時のファイルが増えない。main.js の入力の振り分けは input/router.js に移した。
- 2026-12-22 roguelike: DOC1 で GD の頭に索引を置き、章の並びと番号は変えない — コードと文書の「GD ○○ 章」がそのまま使える。索引の章・ファイルと文書のリンクは test/docs.test.js で見る。
- 2026-12-22 workspace: REL1 で画面のバージョンは data の定数にし、package.json との一致をテストで見る — package.json は公開しないので、画面から読めない。LICENSE は公開用ビルドにも入れる。
- 2026-12-22 workspace: REL2 で、公開版だけ中身を変えたいファイルは `X.public.js` を隣に置き、scripts/pages.js が `X.js` として載せる — ビルドなしのまま、読み込み切れも実行時の判定も作らずに開発用の素材を外すため。
- 2026-12-22 fov: 参照元の記録がなかった視界計算を書き直し、返す順番は決めないことにした — 使う側はどこも集まりとして扱う。前の結果は test/golden.json に残し、処理の重さは見通しを調べる回数で比べる（時間で比べると機械によって揺れるため）。
- 2026-12-22 workspace: REL4 で `X.public.js` の置き換え（REL2）をやめた — 使っていたのは試遊版の絵だけで、試遊版ごと消したため。
- 2026-12-22 styles: DESIGN1 で灰色を muted・disabled・decor に分け、重なり順・文字・余白・選択枠の値はゲーム側（data/design.js）に置いた — 灰色の役割はどの画面でも同じだが、重なり順などはこのゲームの画面の作りで決まるため。muted を読む利用者はローグライクだけ（tooltip は使っていない）。
- 2026-12-22 roguelike: START1 で、読み込み中と失敗の表示は index.html に文言・色・処理ごと直書きする — src の部品（約 430 個）の 1 つでも届かないと何も動かないため。部品をまとめるビルドは入れず、失敗から戻れるようにする。
- 2026-12-22 roguelike: 通った入口は任意項目 `passed` で保存し、SAVE.version は上げない — ない途中セーブは、両側を見た入口を通ったものとみなせば読めるため。
- 2026-12-22 roguelike: ACH1 は既存の戦闘イベントに封印解除・味方の援護・復帰時の同行数を記録し、既存の実績フローで保存する。旧記録の確実な分だけを起動時に復元する（GD 215 章）。
- 2026-12-22 roguelike: START2 で、仲間が予告をよける対象を敵の種類で選ばず、赤く光る予告すべてにする — 種類ごとに足すと、新しい敵や大ボスで抜けが出るため（GD 216 章）。
- 2026-12-22 roguelike: START1B で、通った入口の記録 `passed` をやめ、「まだ先がある所」を見えた範囲から毎回決める — 保存が要らず、通路の途中の端も同じ判定で扱えるため（GD 217 章）。
- 2026-12-23 roguelike: ACH1B の達成バナーは、新しい実績の id だけを ui の純粋な待ち行列に積み、盤面の枠の中（窓より奥）に出す — ゲームの状態・達成条件・保存に触れず、窓や予告も隠さないため（GD 197 章）。
- 2026-12-23 roguelike: START1D で、新しい初期設定は「遊んだ記録も操作の設定もない」人だけに重ね、最初に開いたときに保存する — 既定値そのものを変えると、設定を保存していない今までの人の動きまで変わるため（GD 219 章）。
- 2026-12-23 roguelike: ACH2 のクラスのロックは、冒険と実績の保存の両方に任意項目 `classLocked`（ロック中だけ true）で持ち、版は上げない — ない保存は解放済みと読めば、古い保存・途中セーブ・自動プレイがそのまま動くため（GD 220 章）。
- 2026-12-23 roguelike: START1E で、盤面は敵と仲間の後ろのオーラと仲間の輪を、どの駒の絵よりも先にまとめて描く — 駒ごとに順に描くと、輪が隣の駒の絵に重なるか、隣のオーラに埋もれるため（GD 219 章）。
- 2026-12-23 roguelike: TITLE1 の名乗る称号は、達成状態の保存に任意項目 `title`（実績の id か null）で持ち、版は上げない — 「一度も選んでいない」を項目がないことで表すので、前の保存がそのまま正しい形になるため（GD 221 章）。
