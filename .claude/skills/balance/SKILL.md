---
name: balance
description: ローグライクのバランスを自動プレイで測り、調整の前と後を比べる。「バランスを測って」「難しさを比べて」などのときに使う。
argument-hint: "[調べたいこと]"
---

# /balance

- 試しは同じシードの比較で 200 回、目標の最終確認だけ 400 回
- 計測は別のターミナルで回し、結果のファイルを読む

PowerShell で、リポジトリのルートから

```powershell
npm run balance trial before        # 調整の前。200 回を .balance/before.json に残す
npm run balance trial after         # 調整の後。同じシードで回す
npm run balance trial hard 200 hard # 強敵ダンジョンを測る（3 つ目はダンジョンの id）
npm run balance trial first 200 normal locked # まっさらな保存データ（クラスのロックあり）で測る
npm run balance extend after 400    # 足りないシードだけを足して 400 回にする（条件と hero= は前と同じものを書く）
npm run balance trial blast 200 normal hero=A skill=detonate # 候補に出たら必ずその技を覚える（6 個埋まっていても入れ替える。hero= はなくてもよい。extend にも同じものを書く）
npm run balance trial chain 200 normal hero=A passive=chain # 候補に出たら必ずそのパッシブを選ぶ（使い方は skill= と同じ）
npm run balance arts a b            # hero= と art= を付けて測った 2 つの記録から、大技の強さと使い方を比べる
npm run balance compare before after  # 表を出し、.balance/before-after.json に残す
npm run balance                     # 最終確認。400 回を .balance/latest.json に残し、docs/BALANCE.md の自動の部分を作り直す
```

- 計測中は `src/` と `scripts/` を変えない。前の記録は、コードを変える前に取る
- 「差がある」だけを変化とみなす。「あるかもしれない」は項目が多いと偶然でも出るので、400 回で確かめる
- 目標は `apps/games/roguelike/scripts/balance-targets.js`、記録と分析は `docs/BALANCE.md`
