export interface Logger {
  debug: (msg: unknown, ...args: unknown[]) => void;
  info: (msg: unknown, ...args: unknown[]) => void;
  warn: (msg: unknown, ...args: unknown[]) => void;
  error: (msg: unknown, ...args: unknown[]) => void;
  fatal: (msg: unknown, ...args: unknown[]) => void;
  child: (bindings: Record<string, unknown>) => Logger;
}

export interface CreateLoggerOptions {
  readonly service: string;
  readonly environment?: string;
  readonly level?: string;
  readonly pretty?: boolean;
}

function createLevel(level: string, logFn: (msg: string, ...args: unknown[]) => void) {
  return (msg: unknown, ...args: unknown[]) => {
    const message = typeof msg === 'string' ? msg : JSON.stringify(msg);
    logFn(`[${level.toUpperCase()}] ${message}`, ...args);
  };
}

export async function createLogger(options: CreateLoggerOptions): Promise<Logger> {
  const levels = ['fatal', 'error', 'warn', 'info', 'debug'];
  const configuredLevel = options.level ?? 'info';
  const minIdx = levels.indexOf(configuredLevel);

  const baseLogFn = (msg: string, ...args: unknown[]) => {
    if (options.pretty) {
      console.log(`${new Date().toISOString()} [${options.service}] ${msg}`, ...args);
    } else {
      console.log(JSON.stringify({ timestamp: new Date().toISOString(), service: options.service, msg, args }));
    }
  };

  const logger: Logger = {
    debug: (msg, ...args) => {
      if (minIdx >= levels.indexOf('debug')) createLevel('debug', baseLogFn)(msg, ...args);
    },
    info: (msg, ...args) => {
      if (minIdx >= levels.indexOf('info')) createLevel('info', baseLogFn)(msg, ...args);
    },
    warn: (msg, ...args) => createLevel('warn', baseLogFn)(msg, ...args),
    error: (msg, ...args) => createLevel('error', baseLogFn)(msg, ...args),
    fatal: (msg, ...args) => createLevel('fatal', baseLogFn)(msg, ...args),
    child: () => logger,
  };

  return logger;
}

export function logError(logger: Logger, err: unknown, message?: string): void {
  if (err instanceof Error) {
    logger.error({ err: err.message, stack: err.stack, message }, message ?? err.message);
  } else {
    logger.error({ err }, message ?? String(err));
  }
}
