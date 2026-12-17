import { ImaggaAnalyzer } from './analyzers/ImaggaAnalyzer';
import { createApp } from './app';

// Load backend/.env when it exists; in other setups the variables come from the environment.
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the variables already set in the environment.
}

const PORT = 3000;

const apiKey = process.env.IMAGGA_API_KEY;
const apiSecret = process.env.IMAGGA_API_SECRET;

if (!apiKey || !apiSecret) {
  console.error(
    'Missing IMAGGA_API_KEY or IMAGGA_API_SECRET. Copy .env.example to .env and fill them in.',
  );
  process.exit(1);
}

const rawLimit = process.env.IMAGGA_TAG_LIMIT;
const limit = rawLimit ? Number(rawLimit) : undefined;

if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
  console.error('IMAGGA_TAG_LIMIT must be a positive integer.');
  process.exit(1);
}

const analyzer = new ImaggaAnalyzer({
  apiKey,
  apiSecret,
  language: process.env.IMAGGA_LANGUAGE,
  limit,
});

createApp(analyzer).listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
