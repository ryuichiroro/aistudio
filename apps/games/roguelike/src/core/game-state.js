// ゲーム状態・プレイヤー・action の型。型だけのファイルで、実行時には読み込まれない。使う側は reduce.js から引く。
/** @typedef {import("@kit/grid").Point} Point @typedef {import("@kit/grid").Dir} Dir */
/**
 * プレイヤー。
 * @typedef {object} Player
 * @property {number} x
 * @property {number} y
 * @property {number} level
 * @property {number} hp
 * @property {number} exp 累計経験値
 * @property {number} satiety 満腹度
 * @property {number} regen 自然回復の端数（REGEN.fullTurns たまると HP +1）
 * @property {import("./equipment.js").Equipment} equipment 装備（P9 で使う）
 * @property {import("./skills.js").Ailments} ail 敵のスキルによる状態異常（GD 16 章）
 * @property {import("./skills.js").Buff | null} buff 仲間のスキルによる能力アップ
 * @property {import("./skills.js").SkillSlot[]} skills 主人公のスキル（最大 HERO_SKILLS.max。GD 21 章）
 * @property {number} [luckUp] レベルアップで運が余分に伸びた分（GD 60 章）
 * @property {import("./allot.js").Allot} [allot] 能力ポイントを振った数（GD 172 章）
 * @property {string} [name] 決めた名前（GD 58 章。なければ「あなた」）
 * @property {import("./hero-synergy.js").Flow} [flow] 技のつながり（続けた回数・癒やしの高ぶり。GD 165・265 章）
 * @property {import("./skill-chain.js").Link} [link] 技つなぎのバフ（なければ無い。GD 265 章）
 * @property {string} [art] 覚えた大技の id（枠は使わない。GD 249.5）
 * @property {number} [artCd] 大技がまた使えるまでの残りのターン数（ないか 0 なら使える。GD 249.5）
 * @property {import("./beat.js").Beat} [beat] 群れの鼓動で増えている最大 HP（GD 249.5）
 * @property {number} [ward] 清めの風で、状態異常にかからない残りのターン数（GD 264 章）
 * @property {string[]} [passives] 身につけたパッシブの id（重ねた分だけ並ぶ。GD 47 章）
 */
