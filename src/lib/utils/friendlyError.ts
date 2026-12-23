/**
 * Maps raw HTTP / network / SDK exceptions into clear, user-friendly messages.
 */
export function toFriendlyErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again in a moment.'
): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const msg = raw.toLowerCase();

  if (!msg) return fallback;
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) {
    return 'Connection issue. Please check your internet and try again.';
  }
  if (msg.includes('401') || msg.includes('unauthorized') || msg.includes('not authenticated')) {
    return 'Please sign in to continue.';
  }
  if (msg.includes('402') || msg.includes('insufficient') || msg.includes('credit')) {
    return 'Not enough credits for this action. Please add credits in your Wallet.';
  }
  if (msg.includes('429') || msg.includes('rate limit') || msg.includes('too many')) {
    return 'Too many requests right now. Please wait a few seconds and try again.';
  }
  if (msg.includes('timeout') || msg.includes('timed out')) {
    return 'This took a little longer than expected. Please try again.';
  }
  if (
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('gateway') ||
    msg.includes('econnrefused')
  ) {
    return 'Our AI server is busy right now. Please try again in a moment.';
  }
  // If it already looks like a clean user-facing sentence (no stack/status codes), return it.
  if (raw.length <= 120 && !raw.includes('{') && !raw.includes('Error:')) {
    return raw;
  }
  return fallback;
}
