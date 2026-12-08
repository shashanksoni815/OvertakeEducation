import katex from 'katex';
import { z } from 'zod';

export const QuizOptionInputSchema = z.object({
  id: z.string().min(1).max(32),
  markdown: z.string().min(1, 'Option text is required').max(1000),
  isCorrect: z.boolean(),
});

export const QuizQuestionInputSchema = z.object({
  questionMarkdown: z.string().min(5, 'Question text is required').max(4000),
  options: z
    .array(QuizOptionInputSchema)
    .min(2, 'At least 2 options are required')
    .max(6, 'At most 6 options are allowed'),
  explanationMarkdown: z.string().min(5, 'Explanation is required').max(4000),
  classSlug: z.string().min(1),
  subjectSlug: z.string().min(1),
  chapterSlug: z.string().optional().nullable(),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  isSample: z.boolean().optional(),
  status: z.enum(['draft', 'in_review', 'scheduled', 'published', 'archived']).optional(),
  publishedAt: z.string().datetime().optional(),
});

export interface QuizValidationIssue {
  field: string;
  message: string;
}

export function extractLatexExpressions(markdown: string): string[] {
  const expressions: string[] = [];
  // Remove escaped dollar signs first so currency/escaped $ don't trigger math parsing
  const cleaned = markdown.replace(/\\\$/g, '');

  // Extract display math $$...$$
  const withoutDisplay = cleaned.replace(/\$\$([\s\S]+?)\$\$/g, (_full, expr: string) => {
    if (expr.trim()) expressions.push(expr.trim());
    return ' ';
  });

  // Extract inline math $...$
  const inlineRegex = /\$([^$\n]+?)\$/g;
  let match: RegExpExecArray | null;
  while ((match = inlineRegex.exec(withoutDisplay)) !== null) {
    if (match[1].trim()) {
      expressions.push(match[1].trim());
    }
  }

  return expressions;
}

function validateMarkdownMath(field: string, markdown: string, issues: QuizValidationIssue[]) {
  const exprs = extractLatexExpressions(markdown);
  for (const expr of exprs) {
    try {
      katex.renderToString(expr, { throwOnError: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid LaTeX syntax';
      issues.push({ field, message: `LaTeX error in "${expr}": ${message}` });
    }
  }
}

export function validateQuizQuestionContent(data: {
  questionMarkdown: string;
  options: Array<{ id: string; markdown: string; isCorrect: boolean }>;
  explanationMarkdown: string;
}): QuizValidationIssue[] {
  const issues: QuizValidationIssue[] = [];

  if (data.options.length < 2 || data.options.length > 6) {
    issues.push({ field: 'options', message: 'Provide between 2 and 6 options' });
  }

  const correctCount = data.options.filter((opt) => opt.isCorrect).length;
  if (correctCount !== 1) {
    issues.push({
      field: 'options',
      message: `Exactly 1 option must be marked correct (found ${correctCount})`,
    });
  }

  const seenIds = new Set<string>();
  for (let i = 0; i < data.options.length; i++) {
    const opt = data.options[i];
    if (seenIds.has(opt.id)) {
      issues.push({ field: `options[${i}].id`, message: 'Option IDs must be unique' });
    }
    seenIds.add(opt.id);
    validateMarkdownMath(`options[${i}].markdown`, opt.markdown, issues);
  }

  validateMarkdownMath('questionMarkdown', data.questionMarkdown, issues);
  validateMarkdownMath('explanationMarkdown', data.explanationMarkdown, issues);

  return issues;
}
