import { describe, expect, it } from 'vitest';
import { detectImageType } from './imageSignature';

const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const gifBytes = Buffer.from('GIF89a-rest');
const webpBytes = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP'),
]);

describe('detectImageType', () => {
  it('recognizes a JPEG by its signature', () => {
    expect(detectImageType(jpegBytes)).toBe('image/jpeg');
  });

  it('recognizes a PNG by its signature', () => {
    expect(detectImageType(pngBytes)).toBe('image/png');
  });

  it('does not recognize formats the AI provider cannot process, like WebP and GIF', () => {
    expect(detectImageType(webpBytes)).toBeUndefined();
    expect(detectImageType(gifBytes)).toBeUndefined();
  });

  it('does not recognize plain text', () => {
    expect(detectImageType(Buffer.from('just some text'))).toBeUndefined();
  });

  it('does not recognize an empty or too short file', () => {
    expect(detectImageType(Buffer.alloc(0))).toBeUndefined();
    expect(detectImageType(Buffer.from([0xff, 0xd8]))).toBeUndefined();
  });
});
