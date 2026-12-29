export type SeedanceReference = {
  tag: string;
  role: 'identity' | 'environment' | 'motion' | 'camera' | 'style' | 'audio' | 'endpoint';
  description?: string;
};

export type SeedanceShotBrief = {
  intent: string;
  subject: string;
  action: string;
  endpoint: string;
  camera?: string;
  lighting?: string;
  sound?: string;
  references?: SeedanceReference[];
};

/** Thrown with a plain sentence that is safe to show to the user. */
export class SeedanceInputError extends Error {}

const MAX_FIELD = 1000;
const MAX_BEATS = 20;
const MAX_REFERENCES = 12;

// The input arrives as unchecked JSON, and a bad field would otherwise end up in a paid prompt as
// "undefined". Trailing full stops are dropped because the template adds its own.
function clean(value: unknown, name: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new SeedanceInputError(`Enter the ${name}.`);
  const text = value.trim().replace(/\.+$/, '');
  if (text.length > MAX_FIELD) throw new SeedanceInputError(`Keep the ${name} under ${MAX_FIELD} characters.`);
  return text;
}

const optional = (value: unknown, name: string, fallback: string) =>
  value === undefined || value === null || (typeof value === 'string' && !value.trim())
    ? fallback
    : clean(value, name);

function list(value: unknown, name: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) {
    throw new SeedanceInputError(`Provide ${name} as a list of at most ${max}.`);
  }
  return value;
}

export function compileSeedancePrompt(brief: SeedanceShotBrief): string {
  if (!brief || typeof brief !== 'object') throw new SeedanceInputError('Provide a shot brief.');
  const refs = (list(brief.references ?? [], 'references', MAX_REFERENCES) as SeedanceReference[])
    .map((ref) => `${ref.tag}=${ref.role}${ref.description ? ` (${ref.description})` : ''}`)
    .join('; ');
  return [
    `Directorial intention: ${clean(brief.intent, 'intent')}.`,
    `Subject: ${clean(brief.subject, 'subject')}.`,
    `One visible beat: ${clean(brief.action, 'action')}.`,
    `Camera: ${optional(brief.camera, 'camera', 'stable eye-level medium shot with one deliberate movement')}.`,
    `Light: ${optional(brief.lighting, 'lighting', 'natural motivated light consistent with the location')}.`,
    `Sound: ${optional(brief.sound, 'sound', 'specific diegetic ambience; no added music unless requested')}.`,
    `Endpoint: ${clean(brief.endpoint, 'endpoint')}.`,
    refs ? `Reference roles: ${refs}.` : '',
    'Keep the subject, action, camera movement, and endpoint coherent across the clip. Avoid generic cinematic adjectives and extra beats.',
  ].filter(Boolean).join(' ');
}

export type SeedanceSequence = {
  title: string;
  clips: Array<SeedanceShotBrief & { sceneId: string; order: number }>;
};

export function planSeedanceSequence(input: {
  title: string;
  intent: string;
  subject: string;
  beats: string[];
}): SeedanceSequence {
  const title = clean(input.title, 'title');
  const intent = clean(input.intent, 'intent');
  const subject = clean(input.subject, 'subject');
  const beats = list(input.beats, 'beats', MAX_BEATS).map((beat) => clean(beat, 'beat'));
  if (beats.length === 0) throw new SeedanceInputError('Add at least one beat.');
  return {
    title,
    clips: beats.map((action, index) => ({
      sceneId: `scene-${index + 1}`,
      order: index + 1,
      intent,
      subject,
      action,
      endpoint: index === beats.length - 1 ? 'resolve on the final story image' : 'end on a clear frame that can anchor the next clip',
    })),
  };
}

export function compileContinuation(input: {
  observedEnding: string;
  nextAction: string;
  endpoint: string;
  references?: SeedanceReference[];
}): string {
  return compileSeedancePrompt({
    intent: 'continue from the accepted footage without contradicting its final state',
    subject: input.observedEnding,
    action: input.nextAction,
    endpoint: input.endpoint,
    references: input.references,
  });
}
