/**
 * Responsive Cloudinary URL helper.
 * Inserts dynamic f_auto,q_auto,w_<width> transformations after /upload/ for Cloudinary URLs.
 * Keeps non-Cloudinary URLs (e.g. /sample-diagrams/..., /uploads/...) untouched.
 */
export function cloudinaryUrl(src: string, width?: number): string {
  if (!src || !src.includes('res.cloudinary.com')) {
    return src;
  }

  const parts = src.split('/upload/');
  if (parts.length !== 2) {
    return src;
  }

  const transform = width ? `f_auto,q_auto,w_${width}` : 'f_auto,q_auto';
  return `${parts[0]}/upload/${transform}/${parts[1]}`;
}

export function buildCloudinarySrcSet(src: string, widths = [480, 960, 1600]): string {
  if (!src || !src.includes('res.cloudinary.com')) {
    return '';
  }

  return widths
    .map((w) => `${cloudinaryUrl(src, w)} ${w}w`)
    .join(', ');
}
