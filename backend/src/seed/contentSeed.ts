import dotenv from 'dotenv';
dotenv.config();

import { connectDB } from '../config/db';
import { Board } from '../models/Board';
import { ClassLevel } from '../models/ClassLevel';
import { Subject } from '../models/Subject';
import { Chapter } from '../models/Chapter';
import { Exercise } from '../models/Exercise';
import { Solution } from '../models/Solution';
import { User } from '../models/User';
import { SiteSettings } from '../models/SiteSettings';

export async function runContentSeed() {
  const conn = await connectDB();
  if (!conn) {
    console.error('Cannot connect to MongoDB. Aborting seed.');
    process.exit(1);
  }

  console.log('🌱 Seeding Overtake Education database...');

  // 1. Site Settings
  await SiteSettings.findOneAndUpdate(
    {},
    {
      popupEnabled: true,
      popupDelaySeconds: 10,
      popupTitle: 'Unlock Study Streaks & Free Bookmarks',
      popupSubtitle: 'Save difficult questions and track your NCERT chapter progress in one click.',
    },
    { upsert: true }
  );

  // 2. Demo Users
  const adminUser = await User.findOne({ email: 'admin@overtake.edu' });
  if (!adminUser) {
    await User.create({
      name: 'Overtake Admin',
      email: 'admin@overtake.edu',
      password: 'AdminPassword123!',
      role: 'admin',
      isEmailVerified: true,
    });
    console.log('👤 Created demo admin user: admin@overtake.edu');
  }

  const studentUser = await User.findOne({ email: 'student@overtake.edu' });
  if (!studentUser) {
    await User.create({
      name: 'Rohan Sharma',
      email: 'student@overtake.edu',
      password: 'StudentPassword123!',
      role: 'student',
      isEmailVerified: true,
    });
    console.log('👤 Created demo student user: student@overtake.edu');
  }

  // 3. Boards
  const boardsData = [
    {
      name: 'CBSE (NCERT)',
      slug: 'cbse',
      shortName: 'CBSE',
      tagline: 'Latest NCERT rationalized syllabus',
    },
    {
      name: 'MP Board (MPBSE)',
      slug: 'mp-board',
      shortName: 'MP Board',
      tagline: 'MPBSE-aligned NCERT chapter solutions',
    },
  ];

  for (const b of boardsData) {
    await Board.findOneAndUpdate({ slug: b.slug }, b, { upsert: true });
  }

  // 4. Class Levels 6-12
  const classesData = [
    { level: 6, slug: 'class-6', label: 'Class 6', isBoardPriority: false, streamNote: 'Strong NCERT Foundation', order: 6 },
    { level: 7, slug: 'class-7', label: 'Class 7', isBoardPriority: false, streamNote: 'Concept Builders & Exercises', order: 7 },
    { level: 8, slug: 'class-8', label: 'Class 8', isBoardPriority: false, streamNote: 'Middle School Mastery', order: 8 },
    { level: 9, slug: 'class-9', label: 'Class 9', isBoardPriority: false, streamNote: 'Foundation for Class 10 Boards', order: 9 },
    { level: 10, slug: 'class-10', label: 'Class 10', isBoardPriority: true, streamNote: 'Board Exam Priority • All Core Subjects', order: 10 },
    { level: 11, slug: 'class-11', label: 'Class 11', isBoardPriority: false, streamNote: 'Core Concepts • Senior Secondary Base', order: 11 },
    { level: 12, slug: 'class-12', label: 'Class 12', isBoardPriority: true, streamNote: 'Board Exam Priority • Science & Core', order: 12 },
  ];

  const classMap = new Map<string, typeof ClassLevel.prototype>();
  for (const c of classesData) {
    const doc = await ClassLevel.findOneAndUpdate({ slug: c.slug }, c, { upsert: true, new: true });
    classMap.set(c.slug, doc);
  }

  // 5. Subjects for Class 10 & 12
  const class10 = classMap.get('class-10')!;
  const class12 = classMap.get('class-12')!;

  const subjectsData = [
    {
      name: 'Mathematics',
      slug: 'maths',
      color: '#4F46E5',
      description: 'Step-by-step proofs, formulas, and solved theorems',
      classLevelId: class10._id,
      classSlug: 'class-10',
      order: 1,
    },
    {
      name: 'Science',
      slug: 'science',
      color: '#10B981',
      description: 'Concept explanations, activities, and diagrams',
      classLevelId: class10._id,
      classSlug: 'class-10',
      order: 2,
    },
    {
      name: 'Physics',
      slug: 'physics',
      color: '#0EA5E9',
      description: 'Derivations, numericals, and ray diagrams',
      classLevelId: class12._id,
      classSlug: 'class-12',
      order: 1,
    },
    {
      name: 'Chemistry',
      slug: 'chemistry',
      color: '#F59E0B',
      description: 'Balanced equations, mechanisms, and numericals',
      classLevelId: class12._id,
      classSlug: 'class-12',
      order: 2,
    },
  ];

  const subjectMap = new Map<string, typeof Subject.prototype>();
  for (const s of subjectsData) {
    const doc = await Subject.findOneAndUpdate(
      { classSlug: s.classSlug, slug: s.slug },
      s,
      { upsert: true, new: true }
    );
    subjectMap.set(`${s.classSlug}/${s.slug}`, doc);
  }

  // Clear existing sample items to guarantee idempotency without duplication
  await Promise.all([
    Chapter.deleteMany({ isSample: true }),
    Exercise.deleteMany({ isSample: true }),
    Solution.deleteMany({ isSample: true }),
  ]);

  // 6. Content Hierarchy: Class 10 Maths Chapter 1 (Real Numbers)
  const maths10 = subjectMap.get('class-10/maths')!;

  const chRealNumbers = await Chapter.create({
    title: 'Real Numbers',
    slug: 'chapter-1-real-numbers',
    chapterNumber: 1,
    subjectId: maths10._id,
    classLevelId: class10._id,
    classSlug: 'class-10',
    subjectSlug: 'maths',
    summary:
      'Real Numbers is the foundation of Class 10 Mathematics. It introduces the Fundamental Theorem of Arithmetic, prime factorization methods to find HCF and LCM, and algebraic proofs for the irrationality of numbers like √2, √3, and √5.',
    keyPoints: [
      'Fundamental Theorem of Arithmetic: Every composite number can be expressed as a product of primes uniquely up to the order of factors.',
      'For any two positive integers a and b, HCF(a, b) × LCM(a, b) = a × b.',
      'A number is irrational if it cannot be written in the form p/q where p, q are integers and q ≠ 0.',
      'If p is a prime number and p divides a², then p divides a (where a is a positive integer).',
    ],
    faqs: [
      {
        question: 'What is the Fundamental Theorem of Arithmetic?',
        answer:
          'It states that every composite integer greater than 1 can be factored into prime numbers in exactly one way, disregard of the order of the prime factors.',
      },
      {
        question: 'How is HCF and LCM related for two numbers?',
        answer:
          'For any two positive numbers a and b, the product of their HCF and LCM equals the product of the numbers: HCF(a, b) × LCM(a, b) = a × b.',
      },
      {
        question: 'Is √5 a rational or irrational number?',
        answer:
          '√5 is an irrational number. It can be proved using the method of contradiction by assuming √5 = p/q in simplest form and showing both p and q share a common factor 5.',
      },
    ],
    badge: 'High Weightage',
    order: 1,
    isSample: true,
    featured: true,
    status: 'published',
  });

  // Ex 1.1
  const ex1_1 = await Exercise.create({
    title: 'Exercise 1.1',
    slug: 'exercise-1-1',
    exerciseNumber: '1.1',
    chapterId: chRealNumbers._id,
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    order: 1,
    isSample: true,
    status: 'published',
  });

  // Solutions for Ex 1.1
  await Solution.create([
    {
      exerciseId: ex1_1._id,
      questionNumber: 1,
      questionText: 'Express each number as a product of its prime factors: (i) 140  (ii) 156  (iii) 3825',
      order: 1,
      isSample: true,
      status: 'published',
      blocks: [
        {
          type: 'text',
          markdown:
            'We apply continuous division by prime numbers starting with the smallest prime factor $2$, then $3$, $5$, etc.',
        },
        {
          type: 'text',
          markdown:
            '**Part (i): Factoring 140**\n\n- $140 \\div 2 = 70$\n- $70 \\div 2 = 35$\n- $35 \\div 5 = 7$\n- $7 \\div 7 = 1$',
        },
        {
          type: 'image',
          src: '/sample-diagrams/factor-tree-140.svg',
          alt: 'Prime factor tree diagram for the number 140 showing branches to 2, 2, 5, and 7',
          caption: 'Figure 1.1: Prime factor tree representation for 140',
          width: 400,
          height: 240,
        },
        {
          type: 'math',
          latex: '140 = 2 \\times 2 \\times 5 \\times 7 = 2^2 \\times 5 \\times 7',
        },
        {
          type: 'text',
          markdown:
            '**Part (ii): Factoring 156**\n\n- $156 \\div 2 = 78$\n- $78 \\div 2 = 39$\n- $39 \\div 3 = 13$\n- $13 \\div 13 = 1$\n\nHence, $156 = 2^2 \\times 3 \\times 13$.',
        },
        {
          type: 'text',
          markdown:
            '**Part (iii): Factoring 3825**\n\nSum of digits is $3+8+2+5 = 18$ (divisible by 3).\n\n- $3825 \\div 3 = 1275$\n- $1275 \\div 3 = 425$\n- $425 \\div 5 = 85$\n- $85 \\div 5 = 17$\n- $17 \\div 17 = 1$\n\nHence, $3825 = 3^2 \\times 5^2 \\times 17$.',
        },
        {
          type: 'table',
          headers: ['Number', 'Prime Factors', 'Exponential Form'],
          rows: [
            ['140', '2 × 2 × 5 × 7', '$2^2 \\times 5 \\times 7$'],
            ['156', '2 × 2 × 3 × 13', '$2^2 \\times 3 \\times 13$'],
            ['3825', '3 × 3 × 5 × 5 × 17', '$3^2 \\times 5^2 \\times 17$'],
          ],
        },
        {
          type: 'video',
          youtubeId: 'dQw4w9WgXcQ',
          title: 'Class 10 Real Numbers: Prime Factorization Walkthrough',
        },
        {
          type: 'finalAnswer',
          markdown:
            '**(i)** $140 = 2^2 \\times 5 \\times 7$\n**(ii)** $156 = 2^2 \\times 3 \\times 13$\n**(iii)** $3825 = 3^2 \\times 5^2 \\times 17$',
        },
      ],
    },
    {
      exerciseId: ex1_1._id,
      questionNumber: 2,
      questionText:
        'Find the LCM and HCF of the integers 26 and 91 and verify that $\\text{LCM} \\times \\text{HCF} = \\text{Product of the two numbers}$.',
      order: 2,
      isSample: true,
      status: 'published',
      blocks: [
        {
          type: 'text',
          markdown:
            'First, express both numbers as products of their prime factors:\n\n- $26 = 2 \\times 13$\n- $91 = 7 \\times 13$',
        },
        {
          type: 'math',
          latex: '\\text{HCF}(26, 91) = 13',
        },
        {
          type: 'text',
          markdown:
            'The LCM is obtained by taking the highest power of each prime factor involved:\n\n$$\\text{LCM}(26, 91) = 2 \\times 7 \\times 13 = 182$$',
        },
        {
          type: 'text',
          markdown:
            '**Verification:**\n\n$$\\text{LHS} = \\text{HCF} \\times \\text{LCM} = 13 \\times 182 = 2366$$\n$$\\text{RHS} = 26 \\times 91 = 2366$$',
        },
        {
          type: 'finalAnswer',
          markdown:
            '$\\text{HCF} = 13$, $\\text{LCM} = 182$. Since $\\text{LHS} = \\text{RHS} = 2366$, the identity is verified.',
        },
      ],
    },
    {
      exerciseId: ex1_1._id,
      questionNumber: 3,
      questionText:
        'Given that $\\text{HCF}(306, 657) = 9$, find $\\text{LCM}(306, 657)$.',
      order: 3,
      isSample: true,
      status: 'published',
      blocks: [
        {
          type: 'text',
          markdown:
            'We know the fundamental property relating HCF and LCM of two integers $a$ and $b$:',
        },
        {
          type: 'math',
          latex: '\\text{HCF}(a, b) \\times \\text{LCM}(a, b) = a \\times b',
        },
        {
          type: 'text',
          markdown:
            'Substitute the given values into the formula:\n\n$$9 \\times \\text{LCM}(306, 657) = 306 \\times 657$$',
        },
        {
          type: 'math',
          latex: '\\text{LCM}(306, 657) = \\frac{306 \\times 657}{9} = 34 \\times 657 = 22338',
        },
        {
          type: 'finalAnswer',
          markdown: '$\\text{LCM}(306, 657) = 22338$',
        },
      ],
    },
  ]);

  // Ex 1.2
  const ex1_2 = await Exercise.create({
    title: 'Exercise 1.2',
    slug: 'exercise-1-2',
    exerciseNumber: '1.2',
    chapterId: chRealNumbers._id,
    classSlug: 'class-10',
    subjectSlug: 'maths',
    chapterSlug: 'chapter-1-real-numbers',
    order: 2,
    isSample: true,
    status: 'published',
  });

  await Solution.create([
    {
      exerciseId: ex1_2._id,
      questionNumber: 1,
      questionText: 'Prove that $\\sqrt{5}$ is an irrational number.',
      order: 1,
      isSample: true,
      status: 'published',
      blocks: [
        {
          type: 'text',
          markdown:
            'We use the **method of contradiction**. Assume on the contrary that $\\sqrt{5}$ is a rational number.\n\nThen there exist co-prime positive integers $a$ and $b$ (where $b \\neq 0$) such that:',
        },
        {
          type: 'math',
          latex: '\\sqrt{5} = \\frac{a}{b} \\implies a = b\\sqrt{5}',
        },
        {
          type: 'text',
          markdown:
            'Squaring both sides:\n\n$$a^2 = 5b^2 \\quad \\text{--- (Equation 1)}$$\n\nThis implies that $5$ divides $a^2$. According to the theorem, if a prime $p$ divides $a^2$, then $p$ divides $a$. Thus, **$5$ divides $a$**.\n\nWe can therefore write $a = 5c$ for some integer $c$.',
        },
        {
          type: 'text',
          markdown:
            'Substitute $a = 5c$ into Equation 1:\n\n$$(5c)^2 = 5b^2 \\implies 25c^2 = 5b^2 \\implies b^2 = 5c^2$$\n\nThis implies that **$5$ divides $b^2$**, so **$5$ divides $b$**.',
        },
        {
          type: 'text',
          markdown:
            'From the above, $5$ is a common factor of both $a$ and $b$. However, this contradicts our initial assumption that $a$ and $b$ are co-prime (having no common factors other than 1).\n\nThis contradiction has arisen because of our incorrect assumption that $\\sqrt{5}$ is rational.',
        },
        {
          type: 'finalAnswer',
          markdown: 'Hence, $\\sqrt{5}$ is an irrational number. (Proved)',
        },
      ],
    },
    {
      exerciseId: ex1_2._id,
      questionNumber: 2,
      questionText: 'Prove that $3 + 2\\sqrt{5}$ is irrational.',
      order: 2,
      isSample: true,
      status: 'published',
      blocks: [
        {
          type: 'text',
          markdown:
            'Assume on the contrary that $3 + 2\\sqrt{5}$ is rational.\n\nThen there exist co-prime integers $a$ and $b$ ($b \\neq 0$) such that:',
        },
        {
          type: 'math',
          latex: '3 + 2\\sqrt{5} = \\frac{a}{b} \\implies 2\\sqrt{5} = \\frac{a}{b} - 3 = \\frac{a - 3b}{b}',
        },
        {
          type: 'math',
          latex: '\\sqrt{5} = \\frac{a - 3b}{2b}',
        },
        {
          type: 'text',
          markdown:
            'Since $a$ and $b$ are integers, $\\frac{a - 3b}{2b}$ is a rational number. This implies that $\\sqrt{5}$ is rational.\n\nHowever, this contradicts the proven fact that $\\sqrt{5}$ is irrational.',
        },
        {
          type: 'finalAnswer',
          markdown: 'Therefore, our assumption was incorrect. $3 + 2\\sqrt{5}$ is an irrational number.',
        },
      ],
    },
  ]);

  // 7. Content Hierarchy: Class 10 Science Chapter 1 (Chemical Reactions and Equations)
  const science10 = subjectMap.get('class-10/science')!;

  const chChemical = await Chapter.create({
    title: 'Chemical Reactions and Equations',
    slug: 'chapter-1-chemical-reactions-and-equations',
    chapterNumber: 1,
    subjectId: science10._id,
    classLevelId: class10._id,
    classSlug: 'class-10',
    subjectSlug: 'science',
    summary:
      'This chapter deals with chemical reactions, writing and balancing chemical equations, and the major categories of reactions: Combination, Decomposition, Displacement, Double Displacement, and Redox reactions.',
    keyPoints: [
      'A chemical reaction involves breaking and making of bonds between atoms to produce new substances.',
      'Law of Conservation of Mass: Mass can neither be created nor destroyed in a chemical reaction.',
      'Exothermic reactions release energy, whereas endothermic reactions absorb heat.',
      'Oxidation is the gain of oxygen or loss of hydrogen/electrons; Reduction is the loss of oxygen or gain of hydrogen/electrons.',
    ],
    faqs: [
      {
        question: 'Why should a magnesium ribbon be cleaned before burning in air?',
        answer:
          'Magnesium is a reactive metal. When exposed to air, it forms a protective layer of magnesium oxide (MgO) on its surface which prevents further combustion. Cleaning it with sandpaper removes this oxide layer.',
      },
      {
        question: 'What is a balanced chemical equation?',
        answer:
          'An equation in which the total number of atoms of each element is equal on both the reactant and product sides, satisfying the Law of Conservation of Mass.',
      },
    ],
    badge: 'Board Priority',
    order: 1,
    isSample: true,
    featured: true,
    status: 'published',
  });

  const exChem1_1 = await Exercise.create({
    title: 'Exercise 1.1',
    slug: 'exercise-1-1',
    exerciseNumber: '1.1',
    chapterId: chChemical._id,
    classSlug: 'class-10',
    subjectSlug: 'science',
    chapterSlug: 'chapter-1-chemical-reactions-and-equations',
    order: 1,
    isSample: true,
    status: 'published',
  });

  await Solution.create([
    {
      exerciseId: exChem1_1._id,
      questionNumber: 1,
      questionText:
        'Write the balanced equation for the following chemical reaction: Hydrogen + Chlorine → Hydrogen chloride',
      order: 1,
      isSample: true,
      status: 'published',
      blocks: [
        {
          type: 'text',
          markdown:
            'Identify the molecular formulas of reactants and products:\n\n- Hydrogen gas: $\\text{H}_2$\n- Chlorine gas: $\\text{Cl}_2$\n- Hydrogen chloride gas: $\\text{HCl}$',
        },
        {
          type: 'math',
          latex: '\\text{H}_2\\text{(g)} + \\text{Cl}_2\\text{(g)} \\longrightarrow 2\\text{HCl(g)}',
        },
        {
          type: 'text',
          markdown:
            '**Atom balance check:**\n- Left side: 2 Hydrogen, 2 Chlorine\n- Right side: 2 × 1 Hydrogen = 2, 2 × 1 Chlorine = 2\n\nThe equation is balanced.',
        },
        {
          type: 'finalAnswer',
          markdown: '$\\text{H}_2\\text{(g)} + \\text{Cl}_2\\text{(g)} \\longrightarrow 2\\text{HCl(g)}$',
        },
      ],
    },
    {
      exerciseId: exChem1_1._id,
      questionNumber: 2,
      questionText:
        'What type of chemical reaction occurs when quicklime (calcium oxide) reacts vigorously with water? Write the balanced equation.',
      order: 2,
      isSample: true,
      status: 'published',
      blocks: [
        {
          type: 'text',
          markdown:
            'When calcium oxide (quicklime) reacts with water, slaked lime (calcium hydroxide) is formed along with a huge release of heat.\n\nBecause two reactants combine to form a single product and heat is released, this reaction is both a **combination reaction** and an **exothermic reaction**.',
        },
        {
          type: 'math',
          latex: '\\text{CaO(s)} + \\text{H}_2\\text{O(l)} \\longrightarrow \\text{Ca(OH)}_2\\text{(aq)} + \\text{Heat}',
        },
        {
          type: 'finalAnswer',
          markdown:
            'Combination and exothermic reaction. Balanced equation: $\\text{CaO(s)} + \\text{H}_2\\text{O(l)} \\longrightarrow \\text{Ca(OH)}_2\\text{(aq)} + \\text{Heat}$',
        },
      ],
    },
  ]);

  // 8. Content Hierarchy: Class 12 Physics Chapter 1 (Electric Charges and Fields)
  const physics12 = subjectMap.get('class-12/physics')!;

  const chPhysics = await Chapter.create({
    title: 'Electric Charges and Fields',
    slug: 'chapter-1-electric-charges-and-fields',
    chapterNumber: 1,
    subjectId: physics12._id,
    classLevelId: class12._id,
    classSlug: 'class-12',
    subjectSlug: 'physics',
    summary:
      'Covers fundamental properties of electric charge, Coulomb’s Law, electric field vectors, electric flux, electric dipoles in uniform fields, and Gauss’s Law with its key applications.',
    keyPoints: [
      'Quantization of charge: q = ne, where n is an integer and e = 1.6 × 10⁻¹⁹ C.',
      'Coulomb’s Law: The electrostatic force between two point charges is inversely proportional to the square of the distance between them.',
      'Electric field E due to a point charge q at distance r: E = (1 / 4πε₀) · (q / r²).',
      'Gauss’s Law: Total electric flux through a closed surface is equal to (1 / ε₀) times the net charge enclosed.',
    ],
    faqs: [
      {
        question: 'What is the physical significance of electric field lines?',
        answer:
          'Electric field lines provide a visual way to represent the magnitude and direction of the electric field. The tangent to a field line gives the direction of the field at that point, and line density indicates field strength.',
      },
      {
        question: 'State Coulomb’s Law in vector form.',
        answer:
          'F₁₂ = (1 / 4πε₀) · (q₁q₂ / r²) · r̂₂₁, showing that electrostatic force acts along the line joining the two charges and obeys Newton’s third law.',
      },
    ],
    badge: 'Core Physics',
    order: 1,
    isSample: true,
    featured: true,
    status: 'published',
  });

  const exPhys1_1 = await Exercise.create({
    title: 'Exercise 1.1',
    slug: 'exercise-1-1',
    exerciseNumber: '1.1',
    chapterId: chPhysics._id,
    classSlug: 'class-12',
    subjectSlug: 'physics',
    chapterSlug: 'chapter-1-electric-charges-and-fields',
    order: 1,
    isSample: true,
    status: 'published',
  });

  await Solution.create([
    {
      exerciseId: exPhys1_1._id,
      questionNumber: 1,
      questionText:
        'What is the force between two small charged spheres having charges of $2 \\times 10^{-7}\\text{ C}$ and $3 \\times 10^{-7}\\text{ C}$ placed $30\\text{ cm}$ apart in air?',
      order: 1,
      isSample: true,
      status: 'published',
      blocks: [
        {
          type: 'text',
          markdown:
            '**Given:**\n- First charge: $q_1 = 2 \\times 10^{-7}\\text{ C}$\n- Second charge: $q_2 = 3 \\times 10^{-7}\\text{ C}$\n- Distance: $r = 30\\text{ cm} = 0.3\\text{ m}$\n- Electrostatic constant in air: $k = \\frac{1}{4\\pi\\varepsilon_0} = 9 \\times 10^9\\text{ N}\\cdot\\text{m}^2/\\text{C}^2$',
        },
        {
          type: 'image',
          src: '/sample-diagrams/coulombs-law-charges.svg',
          alt: "Electrostatic force diagram illustrating Coulomb's Law between two positive point charges separated by distance r",
          caption: 'Figure 1.2: Coulomb repulsion between two like point charges',
          width: 500,
          height: 200,
        },
        {
          type: 'text',
          markdown: 'According to **Coulomb’s Law**:',
        },
        {
          type: 'math',
          latex: 'F = \\frac{1}{4\\pi\\varepsilon_0} \\frac{|q_1 q_2|}{r^2}',
        },
        {
          type: 'math',
          latex: 'F = \\frac{(9 \\times 10^9) \\times (2 \\times 10^{-7}) \\times (3 \\times 10^{-7})}{(0.3)^2} = \\frac{5.4 \\times 10^{-4}}{0.09} = 6 \\times 10^{-3}\\text{ N}',
        },
        {
          type: 'text',
          markdown:
            'Since both charges have like positive polarity, the nature of the electrostatic force is **repulsive**.',
        },
        {
          type: 'finalAnswer',
          markdown: '$F = 6 \\times 10^{-3}\\text{ N}$ (Repulsive force)',
        },
      ],
    },
    {
      exerciseId: exPhys1_1._id,
      questionNumber: 2,
      questionText:
        'The electrostatic force on a small sphere of charge $0.4\\text{ }\\mu\\text{C}$ due to another small sphere of charge $-0.8\\text{ }\\mu\\text{C}$ in air is $0.2\\text{ N}$. (a) What is the distance between the two spheres? (b) What is the force on the second sphere due to the first?',
      order: 2,
      isSample: true,
      status: 'published',
      blocks: [
        {
          type: 'text',
          markdown:
            '**Part (a): Distance between spheres**\n\nGiven:\n- $q_1 = 0.4\\text{ }\\mu\\text{C} = 0.4 \\times 10^{-6}\\text{ C}$\n- $q_2 = -0.8\\text{ }\\mu\\text{C} = -0.8 \\times 10^{-6}\\text{ C}$\n- $F = 0.2\\text{ N}$',
        },
        {
          type: 'math',
          latex: 'r^2 = \\frac{1}{4\\pi\\varepsilon_0} \\frac{|q_1 q_2|}{F} = \\frac{(9 \\times 10^9) \\times (0.4 \\times 10^{-6}) \\times (0.8 \\times 10^{-6})}{0.2}',
        },
        {
          type: 'math',
          latex: 'r^2 = \\frac{2.88 \\times 10^{-3}}{0.2} = 1.44 \\times 10^{-2}\\text{ m}^2 \\implies r = \\sqrt{1.44 \\times 10^{-2}} = 0.12\\text{ m} = 12\\text{ cm}',
        },
        {
          type: 'text',
          markdown:
            '**Part (b): Force on the second sphere**\n\nBy Newton’s Third Law of Motion and Coulomb’s vector formulation, the magnitude of the force exerted by the first sphere on the second is equal and opposite.',
        },
        {
          type: 'finalAnswer',
          markdown:
            '**(a)** The distance between the spheres is $0.12\\text{ m}$ (or $12\\text{ cm}$).\n**(b)** The force on the second sphere is $0.2\\text{ N}$ (attractive, directed towards the first sphere).',
        },
      ],
    },
  ]);

  console.log('✅ Content seeding completed successfully!');
}

if (require.main === module) {
  runContentSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
