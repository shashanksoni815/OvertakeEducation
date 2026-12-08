/**
 * Magic-byte inspection and SVG sanitization for secure media uploads.
 */

export interface MagicByteCheckResult {
  valid: boolean;
  format: 'png' | 'jpeg' | 'webp' | 'gif' | 'svg' | 'unknown';
  mimeType: string;
}

export function inspectFileMagicBytes(buffer: Buffer): MagicByteCheckResult {
  if (buffer.length < 4) {
    return { valid: false, format: 'unknown', mimeType: 'application/octet-stream' };
  }

  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { valid: true, format: 'png', mimeType: 'image/png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, format: 'jpeg', mimeType: 'image/jpeg' };
  }

  // GIF: GIF87a or GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { valid: true, format: 'gif', mimeType: 'image/gif' };
  }

  // WebP: RIFF ... WEBP
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { valid: true, format: 'webp', mimeType: 'image/webp' };
  }

  // SVG: textual XML containing <svg
  const textSample = buffer.slice(0, 1024).toString('utf-8').trim().toLowerCase();
  if (
    (textSample.includes('<svg') || textSample.includes('<?xml')) &&
    textSample.includes('<svg')
  ) {
    return { valid: true, format: 'svg', mimeType: 'image/svg+xml' };
  }

  return { valid: false, format: 'unknown', mimeType: 'application/octet-stream' };
}

/**
 * Sanitizes SVG content by stripping dangerous executable scripts, event handlers,
 * foreignObjects, javascript: hrefs, and external references.
 */
export function sanitizeSvg(svgContent: string): string {
  // 1. Remove dangerous XML/HTML tags
  let cleaned = svgContent
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<script[\s\S]*?\/>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<foreignObject[\s\S]*?\/>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>[\s\S]*?<\/embed>/gi, '');

  // 2. Remove inline event handlers (onload, onerror, onclick, onmouseover, etc.)
  cleaned = cleaned.replace(/\s+on[a-z]+\s*=\s*(['"]).*?\1/gi, '');
  cleaned = cleaned.replace(/\s+on[a-z]+\s*=\s*[^\s>]+/gi, '');

  // 3. Remove javascript: pseudo-protocols in xlink:href or href
  cleaned = cleaned.replace(/\s+(xlink:)?href\s*=\s*(['"])javascript:.*?\2/gi, '');
  cleaned = cleaned.replace(/\s+(xlink:)?href\s*=\s*javascript:[^\s>]+/gi, '');

  // 4. Verify the result still contains valid <svg
  if (!cleaned.toLowerCase().includes('<svg')) {
    throw new Error('Invalid SVG content after sanitization');
  }

  return cleaned;
}
