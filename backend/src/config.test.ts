import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config';

const credentials = { IMAGGA_API_KEY: 'key', IMAGGA_API_SECRET: 'secret' };

describe('loadConfig', () => {
  it('uses the defaults when only the credentials are set', () => {
    expect(loadConfig(credentials)).toEqual({
      port: 3000,
      maxUploadSizeBytes: undefined,
      imagga: {
        apiKey: 'key',
        apiSecret: 'secret',
        language: undefined,
        limit: undefined,
        timeoutMs: undefined,
      },
    });
  });

  it('reads every optional variable', () => {
    const config = loadConfig({
      ...credentials,
      PORT: '4000',
      MAX_UPLOAD_SIZE_MB: '2',
      IMAGGA_LANGUAGE: 'es',
      IMAGGA_TAG_LIMIT: '5',
      IMAGGA_TIMEOUT_MS: '45000',
    });

    expect(config).toEqual({
      port: 4000,
      maxUploadSizeBytes: 2 * 1024 * 1024,
      imagga: {
        apiKey: 'key',
        apiSecret: 'secret',
        language: 'es',
        limit: 5,
        timeoutMs: 45_000,
      },
    });
  });

  it('treats empty optional variables as not set', () => {
    const config = loadConfig({ ...credentials, PORT: '', MAX_UPLOAD_SIZE_MB: '', IMAGGA_TAG_LIMIT: '' });

    expect(config.port).toBe(3000);
    expect(config.maxUploadSizeBytes).toBeUndefined();
    expect(config.imagga.limit).toBeUndefined();
  });

  it.each([
    ['both credentials are missing', {}],
    ['the key is missing', { IMAGGA_API_SECRET: 'secret' }],
    ['the secret is missing', { IMAGGA_API_KEY: 'key' }],
    ['the key is empty', { IMAGGA_API_KEY: '', IMAGGA_API_SECRET: 'secret' }],
  ])('fails when %s', (_case, env) => {
    expect(() => loadConfig(env)).toThrow(ConfigError);
    expect(() => loadConfig(env)).toThrow(/IMAGGA_API_KEY or IMAGGA_API_SECRET/);
  });

  describe.each(['PORT', 'MAX_UPLOAD_SIZE_MB', 'IMAGGA_TAG_LIMIT', 'IMAGGA_TIMEOUT_MS'])(
    '%s',
    (name) => {
      it.each(['abc', '0', '-1', '1.5'])('rejects "%s"', (value) => {
        const env = { ...credentials, [name]: value };

        expect(() => loadConfig(env)).toThrow(ConfigError);
        expect(() => loadConfig(env)).toThrow(`${name} must be a positive integer.`);
      });
    },
  );

  describe('MAX_UPLOAD_SIZE_MB ceiling', () => {
    it('accepts the maximum of 10 MB', () => {
      const config = loadConfig({ ...credentials, MAX_UPLOAD_SIZE_MB: '10' });

      expect(config.maxUploadSizeBytes).toBe(10 * 1024 * 1024);
    });

    it('rejects anything above the maximum', () => {
      const env = { ...credentials, MAX_UPLOAD_SIZE_MB: '11' };

      expect(() => loadConfig(env)).toThrow(ConfigError);
      expect(() => loadConfig(env)).toThrow('MAX_UPLOAD_SIZE_MB must not be greater than 10.');
    });
  });

  describe('IMAGGA_TIMEOUT_MS ceiling', () => {
    it('accepts the maximum of 120000 ms', () => {
      const config = loadConfig({ ...credentials, IMAGGA_TIMEOUT_MS: '120000' });

      expect(config.imagga.timeoutMs).toBe(120_000);
    });

    it('rejects anything above the maximum', () => {
      const env = { ...credentials, IMAGGA_TIMEOUT_MS: '120001' };

      expect(() => loadConfig(env)).toThrow(ConfigError);
      expect(() => loadConfig(env)).toThrow('IMAGGA_TIMEOUT_MS must not be greater than 120000.');
    });
  });
});
