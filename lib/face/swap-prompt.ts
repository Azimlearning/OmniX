// General photo editing models do the swap, so the instruction has to say which photo is which.
export const SWAP_PROMPT = [
  'The first image is the base photo. The second image shows a face.',
  'Edit the base photo so the main person in it has the face from the second image.',
  'Match the identity closely: eyes, nose, mouth, eyebrows, jaw, skin tone and any facial hair or glasses from the second image.',
  'Keep everything else in the base photo exactly as it is: pose, head angle, expression, hair, body, clothes, background, framing and lighting.',
  'Blend the skin naturally so it looks like one real photograph. Return one image. Do not place the photos side by side.',
].join(' ');
