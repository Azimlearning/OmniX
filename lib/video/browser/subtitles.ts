export interface Cue {
  start: number;
  end: number;
  text: string;
}

const TIME = String.raw`(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})`;
const TIMING = new RegExp(`${TIME}\\s*-->\\s*${TIME}`);

const seconds = ([hours, minutes, secs, fraction]: (string | undefined)[]) =>
  Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(secs) + Number(`0.${fraction}`);

// Style marks are dropped: the words and their times are what matters here.
const plain = (text: string) => text.replace(/<[^>]*>|\{[^}]*\}/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

function assCues(lines: string[]): Cue[] {
  return lines.flatMap((line) => {
    if (!line.startsWith('Dialogue:')) return [];
    const fields = line.slice('Dialogue:'.length).split(',');
    const [start, end] = [fields[1], fields[2]].map((value) => new RegExp(`^${TIME}$`).exec(value?.trim() ?? ''));
    if (!start || !end) return [];
    return [{ start: seconds(start.slice(1, 5)), end: seconds(end.slice(1, 5)), text: plain(fields.slice(9).join(',').replace(/\\N|\\n/g, '\n').replace(/\\h/g, ' ')) }];
  });
}

function srtCues(lines: string[]): Cue[] {
  const cues: Cue[] = [];
  for (let i = 0; i < lines.length; i++) {
    const time = TIMING.exec(lines[i]);
    if (!time) continue;
    const words: string[] = [];
    while (lines[i + 1]?.trim()) words.push(lines[++i]);
    cues.push({ start: seconds(time.slice(1, 5)), end: seconds(time.slice(5, 9)), text: plain(words.join('\n')) });
  }
  return cues;
}

/** Reads SRT, VTT and ASS files. */
export function parseSubtitles(file: string): Cue[] {
  const lines = file.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  const cues = lines.some((line) => line.startsWith('Dialogue:')) ? assCues(lines) : srtCues(lines);
  return cues.filter((cue) => cue.text && cue.end > cue.start);
}
