const SENSITIVE_KEY_PATTERN =
  /password|token|secret|authorization|cookie|refresh|access|pin|otp|ssn|card/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function redactSensitiveData(value: unknown, depth = 0): unknown {
  if (depth > 5 || value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item, depth + 1));
  }
  if (isRecord(value)) {
    const output: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      output[key] = SENSITIVE_KEY_PATTERN.test(key)
        ? '[REDACTED]'
        : redactSensitiveData(entry, depth + 1);
    }
    return output;
  }
  return value;
}

const isDevRuntime = (): boolean => {
  const globalDev = (globalThis as { __DEV__?: boolean }).__DEV__;
  return globalDev !== undefined ? Boolean(globalDev) : process.env.NODE_ENV !== 'production';
};

export const logger = {
  debug(message: string, context?: unknown): void {
    if (!isDevRuntime()) return;
    if (context !== undefined) {
      console.debug(`[SMS:DEBUG] ${message}`, redactSensitiveData(context));
    } else {
      console.debug(`[SMS:DEBUG] ${message}`);
    }
  },
  info(message: string, context?: unknown): void {
    if (!isDevRuntime()) return;
    if (context !== undefined) {
      console.info(`[SMS:INFO] ${message}`, redactSensitiveData(context));
    } else {
      console.info(`[SMS:INFO] ${message}`);
    }
  },
  warn(message: string, context?: unknown): void {
    if (context !== undefined) {
      console.warn(`[SMS:WARN] ${message}`, redactSensitiveData(context));
    } else {
      console.warn(`[SMS:WARN] ${message}`);
    }
  },
  error(message: string, context?: unknown): void {
    if (context !== undefined) {
      console.error(`[SMS:ERROR] ${message}`, redactSensitiveData(context));
    } else {
      console.error(`[SMS:ERROR] ${message}`);
    }
  },
};
