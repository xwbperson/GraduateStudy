type LogLevel = 'info' | 'warn' | 'error';

function write(level: LogLevel, message: string, meta?: unknown) {
  if (typeof window !== 'undefined' && window.electronAPI?.log) {
    window.electronAPI.log[level](message, meta);
    return;
  }

  console[level](message, meta ?? '');
}

export const appLogger = {
  info: (message: string, meta?: unknown) => write('info', message, meta),
  warn: (message: string, meta?: unknown) => write('warn', message, meta),
  error: (message: string, meta?: unknown) => write('error', message, meta),
};
