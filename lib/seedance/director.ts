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

export function compileSeedancePrompt(brief: SeedanceShotBrief): string {
  const refs = (brief.references ?? [])
    .map((ref) => `${ref.tag}=${ref.role}${ref.description ? ` (${ref.description})` : ''}`)
    .join('; ');
  return [
    `Directorial intention: ${brief.intent}.`,
    `Subject: ${brief.subject}.`,
    `One visible beat: ${brief.action}.`,
    `Camera: ${brief.camera ?? 'stable eye-level medium shot with one deliberate movement'}.`,
    `Light: ${brief.lighting ?? 'natural motivated light consistent with the location'}.`,
    `Sound: ${brief.sound ?? 'specific diegetic ambience; no added music unless requested'}.`,
    `Endpoint: ${brief.endpoint}.`,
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
  return {
    title: input.title,
    clips: input.beats.map((action, index) => ({
      sceneId: `scene-${index + 1}`,
      order: index + 1,
      intent: input.intent,
      subject: input.subject,
      action,
      endpoint: index === input.beats.length - 1 ? 'resolve on the final story image' : 'end on a clear frame that can anchor the next clip',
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