/**
 * JSON にできるゲーム状態。
 * @typedef {object} GameState
 * @property {import("./choices.js").ClassPick[]} [classQueue]
 * @property {import("./allies.js").Offer[]} [offerQueue]
 * @property {number} seed 冒険のシード
 * @property {string} [adventureId] 結果を重複登録しないための冒険の識別子（GD 12.2）
 * @property {import("../data/heroes.js").HeroId} [hero] 選んだ主人公（冒険の間は変わらない。前の版の途中セーブには無く、特性・専用技・弱点もない。GD 249 章）
 * @property {import("../data/dungeons.js").DungeonId} [dungeon] ダンジョンの種類（通常なら無い。GD 188 章）
 * @property {number} rngState 乱数の状態（@kit/rng）
 * @property {number} floor 階
 * @property {number} turn 経過ターン
 * @property {"playing" | "dead" | "cleared"} status
 * @property {import("./dungeon.js").DungeonMap} map 階段は tiles の TILE.stairs
 * @property {number[]} seen 既知マップ（行優先、1 = 見たことがある）
 * @property {Player} player
 * @property {import("./monster.js").Monster[]} monsters 敵（出現順）
 * @property {import("./monster.js").Ally[]} allies 仲間（加わった順、最大 RECRUIT.maxAllies）
 * @property {import("./allies.js").Offer | null} offer 仲間に加わりたがっている個体（返事待ち。その間はほかの行動をしない）
 * @property {import("./allies.js").Offer | null} [bossOffer] 倒した大ボスの申し出（クリアしたあとの返事待ち。GD 184 章）と、出した回数 bossOffers、受けた持ち帰り候補 bossMate
 * @property {number} [bossOffers]
 * @property {import("./monster.js").Ally} [bossMate]
 * @property {import("./items.js").FloorItem[]} items 床のアイテム
 * @property {string[]} inventory 持ち物の枠（アイテム id、拾った順）
 * @property {number[]} [counts] 枠ごとの個数（GD 109 章。bag.js で読み書きする）
 * @property {number} recruitBonus この階の仲間率の加算（招き笛。P4 で使う）
 * @property {number} [nushiLure] この階でぬしの出現率に掛ける倍率（主寄せの香炉。階に入ると 1。GD 32 章）
 * @property {import("./midboss-guard.js").Mark[]} [marks] 中ボスが床に出した糸と花の芽（GD 34 章。階に入ると消える）
 * @property {number} [nushiScale] 開発用（?debug=nushi）にぬしの出現率に掛ける倍率（冒険の間ずっと）
 * @property {import("./waypoints.js").Waypoint[]} [waypoints] この階の道しるべ（GD 53 章）
 * @property {import("@kit/grid").Point[]} [chests] この階の、まだ開けていない宝箱（GD 108 章）
 * @property {import("@kit/grid").Point[]} [shrines] この階の、まだ触れていない授けの石（探索で手に入るパッシブ。GD 158 章）
 * @property {GameState | null} [checkpoint] 最後に触れた道しるべでの冒険（倒れたときに 1 度だけ戻る。GD 96 章）。まだ触れていなければ無く、やり直したあとは null
 * @property {import("./graves.js").Grave[]} [graves] この階の仲間の墓（GD 43 章。階に入ると消える）
 * @property {import("./monster.js").Ally | null} [fallen] いちばん最後に倒れた仲間（帰り鈴で呼び戻す。GD 40 章）
 * @property {import("./monster.js").Ally[]} [lost] 戦いで倒れて、まだ戻っていない仲間（道しるべでよみがえらせる。GD 59 章）
 * @property {boolean} [charm] なつき団子が効いているか（次に倒した普通の敵が必ず仲間になりたがる）
 * @property {number} nextId 次に出すモンスターの id
 * @property {number} kills 倒した数 @property {number} recruits 仲間にした数
 * @property {boolean} [hadAlly] true ならこの冒険で仲間がいた（ストックから連れて出発したときなど、recruits で分からない分だけ残す。GD 233 章）
 * @property {import("./quarry.js").Quarry} [quarry] けしかけた敵（なければ無い。階に入ると消える。GD 249.4）
 * @property {import("./hero-arts.js").ArtChoice} [artChoice] 大技を選ぶのを待っている（なければ無い。GD 249.5）
 * @property {import("./hero-arts.js").Encore} [encore] 専用技のあとの、大技の受付（なければ無い） @property {import("./hero-arts.js").Breath} [breath] 若葉の息吹の残り（なければ無い）
 * @property {number} [critStreak] 主人公の会心が続いている数（なければ 0。GD 245 章）
 * @property {number} [fuseUp] 実績で増えた、合成 1 回の上がり幅（GD 193 章） @property {string} [heroTitle] 実績で付いた主人公の称号（GD 194 章） @property {number} [allyRate] 実績で付いた、仲間全員の攻撃・防御の倍率（GD 195 章） @property {number} [supportRate] 実績で付いた、後ろからの援護のダメージの倍率（GD 260 章）
 * @property {number} [bossUnlock] 実績で解放した追加モンスターの弾（GD 205 章）
 * @property {string[]} log 古い順
 * @property {number} [logged] これまでにログへ足した行の数（今増えた行を数える。GD 228 章）
 * @property {boolean} [quiet] true ならログを残さない（画面のない自動プレイ用。遊びの結果は変わらない）
 * @property {import("./log.js").GameEvent[]} events 直前の reduce で起きた事実（演出の材料。reduce のたびに作り直す）
 * @property {import("./dungeon.js").Room | null} bossRoom ボスのいる部屋（最後の階だけ）
 * @property {boolean} [charted] true なら大ボスのいる階で地図のアイテムを使った（なければ無い。階に入ると消える。GD 254 章）
 * @property {Point[]} [reached] この階で主人公が一度着いた、階段・道しるべ・宝箱の場所（なければ無い。階に入ると消える。GD 257 章）
 * @property {boolean} bossMet ボス部屋に入ったか（入ったときの台詞は 1 回だけ）
 * @property {import("./dungeon.js").Room | null} midRoom 中ボスのいる部屋（階段の部屋。中ボスがいない階は null）と、その予兆を出したか omen（GD 26.5）
 * @property {boolean} omen
 * @property {import("./tactics.js").Retreat} retreat 主人公が敵から遠ざかった連続の数と撤退モードの残り（GD 26.6）
 * @property {number} [stuck] 仲間が誰も敵に近づけないターンが続いた数（GD 39 章）
 * @property {number} [tankSwapTurn] タンクが仲間と位置を交換した直近のターン
 * @property {boolean} stairsPrompt 階段に乗った直後の確認（進む / とどまる）を出しているか
 * @property {import("./buffs.js").Boost | null} boost 奮い立ち（残りターンと攻撃の倍率。自分と仲間に効く）
 * @property {import("./skills.js").SkillOffer | null} skillOffer 枠が埋まった主人公か仲間が新しいスキルを覚えようとしている（返事待ち）
 * @property {import("./level-choice.js").LevelChoice | null} [levelChoice] レベルアップで選ぶのを待っている選択肢（GD 47 章）
 * @property {import("./ally-class.js").AllyPick | null} [allyPick] 仲間のクラスかスキルを選ぶのを待っている（GD 157 章）
 * @property {boolean} [classLocked] true なら仲間のクラスがロック中（なければ解放済み。GD 220 章）
 * @property {string} theme この階の景色の id（data/themes。GD 22.2）
 * @property {number} [look] この階の景色の見た目違い（0 はもとの色。data/themes の themeKey）
 * @property {string[]} [pastThemes] この冒険で出た景色の id（同じ景色を二度出さない）
 * @property {Record<string, number>} [spawned] 種族 id → 出た数（多いほど次に出にくい。前の階の分は減らして持ち越す。GD 146 章）
 * @property {import("./boss-ai.js").Candle[]} candles ボス部屋の燭台（燭台のボスの階だけ。ほかは空。GD 25 章）
 * @property {Point[]} trail プレイヤーが通った跡（新しい順、最大 ALLY_MOVE.trailLength マス。階に入ると空）
 */
