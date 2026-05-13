import { writeFile } from 'node:fs/promises';

const GRAPHQL_URL = 'https://leetcode.com/graphql/';
const TARGET_COUNT = 500;
const MAX_FILLER_QUESTION_ID = 2600;

const INTERVIEW_CORE_SLUGS = new Set([
  'two-sum',
  'add-two-numbers',
  'longest-substring-without-repeating-characters',
  'median-of-two-sorted-arrays',
  'longest-palindromic-substring',
  'regular-expression-matching',
  'container-with-most-water',
  '3sum',
  'letter-combinations-of-a-phone-number',
  'remove-nth-node-from-end-of-list',
  'valid-parentheses',
  'merge-two-sorted-lists',
  'generate-parentheses',
  'merge-k-sorted-lists',
  'next-permutation',
  'search-in-rotated-sorted-array',
  'find-first-and-last-position-of-element-in-sorted-array',
  'combination-sum',
  'trapping-rain-water',
  'permutations',
  'rotate-image',
  'group-anagrams',
  'powx-n',
  'maximum-subarray',
  'spiral-matrix',
  'jump-game',
  'merge-intervals',
  'insert-interval',
  'unique-paths',
  'minimum-path-sum',
  'climbing-stairs',
  'set-matrix-zeroes',
  'search-a-2d-matrix',
  'sort-colors',
  'minimum-window-substring',
  'subsets',
  'word-search',
  'largest-rectangle-in-histogram',
  'maximal-rectangle',
  'merge-sorted-array',
  'decode-ways',
  'validate-binary-search-tree',
  'same-tree',
  'symmetric-tree',
  'binary-tree-level-order-traversal',
  'maximum-depth-of-binary-tree',
  'construct-binary-tree-from-preorder-and-inorder-traversal',
  'balanced-binary-tree',
  'path-sum',
  'best-time-to-buy-and-sell-stock',
  'best-time-to-buy-and-sell-stock-ii',
  'best-time-to-buy-and-sell-stock-iii',
  'binary-tree-maximum-path-sum',
  'valid-palindrome',
  'word-ladder',
  'longest-consecutive-sequence',
  'surrounded-regions',
  'palindrome-partitioning',
  'clone-graph',
  'gas-station',
  'single-number',
  'word-break',
  'linked-list-cycle',
  'linked-list-cycle-ii',
  'lru-cache',
  'sort-list',
  'evaluate-reverse-polish-notation',
  'maximum-product-subarray',
  'find-minimum-in-rotated-sorted-array',
  'min-stack',
  'intersection-of-two-linked-lists',
  'find-peak-element',
  'compare-version-numbers',
  'majority-element',
  'excel-sheet-column-number',
  'factorial-trailing-zeroes',
  'rotate-array',
  'reverse-bits',
  'number-of-1-bits',
  'house-robber',
  'right-side-view',
  'number-of-islands',
  'range-sum-query-immutable',
  'course-schedule',
  'implement-trie-prefix-tree',
  'minimum-size-subarray-sum',
  'kth-largest-element-in-an-array',
  'combination-sum-iii',
  'contains-duplicate',
  'invert-binary-tree',
  'kth-smallest-element-in-a-bst',
  'palindrome-linked-list',
  'lowest-common-ancestor-of-a-binary-tree',
  'product-of-array-except-self',
  'sliding-window-maximum',
  'search-a-2d-matrix-ii',
  'meeting-rooms',
  'meeting-rooms-ii',
  'alien-dictionary',
  'perfect-squares',
  'find-the-duplicate-number',
  'serialize-and-deserialize-binary-tree',
  'longest-increasing-subsequence',
  'remove-invalid-parentheses',
  'coin-change',
  'counting-bits',
  'top-k-frequent-elements',
  'decode-string',
  'partition-equal-subset-sum',
  'pacific-atlantic-water-flow',
  'subarray-sum-equals-k',
  'diameter-of-binary-tree',
  'task-scheduler',
  'design-add-and-search-words-data-structure',
  'word-search-ii',
  'find-median-from-data-stream',
  'accounts-merge',
  'network-delay-time',
  'daily-temperatures',
  'min-cost-climbing-stairs',
  'rotting-oranges',
  'binary-tree-right-side-view',
  'k-closest-points-to-origin',
  'time-based-key-value-store',
  'vertical-order-traversal-of-a-binary-tree',
  'shortest-path-in-binary-matrix',
  'path-with-minimum-effort',
  'min-cost-to-connect-all-points',
  'reorder-routes-to-make-all-paths-lead-to-the-city',
  'maximum-subsequence-score',
  'successful-pairs-of-spells-and-potions',
  'koko-eating-bananas',
  'find-minimum-in-rotated-sorted-array-ii',
]);

