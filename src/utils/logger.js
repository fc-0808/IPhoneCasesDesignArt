/**
 * Tiny structured logger for CLI / internal tool output.
 * Keeps timestamps so you can correlate with Etsy dashboard or support tickets.
 */
export function logInfo(message, meta = undefined) {
  const ts = new Date().toISOString();
  if (meta !== undefined) {
    console.log(`[${ts}] [INFO] ${message}`, meta);
  } else {
    console.log(`[${ts}] [INFO] ${message}`);
  }
}

export function logWarn(message, meta = undefined) {
  const ts = new Date().toISOString();
  if (meta !== undefined) {
    console.warn(`[${ts}] [WARN] ${message}`, meta);
  } else {
    console.warn(`[${ts}] [WARN] ${message}`);
  }
}

export function logError(message, meta = undefined) {
  const ts = new Date().toISOString();
  if (meta !== undefined) {
    console.error(`[${ts}] [ERROR] ${message}`, meta);
  } else {
    console.error(`[${ts}] [ERROR] ${message}`);
  }
}
