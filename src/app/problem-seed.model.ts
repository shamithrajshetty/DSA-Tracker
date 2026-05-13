export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface ProblemSeed {
  id: string;
  topic: string;
  title: string;
  difficulty: Difficulty;
  leetcodeUrl: string;
}