const BLOCKED_TAGS = new Set(['database', 'pandas', 'shell']);

const QUERY = `
  query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
    problemsetQuestionList: questionList(
      categorySlug: $categorySlug
      limit: $limit
      skip: $skip
      filters: $filters
    ) {
      total: totalNum
      questions: data {
        acRate
        difficulty
        frontendQuestionId: questionFrontendId
        paidOnly: isPaidOnly
        title
        titleSlug
        topicTags {
          name
          slug
        }
      }
    }
  }
`;

const TOPIC_PLAN = [
  { name: 'Trie', quota: 18, tags: ['trie'] },
  { name: 'Bit Manipulation', quota: 25, tags: ['bit-manipulation', 'bitmask'] },
  { name: 'Sliding Window', quota: 20, tags: ['sliding-window'] },
  { name: 'Heap / Priority Queue', quota: 22, tags: ['heap-priority-queue'] },
  { name: 'Backtracking', quota: 22, tags: ['backtracking'] },
  { name: 'Design', quota: 15, tags: ['design', 'data-stream', 'iterator'] },
  { name: 'Intervals', quota: 12, tags: ['line-sweep', 'ordered-set'], titlePattern: /interval/i },
  { name: 'Stack & Queue', quota: 25, tags: ['stack', 'queue', 'monotonic-stack', 'monotonic-queue'] },
  { name: 'Linked List', quota: 25, tags: ['linked-list'] },
  { name: 'Binary Search', quota: 28, tags: ['binary-search'] },
  { name: 'Graphs', quota: 38, tags: ['graph', 'breadth-first-search', 'union-find', 'topological-sort', 'shortest-path'] },
  { name: 'Trees', quota: 38, tags: ['tree', 'binary-tree', 'binary-search-tree'] },
  { name: 'Dynamic Programming', quota: 50, tags: ['dynamic-programming', 'memoization'] },
  { name: 'Greedy', quota: 25, tags: ['greedy'] },
  { name: 'Hashing', quota: 25, tags: ['hash-table', 'counting'] },
  { name: 'Two Pointers', quota: 20, tags: ['two-pointers'] },
  { name: 'Strings', quota: 30, tags: ['string', 'string-matching'] },
  { name: 'Math', quota: 17, tags: ['math', 'number-theory', 'geometry', 'combinatorics'] },
  { name: 'Arrays', quota: 45, tags: ['array', 'matrix', 'prefix-sum', 'simulation'] },
];

const TOPIC_BY_TAG = new Map(
  TOPIC_PLAN.flatMap((topic) => topic.tags.map((tag) => [tag, topic.name])),
);

function escapeString(value) {
  return JSON.stringify(value);
}

function score(question) {
  const id = Number(question.frontendQuestionId);
  const coreBoost = INTERVIEW_CORE_SLUGS.has(question.titleSlug) ? 10000 : 0;
  const classicBoost = id <= 1000 ? 500 : id <= MAX_FILLER_QUESTION_ID ? 180 : -600;
  const difficultyWeight = { Easy: 0.9, Medium: 1.25, Hard: 1.45 }[question.difficulty] ?? 1;
  return coreBoost + classicBoost + Number(question.acRate) * difficultyWeight;
}

function matchesTopic(question, topic) {
  const slugs = question.topicTags.map((tag) => tag.slug);
  return topic.tags.some((tag) => slugs.includes(tag)) || Boolean(topic.titlePattern?.test(question.title));
}

async function fetchPage(skip) {
  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 local-dsa-tracker',
    },
    body: JSON.stringify({
      query: QUERY,
      variables: {
        categorySlug: '',
        skip,
        limit: 100,
        filters: {},
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`LeetCode GraphQL request failed: ${response.status} ${response.statusText}`);
  }

  const payload = await response.json();
  const result = payload.data?.problemsetQuestionList;

  if (!result) {
    throw new Error(`LeetCode GraphQL returned no problem list: ${JSON.stringify(payload).slice(0, 300)}`);
  }

  return result;
}

const firstPage = await fetchPage(0);
const pages = [firstPage.questions];

