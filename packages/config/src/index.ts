export interface AppConfig {
  readonly name: string;
  readonly version: string;
  readonly port: number;
}

export interface Config {
  readonly app: AppConfig;
  readonly env: string;
  readonly isDev: boolean;
  readonly isProd: boolean;
  readonly log: {
    readonly level: string;
  };
  readonly api: {
    readonly baseUrl: string;
    readonly timeout: number;
  };
}

function loadConfig(): Config {
  const env = process.env['NODE_ENV'] ?? 'development';
  return {
    app: {
      name: process.env['APP_NAME'] ?? 'meridian',
      version: process.env['APP_VERSION'] ?? '0.1.0',
      port: Number(process.env['APP_PORT'] ?? '4000'),
    },
    env,
    isDev: env === 'development',
    isProd: env === 'production',
    log: {
      level: process.env['LOG_LEVEL'] ?? (env === 'production' ? 'info' : 'debug'),
    },
    api: {
      baseUrl: process.env['API_BASE_URL'] ?? 'http://localhost:4000',
      timeout: Number(process.env['API_TIMEOUT'] ?? '30000'),
    },
  };
}

export const config: Config = loadConfig();
