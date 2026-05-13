import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PROBLEM_BANK } from './problem-bank';
import type { Difficulty, ProblemSeed } from './problem-seed.model';

type Status = 'todo' | 'done';
type SortKey = 'topic' | 'title' | 'difficulty' | 'status' | 'confidence';
type SortDirection = 'asc' | 'desc';
type FilterOption<T extends string> = T | 'All';

interface ProblemRow {
  id: string;
  topic: string;
  title: string;
  difficulty: Difficulty;
  leetcodeUrl: string;
  status: Status;
  confidence: number;
  notes: string;
}

interface TopicStat {
  name: string;
  total: number;
  done: number;
  todo: number;
  percent: number;
}

interface TrackerState {
  rows: ProblemRow[];
  view: {
    selectedTopic: string;
    query: string;
    statusFilter: FilterOption<Status>;
    difficultyFilter: FilterOption<Difficulty>;
    sortKey: SortKey;
    sortDirection: SortDirection;
    pageSize: number;
  };
}

const STORAGE_KEY = 'local-dsa-tracker-v6';
const LEETCODE_PROBLEMS_URL = 'https://leetcode.com/problemset/';
const TOPIC_ORDER = [
  'Arrays',
  'Strings',
  'Hashing',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Linked List',
  'Stack & Queue',
  'Trees',
  'Graphs',
  'Dynamic Programming',
  'Backtracking',
  'Heap / Priority Queue',
  'Greedy',
  'Intervals',
  'Bit Manipulation',
  'Trie',
  'Math',
  'Design',
];

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit {
  readonly statuses: Status[] = ['todo', 'done'];
  readonly difficulties: Difficulty[] = ['Easy', 'Medium', 'Hard'];
  readonly pageSizeOptions = [10, 25, 50, 100];
  readonly sortOptions: { label: string; value: SortKey }[] = [
    { label: 'Topic', value: 'topic' },
    { label: 'Problem', value: 'title' },
    { label: 'Difficulty', value: 'difficulty' },
    { label: 'Status', value: 'status' },
    { label: 'Confidence', value: 'confidence' },
  ];
  private currentTopic = 'All';
  private currentQuery = '';

  activeTopicWindow: string | null = null;
  statusFilter: FilterOption<Status> = 'All';
  difficultyFilter: FilterOption<Difficulty> = 'All';
  sortKey: SortKey = 'topic';
  sortDirection: SortDirection = 'asc';
  pageSize = 25;
  currentPage = 1;
  newProblem: Pick<ProblemRow, 'topic' | 'title' | 'difficulty' | 'leetcodeUrl'> = {
    topic: 'Arrays',
    title: '',
    difficulty: 'Easy',
    leetcodeUrl: '',
  };

  rows: ProblemRow[] = PROBLEM_BANK.map((problem) => this.row(problem));

  get selectedTopic(): string {
    return this.currentTopic;
  }

  set selectedTopic(topic: string) {
    this.currentTopic = topic;
    this.currentPage = 1;
    this.save();
  }

  get query(): string {
    return this.currentQuery;
  }

  set query(value: string) {
    this.currentQuery = value;
    this.currentPage = 1;
    this.save();
  }

  ngOnInit(): void {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return;
    }

    try {
      const parsed = JSON.parse(saved);

      const savedRows = Array.isArray(parsed) ? parsed : parsed.rows;
      const savedView = Array.isArray(parsed) ? null : parsed.view;

      if (Array.isArray(savedRows) && Array.isArray(savedRows[0])) {
        const updates = new Map<string, Partial<ProblemRow>>(savedRows);
        this.rows = this.rows.map((row) => this.normalizeRow({ ...row, ...updates.get(row.id) }));
        return;
      }

      if (Array.isArray(savedRows)) {
        const saved = new Map<string, ProblemRow>(
          savedRows.map((row) => [row.id, this.normalizeRow(row)]),
        );
        const seedIds = new Set(this.rows.map((row) => row.id));
        const customRows = savedRows
          .filter((row) => !seedIds.has(row.id))
          .map((row) => this.normalizeRow(row));

        this.rows = [
          ...this.rows.map((row) => this.normalizeRow({ ...row, ...saved.get(row.id) })),
          ...customRows,
        ];
      }

      if (savedView) {
        this.currentTopic = savedView.selectedTopic ?? this.currentTopic;
        this.currentQuery = savedView.query ?? this.currentQuery;
        this.statusFilter = savedView.statusFilter ?? this.statusFilter;
        this.difficultyFilter = savedView.difficultyFilter ?? this.difficultyFilter;
        this.sortKey = savedView.sortKey ?? this.sortKey;
        this.sortDirection = savedView.sortDirection ?? this.sortDirection;
        this.pageSize = savedView.pageSize ?? this.pageSize;
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  get topics(): string[] {
    return ['All', ...this.sortedTopicNames(Array.from(new Set(this.rows.map((row) => row.topic))))];
  }

  get filteredRows(): ProblemRow[] {
    const search = this.query.trim().toLowerCase();

    return this.rows.filter((row) => {
      const matchesTopic = this.selectedTopic === 'All' || row.topic === this.selectedTopic;
      const matchesStatus = this.statusFilter === 'All' || row.status === this.statusFilter;
      const matchesDifficulty =
        this.difficultyFilter === 'All' || row.difficulty === this.difficultyFilter;
      const matchesSearch =
        !search ||
        row.title.toLowerCase().includes(search) ||
        row.topic.toLowerCase().includes(search) ||
        row.leetcodeUrl.toLowerCase().includes(search) ||
        row.notes.toLowerCase().includes(search);

      return matchesTopic && matchesStatus && matchesDifficulty && matchesSearch;
    }).sort((a, b) => this.compareRows(a, b));
  }

  get paginatedRows(): ProblemRow[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredRows.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredRows.length / this.pageSize));
  }

  get visibleStart(): number {
    return this.filteredRows.length ? (this.currentPage - 1) * this.pageSize + 1 : 0;
  }

  get visibleEnd(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredRows.length);
  }

  get completedCount(): number {
    return this.rows.filter((row) => row.status === 'done').length;
  }

  get todoCount(): number {
    return this.rows.filter((row) => row.status === 'todo').length;
  }

  get totalCount(): number {
    return this.rows.length;
  }

  get overallPercent(): number {
    return Math.round((this.completedCount / this.totalCount) * 100);
  }

  get averageConfidence(): number {
    const total = this.rows.reduce((sum, row) => sum + row.confidence, 0);
    return Math.round(total / this.rows.length);
  }

  get topicStats(): TopicStat[] {
    return this.topics
      .filter((topic) => topic !== 'All')
      .map((topic) => {
        const topicRows = this.rows.filter((row) => row.topic === topic);
        const done = topicRows.filter((row) => row.status === 'done').length;
        const todo = topicRows.length - done;

        return {
          name: topic,
          total: topicRows.length,
          done,
          todo,
          percent: Math.round((done / topicRows.length) * 100),
        };
      })
      .sort((a, b) => this.topicRank(a.name) - this.topicRank(b.name));
  }

  get activeTopicRows(): ProblemRow[] {
    return this.activeTopicWindow
      ? this.rows.filter((row) => row.topic === this.activeTopicWindow)
      : [];
  }

  get activeTopicStat(): TopicStat | undefined {
    return this.topicStats.find((topic) => topic.name === this.activeTopicWindow);
  }

  openTopicWindow(topic: string): void {
    this.activeTopicWindow = topic;
    this.selectedTopic = topic;
  }

  closeTopicWindow(): void {
    this.activeTopicWindow = null;
  }

  addProblem(): void {
    const title = this.newProblem.title.trim();
    const topic = this.newProblem.topic.trim();

    if (!title || !topic) {
      return;
    }

    const row = this.row({
      id: this.createId(topic, title),
      topic,
      title,
      difficulty: this.newProblem.difficulty,
      leetcodeUrl: this.normalizeLeetCodeUrl(this.newProblem.leetcodeUrl, title),
    });

    this.rows = [row, ...this.rows];
    this.selectedTopic = topic;
    this.newProblem = {
      topic,
      title: '',
      difficulty: 'Easy',
      leetcodeUrl: '',
    };
    this.save();
  }

  setPageSize(size: number): void {
    this.pageSize = Number(size);
    this.currentPage = 1;
    this.save();
  }

  goToPage(page: number): void {
    this.currentPage = Math.min(Math.max(page, 1), this.totalPages);
  }

  setStatusFilter(status: FilterOption<Status>): void {
    this.statusFilter = status;
    this.currentPage = 1;
    this.save();
  }

  setDifficultyFilter(difficulty: FilterOption<Difficulty>): void {
    this.difficultyFilter = difficulty;
    this.currentPage = 1;
    this.save();
  }

  setSort(key: SortKey): void {
    if (this.sortKey === key) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDirection = 'asc';
    }

    this.currentPage = 1;
    this.save();
  }

  setSortDirection(direction: SortDirection): void {
    this.sortDirection = direction;
    this.currentPage = 1;
    this.save();
  }

  setStatus(row: ProblemRow, status: Status): void {
    row.status = status;
    this.save();
  }

  toggleStatus(row: ProblemRow): void {
    row.status = row.status === 'done' ? 'todo' : 'done';
    this.save();
  }

  save(): void {
    const state: TrackerState = {
      rows: this.rows,
      view: {
        selectedTopic: this.currentTopic,
        query: this.currentQuery,
        statusFilter: this.statusFilter,
        difficultyFilter: this.difficultyFilter,
        sortKey: this.sortKey,
        sortDirection: this.sortDirection,
        pageSize: this.pageSize,
      },
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  resetProgress(): void {
    this.rows = this.rows.map((row) => ({ ...row, status: 'todo', confidence: 1, notes: '' }));
    this.currentPage = 1;
    this.save();
  }

  trackById(_: number, row: ProblemRow): string {
    return row.id;
  }

  private row(problem: ProblemSeed): ProblemRow {
    return {
      ...problem,
      status: 'todo',
      confidence: 1,
      notes: '',
    };
  }

  private compareRows(a: ProblemRow, b: ProblemRow): number {
    const direction = this.sortDirection === 'asc' ? 1 : -1;
    const difficultyRank: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };
    const statusRank: Record<Status, number> = { todo: 1, done: 2 };

    const valueA =
      this.sortKey === 'difficulty'
        ? difficultyRank[a.difficulty]
        : this.sortKey === 'status'
          ? statusRank[a.status]
          : this.sortKey === 'topic'
            ? this.topicRank(a.topic)
          : a[this.sortKey];
    const valueB =
      this.sortKey === 'difficulty'
        ? difficultyRank[b.difficulty]
        : this.sortKey === 'status'
          ? statusRank[b.status]
          : this.sortKey === 'topic'
            ? this.topicRank(b.topic)
          : b[this.sortKey];

    if (typeof valueA === 'number' && typeof valueB === 'number') {
      return (valueA - valueB) * direction;
    }

    return String(valueA).localeCompare(String(valueB), undefined, { numeric: true }) * direction;
  }

  private sortedTopicNames(topics: string[]): string[] {
    return topics.sort((a, b) => {
      const rankDiff = this.topicRank(a) - this.topicRank(b);
      return rankDiff || a.localeCompare(b);
    });
  }

  private topicRank(topic: string): number {
    const index = TOPIC_ORDER.indexOf(topic);
    return index === -1 ? TOPIC_ORDER.length : index;
  }

  private createId(topic: string, title: string): string {
    return `${this.slugify(topic)}-${this.slugify(title)}-${Date.now()}`;
  }

  private normalizeRow(row: ProblemRow): ProblemRow {
    return {
      ...row,
      status: row.status === 'done' ? 'done' : 'todo',
      confidence: Number(row.confidence) || 1,
      notes: row.notes ?? '',
    };
  }

  private normalizeLeetCodeUrl(url: string, title: string): string {
    const trimmed = url.trim();

    if (trimmed) {
      return trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    }

    return `${LEETCODE_PROBLEMS_URL}?search=${encodeURIComponent(title)}`;
  }

  private slugify(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
}
