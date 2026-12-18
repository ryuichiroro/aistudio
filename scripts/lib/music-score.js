import { notesBetween, parseTrack, songLength } from "@kit/sound";

const PITCHES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const midi = (freq) => Math.round(69 + 12 * Math.log2(freq / 440));
const pitch = (note) => `${PITCHES[note % 12]}${Math.floor(note / 12) - 1}`;

function melody(song) {
  const tracks = song.tracks.map((track) => parseTrack(track.notes));
  const steps = songLength(tracks);
  const notes = notesBetween(tracks[0], steps, 0, steps).filter(({ freq }) => freq > 0);
  const pitches = notes.map(({ freq }) => midi(freq));
  const size = (song.stepsPerBeat ?? 4) * 4;
  const bars = Array.from({ length: Math.ceil(steps / size) }, (_, i) => notes.flatMap((note, n) => {
    const local = note.step - i * size;
    return local >= 0 && local < size ? [[local, note.length, pitches[n]]] : [];
  }));
  const signature = bars.map((bar) => JSON.stringify(bar));
  const motif = new Set(notes.slice(0, -4).map((_, i) =>
    notes.slice(i, i + 5).map((note, j) => `${note.step - notes[i].step}/${note.length}/${pitches[i + j] - pitches[i]}`).join(" ")));
  const repeatInTheme = signature.slice(0, 4).filter((bar, i) => bar === signature[i + 4]).length;
  const bottom = Math.min(...pitches);
  const top = Math.max(...pitches);
  return { bars: bars.length, uniqueBars: new Set(signature).size, repeatInTheme,
    range: pitches.length ? [pitch(bottom), pitch(top)] : [], semitones: pitches.length ? top - bottom : 0, motif };
}

/**
 * 主旋律の音域、小節の完全一致、全曲の5音モチーフの一致率を計算する。
 * @param {{ id: string, song: import("@kit/sound").Song }[]} entries
 */
export function scoreMusic(entries) {
  const rows = entries.map(({ id, song }) => ({ id, ...melody(song) }));
  const similarity = [];
  for (const [i, one] of rows.entries()) {
    for (const other of rows.slice(i + 1)) {
      const common = [...one.motif].filter((motif) => other.motif.has(motif)).length;
      if (common) similarity.push({ a: one.id, b: other.id, common,
        jaccard: common / (one.motif.size + other.motif.size - common) });
    }
  }
  similarity.sort((a, b) => b.jaccard - a.jaccard);
  return { melodies: Object.fromEntries(rows.map(({ id, motif, ...row }) => [id, { ...row, motifs: motif.size }])), similarity };
}