/**
 * @typedef {({ type: "move", dir: Dir, pickup?: boolean, bump?: boolean }
 *   | { type: "wait" }
 *   | { type: "descend" }
 *   | { type: "use", index: number, dir?: Dir, target?: "player" | number }
 *   | { type: "pickup", free?: boolean } | { type: "drop", index: number, count?: number } | { type: "swap", give: import("./footing.js").SwapGive } | { type: "wear", target?: "player" | number }
 *   | { type: "equip", index: number, target: "player" | number }
 *   | { type: "unequip", target: "player" | number, slot: import("./equipment.js").EquipSlot }
 *   | { type: "handOver", from: "player" | number, slot: import("./equipment.js").EquipSlot, to: "player" | number }
 *   | { type: "attack", id: number } | { type: "attack", dir: Dir }
 *   | { type: "recruit", accept: boolean, replace?: number, plan?: import("./fuse.js").FusePlan }
 *   | { type: "farewell", id: number } | { type: "eat", id: number } | import("./fuse.js").FuseAction
 *   | { type: "stay" } | { type: "nushiTold" }
 *   | { type: "learn", forget: number | null } | { type: "choose", index: number } | { type: "allot", points: import("./allot.js").Allot } | { type: "allyPick", index: number | null }
 *   | { type: "skillToggle", id: number } | { type: "tactic", id: number | null, tactic: import("../data/rules.js").Tactic }
 *   | { type: "skill", slot: number, dir?: Dir, target?: "player" | number, pickup?: boolean }
 *   | { type: "art", dir?: Dir, target?: number } | { type: "artPick", index: number }
   | { type: "warp", index: number } | { type: "mapWarp", x: number, y: number }
 *   | { type: "rest", ally?: number }
 *   | { type: "restart", seed: number }) & { noJoin?: boolean }} Action
 * noJoin は設定「仲間にしない」。true なら、その行動で出た仲間の申し出を窓を出さずに断る（どの行動にも載せられる。GD 258 章）。
 * move は乗った先のアイテムを自動で拾う（pickup: false なら拾わずにログで知らせる。GD 35.5）。敵のいるマスへの move は攻撃になる（bump: false なら何も起きず、ターンも使わない。GD 35.4）。
 * pickup は 1 ターン使う（free: true ならターンを使わない。乗った直後の確認で拾うとき。GD 35.5）。swap は足元のアイテムと手放すものを入れ替える（1 ターン。GD 26.3）。wear は足元の装備品を主人公がその場で装備する（ターンを使わない。GD 42 章）。
 * descend は階段の上でだけ、attack は id なら隣の見えている敵にだけ、dir ならその向きの隣へ（敵がいなければログだけでターンを使わない）、recruit は申し出があるときだけ（そのときはほかの行動は無効）、restart は冒険が終わったあとだけ有効。
 * recruit で満員のときに加えるなら replace（素材にする仲間の id）が要る。plan は受け継ぐ個体値とスキル（GD 177 章。なければ合成値だけ）。
 * use は index が FOOT_INDEX なら足元のアイテム。投げるアイテムなら dir が要り、装備品には使えない（equip で着ける）。use と skill の target は使う相手（1 人を回復するものなど。省けば主人公。GD 45 章）。equip / unequip はターンを使わない（GD 44 章。外せないときはログだけ）。handOver は着けている装備を渡すか入れ替える（ターンも持ち物の欄も使わない。GD 244 章）。
 * warp は灯した index 番目の道しるべへ仲間ごと飛ぶ（1 ターン。飛べないときは理由をログに出すだけ。GD 53 章）。
 * mapWarp は、一度着いた階段・道しるべ・宝箱の隣へ仲間ごと飛ぶ（1 ターン。飛べないときは理由をログに出すだけ。印のない所は無効。GD 257 章）。
 * rest は加護の残った道しるべの上で、みんなの HP を回復する。ally があれば、倒れたその id の仲間をよみがえらせる（1 ターン。GD 59 章）。
 * nushiTold はいま出ているぬしの知らせを読み終えた（ターンも乱数も進まない。知らせがなければ無効。知らせが残っていても、ほかの行動は止めない。GD 225 章）。
 * learn は仲間がスキルを覚えようとしているときだけ（そのときはほかの行動は無効。forget 番目を忘れて覚える、null なら覚えない）。skillToggle は id の仲間の「スキルを使う」を切り替える。tactic は id の仲間（null なら全員）の作戦を変える。どれもターンを使わない。
 * プレイヤーが眠っている間は、ターンを使う行動はどれも眠ったまま 1 ターン過ぎる。足止め中の移動（攻撃でないもの）は動けずに 1 ターン過ぎる。
 * skill は主人公の slot 番目のスキルを使う（1 ターン）。向きが要るスキルは dir が要る。踏み込む技の pickup は move と同じ。クールタイム中は無効、届く相手がいなければログだけでターンを使わない。
 * art は専用技のあとの受付中だけ、覚えた大技を使う（1 ターン。使えなければ理由をログに出すだけで、受付も残る。GD 249.5）。artPick は大技を選ぶ（ターンを使わない。待っている間はほかの行動は無効）。
 * descend は中ボスがいる間（階段の封印中）はログを出すだけでターンを使わない。stay は階段の確認を閉じる（ターンを使わない）。確認中にほかの行動をすると、確認を閉じてからその行動をする
 */
export {};
