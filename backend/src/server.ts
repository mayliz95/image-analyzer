import { ImaggaAnalyzer } from './analyzers/ImaggaAnalyzer';
import { createApp } from './app';

// Load backend/.env when it exists; in other setups the variables come from the environment.
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the variables already set in the environment.
}

const DEFAULT_PORT = 3000;

/** Reads an optional environment variable that must be a positive integer. */
function readPositiveInteger(name: string): number | undefined {
  const raw = process.env[name];
  if (!raw) {
    return undefined;
  }

  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    console.error(`${name} must be a positive integer.`);
    process.exit(1);
  }
  return value;
}

const apiKey = process.env.IMAGGA_API_KEY;
const apiSecret = process.env.IMAGGA_API_SECRET;

if (!apiKey || !apiSecret) {
  console.error(
    'Missing IMAGGA_API_KEY or IMAGGA_API_SECRET. Copy .env.example to .env and fill them in.',
  );
  process.exit(1);
}

const port = readPositiveInteger('PORT') ?? DEFAULT_PORT;
const maxUploadSizeMb = readPositiveInteger('MAX_UPLOAD_SIZE_MB');

const analyzer = new ImaggaAnalyzer({
  apiKey,
  apiSecret,
  language: process.env.IMAGGA_LANGUAGE,
  limit: readPositiveInteger('IMAGGA_TAG_LIMIT'),
});

const app = createApp(analyzer, {
  maxUploadSizeBytes: maxUploadSizeMb && maxUploadSizeMb * 1024 * 1024,
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
