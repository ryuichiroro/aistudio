// 画面だけの状態と、描画から入力へ渡す関数の型。型だけのファイルで、実行時には読み込まれない。使う側は render.js から引く。
/**
 * 画面だけの状態（state には入れない）。fxSpeed は次の演出の早送りの倍率（押しっぱなしなら 1 より大きい）
 * tip は 1 階のヒント、notice は動けない・止まった理由（あればヒントより先に出す。GD 214 章）
 * aiming は投げる向きを選んでいる持ち物の位置、skillAim は向きを選んでいる主人公のスキルの枠（選んでいなければ null）、turning は向きだけ変えるところか（GD 35.4）、levelUp はレベルアップの選択の上に出す能力の変化（GD 35.1。なければ null）、levelAllot はその窓で能力ポイントを振る欄を開いているときの仮の割り振り、cheerFirst はクラスの選択を達成のバナーのあとまで待たせているか（GD 220 章）、nushi は出しているぬしの対面の窓、nushiSign は操作を止めない気配の札（GD 225 章）、hungerGuide は満腹度の案内の窓、noticeDue はぬしか満腹度の窓が戦いの演出の終わりを待っているか（GD 256 章）、mind は空腹の演出の様子（GD 236 章）
 * mapAsk は大きい地図で押した印の場所（確認か理由の窓を出している。GD 257 章）
 * inventoryOpen・alliesOpen は I・P で選んだ状態（強調する）、pause は冒険中のメニューで選んでいる番目（閉じていれば null。GD 198 章）、titleMenu はタイトルに開いている窓（hub は「仲間と記録」で、冒険中も開く。GD 252 章。restart は続きが消えることの確認。GD 247 章）、help は開いている遊び方の章（閉じていれば null。GD 49 章）、dexOpen は図鑑（dex はその記録。GD 31 章）、showPad は 8 方向パッドを出すか、foeHp は敵の HP バーを出すか（GD 92 章）、keys はキーの表示を出すか、phone はスマホか（GD 37.1）、naming は名前の画面（first 初めての冒険の前 / rename 設定から。閉じていれば null）、heroName は決めた名前（まだなら null、空は「あなた」。GD 58 章）
 * @typedef {import("./screens.js").ScreenView & import("./overlay.js").OverlayView & { readonly collection: import("../core/collection.js").Collection, titleMenu?: import("./title-asks.js").TitleAsk | null, tip: string | null, notice?: string | null, resumed?: boolean, inventoryOpen: boolean, alliesOpen: boolean, fxSpeed: number, aiming: number | null, skillAim: number | null, turning: boolean, cheerFirst?: boolean, nushi?: import("../core/nushi-notice.js").NushiNotice | null, nushiSign?: import("../core/nushi-notice.js").NushiNotice | null, noticeDue?: boolean, hungerGuide?: import("../input/hunger.js").HungerGuide | null, mind?: import("../input/hunger.js").MindView | null, levelUp: import("./play-text.js").LevelUpView | null, levelAllot?: import("../core/allot.js").Allot | null, foot: import("../input/foot.js").FootView | null, mapOpen: boolean, mapAsk?: import("@kit/grid").Point | null, soundOpen: boolean, pause: number | null, help: number | null, dexOpen: boolean, dex: import("../core/dex.js").Dex, showPad: boolean, quality?: keyof typeof import("../data/fx.js").QUALITY, foeHp: boolean, keys: boolean, phone: boolean, naming: "first" | "rename" | null, heroName: string | null, heroLook?: import("../data/hero-look.js").HeroLook, facing: import("@kit/grid").Dir }} ViewState
 */
