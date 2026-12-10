import { LCPE_ITEMS, TOPIC_MAP, stripHtml } from './lcpeData';

export type QuestionDifficulty = 'core' | 'extension';

export interface LcpeQuestion {
  id: string;
  topic: string;
  strand: 1 | 2;
  difficulty: QuestionDifficulty;
  category: 'definition' | 'abbreviation' | 'mnemonic' | 'application';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceRef: string;
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shortenDefinition(text: string, term: string): string {
  let clean = text.trim();
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Remove leading "Term:" or "Term is/are/refers to" to avoid leaking the term or redundancy
  clean = clean.replace(new RegExp(`^${escaped}\\s*[:–-]\\s*`, 'i'), '');
  clean = clean.replace(
    new RegExp(`^${escaped}\\s+(is|are|refers to|involves|means)\\s+`, 'i'),
    (_, verb) => (verb.toLowerCase() === 'are' ? 'Movement patterns that are ' : 'The concept that ')
  );
  // Mask direct occurrences of the term name if still present
  if (term.length > 3) {
    clean = clean.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '_____');
  }
  if (clean.length > 185) {
    const cut = clean.slice(0, 182);
    const lastSpace = cut.lastIndexOf(' ');
    clean = (lastSpace > 120 ? cut.slice(0, lastSpace) : cut) + '...';
  }
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

// Curated curriculum questions covering every topic in depth (especially topics with fewer flashcards like I, 2D, 3C, 4, 8)
const CURATED_QUESTIONS: LcpeQuestion[] = [
  // Topic I: Intro Anatomy & Training Intensities
  {
    id: 'cur-I-1',
    topic: 'I',
    strand: 1,
    difficulty: 'core',
    category: 'definition',
    prompt: 'What is the primary role of a ligament in the musculoskeletal system?',
    options: [
      'Joins bone to bone at a joint',
      'Joins muscle to bone to produce movement',
      'Produces red and white blood cells inside bone marrow',
      'Reduces friction by secreting synovial fluid around muscles',
    ],
    correctIndex: 0,
    explanation: 'Ligaments join bone to bone across a joint (whereas tendons attach muscle to bone).',
    sourceRef: 'Topic I · Anatomy Notes',
  },
  {
    id: 'cur-I-2',
    topic: 'I',
    strand: 1,
    difficulty: 'core',
    category: 'definition',
    prompt: 'Which structure connects muscle to bone?',
    options: ['Tendon', 'Ligament', 'Cartilage', 'Synovial membrane'],
    correctIndex: 0,
    explanation: 'Tendons connect muscle to bone so muscular contraction pulls on the skeleton to create movement.',
    sourceRef: 'Topic I · Anatomy Notes',
  },
  {
    id: 'cur-I-3',
    topic: 'I',
    strand: 1,
    difficulty: 'core',
    category: 'application',
    prompt: 'During the upward push phase of a bench press, what type of muscular contraction occurs in the pectorals and triceps?',
    options: [
      'Concentric contraction (muscle shortens under tension)',
      'Eccentric contraction (muscle lengthens under tension)',
      'Isometric contraction (muscle length stays constant)',
      'Isokinetic relaxation',
    ],
    correctIndex: 0,
    explanation: 'Concentric contraction involves the shortening of the muscle while generating force, such as pushing the bar away from the chest.',
    sourceRef: 'Topic I · Muscular System',
  },
  {
    id: 'cur-I-4',
    topic: 'I',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Holding a plank or a rugby scrum engagement without joint movement is an example of which muscle contraction?',
    options: [
      'Isometric contraction',
      'Concentric contraction',
      'Eccentric contraction',
      'Ballistic contraction',
    ],
    correctIndex: 0,
    explanation: 'In an isometric contraction, the muscle generates tension without changing length or moving the joint.',
    sourceRef: 'Topic I · Muscular System',
  },
  {
    id: 'cur-I-5',
    topic: 'I',
    strand: 1,
    difficulty: 'core',
    category: 'application',
    prompt: 'How is an athlete’s estimated Maximum Heart Rate (MHR) commonly calculated in LCPE training intensity zones?',
    options: [
      '220 minus age (220 − age)',
      '200 plus resting heart rate',
      '180 minus body mass in kg',
      'Resting heart rate multiplied by 2.5',
    ],
    correctIndex: 0,
    explanation: 'Estimated Maximum Heart Rate (MHR) is calculated as 220 − age, which is then used to set aerobic and anaerobic percentage training zones.',
    sourceRef: 'Topic I · Training Intensities',
  },

  // Topic 1A: Learning & improving skill
  {
    id: 'cur-1A-1',
    topic: '1A',
    strand: 1,
    difficulty: 'core',
    category: 'mnemonic',
    prompt: 'In LCPE, the mnemonic ACEFACE is used to recall the seven:',
    options: [
      'Indicators of a skilful performance',
      'Characteristics of a skilful performance',
      'Principles of effective training',
      'Phases of a RAMP warm-up',
    ],
    correctIndex: 0,
    explanation: 'ACEFACE gives the 7 indicators of a skilful performance: Aesthetically pleasing, Consistent, Efficient, Fluent, Accurate, Controlled, Economical. (TACK gives the 4 characteristics.)',
    sourceRef: 'Topic 1A · Mnemonic ACEFACE',
  },
  {
    id: 'cur-1A-2',
    topic: '1A',
    strand: 1,
    difficulty: 'extension',
    category: 'mnemonic',
    prompt: 'In the mnemonic TACK (characteristics of a skilful performance), what does the letter K stand for?',
    options: [
      'Kinaesthetic awareness',
      'Kinetic energy transfer',
      'Knowledge of results',
      'Key tactical cueing',
    ],
    correctIndex: 0,
    explanation: 'TACK stands for Technical execution, Anticipation, Consistency, and Kinaesthetic awareness (feeling where the body is and how it moves).',
    sourceRef: 'Topic 1A · Mnemonic TACK',
  },
  {
    id: 'cur-1A-3',
    topic: '1A',
    strand: 1,
    difficulty: 'core',
    category: 'application',
    prompt: 'Taking a penalty kick in soccer or serving in tennis is best classified on the pacing continuum as:',
    options: [
      'A self-paced skill',
      'An externally paced skill',
      'An open reactive skill',
      'A continuous cyclical skill',
    ],
    correctIndex: 0,
    explanation: 'In self-paced skills, the performer controls when to start and the speed of execution.',
    sourceRef: 'Topic 1A · Skill Continua',
  },
  {
    id: 'cur-1A-4',
    topic: '1A',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Which stage of learning is characterised by frequent errors, conscious attention to every movement step, and heavy reliance on extrinsic feedback?',
    options: [
      'Cognitive stage',
      'Associative stage',
      'Autonomous stage',
      'Retention stage',
    ],
    correctIndex: 0,
    explanation: 'Learners begin in the cognitive stage (building a mental picture, high error rate), progress to associative (refining), and reach autonomous (habitual/automatic).',
    sourceRef: 'Topic 1A · Stages of Learning',
  },

  // Topic 1B: Biomechanics
  {
    id: 'cur-1B-1',
    topic: '1B',
    strand: 1,
    difficulty: 'core',
    category: 'application',
    prompt: 'When a sprinter pushes forcefully backwards against the starting blocks and is propelled forwards, which of Newton’s laws is demonstrated?',
    options: [
      'Newton’s Third Law (Action–Reaction / Counterforce)',
      'Newton’s First Law (Inertia)',
      'Newton’s Law of Gravitational Attraction',
      'Principle of Diminishing Returns',
    ],
    correctIndex: 0,
    explanation: 'Newton’s Third Law states that for every action (force), there is an equal and opposite reaction (counterforce).',
    sourceRef: 'Topic 1B · Newton’s Laws',
  },
  {
    id: 'cur-1B-2',
    topic: '1B',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'In a third-class lever (the most common lever in the human body, such as a bicep curl), which component sits in the middle?',
    options: [
      'Effort (between the fulcrum and the load)',
      'Fulcrum (between the effort and the load)',
      'Load (between the fulcrum and the effort)',
      'Resistance arm only',
    ],
    correctIndex: 0,
    explanation: 'Remember 1-2-3 = F-L-E: First class has Fulcrum in the middle, Second has Load in the middle, Third has Effort in the middle (high speed/range of movement).',
    sourceRef: 'Topic 1B · Levers',
  },
  {
    id: 'cur-1B-3',
    topic: '1B',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Why does a second-class lever (e.g., rising onto tiptoes during a calf raise) have a high mechanical advantage?',
    options: [
      'The effort arm is longer than the load arm',
      'The load arm is longer than the effort arm',
      'The fulcrum sits directly on top of the effort',
      'No gravity acts on the lever arm',
    ],
    correctIndex: 0,
    explanation: 'A lever has mechanical advantage when its effort arm is longer than its load arm, allowing a smaller muscular effort to move a heavy load.',
    sourceRef: 'Topic 1B · Mechanical Advantage',
  },

  // Topic 2A: Physical demands
  {
    id: 'cur-2A-1',
    topic: '2A',
    strand: 1,
    difficulty: 'core',
    category: 'definition',
    prompt: 'Which set contains ONLY Health-Related Fitness (HRF) components?',
    options: [
      'Cardiovascular endurance, muscular strength, muscular endurance, flexibility, body composition',
      'Agility, balance, coordination, power, reaction time, speed',
      'Speed endurance, reaction time, agility, power',
      'Aesthetics, fluency, consistency, control',
    ],
    correctIndex: 0,
    explanation: 'HRF focuses on health and daily functional wellbeing (cardiovascular endurance, muscular strength & endurance, flexibility, body composition); PRF covers skill/sport components like agility, balance, coordination, power, reaction time, speed.',
    sourceRef: 'Topic 2A · HRF vs PRF',
  },
  {
    id: 'cur-2A-2',
    topic: '2A',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Which energy system provides immediate ATP for maximal efforts lasting roughly 0–10 seconds (e.g., a 60m sprint or shot put)?',
    options: [
      'ATP-PC (Alactacid) system',
      'Aerobic energy system',
      'Beta-oxidation fat system',
      'Slow-twitch oxidative system',
    ],
    correctIndex: 0,
    explanation: 'The ATP-PC system breaks down stored creatine phosphate without oxygen to resynthesise ATP instantly for short, explosive bursts up to ~10 seconds.',
    sourceRef: 'Topic 2A · Energy Systems',
  },
  {
    id: 'cur-2A-3',
    topic: '2A',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'What is a key by-product that accumulates during high-intensity anaerobic glycolysis (roughly 10 seconds to 2–3 minutes), contributing to muscle fatigue?',
    options: [
      'Lactic acid (lactate and hydrogen ions)',
      'Pure creatine phosphate',
      'Vitamin C',
      'Carbon monoxide',
    ],
    correctIndex: 0,
    explanation: 'Anaerobic glycolysis breaks down glucose/glycogen without sufficient oxygen, yielding rapid ATP along with lactic acid accumulation.',
    sourceRef: 'Topic 2A · Energy Systems',
  },

  // Topic 2B: Principles of training
  {
    id: 'cur-2B-1',
    topic: '2B',
    strand: 1,
    difficulty: 'core',
    category: 'mnemonic',
    prompt: 'Which FITT variable adjusts "how hard" an athlete works during a training session?',
    options: ['Intensity', 'Frequency', 'Time', 'Type'],
    correctIndex: 0,
    explanation: 'FITT stands for Frequency (how often), Intensity (how hard), Time (how long), and Type (mode of training).',
    sourceRef: 'Topic 2B · FITT Principle',
  },
  {
    id: 'cur-2B-2',
    topic: '2B',
    strand: 1,
    difficulty: 'extension',
    category: 'definition',
    prompt: 'In the SPORTRAID principles of training, what does "Diminishing Returns" describe?',
    options: [
      'As an athlete approaches their genetic fitness ceiling, additional training produces smaller performance gains',
      'Stopping training completely causes fitness gains to reverse rapidly',
      'Training sessions should repeat the exact same drill every day',
      'Beginners never improve during their first six weeks of exercise',
    ],
    correctIndex: 0,
    explanation: 'Diminishing returns means highly trained athletes experience smaller incremental improvements for the same training volume compared to beginners.',
    sourceRef: 'Topic 2B · SPORTRAID',
  },
  {
    id: 'cur-2B-3',
    topic: '2B',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Within periodisation, what is a "macrocycle"?',
    options: [
      'A long-term overall training plan (typically an entire season or year)',
      'A single 45-minute training session',
      'A 1-week micro-block focused only on tapering',
      'A 10-second maximal sprint interval',
    ],
    correctIndex: 0,
    explanation: 'Periodisation divides training into a Macrocycle (season/year), Mesocycles (monthly blocks/phases), and Microcycles (weekly plans).',
    sourceRef: 'Topic 2B · Periodisation',
  },

  // Topic 2C: Psychological demands
  {
    id: 'cur-2C-1',
    topic: '2C',
    strand: 1,
    difficulty: 'core',
    category: 'application',
    prompt: 'According to the Inverted-U Theory of arousal, when does optimal athletic performance occur?',
    options: [
      'At a moderate/optimal level of arousal tailored to the task and performer',
      'At the lowest possible arousal close to sleep',
      'Only at extreme panic-level arousal',
      'Arousal has no relationship with sports performance',
    ],
    correctIndex: 0,
    explanation: 'Performance rises with arousal up to an optimal midpoint; both under-arousal and over-arousal reduce performance quality.',
    sourceRef: 'Topic 2C · Arousal Theories',
  },
  {
    id: 'cur-2C-2',
    topic: '2C',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'How does the Catastrophe Theory differ from the Inverted-U Theory when cognitive anxiety is high?',
    options: [
      'Over-arousal triggers a sudden, dramatic drop in performance rather than a smooth gradual decline',
      'Performance climbs endlessly with higher anxiety',
      'Only physical arousal matters while cognitive anxiety is ignored',
      'Performance stays locked at 100% regardless of stress',
    ],
    correctIndex: 0,
    explanation: 'Catastrophe Theory shows that when high somatic arousal combines with high cognitive anxiety, performance can suffer a steep collapse ("choking").',
    sourceRef: 'Topic 2C · Catastrophe Theory',
  },
  {
    id: 'cur-2C-3',
    topic: '2C',
    strand: 1,
    difficulty: 'core',
    category: 'definition',
    prompt: 'Which psychological strategy involves controlled breathing to focus and calm the mind under competitive pressure?',
    options: ['Centring', 'Tangible reinforcement', 'Catastrophe priming', 'External pacing'],
    correctIndex: 0,
    explanation: 'Centring uses deep, controlled breathing to calm somatic arousal and refocus attention on the task.',
    sourceRef: 'Topic 2C · Stress Management',
  },

  // Topic 2D: Diet & nutrition
  {
    id: 'cur-2D-1',
    topic: '2D',
    strand: 1,
    difficulty: 'core',
    category: 'definition',
    prompt: 'What is the primary physiological function of protein in an athlete’s diet?',
    options: [
      'Repairing and building muscle tissue (plus producing enzymes and hormones)',
      'Serving as the sole immediate fuel during a 50m sprint',
      'Replacing all water lost through sweating',
      'Blocking carbohydrate absorption in the gut',
    ],
    correctIndex: 0,
    explanation: 'Protein is vital for repairing micro-tears and building muscle tissue, as well as forming hormones, enzymes, and supporting immunity.',
    sourceRef: 'Topic 2D · Macronutrients',
  },
  {
    id: 'cur-2D-2',
    topic: '2D',
    strand: 1,
    difficulty: 'core',
    category: 'application',
    prompt: 'Which macronutrient is the body’s primary preferred fuel source for moderate-to-high-intensity exercise and glycogen storage?',
    options: ['Carbohydrates', 'Saturated fats', 'Dietary fibre', 'Trace minerals'],
    correctIndex: 0,
    explanation: 'Carbohydrates are stored as muscle and liver glycogen and supply rapid, efficient energy for high-intensity and endurance exercise.',
    sourceRef: 'Topic 2D · Carbohydrates',
  },
  {
    id: 'cur-2D-3',
    topic: '2D',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'How do unsaturated fats differ from saturated fats in an athlete’s diet?',
    options: [
      'Unsaturated fats (from plant oils and oily fish) promote healthy cardiac function, whereas excess saturated fats raise blood cholesterol and heart disease risk',
      'Saturated fats come only from plant oils and lower blood cholesterol',
      'Unsaturated fats provide zero calories per gram',
      'Both have identical negative effects on arterial health',
    ],
    correctIndex: 0,
    explanation: 'Unsaturated fats (nuts, olive oil, fish) support heart health, while excess saturated fats (processed/fatty meats, pastries) raise cholesterol and cardiac risk.',
    sourceRef: 'Topic 2D · Fats',
  },
  {
    id: 'cur-2D-4',
    topic: '2D',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Why is an isotonic sports drink often chosen during prolonged (>60 min) intense exercise?',
    options: [
      'It matches body fluid concentration to replace water, electrolytes, and carbohydrates rapidly',
      'It contains pure protein to halt digestion',
      'It eliminates all glycogen stores during halftime',
      'It has zero sodium and twice the sugar of hypertonic syrup',
    ],
    correctIndex: 0,
    explanation: 'Isotonic drinks have similar osmolarity to blood, enabling fast fluid absorption while supplying carbohydrates and electrolytes.',
    sourceRef: 'Topic 2D · Hydration',
  },

  // Topic 3A: Structures & strategies
  {
    id: 'cur-3A-1',
    topic: '3A',
    strand: 1,
    difficulty: 'core',
    category: 'mnemonic',
    prompt: 'In artistic and aesthetic activities (such as dance or gymnastics), the mnemonic BASTE stands for:',
    options: [
      'Body, Action, Space, Time, Energy',
      'Balance, Agility, Speed, Technique, Endurance',
      'Biomechanics, Arousal, Strength, Tactics, Execution',
      'Base, Angle, Spin, Trajectory, Effort',
    ],
    correctIndex: 0,
    explanation: 'BASTE captures the five compositional elements of movement: Body, Action, Space, Time, and Energy.',
    sourceRef: 'Topic 3A · Mnemonic BASTE',
  },
  {
    id: 'cur-3A-2',
    topic: '3A',
    strand: 1,
    difficulty: 'extension',
    category: 'mnemonic',
    prompt: 'When evaluating aesthetic scoring criteria using DATES, what do D and E stand for?',
    options: [
      'Difficulty and Execution',
      'Duration and Endurance',
      'Defence and Efficiency',
      'Dynamics and Energy',
    ],
    correctIndex: 0,
    explanation: 'DATES stands for Difficulty, Artistic value, Technical components, Execution, and Scoring.',
    sourceRef: 'Topic 3A · Mnemonic DATES',
  },
  {
    id: 'cur-3A-3',
    topic: '3A',
    strand: 1,
    difficulty: 'core',
    category: 'mnemonic',
    prompt: 'Which 3-step decision cycle (RAR) helps players modify team strategies mid-game?',
    options: [
      'Recognise, Anticipate, React',
      'Run, Attack, Recover',
      'Raise, Activate, Rest',
      'Review, Assess, Repeat',
    ],
    correctIndex: 0,
    explanation: 'RAR stands for Recognise (read opponent cues), Anticipate (predict next play), and React (adjust formation or tactic).',
    sourceRef: 'Topic 3A · Mnemonic RAR',
  },

  // Topic 3B: Safe practice
  {
    id: 'cur-3B-1',
    topic: '3B',
    strand: 1,
    difficulty: 'core',
    category: 'mnemonic',
    prompt: 'What are the four ordered phases of a RAMP warm-up?',
    options: [
      'Raise, Activate, Mobilise, Potentiate',
      'Run, Accelerate, Massage, Perform',
      'Rest, Apply ice, Move, Protect',
      'Recognise, Anticipate, Modify, Play',
    ],
    correctIndex: 0,
    explanation: 'RAMP raises heart rate/temp, activates key muscles, mobilises joints dynamically, and potentiates sport-specific speed/power.',
    sourceRef: 'Topic 3B · Mnemonic RAMP',
  },
  {
    id: 'cur-3B-2',
    topic: '3B',
    strand: 1,
    difficulty: 'core',
    category: 'mnemonic',
    prompt: 'In immediate first-aid treatment for minor sprains and strains, what does PRICE stand for?',
    options: [
      'Protection, Rest, Ice, Compression, Elevation',
      'Prevention, Recovery, Intensity, Cooling, Exercise',
      'Pulse, Respiration, Injury, Care, Evacuation',
      'Posture, Rotation, Impact, Control, Extension',
    ],
    correctIndex: 0,
    explanation: 'PRICE stands for Protection, Rest, Ice, Compression, and Elevation to control swelling and prevent further soft-tissue damage.',
    sourceRef: 'Topic 3B · Mnemonic PRICE',
  },
  {
    id: 'cur-3B-3',
    topic: '3B',
    strand: 1,
    difficulty: 'extension',
    category: 'mnemonic',
    prompt: 'During on-field injury assessment using SALTAPS, what is the difference between the two As?',
    options: [
      'First A = Ask the athlete about the injury; Second A = Active movement (athlete moves limb themselves)',
      'First A = Apply ice immediately; Second A = Ambulance call',
      'First A = Assess shoes; Second A = Aerobic cool-down',
      'Both As stand for Assisted stretching',
    ],
    correctIndex: 0,
    explanation: 'SALTAPS: See, Ask, Look, Touch (with consent), Active movement, Passive movement, Strength.',
    sourceRef: 'Topic 3B · Mnemonic SALTAPS',
  },

  // Topic 3C: Coach & official
  {
    id: 'cur-3C-1',
    topic: '3C',
    strand: 1,
    difficulty: 'core',
    category: 'mnemonic',
    prompt: 'Coaches use the STEP framework to adapt sessions for inclusion or progression. What does STEP stand for?',
    options: [
      'Space, Task, Equipment, People',
      'Speed, Timing, Effort, Power',
      'Strength, Technique, Endurance, Pace',
      'Safety, Tactics, Evaluation, Practice',
    ],
    correctIndex: 0,
    explanation: 'STEP stands for modifying Space (area size), Task (rules/goals), Equipment (size/weight), and People (groupings/teams).',
    sourceRef: 'Topic 3C · Mnemonic STEP',
  },
  {
    id: 'cur-3C-2',
    topic: '3C',
    strand: 1,
    difficulty: 'core',
    category: 'application',
    prompt: 'In SMART goal setting, what does the "M" require?',
    options: [
      'Measurable — progress can be tracked objectively using numbers or clear benchmarks',
      'Maximal — every target must demand 100% effort daily',
      'Mental — goals must never include physical times or distances',
      'Mandatory — goals must be imposed without athlete input',
    ],
    correctIndex: 0,
    explanation: 'SMART goals are Specific, Measurable, Achievable/Agreed, Realistic, and Timebound.',
    sourceRef: 'Topic 3C · SMART Goals',
  },
  {
    id: 'cur-3C-3',
    topic: '3C',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Which coaching style involves the coach making all decisions with minimal athlete input, useful in high-risk safety drills or beginners needing clear structure?',
    options: [
      'Autocratic (command) style',
      'Democratic (cooperative) style',
      'Laissez-faire style',
      'Peer-led style',
    ],
    correctIndex: 0,
    explanation: 'An autocratic coach directs decisions centrally (fast and safe in urgent settings), whereas democratic coaching shares ownership with athletes.',
    sourceRef: 'Topic 3C · Coaching Styles',
  },

  // Topic 4: Planning for optimum performance
  {
    id: 'cur-4-1',
    topic: '4',
    strand: 1,
    difficulty: 'core',
    category: 'application',
    prompt: 'In Topic 4 (Planning for Optimum Performance), which tool objectively assesses an athlete’s competitive anxiety?',
    options: [
      'SCAT (Sports Competitive Anxiety Test)',
      'Beep Test (20m shuttle run)',
      'Sit and Reach box',
      'Skinfold callipers',
    ],
    correctIndex: 0,
    explanation: 'SCAT measures trait competitive anxiety, while SMS tracks motivation and TSCI measures trait sport confidence.',
    sourceRef: 'Topic 4 · Psychological Profiling',
  },
  {
    id: 'cur-4-2',
    topic: '4',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'How does objective performance analysis differ from subjective comparison when benchmarking against a model performer?',
    options: [
      'Objective comparison uses specific measurable data (stats, GPS distances, shot percentages), while subjective relies on opinion/observation',
      'Objective comparison uses only spectator applause',
      'Subjective comparison uses stopwatch times and heart rate monitors',
      'There is no difference between objective and subjective analysis',
    ],
    correctIndex: 0,
    explanation: 'Objective analysis relies on quantitative metrics (times, percentages, heart rate, GPS), while subjective relies on qualitative judgements.',
    sourceRef: 'Topic 4 · Performance Analysis',
  },
  {
    id: 'cur-4-3',
    topic: '4',
    strand: 1,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Which combination of methods helps an athlete review structures and strategies in Topic 4?',
    options: [
      'Video analysis, match statistics, GPS heat maps, and self-reflection sheets',
      'Blood doping and altitude tents',
      'Random guesswork without recording data',
      'Ignoring opposition patterns completely',
    ],
    correctIndex: 0,
    explanation: 'Topic 4 specifies video analysis, match statistics, GPS trackers/heat maps, and self-reflection sheets to evaluate tactical execution.',
    sourceRef: 'Topic 4 · Structures & Strategies Review',
  },

  // Topic 5: Promoting physical activity
  {
    id: 'cur-5-1',
    topic: '5',
    strand: 2,
    difficulty: 'core',
    category: 'definition',
    prompt: 'Which type of organisation delivers community-led local initiatives (such as local Parkruns and schools programmes) across Ireland?',
    options: [
      'Local Sports Partnerships (LSPs)',
      'World Anti-Doping Agency (WADA)',
      'International Olympic Committee (IOC)',
      'Private pharmaceutical manufacturers',
    ],
    correctIndex: 0,
    explanation: 'Local Sports Partnerships (LSPs) promote physical activity locally across all age groups through community-led initiatives.',
    sourceRef: 'Topic 5 · LSPs',
  },
  {
    id: 'cur-5-2',
    topic: '5',
    strand: 2,
    difficulty: 'extension',
    category: 'application',
    prompt: 'What is the core aim of a National Governing Body’s (NGB) Long-Term Athlete Development (LTAD) pathway?',
    options: [
      'To provide age-appropriate stages from fundamental movement and grassroots participation through to elite performance and active life',
      'To specialise 6-year-olds in one single position immediately',
      'To eliminate recreational participation in favour of TV contracts',
      'To ban multi-sport sampling before age 18',
    ],
    correctIndex: 0,
    explanation: 'LTAD pathways guide progressive physical literacy, skill development, competition, and lifelong participation.',
    sourceRef: 'Topic 5 · LTAD Pathways',
  },

  // Topic 6: Ethics & fair play
  {
    id: 'cur-6-1',
    topic: '6',
    strand: 2,
    difficulty: 'core',
    category: 'mnemonic',
    prompt: 'The four principles of ethical practice represented by the mnemonic FIRE are:',
    options: [
      'Fairness, Integrity, Respect, Equity',
      'Fitness, Intensity, Recovery, Effort',
      'Focus, Imagery, Rituals, Energy',
      'Funding, Inclusion, Rules, Equipment',
    ],
    correctIndex: 0,
    explanation: 'FIRE stands for Fairness, Integrity, Respect, and Equity—core pillars of ethical sport.',
    sourceRef: 'Topic 6 · Mnemonic FIRE',
  },
  {
    id: 'cur-6-2',
    topic: '6',
    strand: 2,
    difficulty: 'extension',
    category: 'application',
    prompt: 'How does "gamesmanship" differ from "sportsmanship"?',
    options: [
      'Gamesmanship bends rules to gain an unfair psychological or tactical edge (e.g., time-wasting, diving), while sportsmanship upholds fairness and respect',
      'Gamesmanship means shaking hands after defeat',
      'Sportsmanship requires violating WADA rules',
      'Both terms mean exactly the same thing',
    ],
    correctIndex: 0,
    explanation: 'Sportsmanship respects opponents, officials, and the spirit of the game; gamesmanship pushes boundaries (simulation, sledging, delaying restarts) without always breaking written rules.',
    sourceRef: 'Topic 6 · Ethics & Fair Play',
  },
  {
    id: 'cur-6-3',
    topic: '6',
    strand: 2,
    difficulty: 'extension',
    category: 'definition',
    prompt: 'Under WADA rules, how many whereabouts failures (filing failures or missed tests) within a 12-month period constitute an Anti-Doping Rule Violation (ADRV)?',
    options: [
      'Three whereabouts failures in 12 months (leading to a 2-year ban)',
      'One single late login',
      'Ten consecutive missed Olympics',
      'Whereabouts failures carry no sanction',
    ],
    correctIndex: 0,
    explanation: 'Three whereabouts failures (filing failures or missed tests) in 12 months constitute an ADRV carrying a two-year ban.',
    sourceRef: 'Topic 6 · Anti-Doping Rules',
  },

  // Topic 7: Inclusion
  {
    id: 'cur-7-1',
    topic: '7',
    strand: 2,
    difficulty: 'core',
    category: 'application',
    prompt: 'What is the primary role of Sport Inclusion Disability Officers (SIDOs) in Ireland?',
    options: [
      'Creating and supporting inclusive physical activity and sport opportunities for people with disabilities locally',
      'Broadcasting Champions League matches on commercial TV',
      'Issuing drug-testing bans for professional athletes',
      'Designing Olympic stadium architecture',
    ],
    correctIndex: 0,
    explanation: 'SIDOs work through Local Sports Partnerships and Cara/Sport Ireland networks to remove barriers and build inclusive programmes for people with disabilities.',
    sourceRef: 'Topic 7 · Inclusion',
  },
  {
    id: 'cur-7-2',
    topic: '7',
    strand: 2,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Which best illustrates Adapted Physical Activity (APA) while preserving the core integrity of a sport?',
    options: [
      'Wheelchair basketball modifying travel/dribble rules for wheelchair propulsion while keeping hoops, court objectives, and competitive rules',
      'Excluding participants with mobility needs from PE lessons',
      'Eliminating scoring and competition altogether',
      'Requiring every athlete to use identical unadapted equipment',
    ],
    correctIndex: 0,
    explanation: 'APA adapts rules, equipment, or environment so individuals with disabilities can participate meaningfully while preserving the sport’s core challenge and integrity.',
    sourceRef: 'Topic 7 · Adapted Physical Activity',
  },

  // Topic 8: Technology & media
  {
    id: 'cur-8-1',
    topic: '8',
    strand: 2,
    difficulty: 'core',
    category: 'application',
    prompt: 'How do GPS athlete-tracking vests directly benefit coaches and performers?',
    options: [
      'They quantify distance covered, high-speed sprints, and workload to manage training load and reduce injury risk',
      'They replace the need for officials on the pitch',
      'They automatically inject glycogen into muscles',
      'They only record spectator ticket sales',
    ],
    correctIndex: 0,
    explanation: 'GPS wearables monitor player workload, sprint distances, and heat maps, allowing coaches to tailor training load and prevent overtraining.',
    sourceRef: 'Topic 8 · Sports Technology',
  },
  {
    id: 'cur-8-2',
    topic: '8',
    strand: 2,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Which is a recognised negative impact of Video Assistant Referee (VAR) or Hawk-Eye officiating technology?',
    options: [
      'Disruption to match flow/atmosphere due to delays while reviewing decisions',
      'Guaranteed elimination of all subjectivity in every rule worldwide',
      'Complete removal of referees from stadiums',
      'Lower accuracy on goal-line or line-call decisions',
    ],
    correctIndex: 0,
    explanation: 'While VAR/TMO/Hawk-Eye improve accuracy on major calls, delays can interrupt game momentum and dampen spontaneous stadium celebrations.',
    sourceRef: 'Topic 8 · Officiating Technology',
  },
  {
    id: 'cur-8-3',
    topic: '8',
    strand: 2,
    difficulty: 'extension',
    category: 'application',
    prompt: 'How does the "Golden Triangle" connect sport, media, and sponsorship?',
    options: [
      'Media coverage attracts audiences, which attracts commercial sponsors, providing funding back into sport to raise profile and participation',
      'Three referees collaborate on VAR calls',
      'Three macronutrients balance an athlete’s diet',
      'Athletes train in three macrocycles per week',
    ],
    correctIndex: 0,
    explanation: 'Sport, media, and business/sponsorship reinforce one another: media visibility draws viewers, sponsors pay for exposure, and revenue funds sport.',
    sourceRef: 'Topic 8 · Media & Sport',
  },

  // Topic 9: Gender & activity (Prescribed!)
  {
    id: 'cur-9-1',
    topic: '9',
    strand: 2,
    difficulty: 'core',
    category: 'application',
    prompt: 'Which school initiative is specifically recognised in Topic 9 for promoting active participation across schools in Ireland?',
    options: [
      'Active School Flag (ASF)',
      'World Anti-Doping Code',
      'Therapeutic Use Exemption',
      'Catastrophe Threshold Flag',
    ],
    correctIndex: 0,
    explanation: 'The Active School Flag (ASF) encourages whole-school physical activity and inclusive PE participation for boys and girls.',
    sourceRef: 'Topic 9 · Prescribed Topic',
  },
  {
    id: 'cur-9-2',
    topic: '9',
    strand: 2,
    difficulty: 'extension',
    category: 'application',
    prompt: 'How can negative media representations of the "ideal body" impact young men’s and women’s participation in physical activity?',
    options: [
      'They can trigger body dissatisfaction, social physique anxiety, avoidance of certain activities, or unhealthy supplement/muscle-building pressures',
      'They eliminate all drop-off in teenage sport participation',
      'They ensure equal broadcast coverage across all genders',
      'They affect only professional referees',
    ],
    correctIndex: 0,
    explanation: 'Unrealistic "perfect body" portrayals can lower body image and self-efficacy, driving withdrawal from visible sports or extreme gym/appearance behaviours.',
    sourceRef: 'Topic 9 · Body Image & Gender',
  },
  {
    id: 'cur-9-3',
    topic: '9',
    strand: 2,
    difficulty: 'core',
    category: 'application',
    prompt: 'Which practical measure helps close the teenage gender participation gap in schools and clubs?',
    options: [
      'Offering broad non-competitive and recreational choices alongside visible female role models and equal facility access',
      'Restricting girls to spectator roles during school leagues',
      'Removing changing facilities and evening floodlights',
      'Evaluating PE solely on elite male standards',
    ],
    correctIndex: 0,
    explanation: 'Broad inclusive PE choices, positive female role models, peer support, and equitable scheduling/facilities boost girls’ participation.',
    sourceRef: 'Topic 9 · Addressing Gender Imbalance',
  },

  // Topic 10: Business & enterprise (Prescribed!)
  {
    id: 'cur-10-1',
    topic: '10',
    strand: 2,
    difficulty: 'core',
    category: 'definition',
    prompt: 'What is "merchandising" in the business of sport?',
    options: [
      'Selling branded team or athlete products (jerseys, scarves, equipment) to fans to generate revenue and brand loyalty',
      'A personal athlete contract endorsing a soft drink',
      'Mandatory anti-doping testing at championships',
      'Free coaching workshops run by schools',
    ],
    correctIndex: 0,
    explanation: 'Merchandising generates income by selling official licensed apparel and products bearing a club, event, or athlete’s brand.',
    sourceRef: 'Topic 10 · Business & Enterprise',
  },
  {
    id: 'cur-10-2',
    topic: '10',
    strand: 2,
    difficulty: 'extension',
    category: 'application',
    prompt: 'What is a key disadvantage for an NGB or club that relies heavily on a single commercial sponsor?',
    options: [
      'Financial vulnerability if the sponsor withdraws, plus potential pressure over scheduling or association with unhealthy products (e.g., fast food/gambling)',
      'Grassroots facilities receive too many floodlights',
      'Coaches no longer need qualifications',
      'Athletes automatically lose eligibility for all events',
    ],
    correctIndex: 0,
    explanation: 'Over-reliance on commercial sponsorship creates financial risk if funding ends and ethical tensions if sponsor brands clash with health values.',
    sourceRef: 'Topic 10 · Sponsorship Pros & Cons',
  },
  {
    id: 'cur-10-3',
    topic: '10',
    strand: 2,
    difficulty: 'extension',
    category: 'application',
    prompt: 'Why is sports-related advertising involving fast-food, sugary drinks, or gambling scrutinised in Topic 10?',
    options: [
      'Frequent exposure associates unhealthy products with elite athletic success, sending mixed health messages to young people',
      'It increases the price of school textbooks',
      'It stops fans from watching live sport on TV',
      'It violates Newton’s Second Law',
    ],
    correctIndex: 0,
    explanation: 'Linking athletic role models with high-sugar, alcohol, or betting brands normalises unhealthy choices among young viewers.',
    sourceRef: 'Topic 10 · Sport Advertising',
  },
];

// Dynamically generate verified MCQs from all 27 Abbreviations + clean Definition flashcards in lcpeRaw.json
function buildFlashcardQuestions(): LcpeQuestion[] {
  const generated: LcpeQuestion[] = [];

  const abbrItems = LCPE_ITEMS.filter(
    (item) => item.src === 'flash' && item.sub === 'Abbreviation' && item.title
  );

  const abbrPairs = abbrItems.map((item) => {
    const clean = stripHtml(item.html);
    const eqIdx = clean.indexOf('=');
    const code = eqIdx > -1 ? clean.slice(0, eqIdx).trim() : item.title!;
    const expansion = eqIdx > -1 ? clean.slice(eqIdx + 1).trim() : clean;
    return { item, code, expansion };
  });

  for (const pair of abbrPairs) {
    const distractors = deterministicShuffle(
      abbrPairs.filter((other) => other.code !== pair.code).map((o) => o.expansion),
      `abbr-${pair.item.id}`
    ).slice(0, 3);

    const options = deterministicShuffle([pair.expansion, ...distractors], `opt-abbr-${pair.item.id}`);
    const correctIndex = options.indexOf(pair.expansion);
    const topicInfo = TOPIC_MAP[pair.item.topic];

    generated.push({
      id: `fc-abbr-${pair.item.id}`,
      topic: pair.item.topic,
      strand: (topicInfo?.strand ?? 1) as 1 | 2,
      difficulty: pair.item.ol ? 'core' : 'extension',
      category: 'abbreviation',
      prompt: `What does the LCPE abbreviation ${pair.code} stand for?`,
      options,
      correctIndex,
      explanation: `${pair.code} stands for ${pair.expansion}.`,
      sourceRef: `Topic ${pair.item.topic} · Flashcard`,
    });
  }

  const defItems = LCPE_ITEMS.filter(
    (item) =>
      item.src === 'flash' &&
      item.sub === 'Definition' &&
      item.title &&
      // Skip 2 items that are tiny acronyms disguised as defs (HEPA/MVPA already clear, keep them!)
      stripHtml(item.html).length >= 12
  );

  const defEntries = defItems.map((item) => ({
    item,
    term: item.title!.trim(),
    defText: shortenDefinition(stripHtml(item.html), item.title!.trim()),
  }));

  for (const entry of defEntries) {
    // Same-strand terms make great distractors
    const sameStrand = defEntries.filter(
      (d) => d.term !== entry.term && d.item.strand === entry.item.strand
    );
    const pool = sameStrand.length >= 3 ? sameStrand : defEntries.filter((d) => d.term !== entry.term);

    const distractorTerms = deterministicShuffle(
      pool.map((p) => p.term),
      `def-${entry.item.id}`
    ).slice(0, 3);

    const options = deterministicShuffle([entry.term, ...distractorTerms], `opt-def-${entry.item.id}`);
    const correctIndex = options.indexOf(entry.term);
    const topicInfo = TOPIC_MAP[entry.item.topic];

    generated.push({
      id: `fc-def-${entry.item.id}`,
      topic: entry.item.topic,
      strand: (topicInfo?.strand ?? 1) as 1 | 2,
      difficulty: entry.item.ol ? 'core' : 'extension',
      category: 'definition',
      prompt: `Which LCPE term matches this definition: "${entry.defText}"`,
      options,
      correctIndex,
      explanation: `${entry.term}: ${stripHtml(entry.item.html)}`,
      sourceRef: `Topic ${entry.item.topic} · Key Definition`,
    });
  }

  return generated;
}

export const ALL_QUESTIONS: LcpeQuestion[] = [
  ...CURATED_QUESTIONS,
  ...buildFlashcardQuestions(),
];

export function pickQuestions(opts?: {
  topics?: string[];
  difficulty?: QuestionDifficulty | 'all';
  excludeIds?: string[];
  count?: number;
}): LcpeQuestion[] {
  const { topics, difficulty = 'all', excludeIds = [], count = 5 } = opts || {};
  const excluded = new Set(excludeIds);

  let pool = ALL_QUESTIONS.filter((q) => {
    if (topics && topics.length > 0 && !topics.includes(q.topic)) return false;
    if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
    return true;
  });

  if (pool.length === 0) {
    // Fallback to matching topics regardless of difficulty
    pool = ALL_QUESTIONS.filter((q) =>
      topics && topics.length > 0 ? topics.includes(q.topic) : true
    );
  }
  if (pool.length === 0) {
    pool = ALL_QUESTIONS;
  }

  const fresh = pool.filter((q) => !excluded.has(q.id));
  const source = fresh.length >= count ? fresh : pool;

  const shuffled = [...source].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function pickSingleQuestion(opts?: {
  topics?: string[];
  difficulty?: QuestionDifficulty | 'all';
  excludeIds?: string[];
}): LcpeQuestion {
  return pickQuestions({ ...opts, count: 1 })[0];
}
