import { ImaggaAnalyzer } from './analyzers/ImaggaAnalyzer';
import { createApp } from './app';
import { ConfigError, loadConfig, type Config } from './config';

// Load backend/.env when it exists; in other setups the variables come from the environment.
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the variables already set in the environment.
}

let config: Config;
try {
  config = loadConfig(process.env);
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

const analyzer = new ImaggaAnalyzer(config.imagga);
const app = createApp(analyzer, { maxUploadSizeBytes: config.maxUploadSizeBytes });

app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`);
});