for (let skip = 100; skip < firstPage.total; skip += 100) {
  const page = await fetchPage(skip);
  pages.push(page.questions);
}

const allQuestions = pages
  .flat()
  .filter((question) => {
    const id = Number(question.frontendQuestionId);
    const tagSlugs = question.topicTags.map((tag) => tag.slug);

    return (
      !question.paidOnly &&
      question.frontendQuestionId &&
      question.topicTags.length &&
      !tagSlugs.some((tag) => BLOCKED_TAGS.has(tag)) &&
      (id <= MAX_FILLER_QUESTION_ID || INTERVIEW_CORE_SLUGS.has(question.titleSlug))
    );
  })
  .sort((a, b) => score(b) - score(a));

const selectedById = new Map();
const selected = [];
const shortfalls = [];

function difficultyTargets(quota) {
  const hard = Math.max(1, Math.round(quota * 0.2));
  const easy = Math.max(1, Math.round(quota * 0.2));
  const medium = quota - hard - easy;

  return { Hard: hard, Medium: medium, Easy: easy };
}

for (const topic of TOPIC_PLAN) {
  const candidates = allQuestions.filter(
    (question) => !selectedById.has(question.frontendQuestionId) && matchesTopic(question, topic),
  );
  const targets = difficultyTargets(topic.quota);
  const chosen = [];

  for (const difficulty of ['Hard', 'Medium', 'Easy']) {
    const bucket = candidates
      .filter(
        (question) =>
          question.difficulty === difficulty && !chosen.some((item) => item.frontendQuestionId === question.frontendQuestionId),
      )
      .slice(0, targets[difficulty]);

    chosen.push(...bucket);
  }

  if (chosen.length < topic.quota) {
    chosen.push(
      ...candidates
        .filter((question) => !chosen.some((item) => item.frontendQuestionId === question.frontendQuestionId))
        .slice(0, topic.quota - chosen.length),
    );
  }

  if (chosen.length < topic.quota) {
    shortfalls.push(`${topic.name}: wanted ${topic.quota}, found ${chosen.length}`);
  }

  for (const question of chosen) {
    const item = { ...question, normalizedTopic: topic.name };
    selectedById.set(question.frontendQuestionId, item);
    selected.push(item);
  }
}

for (const question of allQuestions) {
  if (selectedById.size >= TARGET_COUNT) {
    break;
  }

  const fallbackTopic =
    TOPIC_PLAN.find((topic) => matchesTopic(question, topic))?.name ?? 'Mixed Practice';
  const item = { ...question, normalizedTopic: fallbackTopic };
  selectedById.set(question.frontendQuestionId, item);
  selected.push(item);
}

const problemSeeds = selected
  .slice(0, TARGET_COUNT)
  .map((question) => ({
    id: `lc-${question.frontendQuestionId}`,
    topic: question.normalizedTopic ?? TOPIC_BY_TAG.get(question.topicTags[0]?.slug) ?? 'Mixed Practice',
    title: `${question.frontendQuestionId}. ${question.title}`,
    difficulty: question.difficulty,
    leetcodeUrl: `https://leetcode.com/problems/${question.titleSlug}/`,
  }));

const counts = problemSeeds.reduce((acc, question) => {
  acc[question.topic] = (acc[question.topic] ?? 0) + 1;
  return acc;
}, {});

const difficultyCounts = problemSeeds.reduce((acc, question) => {
  acc[question.difficulty] = (acc[question.difficulty] ?? 0) + 1;
  return acc;
}, {});

const output = `import type { ProblemSeed } from './problem-seed.model';

export const PROBLEM_BANK: ProblemSeed[] = [
${problemSeeds
  .map(
    (item) =>
      `  { id: ${escapeString(item.id)}, topic: ${escapeString(item.topic)}, title: ${escapeString(
        item.title,
      )}, difficulty: ${escapeString(item.difficulty)}, leetcodeUrl: ${escapeString(item.leetcodeUrl)} },`,
  )
  .join('\n')}
];
`;

await writeFile(new URL('../src/app/problem-bank.ts', import.meta.url), output);
console.log(`Wrote ${problemSeeds.length} balanced MAANG LeetCode problems to src/app/problem-bank.ts`);
console.log(JSON.stringify(counts, null, 2));
console.log(JSON.stringify(difficultyCounts, null, 2));
if (shortfalls.length) {
  console.log(`Shortfalls: ${shortfalls.join(', ')}`);
}