/**
 * @typedef {object} Handlers
 * @property {(cell: import("@kit/grid").Point, left: number, top: number, touch: import("@kit/grid").Point | null) => void} onBoardClick 盤面のマスと、root 内のクリック位置。touch は指で押した位置（マス単位の小数。マウスなら null）
 * @property {() => boolean} canLook 盤面を見渡してよいか。よければ自動移動を止める（GD 251 章）
 * @property {import("./selection-sound.js").Select} onSelect 選択結果の通知
 * @property {(id: number) => void} onAttack メニューで攻撃を選んだ
 * @property {(id: number) => void} onApproach メニューで離れた相手に近づくを選んだ
 * @property {(slot: number, dir: import("@kit/grid").Dir | undefined, target?: number) => void} onSkill 敵のメニューでスキルを選んだ（GD 27.1）
 * @property {(index: number, left: number, top: number, from: import("./popup.js").PopupPlace) => void} onUse 持ち物をクリックした（root 内の位置と、メニューを出す所）
 * @property {(page: number | null) => void} onGuide 遊び方の章を開いた（null は閉じた。GD 49 章）
 * @property {() => void} onOpenDex タイトルの「仲間と記録」で図鑑を開いた
 * @property {() => void} onCloseDex 図鑑を閉じた
 * @property {import("./dex-collect.js").Listen} listen 図鑑の BGM の聞き直し（GD 269 章）
 * @property {(cmd: import("./overlay.js").UiCommand) => void} onUi ステータス画面・比較画面の操作（上部の表示・仲間のカードのクリックで開く）
 * @property {(choice: import("../input/offer-pick.js").OfferChoice) => void} onAnswer 仲間の申し出のボタンを押した
 * @property {() => void} onSettled 窓を待たせていた演出が終わった。描き直して窓を出す（GD 256 章）
 * @property {() => void} onDescend 階段の確認で進む
 * @property {(index: number) => void} onChoose レベルアップの選択肢を選ぶ（GD 47 章）
 * @property {(forget: number | null) => void} onLearn スキルを忘れる選択（null は覚えない）
 * @property {() => void} onStay 階段の確認でとどまる
 * @property {() => void} onCloseNushi ぬしの知らせを閉じる（GD 225 章）
 * @property {(open: boolean) => void} onCloseHunger 満腹度の案内の窓を閉じる（open は続けて持ち物を開くか。GD 236 章）
 * @property {(index: number) => void} onFootChoose 足元の画面で選んだ（選択肢の番目）
 * @property {(index: number) => void} onPauseChoose 冒険中のメニューで選んだ（項目の番目。GD 198 章）
 * @property {() => void} onHold 指の長押しで説明を開いた（GD 244 章）
 * @property {() => void} onCancelAim 投げる向きの選択をやめる
 * @property {() => void} onCloseMap 全体マップの「閉じる」か地図の外を押した
 * @property {(index: number) => void} onWarp 全体マップで道しるべを選んだ（GD 53 章）
 * @property {(at: import("@kit/grid").Point) => void} onMapSpot 全体マップで、行き先になる印を押した（GD 257 章）
 * @property {(go: boolean) => void} onMapAnswer 印を押したときの窓で、飛ぶ・やめるを選んだ
 * @property {(ask: import("./title-asks.js").TitleAsk | null) => void} onTitleMenu タイトルの窓を開いた・閉じた（null）
 * @property {() => void} onStartOver 続きが消えることの確認で「はじめから」を選んだ
 * @property {() => void} onNewGame タイトルで「はじめる」か「はじめから」を選んだ
 * @property {() => void} onContinue タイトルで「続きから」を選んだ
 * @property {(name: string | null, look?: import("../data/hero-look.js").HeroLook) => void} onName 名前を決めた（null は戻る。GD 58 章）
 * @property {(input: import("../data/keys.js").KeyAction) => void} onInput パッド・ボタンの列・盤面のスワイプ（キー入力と同じ扱い）
 * @property {() => number | null} playTime 今の冒険のプレイ時間（秒。GD 65 章）
 * @property {() => void} onRetry 倒れて、最後に触れた道しるべからやり直す（GD 96 章）
 * @property {() => void} onGiveUp やり直さずに終わる
 * @property {ReturnType<typeof import("../input/expeditions.js").createExpeditionFlow>} expeditions クリア記録とストックの操作
 * @property {import("../input/order-pick.js").OrderPick} order 仲間の順番選び（GD 248 章）
 * @property {() => void} onTab 情報欄のタブを替えた
 * @property {() => readonly string[]} achieved 達成済みの実績の id
 * @property {() => readonly string[]} perksOff 効果を OFF にした実績の id
 * @property {(id: string) => void} onTogglePerk 実績の効果の ON / OFF を押した（GD 199 章）
 * @property {() => import("./achievements.js").Titles} titles 手に入れた称号と、名乗っている称号（GD 221 章）
 * @property {(id: string | null) => void} onWear 名乗る称号を選んだ（null は称号なし）
 * @property {() => void} onConfirm 終了画面をタップした、範囲を見たスキルの「使う」を押した
 */

export {};
