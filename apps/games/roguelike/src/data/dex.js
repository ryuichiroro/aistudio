// 図鑑（GD 31 章）: 保存の設定、画面の文言、種族の説明文。種族を足したら DEX_DESC に 1 行足す（なければ「説明はまだない」と出る）。

/** 図鑑の保存先のキーとデータの形の版（冒険の途中セーブとは別。倒れても消えない） */
export const DEX_STORE = Object.freeze({ key: "aistudio.roguelike.dex", version: 1 });

/** 種族 id → 説明文 @type {Readonly<Record<string, string>>} */
export const DEX_DESC = Object.freeze({
  mokori: "丸い毛玉。ころころ転がって近づき、ぶつかってくる。人なつこく、仲間になりやすい。",
  tsunousa: "額の角で突いてくる、よく跳ねる獣。打たれ弱いが一撃が鋭い。",
  karatoge: "棘だらけの甲羅を背負う虫。足は遅いが、まともに叩いても刃が通りにくい。",
  hibachi: "体に熱をためて飛ぶ羽虫。すばしこく、火の粉をまき散らす。",
  tsuchikure: "土の塊から生まれた小さな人形。重く、遅く、そして固い。",
  kazekiri: "刃のような翼で風を切る鳥。深い階の空気を裂いて、あっという間に迫る。",
  nemuritake: "苔の洞窟で眠る茸。近づくと目を覚まし、眠りを誘う胞子を吐く。",
  tsutamaki: "意思を持って動くツタの塊。足に絡みついて、獲物をその場に縫いとめる。",
  potari: "遺跡の水たまりから生まれる小さなしずく。1 体は弱いが、群れで寄ってくる。",
  kaimoguri: "水たまりに潜む貝。殻を閉じて眠っているが、起こすと手ごわい。",
  togemi: "棘の実をつける株。根を張って動かず、近づく者に実を飛ばす。",
  kirabane: "水晶の羽を持つ虫。羽に光をためて、離れたところから撃ってくる。",
  kageboushi: "水晶に映った影が抜け出したもの。とても速いが、光に当たるともろい。",
  yakeiwa: "溶岩の裂け目に転がる焼けた岩。岩のふりをして眠り、通りかかる者を待つ。",
  hitodamari: "鬼火が寄り集まったかたまり。追い詰められると、ふっと逃げていく。",
  hyougaeru: "氷をまとうカエル。口からつららを飛ばし、近づかせない。",
  yukifukuro: "雪色のフクロウ。音もなく飛び、傷を負うとすぐに距離を取る。",
  shimonoke: "霜をまとう大きな獣。かみつかれると体が凍え、足が止まる。",
  karayoroi: "中身のない甲冑。古城をさまよい、のぞき穴の奥だけが光っている。",
  yorubasa: "古城の闇に棲むコウモリ。いつも群れで飛び、四方から噛みつく。",
  nehori: "大きな爪で根を掘り、かじって暮らす小さな獣。1 匹見つけたら、近くに何匹もいる。",
  neishi: "根に抱かれて動き出した小石。力は弱いが硬く、根を踏ん張って少しも退かない。",
  shidagakure: "丸まったシダの葉。茸の灯りの下で眠り、起こした者の足に葉をからませる。",
  tsuyukurage: "宙をただよう露のかたまり。動きは遅いが、離れたところから露の玉をはじいてくる。",
  sunamori: "砂が集まってできた神殿の番兵。ひどく遅いが、振り下ろす腕はとても重い。",
  karehane: "枯れ枝のような羽の鳥。目で追えないほど速いが、軽く触れただけで折れてしまう。",
  kokehiyo: "苔玉から足が生えたような小鳥。頭の芽が自慢で、つつかれて痛むとあわてて逃げ出す。",
  tomoshimushi: "おしりに灯りをともす羽虫。戦いは苦手だが、その灯りに照らされた仲間は傷がふさがる。",
  dorome: "泥の底からこちらを見つめる一つ目。触れると、にじんだ毒がなかなか抜けない。",
  harisui: "背中に水晶の針を背負って歩く石。硬い体で仲間の前に立ち、守りを固める。",
  sunabasami: "砂の中で獲物を待つ大あごの虫。はさんだ相手の命を吸い、自分の傷を癒やす。",
  homurao: "炎の尾を引いて駆ける獣。裂け目の熱を浴びるほど、足が速くなるという。",
  uzuhebi: "とぐろの中に渦を飼うヘビ。渦をぶつけられると、踏ん張っても押し流される。",
  honekatari: "歯を鳴らして昔話を語る頭の骨。話を最後まで聞かない者には、骨が飛んでくる。",
  kuchibana: "花の真ん中が大きな口になっている。ゆっくり近づき、かみついて命をすする。",
  rouzuka: "溶けて積もったろうそくに宿った霊。消えかけの火を、通る者の命で継ぎ足そうとする。",
  nejimaru: "ぜんまいで動く小さな機械。1 台では頼りないが、いつも何台かで連れ立っている。",
  horikarakuri: "持ち主が去っても坑道を掘りつづける機械。ドリルの前に立つ者は、岩と見分けてもらえない。",
  naoshigani: "壊れたものを見つけては直して回るカニ形の機械。敵の群れに混ざっていると、戦いがとても長引く。",
  miharime: "宙に浮かぶ大きなレンズ。目が合うと警告もなく、まっすぐ熱線を撃ってくる。",
  tetsumori: "胸に炉を抱えた鉄の番人。火を落として眠っているが、近づくと蒸気を吹いて立ち上がる。",
  wakaremochi: "階段を守る大きな餅。ちぎってもちぎっても、もちはもち。",
  yobigane: "目のある金の釣鐘。鳴るたびに、どこからか手下が集まってくる。",
  yuragi: "揺らめく影の火。つかまえようとすると、するりと逃げて矢を射る。",
  itomakigumo: "階段の部屋に巣を張る大グモ。足もとの糸に気づかないと、動けなくなる。",
  tsuzurabake: "癒し草のふりをして待つ葛籠の化け物。拾おうと手を伸ばした者を、ふたで噛む。",
  utsushimi: "磨かれた石の鏡。正面から来た攻撃を、そのまま映して返す。",
  marunomigame: "なんでも丸のみにする大きなカメ。床のものを食べるほど強くなり、仲間まで飲み込む。",
  hanamori: "花の芽を守る番人。芽が咲くたびに、その命をもらって傷を癒やす。",
  ashimoguri: "土の中を泳ぐ獣。潜っている間は刃が届かず、足もとから飛び出してくる。",
  futatsukage: "いつも 2 つの姿で現れる影。片方は影なので、いくら斬っても手応えがない。",
  tamezuchi: "大きな鎚を持つ岩の番人。力をためきると、部屋ごと打ち砕く。",
  ayatsuriko: "糸を操る人形使い。仲間に糸をかけ、こちらへ牙をむかせる。",
  ooguro: "三重の鋼の殻をまとう甲虫の王。突進をかわされると壁に激突し、殻が 1 枚ずつはがれる。",
  ooguro2: "重い殻を脱ぎ捨て、緋色の翅を広げたグロガネス。守りを捨てたかわりに、突進が止まらない。",
  nagihara: "嵐を呼ぶ翼の王。部屋じゅうに風を吹かせ、追い詰められると天井へ舞い上がる。",
  nagihara2: "嵐で羽根が全部抜け、まんまるの綿毛になったヴィンナギ。本人は怒っているが、とてもふわふわ。",
  mayunonushi: "冠のような繭に包まれた蛾の王。固い繭の中から、次々に卵を産み落とす。",
  mayuqueen: "羽化したマユラギアが女王の冠を戴いた姿。鱗粉で辺りを曇らせ、卵を産み続ける。",
  mayunonushi2: "繭を破って羽化したマユラギア。軽やかに部屋を飛び回り、狙いを定めさせない。",
  sumikui: "闇と煤の王。部屋を真っ暗にし、燭台の灯りをすべて浴びると、まぶしさにひるむ。",
  sumikui2: "飢えのあまり、体じゅうが口になったノクスミ。灯りも影も、区別せずに喰らう。",
});

