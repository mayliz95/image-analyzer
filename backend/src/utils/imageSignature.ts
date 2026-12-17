// Only formats the AI provider (Imagga) was verified to process: it did not handle WebP or GIF.
export type SupportedImageType = 'image/jpeg' | 'image/png';

// The first bytes of a file ("magic numbers") tell what it really is, whatever its name says.
const SIGNATURES: { type: SupportedImageType; bytes: number[] }[] = [
  { type: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { type: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
];

/** Returns the image type of the file from its content, or undefined if it is not supported. */
export function detectImageType(buffer: Buffer): SupportedImageType | undefined {
  const match = SIGNATURES.find(({ bytes }) => bytes.every((byte, index) => buffer[index] === byte));
  return match?.type;
}
