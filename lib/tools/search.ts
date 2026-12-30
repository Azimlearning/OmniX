import type { GalleryTool } from './types';

// The words people use for a job when they do not know what the tool is called.
const SYNONYMS: Record<string, string> = {
  merge: 'combine join together append',
  split: 'separate divide cut break',
  compress: 'shrink smaller reduce size optimise optimize email',
  protect: 'password lock encrypt secure',
  unlock: 'password remove decrypt open',
  redact: 'black out blackout hide censor erase remove text',
  ocr: 'scan scanned text recognition searchable read',
  sign: 'signature certificate esign',
  'add-image': 'signature logo stamp picture',
  'add-text': 'write type annotate note',
  word: 'docx doc convert',
  excel: 'xlsx xls spreadsheet table convert',
  powerpoint: 'pptx ppt slides convert',
  image: 'jpg jpeg png photo picture convert',
  'image-to-pdf': 'jpg jpeg png photo picture convert',
  'office-to-pdf': 'word docx excel xlsx powerpoint pptx convert',
  'extract-pages': 'pull out keep select',
  'remove-pages': 'delete',
  'remove-blank-pages': 'delete empty',
  'remove-images': 'delete pictures photos',
  'remove-annotations': 'delete comments highlights',
  reorder: 'rearrange move sort organise organize',
  rotate: 'turn sideways upside down',
  crop: 'trim margins',
  sanitize: 'clean metadata private hidden',
  metadata: 'author title properties',
  'form-fill': 'fill in form',
  'page-numbers': 'numbering',
  'multi-page-layout': 'print several per sheet nup booklet',
  desaturate: 'black and white greyscale grayscale grey',
  compare: 'difference diff changes',
  analyze: 'summarise summarize translate question chat ai',
  repair: 'fix broken corrupted damaged',
};

/** Tools whose name, description or everyday synonyms contain every word typed. Best match first. */
export function searchTools<T extends GalleryTool>(tools: T[], query: string): T[] {
  const words = query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word && word !== 'pdf' && word !== 'to');
  if (!words.length) return tools;
  return tools
    .map((tool) => {
      const title = tool.title.toLowerCase();
      const rest = `${tool.description} ${SYNONYMS[tool.id] ?? ''}`.toLowerCase();
      let score = 0;
      for (const word of words) {
        if (title.includes(word)) score += 3;
        else if (` ${SYNONYMS[tool.id] ?? ''}`.includes(` ${word}`)) score += 2;
        else if (rest.includes(word)) score += 1;
        else return { tool, score: 0 };
      }
      return { tool, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.tool);
}