/** 図鑑の画面の文言 */
export const DEX_TEXT = Object.freeze({
  title: "図鑑",
  open: "図鑑",
  close: "閉じる",
  back: "一覧へ",
  all: "すべて",
  /** 上の切り替え（GD 69 章） */
  tabs: Object.freeze({ monster: "モンスター", weapon: "武器", armor: "防具", accessory: "装飾", item: "アイテム" }),
  /** @param {number} got @param {number} total */
  itemProgress: (got, total) => `手に入れた ${got} / ${total}（${total > 0 ? Math.floor((got / total) * 100) : 0}%）`,
  /** @param {string | null} name ふつうなら null */
  rarity: (name) => `レア度: ${name ?? "ふつう"}`,
  /** @param {number} floor */
  fromFloor: (floor) => `見つかる所: ${floor}F から`,
  fromNushi: "見つかる所: ぬしを倒すと落とす",
  unknown: "？？？",
  noDesc: "説明はまだない。",
  /** @param {number} seen @param {number} total */
  progress: (seen, total) => `見つけた ${seen} / ${total}（${total > 0 ? Math.floor((seen / total) * 100) : 0}%）`,
  forms: Object.freeze({ normal: "通常", shiny: "色違い", nushi: "ぬし" }),
  /** @param {string} name */
  lineage: (name) => `系統: ${name}`,
  /** @param {string} names */
  themes: (names) => `出てくる景色: ${names}`,
  themesNone: "出てくる景色: 決まっていない",
  /** @param {number} n */
  seenMark: (n) => (n > 0 ? "○" : "－"),
  /** @param {string} form @param {number} seen @param {number} defeated @param {number} recruited */
  formRow: (form, seen, defeated, recruited) => `${form}: 見つけた ${seen > 0 ? "○" : "－"}　倒した ${defeated}　仲間にした ${recruited}`,
  /** @param {string} names */
  skills: (names) => `見たことのあるスキル: ${names}`,
  skillsNone: "見たことのあるスキル: まだない",
  /** @param {string | null} rank */
  bestRank: (rank) => `仲間にした中での最高ランク: ${rank ?? "－"}`,
  bossTag: "ボス",
  /** @param {number} met @param {number} defeated @param {number | null} best */
  bossRow: (met, defeated, best) => `出会った ${met} 回　倒した ${defeated} 回　いちばん短い撃破 ${best === null ? "－" : `${best} ターン`}`,
  /** 一覧の項目の名前（見つけていない種族は ？？？） @param {string} name @param {boolean} seen */
  itemName: (name, seen) => (seen ? name : "？？？"),
});
