/**
 * YouTube URL Parser
 * Supports:
 * - https://www.youtube.com/watch?v=XXXXXXXXXXX
 * - https://youtu.be/XXXXXXXXXXX
 * - https://www.youtube.com/shorts/XXXXXXXXXXX
 * - https://www.youtube.com/embed/XXXXXXXXXXX
 * - Raw 11-char ID
 */

export interface ParsedYouTubeResult {
  youtubeId: string;
  startSeconds?: number;
}

export function parseYouTubeUrl(input: string): ParsedYouTubeResult {
  if (!input || typeof input !== 'string') {
    throw new Error('YouTube URL or ID is required');
  }

  const trimmed = input.trim();

  // If already an 11-character video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return { youtubeId: trimmed };
  }

  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);

    let id: string | null = null;
    let startSeconds: number | undefined = undefined;

    // Check query params for start time (?t= or ?start=)
    const tParam = parsed.searchParams.get('t') || parsed.searchParams.get('start');
    if (tParam) {
      startSeconds = parseTimestamp(tParam);
    }

    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname === '/watch') {
        id = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/')) {
        id = parsed.pathname.split('/')[2];
      } else if (parsed.pathname.startsWith('/shorts/')) {
        id = parsed.pathname.split('/')[2];
      }
    } else if (parsed.hostname.includes('youtu.be')) {
      id = parsed.pathname.replace(/^\//, '').split('/')[0];
    }

    if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) {
      throw new Error('Invalid YouTube video link: 11-character video ID not found');
    }

    return { youtubeId: id, startSeconds };
  } catch (err: any) {
    if (err.message && err.message.includes('11-character')) {
      throw err;
    }
    throw new Error('Invalid YouTube link format. Provide a valid watch, youtu.be, or shorts link.');
  }
}

function parseTimestamp(timeStr: string): number {
  if (/^\d+$/.test(timeStr)) {
    return parseInt(timeStr, 10);
  }
  // format like 1m30s
  let seconds = 0;
  const mMatch = timeStr.match(/(\d+)m/);
  if (mMatch) seconds += parseInt(mMatch[1], 10) * 60;
  const sMatch = timeStr.match(/(\d+)s/);
  if (sMatch) seconds += parseInt(sMatch[1], 10);
  return seconds > 0 ? seconds : 0;
}
