const DEFAULT_PORT = 3000;
const BYTES_PER_MB = 1024 * 1024;

export interface Config {
  port: number;
  /** Undefined means "use the route's default limit". */
  maxUploadSizeBytes: number | undefined;
  imagga: {
    apiKey: string;
    apiSecret: string;
    language: string | undefined;
    limit: number | undefined;
  };
}

/** The environment is missing a value or holds an invalid one; the message says which. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

/** Reads an optional variable that must be a positive integer. */
function readPositiveInteger(env: NodeJS.ProcessEnv, name: string): number | undefined {
  const raw = env[name];
  if (!raw) {
    return undefined;
  }

  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    throw new ConfigError(`${name} must be a positive integer.`);
  }
  return value;
}

/** Builds the typed configuration from the environment variables, or throws a ConfigError. */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const apiKey = env.IMAGGA_API_KEY;
  const apiSecret = env.IMAGGA_API_SECRET;

  if (!apiKey || !apiSecret) {
    throw new ConfigError(
      'Missing IMAGGA_API_KEY or IMAGGA_API_SECRET. Copy .env.example to .env and fill them in.',
    );
  }

  const maxUploadSizeMb = readPositiveInteger(env, 'MAX_UPLOAD_SIZE_MB');

  return {
    port: readPositiveInteger(env, 'PORT') ?? DEFAULT_PORT,
    maxUploadSizeBytes: maxUploadSizeMb && maxUploadSizeMb * BYTES_PER_MB,
    imagga: {
      apiKey,
      apiSecret,
      language: env.IMAGGA_LANGUAGE || undefined,
      limit: readPositiveInteger(env, 'IMAGGA_TAG_LIMIT'),
    },
  };
}
