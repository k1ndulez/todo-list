export type Priority = 'P0' | 'P1' | 'P2';

export type GroupMode = 'horizon' | 'category';

export type HorizonKey = 'immediate' | 'upcoming' | 'later';

export type ThemeMode = 'light' | 'dark';

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface MilestoneCountdown {
  title: string;
  targetDate: string; // YYYY-MM-DD
}

export interface Task {
  id: string;
  title: string;
  priority: Priority;
  category: string;
  dueDate: string; // YYYY-MM-DD or ''
  note: string;
  subtasks: SubTask[];
  completed: boolean;
  completedAt: number | null;
  createdAt: number;
  focusSessions: number;
}

export interface BoardState {
  tasks: Task[];
  deferredIds: string[];
  pinnedFocusId: string | null;
  groupMode: GroupMode;
  theme: ThemeMode;
  milestone: MilestoneCountdown;
}

export interface TaskStats {
  remaining: number;
  urgentOrToday: number;
  completed: number;
  total: number;
  completionPercent: number;
}

export interface TaskGroup {
  key: string;
  label: string;
  description: string;
  tasks: Task[];
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  milestone?: MilestoneCountdown;
  tasks: Task[];
}

export interface BackupParseResult {
  ok: true;
  tasks: Task[];
  milestone?: MilestoneCountdown;
}

export interface BackupParseError {
  ok: false;
  error: string;
}

export const DEFAULT_CATEGORIES = [
  '课程作业 / DDL',
  '竞赛备赛',
  '硬件调试',
  '社团 / 实验室',
  '考试复习',
  '日常琐事',
] as const;

export const MILESTONE_PRESETS = [
  '工创赛校赛',
  '期末周',
  '电赛校选',
  '蓝桥杯省赛',
] as const;

export const PRIORITY_META: Record<
  Priority,
  {
    label: string;
    shortLabel: string;
    rank: number;
  }
> = {
  P0: { label: 'P0 紧急', shortLabel: 'P0', rank: 0 },
  P1: { label: 'P1 重要', shortLabel: 'P1', rank: 1 },
  P2: { label: 'P2 常规', shortLabel: 'P2', rank: 2 },
};
