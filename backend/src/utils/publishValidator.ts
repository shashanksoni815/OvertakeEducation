import katex from 'katex';
import type { ContentBlock } from '../types/blocks';
import { Solution } from '../models/Solution';

export interface ValidationIssue {
  field: string;
  message: string;
}

export async function validateSolutionForPublish(
  exerciseId: string,
  solutionData: {
    questionNumber: number;
    questionText: string;
    blocks: ContentBlock[];
    seoTitle?: string;
    seoDescription?: string;
    _id?: string;
  }
): Promise<ValidationIssue[]> {
  const issues: ValidationIssue[] = [];

  // 1. Solution must have at least one step block and a finalAnswer
  if (!solutionData.blocks || solutionData.blocks.length === 0) {
    issues.push({ field: 'blocks', message: 'Solution must have at least one explanation step' });
  } else {
    const hasFinalAnswer = solutionData.blocks.some((b) => b.type === 'finalAnswer');
    if (!hasFinalAnswer) {
      issues.push({ field: 'blocks', message: 'Solution must include a Final Answer block' });
    }
  }

  // 2. Validate blocks: Image dimensions & alt, KaTeX LaTeX compilation, YouTube video ID
  for (let i = 0; i < (solutionData.blocks || []).length; i++) {
    const block = solutionData.blocks[i];

    if (block.type === 'image') {
      if (!block.alt || !block.alt.trim()) {
        issues.push({ field: `blocks[${i}].alt`, message: `Image block #${i + 1} is missing required alt text` });
      }
      if (!block.width || block.width <= 0 || !block.height || block.height <= 0) {
        issues.push({ field: `blocks[${i}]`, message: `Image block #${i + 1} must specify positive width and height` });
      }
    }

    if (block.type === 'math') {
      try {
        katex.renderToString(block.latex, { throwOnError: true });
      } catch (err: any) {
        issues.push({ field: `blocks[${i}].latex`, message: `Math block #${i + 1} has LaTeX parse error: ${err.message}` });
      }
    }

    if (block.type === 'video') {
      if (!block.youtubeId || !/^[a-zA-Z0-9_-]{11}$/.test(block.youtubeId)) {
        issues.push({ field: `blocks[${i}].youtubeId`, message: `Video block #${i + 1} requires a valid 11-character YouTube ID` });
      }
    }
  }

  // 3. Question number must be unique within this exercise
  const query: any = {
    exerciseId,
    questionNumber: solutionData.questionNumber,
    deletedAt: null,
  };
  if (solutionData._id) {
    query._id = { $ne: solutionData._id };
  }
  const duplicate = await Solution.findOne(query).select('_id').lean();
  if (duplicate) {
    issues.push({
      field: 'questionNumber',
      message: `Question number ${solutionData.questionNumber} already exists in this exercise`,
    });
  }

  // 4. SEO constraints
  if (solutionData.seoTitle && solutionData.seoTitle.length > 60) {
    issues.push({ field: 'seoTitle', message: 'SEO Title must be 60 characters or fewer' });
  }
  if (solutionData.seoDescription && solutionData.seoDescription.length > 160) {
    issues.push({ field: 'seoDescription', message: 'SEO Description must be 160 characters or fewer' });
  }

  return issues;
}
