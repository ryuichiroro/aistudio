# @kit/sound

Web Audio API でその場で合成する効果音と、音符データからループ再生する BGM（音声ファイルを使わない）。

- 音符データ（純粋関数）
  - トラックは空白区切りの音符: `C4`・`F#3:2`・`Bb5:4`・`r:2`（休符）・`x`（ノイズ）・太鼓 `k` 大太鼓 `s` 小太鼓 `t` 低い太鼓 `h` 閉じた金物 `o` 開いた金物 `c` 手拍子 `p` 手太鼓の高い音 `b` 心音のような深い低音 `m` 重い金属の打撃 `z` 雷。`:数` は長さ（ステップ、既定 1）、`|` は無視
  - `noteFrequency(name): number` … 音名 → Hz（A4 = 440）
  - `parseTrack(text): { notes: { step, length, freq }[], length }` … 解釈（ノイズの freq は 0）
  - `songLength(parsedTracks): number` … 曲 1 周のステップ数（最長のトラック。短いトラックは曲の中で繰り返す）
  - `notesBetween(parsed, loop, from, to): Note[]` … [from, to) で鳴り始める音符（曲はループし、step は通しの番号）
  - `stepSeconds(bpm, stepsPerBeat = 4): number`
- 設定（純粋関数）
  - `isSoundSettings(v): boolean` … `{ bgm: { volume 0〜1, muted }, se: {…}, pauseOnBlur? }` の形か（保存値の検査に）
  - `effectiveVolume({ volume, muted }): number`
- バックグラウンド
  - `shouldPause({ visible, focused, pauseOnBlur }): boolean` … 見えていなければ止める。pauseOnBlur ならフォーカスが外れても止める
  - `watchPage(onChange, { doc?, win? }): () => void` … visibilitychange・blur・focus・pagehide・pageshow で `{ visible, focused }` を知らせる（最初に 1 回）。返り値で見張りをやめる
- `createSound({ createContext?, nav? })` … 鳴らす係。クリックやキー入力の中で `unlock()` を呼ぶ。初回は音声を作り、以降はブラウザが音声を止めていれば再開を試す（鳴っていれば何もしない）
  - `unlock({ recreate: true })` … 「この操作で作り直してよい」。音の時計が止まったままのときだけ作り直し、再生中の曲の位置と音量設定を引き継ぐ。AudioContext を作ったときは `true`
  - `status()` … 確認用の今の様子 `{ state, time, session, song, volume, duck, fade, recreated }`
  - `setSettings(settings)` / `playEffect(tones, delayMs = 0, { solo?, duck? })` / `stopEffect(solo, fadeMs = 80)` / `playMusic(song, { fadeMs?, onEnd? })` / `stopMusic({ fadeMs? })` / `ready()` … fadeMs で前の曲をフェードアウトしつつ次の曲をフェードイン。onEnd を渡すと 1 周だけ流し、終わったら呼ぶ（音の時計で測り、一時停止中は進まない。その中で次の曲を流す）
- `applyAudioSession(settings, nav?)` / `audioSessionType(nav?)` … 音が出る設定なら `navigator.audioSession.type` を "playback"（iPhone のマナーモードでも鳴る）、両方出なければ "ambient"。対応していなければ何もしない。createSound は `setSettings` と AudioContext を作る前に自分で呼ぶ
- `fadeLevel(elapsedMs, fadeMs, "in" | "out"): number` … フェードの音量（0〜1、直線。fadeMs ≤ 0 なら終わった値）
  - `setPaused(bool)` / `paused()` … 一時停止（AudioContext ごと止めるので BGM は続きから。止めている間の効果音は捨てる）
  - Song: `{ bpm, stepsPerBeat?, tracks: { wave, notes, volume?, 楽器の形? }[] }`、wave は square / triangle / sawtooth / sine / noise / drum（太鼓だけのトラック）
  - 楽器の形（どれも省ける）: `attack` `decay` `sustain` `release`（秒・割合）、`cutoff`（明るさ Hz）、`vibrato` `detune`（セント）、`pan`（−1〜1）、`echo`（残響 0〜1）
- `createMix(ctx, out, tracks, stepSecs)` / `playNote(ctx, out, spec, note, when, length, noiseBuffer)` / `createNoiseBuffer(ctx)` … 上の曲のミックス・音符・固定ノイズ（OfflineAudioContext での確認にも使える）
  - Tone: `{ wave, freq, freqEnd?, at?, duration, volume?, decay?, attack?, cutoff? }`（時間はミリ秒。decay は鳴り始めから消えていく。playEffect の solo は、前の solo の音を消してから鳴らす。文字列なら同じ名前どうしだけで消し、stopEffect で止められる。duck は鳴っている間だけ BGM を下げる割合で、終われば必ず戻る。attack は立ち上がり、cutoff は音色を丸める周波数。freqEnd で音程を滑らせる。ノイズの freq は低域通過）
- `effectMs(tones): number` … 効果音の長さ（ミリ秒）

## 例
```js
import { createSound } from "@kit/sound";
const sound = createSound();
addEventListener("click", () => sound.unlock());
sound.playMusic({ bpm: 120, tracks: [{ wave: "square", notes: "C5:2 E5:2 G5:4" }, { wave: "triangle", notes: "C3:4 G2:4" }] });
sound.playEffect([{ wave: "square", freq: 880, freqEnd: 440, duration: 80 }]);
```

## メモ
- BGM は 50ms ごとに 0.25 秒先まで予約する。処理が詰まって過ぎた音は鳴らさず、今の位置から続ける
- フェードアウト中の曲も、消えるまで予約を続ける。フェードも片付けも音の時計で測る（src/playback.js）
- 音の時計は、一時停止していない間に 0.4 秒ごとに測り、2 回続けて進まなければ「止まっている」とみなす（src/recovery.js）。Safari では state が running のまま時計が止まり、無音になることがある
- 乱数は使わない（ノイズの波形は固定の式）。曲選びなどは使う側が自分の乱数で行う
