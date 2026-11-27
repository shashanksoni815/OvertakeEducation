import { z } from 'zod';

export const TextBlockSchema = z.object({
  type: z.literal('text'),
  markdown: z.string().min(1),
});

export const MathBlockSchema = z.object({
  type: z.literal('math'),
  latex: z.string().min(1),
});

export const ImageBlockSchema = z.object({
  type: z.literal('image'),
  src: z.string().min(1),
  alt: z.string().min(1, 'Alt text is required for accessibility and SEO'),
  caption: z.string().optional(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const TableBlockSchema = z.object({
  type: z.literal('table'),
  headers: z.array(z.string()),
  rows: z.array(z.array(z.string())),
});

export const VideoBlockSchema = z.object({
  type: z.literal('video'),
  youtubeId: z.string().min(1),
  title: z.string().min(1),
});

export const FinalAnswerBlockSchema = z.object({
  type: z.literal('finalAnswer'),
  markdown: z.string().min(1),
});

export const ContentBlockSchema = z.discriminatedUnion('type', [
  TextBlockSchema,
  MathBlockSchema,
  ImageBlockSchema,
  TableBlockSchema,
  VideoBlockSchema,
  FinalAnswerBlockSchema,
]);

export type ContentBlock = z.infer<typeof ContentBlockSchema>;
export type TextBlock = z.infer<typeof TextBlockSchema>;
export type MathBlock = z.infer<typeof MathBlockSchema>;
export type ImageBlock = z.infer<typeof ImageBlockSchema>;
export type TableBlock = z.infer<typeof TableBlockSchema>;
export type VideoBlock = z.infer<typeof VideoBlockSchema>;
export type FinalAnswerBlock = z.infer<typeof FinalAnswerBlockSchema>;
