import dotenv from 'dotenv';
import { connectDB } from '../config/db';
import { ExamDate } from '../models/ExamDate';
import { QuizQuestion } from '../models/QuizQuestion';
import { validateQuizQuestionContent } from '../utils/quizValidator';

dotenv.config();

interface SampleQuizSeed {
  questionMarkdown: string;
  options: Array<{ id: string; markdown: string; isCorrect: boolean }>;
  explanationMarkdown: string;
  classSlug: string;
  subjectSlug: string;
  chapterSlug?: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export const SAMPLE_QUIZ_QUESTIONS: SampleQuizSeed[] = [
  // Class 10 Maths — Chapter 1: Real Numbers (7 questions)
  {
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    difficulty: 'easy',
    questionMarkdown: 'What is the prime factorisation of $156$?',
    options: [
      { id: 'a', markdown: '$2^2 \\times 3 \\times 13$', isCorrect: true },
      { id: 'b', markdown: '$2 \\times 3^2 \\times 13$', isCorrect: false },
      { id: 'c', markdown: '$2^3 \\times 3 \\times 7$', isCorrect: false },
      { id: 'd', markdown: '$2^2 \\times 5 \\times 13$', isCorrect: false },
    ],
    explanationMarkdown:
      'Dividing sequentially: $156 = 2 \\times 78 = 2 \\times 2 \\times 39 = 2^2 \\times 3 \\times 13$. Each factor ($2, 3, 13$) is prime.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    difficulty: 'easy',
    questionMarkdown:
      'If $\\operatorname{HCF}(306, 657) = 9$, find $\\operatorname{LCM}(306, 657)$.',
    options: [
      { id: 'a', markdown: '$22338$', isCorrect: true },
      { id: 'b', markdown: '$11169$', isCorrect: false },
      { id: 'c', markdown: '$23328$', isCorrect: false },
      { id: 'd', markdown: '$201042$', isCorrect: false },
    ],
    explanationMarkdown:
      'Using $\\operatorname{HCF}(a,b) \\times \\operatorname{LCM}(a,b) = a \\times b$, we get $\\operatorname{LCM} = \\frac{306 \\times 657}{9} = 34 \\times 657 = 22338$.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    difficulty: 'medium',
    questionMarkdown:
      'For any natural number $n$, can $6^n$ end with the digit $0$?',
    options: [
      { id: 'a', markdown: 'Yes, when $n$ is even', isCorrect: false },
      { id: 'b', markdown: 'No, because $6^n$ has only prime factors $2$ and $3$, not $5$', isCorrect: true },
      { id: 'c', markdown: 'Yes, for every $n \\ge 5$', isCorrect: false },
      { id: 'd', markdown: 'Only when $n$ is a multiple of $10$', isCorrect: false },
    ],
    explanationMarkdown:
      'A number ends in $0$ only if it is divisible by $10 = 2 \\times 5$. Since $6^n = (2 \\times 3)^n = 2^n \\times 3^n$, by the Fundamental Theorem of Arithmetic $5$ can never divide $6^n$.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    difficulty: 'easy',
    questionMarkdown:
      'Find the $\\operatorname{HCF}$ of the smallest prime number and the smallest composite number.',
    options: [
      { id: 'a', markdown: '$1$', isCorrect: false },
      { id: 'b', markdown: '$2$', isCorrect: true },
      { id: 'c', markdown: '$4$', isCorrect: false },
      { id: 'd', markdown: '$6$', isCorrect: false },
    ],
    explanationMarkdown:
      'The smallest prime number is $2$ and the smallest composite number is $4 = 2^2$. Therefore, $\\operatorname{HCF}(2, 4) = 2$.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    difficulty: 'medium',
    questionMarkdown:
      'The number $7 \\times 11 \\times 13 + 13$ is:',
    options: [
      { id: 'a', markdown: 'A prime number', isCorrect: false },
      { id: 'b', markdown: 'A composite number because $13$ is a common factor greater than $1$', isCorrect: true },
      { id: 'c', markdown: 'Neither prime nor composite', isCorrect: false },
      { id: 'd', markdown: 'Divisible by $7$', isCorrect: false },
    ],
    explanationMarkdown:
      'Factoring out $13$ gives $13 \\times (7 \\times 11 + 1) = 13 \\times 78$. Since it has factors other than $1$ and itself, it is composite.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    difficulty: 'medium',
    questionMarkdown:
      'Which theorem guarantees that every composite number can be written uniquely as a product of primes (up to order)?',
    options: [
      { id: 'a', markdown: 'Euclid’s Geometry Postulate', isCorrect: false },
      { id: 'b', markdown: 'Fundamental Theorem of Arithmetic', isCorrect: true },
      { id: 'c', markdown: 'Pythagoras Theorem', isCorrect: false },
      { id: 'd', markdown: 'Remainder Theorem', isCorrect: false },
    ],
    explanationMarkdown:
      'The Fundamental Theorem of Arithmetic states that every composite number has a unique prime factorisation apart from the order of the prime factors.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    difficulty: 'hard',
    questionMarkdown:
      'If $a = x^3 y^2$ and $b = x y^3$ where $x, y$ are prime numbers, what is $\\operatorname{HCF}(a, b)$?',
    options: [
      { id: 'a', markdown: '$x^3 y^3$', isCorrect: false },
      { id: 'b', markdown: '$x y^2$', isCorrect: true },
      { id: 'c', markdown: '$x^2 y^2$', isCorrect: false },
      { id: 'd', markdown: '$x y$', isCorrect: false },
    ],
    explanationMarkdown:
      '$\\operatorname{HCF}$ uses the smallest power of each common prime factor: $\\min(3,1) = 1$ for $x$ and $\\min(2,3) = 2$ for $y$, giving $x y^2$.',
  },

  // Class 10 Science — Chapter 1: Chemical Reactions and Equations (6 questions)
  {
    classSlug: 'class-10',
    subjectSlug: 'science',
    chapterSlug: 'chapter-1-chemical-reactions-and-equations',
    difficulty: 'easy',
    questionMarkdown:
      'Why should a magnesium ribbon be cleaned with sandpaper before burning in air?',
    options: [
      { id: 'a', markdown: 'To remove the protective layer of basic magnesium carbonate / oxide', isCorrect: true },
      { id: 'b', markdown: 'To decrease its melting point', isCorrect: false },
      { id: 'c', markdown: 'To add moisture before heating', isCorrect: false },
      { id: 'd', markdown: 'To convert magnesium into magnesium chloride', isCorrect: false },
    ],
    explanationMarkdown:
      'Magnesium reacts slowly with oxygen/air to form an outer oxide/carbonate film that slows ignition. Cleaning exposes fresh magnesium metal so it burns cleanly.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'science',
    chapterSlug: 'chapter-1-chemical-reactions-and-equations',
    difficulty: 'medium',
    questionMarkdown:
      'Which type of chemical reaction occurs in $2\\text{AgCl}(s) \\xrightarrow{\\text{sunlight}} 2\\text{Ag}(s) + \\text{Cl}_2(g)$?',
    options: [
      { id: 'a', markdown: 'Combination reaction', isCorrect: false },
      { id: 'b', markdown: 'Photolytic decomposition reaction', isCorrect: true },
      { id: 'c', markdown: 'Double displacement reaction', isCorrect: false },
      { id: 'd', markdown: 'Neutralisation reaction', isCorrect: false },
    ],
    explanationMarkdown:
      'Silver chloride breaks down into silver and chlorine gas using light energy (sunlight), which is an example of photolytic decomposition.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'science',
    chapterSlug: 'chapter-1-chemical-reactions-and-equations',
    difficulty: 'easy',
    questionMarkdown:
      'In the reaction $\\text{CuO} + \\text{H}_2 \\rightarrow \\text{Cu} + \\text{H}_2\\text{O}$, which substance is reduced?',
    options: [
      { id: 'a', markdown: '$\\text{H}_2$', isCorrect: false },
      { id: 'b', markdown: '$\\text{CuO}$', isCorrect: true },
      { id: 'c', markdown: '$\\text{H}_2\\text{O}$', isCorrect: false },
      { id: 'd', markdown: '$\\text{Cu}$', isCorrect: false },
    ],
    explanationMarkdown:
      'Loss of oxygen is reduction. Copper(II) oxide ($\\text{CuO}$) loses oxygen to form copper ($\\text{Cu}$), so $\\text{CuO}$ is reduced while $\\text{H}_2$ is oxidised.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'science',
    chapterSlug: 'chapter-1-chemical-reactions-and-equations',
    difficulty: 'medium',
    questionMarkdown:
      'What is the balanced chemical equation when calcium oxide reacts vigorously with water?',
    options: [
      { id: 'a', markdown: '$\\text{CaO}(s) + \\text{H}_2\\text{O}(l) \\rightarrow \\text{Ca(OH)}_2(aq) + \\text{Heat}$', isCorrect: true },
      { id: 'b', markdown: '$\\text{CaO}(s) + 2\\text{H}_2\\text{O}(l) \\rightarrow \\text{CaH}_2 + \\text{O}_2$', isCorrect: false },
      { id: 'c', markdown: '$2\\text{CaO}(s) + \\text{H}_2\\text{O}(l) \\rightarrow \\text{CaCO}_3$', isCorrect: false },
      { id: 'd', markdown: '$\\text{CaO}(s) + \\text{H}_2\\text{O}(l) \\rightarrow \\text{Ca} + \\text{H}_2\\text{O}_2$', isCorrect: false },
    ],
    explanationMarkdown:
      'Quick lime ($\\text{CaO}$) combines with water in an exothermic combination reaction to form slaked lime ($\\text{Ca(OH)}_2$).',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'science',
    chapterSlug: 'chapter-1-chemical-reactions-and-equations',
    difficulty: 'easy',
    questionMarkdown:
      'Why are chips packets flushed with nitrogen gas before sealing?',
    options: [
      { id: 'a', markdown: 'To add extra salt flavour', isCorrect: false },
      { id: 'b', markdown: 'To act as an inert antioxidant and prevent rancidity of oils and fats', isCorrect: true },
      { id: 'c', markdown: 'To increase packet moisture', isCorrect: false },
      { id: 'd', markdown: 'To react with starch inside the chips', isCorrect: false },
    ],
    explanationMarkdown:
      'Fats and oils oxidise in air and turn rancid, changing smell and taste. Unreactive nitrogen displaces oxygen and slows oxidation.',
  },
  {
    classSlug: 'class-10',
    subjectSlug: 'science',
    chapterSlug: 'chapter-1-chemical-reactions-and-equations',
    difficulty: 'medium',
    questionMarkdown:
      'When aqueous sodium sulphate reacts with aqueous barium chloride, what precipitate forms?',
    options: [
      { id: 'a', markdown: 'White precipitate of barium sulphate ($\\text{BaSO}_4$)', isCorrect: true },
      { id: 'b', markdown: 'Yellow precipitate of lead iodide', isCorrect: false },
      { id: 'c', markdown: 'Green precipitate of ferrous chloride', isCorrect: false },
      { id: 'd', markdown: 'Blue precipitate of copper hydroxide', isCorrect: false },
    ],
    explanationMarkdown:
      '$\\text{Na}_2\\text{SO}_4(aq) + \\text{BaCl}_2(aq) \\rightarrow \\text{BaSO}_4(s) + 2\\text{NaCl}(aq)$. Barium sulphate is an insoluble white precipitate.',
  },

  // Class 12 Physics — Chapter 1: Electric Charges and Fields (5 questions)
  {
    classSlug: 'class-12',
    subjectSlug: 'physics',
    chapterSlug: 'chapter-1-electric-charges-and-fields',
    difficulty: 'easy',
    questionMarkdown:
      'What is the SI unit of electric flux?',
    options: [
      { id: 'a', markdown: '$\\text{N m}^2 \\text{ C}^{-1}$', isCorrect: true },
      { id: 'b', markdown: '$\\text{N C}^{-1}$', isCorrect: false },
      { id: 'c', markdown: '$\\text{J C}^{-1}$', isCorrect: false },
      { id: 'd', markdown: '$\\text{C m}$', isCorrect: false },
    ],
    explanationMarkdown:
      'Electric flux $\\Phi_E = E \\cdot A \\cos\\theta$. Since $[E] = \\text{N C}^{-1}$ and $[A] = \\text{m}^2$, the unit of flux is $\\text{N m}^2\\text{ C}^{-1}$.',
  },
  {
    classSlug: 'class-12',
    subjectSlug: 'physics',
    chapterSlug: 'chapter-1-electric-charges-and-fields',
    difficulty: 'easy',
    questionMarkdown:
      'If the distance between two point charges is doubled while keeping charges unchanged, Coulomb’s force becomes:',
    options: [
      { id: 'a', markdown: 'Four times as large', isCorrect: false },
      { id: 'b', markdown: 'Half as large', isCorrect: false },
      { id: 'c', markdown: 'One-fourth as large', isCorrect: true },
      { id: 'd', markdown: 'Unchanged', isCorrect: false },
    ],
    explanationMarkdown:
      'By Coulomb’s Law, $F \\propto \\frac{1}{r^2}$. Replacing $r$ with $2r$ yields $F\' = \\frac{F}{(2)^2} = \\frac{F}{4}$.',
  },
  {
    classSlug: 'class-12',
    subjectSlug: 'physics',
    chapterSlug: 'chapter-1-electric-charges-and-fields',
    difficulty: 'medium',
    questionMarkdown:
      'How many electrons make up a total negative charge of $-1\\text{ C}$ (taking $e = 1.6 \\times 10^{-19}\\text{ C}$)?',
    options: [
      { id: 'a', markdown: '$6.25 \\times 10^{18}$', isCorrect: true },
      { id: 'b', markdown: '$1.6 \\times 10^{19}$', isCorrect: false },
      { id: 'c', markdown: '$6.25 \\times 10^{16}$', isCorrect: false },
      { id: 'd', markdown: '$3.2 \\times 10^{18}$', isCorrect: false },
    ],
    explanationMarkdown:
      'From quantisation $q = n e$, $n = \\frac{1}{1.6 \\times 10^{-19}} = 6.25 \\times 10^{18}$ electrons.',
  },
  {
    classSlug: 'class-12',
    subjectSlug: 'physics',
    chapterSlug: 'chapter-1-electric-charges-and-fields',
    difficulty: 'medium',
    questionMarkdown:
      'An electric dipole of moment $\\vec{p}$ is placed in a uniform electric field $\\vec{E}$. The net force acting on the dipole is:',
    options: [
      { id: 'a', markdown: '$2qE$', isCorrect: false },
      { id: 'b', markdown: 'Zero', isCorrect: true },
      { id: 'c', markdown: '$pE \\sin\\theta$', isCorrect: false },
      { id: 'd', markdown: '$pE \\cos\\theta$', isCorrect: false },
    ],
    explanationMarkdown:
      'In a uniform electric field, forces $+q\\vec{E}$ and $-q\\vec{E}$ are equal and opposite, so net translational force is zero (though torque $\\tau = pE\\sin\\theta$ acts unless aligned).',
  },
  {
    classSlug: 'class-12',
    subjectSlug: 'physics',
    chapterSlug: 'chapter-1-electric-charges-and-fields',
    difficulty: 'medium',
    questionMarkdown:
      'According to Gauss’s Law, the total electric flux passing through any closed surface enclosing net charge $q_{\\text{in}}$ in vacuum equals:',
    options: [
      { id: 'a', markdown: '$q_{\\text{in}} \\cdot \\varepsilon_0$', isCorrect: false },
      { id: 'b', markdown: '$\\frac{q_{\\text{in}}}{\\varepsilon_0}$', isCorrect: true },
      { id: 'c', markdown: '$\\frac{\\varepsilon_0}{q_{\\text{in}}}$', isCorrect: false },
      { id: 'd', markdown: 'Always zero for non-spherical surfaces', isCorrect: false },
    ],
    explanationMarkdown:
      'Gauss’s Law states $\\oint \\vec{E} \\cdot d\\vec{A} = \\frac{q_{\\text{in}}}{\\varepsilon_0}$, independent of the shape or size of the Gaussian surface.',
  },

  // Extra Class 12 Chemistry General Questions (2 questions -> total 20 sample questions)
  {
    classSlug: 'class-12',
    subjectSlug: 'chemistry',
    difficulty: 'easy',
    questionMarkdown:
      'Which colligative property depends on the mole fraction of solute as $\\frac{\\Delta p}{p_1^0} = x_2$?',
    options: [
      { id: 'a', markdown: 'Relative lowering of vapour pressure (Raoult’s Law)', isCorrect: true },
      { id: 'b', markdown: 'Osmotic pressure only', isCorrect: false },
      { id: 'c', markdown: 'Molal elevation constant', isCorrect: false },
      { id: 'd', markdown: 'Conductance at infinite dilution', isCorrect: false },
    ],
    explanationMarkdown:
      'Raoult’s law for a non-volatile solute states that the relative lowering of vapour pressure $\\frac{p_1^0 - p_1}{p_1^0}$ equals the mole fraction $x_2$ of the solute.',
  },
  {
    classSlug: 'class-12',
    subjectSlug: 'chemistry',
    difficulty: 'medium',
    questionMarkdown:
      'What is the SI unit of molar conductivity $\\Lambda_m$?',
    options: [
      { id: 'a', markdown: '$\\text{S m}^2 \\text{ mol}^{-1}$', isCorrect: true },
      { id: 'b', markdown: '$\\text{S m}^{-1}$', isCorrect: false },
      { id: 'c', markdown: '$\\Omega \\text{ m}$', isCorrect: false },
      { id: 'd', markdown: '$\\text{S mol m}^{-2}$', isCorrect: false },
    ],
    explanationMarkdown:
      'Molar conductivity $\\Lambda_m = \\frac{\\kappa}{c}$, where conductivity $\\kappa$ is in $\\text{S m}^{-1}$ and concentration $c$ is in $\\text{mol m}^{-3}$, yielding $\\text{S m}^2\\text{ mol}^{-1}$.',
  },
];

export async function seedSampleQuizAndExamDates(): Promise<void> {
  for (const item of SAMPLE_QUIZ_QUESTIONS) {
    const issues = validateQuizQuestionContent(item);
    if (issues.length > 0) {
      throw new Error(`Invalid sample question "${item.questionMarkdown}": ${issues[0].message}`);
    }
  }

  await QuizQuestion.deleteMany({ isSample: true });
  await QuizQuestion.insertMany(
    SAMPLE_QUIZ_QUESTIONS.map((q) => ({
      ...q,
      isSample: true,
      status: 'published',
      publishedAt: new Date(),
      deletedAt: null,
      version: 1,
    }))
  );

  // Add optional clearly-marked sample practice dates ONLY if ExamDate collection is empty
  const existingExams = await ExamDate.countDocuments();
  if (existingExams === 0) {
    const future60 = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const future75 = new Date(Date.now() + 75 * 24 * 60 * 60 * 1000);
    await ExamDate.insertMany([
      {
        name: 'Class 10 Board Revision Milestone (Sample — Set Official Date in Admin)',
        examDate: future60,
        classLevel: 10,
        board: null,
        enabled: true,
        notes: 'Placeholder milestone until your school or board releases the official timetable.',
      },
      {
        name: 'Class 12 Physics Revision Milestone (Sample — Set Official Date in Admin)',
        examDate: future75,
        classLevel: 12,
        board: null,
        enabled: true,
        notes: 'Editable in Admin -> Homepage Layout.',
      },
    ]);
  }
}

async function runCli() {
  await connectDB();
  await seedSampleQuizAndExamDates();
  console.log(`✅ Seeded ${SAMPLE_QUIZ_QUESTIONS.length} verified sample QuizQuestions!`);
  process.exit(0);
}

if (process.argv[1] && process.argv[1].endsWith('quizSeed.ts')) {
  runCli().catch((err) => {
    console.error('❌ Quiz seed failed:', err);
    process.exit(1);
  });
}
