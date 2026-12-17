import {
  BackupParseError,
  BackupParseResult,
  BackupPayload,
  GroupMode,
  HorizonKey,
  MilestoneCountdown,
  PRIORITY_META,
  Priority,
  SubTask,
  Task,
  TaskGroup,
  TaskStats,
} from '../types/task';

export const POMODORO_SECONDS = 25 * 60;

/**
 * Formats a Date into local YYYY-MM-DD without timezone drift.
 */
export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns a YYYY-MM-DD string offset by `offsetDays` from a base date.
 */
export function addDaysISO(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  copy.setDate(copy.getDate() + offsetDays);
  return formatDateISO(copy);
}

/**
 * Parses a YYYY-MM-DD string into a UTC day index for exact calendar day diffs.
 */
function toDayIndex(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  return Math.floor(utc / 86_400_000);
}

/**
 * Returns calendar days from `todayStr` to `dueDate`. Negative = overdue, 0 = today.
 */
export function daysUntilDue(dueDate: string, todayStr: string): number | null {
  if (!dueDate) return null;
  const dueIdx = toDayIndex(dueDate);
  const todayIdx = toDayIndex(todayStr);
  if (dueIdx === null || todayIdx === null) return null;
  return dueIdx - todayIdx;
}

export interface DueDateDisplay {
  label: string;
  shortDate: string;
  isOverdue: boolean;
  isToday: boolean;
  isSoon: boolean;
}

/**
 * Returns student-friendly humanized DDL countdown labels:
 * 「已逾期 N 天」「今晚截止」「明天截止」「还剩 N 天」
 */
export function formatDueDateLabel(dueDate: string, todayStr: string): DueDateDisplay | null {
  if (!dueDate) return null;
  const diff = daysUntilDue(dueDate, todayStr);
  if (diff === null) return null;

  const [y, m, d] = dueDate.split('-');
  const todayYear = todayStr.slice(0, 4);
  const shortDate = y === todayYear ? `${Number(m)}月${Number(d)}日` : `${y}/${m}/${d}`;

  if (diff < 0) {
    return {
      label: `已逾期 ${Math.abs(diff)} 天`,
      shortDate,
      isOverdue: true,
      isToday: false,
      isSoon: true,
    };
  }
  if (diff === 0) {
    return {
      label: '今晚截止',
      shortDate,
      isOverdue: false,
      isToday: true,
      isSoon: true,
    };
  }
  if (diff === 1) {
    return {
      label: '明天截止',
      shortDate,
      isOverdue: false,
      isToday: false,
      isSoon: true,
    };
  }
  if (diff <= 14) {
    return {
      label: `还剩 ${diff} 天`,
      shortDate,
      isOverdue: false,
      isToday: false,
      isSoon: diff <= 3,
    };
  }
  return {
    label: `还剩 ${diff} 天 · ${shortDate}`,
    shortDate,
    isOverdue: false,
    isToday: false,
    isSoon: false,
  };
}

export interface MilestoneDisplay {
  prefix: string;
  highlight: string;
  suffix: string;
  isUrgent: boolean;
  daysDiff: number | null;
}

/**
 * Formats the editable campus milestone countdown capsule (e.g. 距离工创赛校赛还有 18 天).
 */
export function formatMilestoneCountdown(
  milestone: MilestoneCountdown,
  todayStr: string,
): MilestoneDisplay {
  const name = milestone.title.trim() || '重要节点';
  const diff = daysUntilDue(milestone.targetDate, todayStr);

  if (diff === null) {
    return {
      prefix: name,
      highlight: '待设日期',
      suffix: '',
      isUrgent: false,
      daysDiff: null,
    };
  }
  if (diff > 0) {
    return {
      prefix: `距离 ${name} 还有`,
      highlight: `${diff} 天`,
      suffix: '',
      isUrgent: diff <= 7,
      daysDiff: diff,
    };
  }
  if (diff === 0) {
    return {
      prefix: name,
      highlight: '就在今天',
      suffix: '',
      isUrgent: true,
      daysDiff: 0,
    };
  }
  return {
    prefix: `${name} 已过去`,
    highlight: `${Math.abs(diff)} 天`,
    suffix: '',
    isUrgent: false,
    daysDiff: diff,
  };
}

export interface SubtaskProgress {
  done: number;
  total: number;
  percent: number;
}

export function getSubtaskProgress(subtasks: SubTask[]): SubtaskProgress {
  const total = subtasks.length;
  if (total === 0) return { done: 0, total: 0, percent: 0 };
  const done = subtasks.filter((s) => s.done).length;
  return {
    done,
    total,
    percent: Math.round((done / total) * 100),
  };
}

/**
 * Core priority comparator:
 * P0 紧急 > 截止时间最近 > P1/P2 > 创建时间更早
 */
export function compareTasksByUrgency(a: Task, b: Task): number {
  const aIsP0 = a.priority === 'P0' ? 0 : 1;
  const bIsP0 = b.priority === 'P0' ? 0 : 1;
  if (aIsP0 !== bIsP0) {
    return aIsP0 - bIsP0;
  }

  const aHasDue = a.dueDate.trim().length > 0;
  const bHasDue = b.dueDate.trim().length > 0;
  if (aHasDue && bHasDue && a.dueDate !== b.dueDate) {
    return a.dueDate.localeCompare(b.dueDate);
  }
  if (aHasDue !== bHasDue) {
    return aHasDue ? -1 : 1;
  }

  const rankDiff = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
  if (rankDiff !== 0) {
    return rankDiff;
  }

  return a.createdAt - b.createdAt;
}

/**
 * Orders incomplete tasks for the Now Focus rotation, placing deferred tasks at the end
 * in FIFO order so repeated "暂缓/换下一项" clicks cycle smoothly through every task.
 */
export function orderFocusQueue(tasks: Task[], deferredIds: string[]): Task[] {
  const active = tasks.filter((t) => !t.completed);
  const deferredIndexMap = new Map<string, number>();
  deferredIds.forEach((id, index) => {
    deferredIndexMap.set(id, index);
  });

  return [...active].sort((a, b) => {
    const aDef = deferredIndexMap.get(a.id);
    const bDef = deferredIndexMap.get(b.id);
    const aIsDef = aDef !== undefined;
    const bIsDef = bDef !== undefined;

    if (aIsDef !== bIsDef) {
      return aIsDef ? 1 : -1;
    }
    if (aIsDef && bIsDef && aDef !== bDef) {
      return aDef - bDef;
    }
    return compareTasksByUrgency(a, b);
  });
}

/**
 * Selects the single Now Focus task: honors pinnedFocusId if still active,
 * otherwise picks the first task from the urgency/deferral queue.
 */
export function selectNowFocusTask(
  tasks: Task[],
  deferredIds: string[],
  pinnedFocusId: string | null,
): Task | null {
  const active = tasks.filter((t) => !t.completed);
  if (active.length === 0) return null;

  if (pinnedFocusId) {
    const pinned = active.find((t) => t.id === pinnedFocusId);
    if (pinned) return pinned;
  }

  const queue = orderFocusQueue(active, deferredIds);
  return queue[0] ?? null;
}

/**
 * Computes the next deferredIds array when deferring the current focus task.
 */
export function computeNextDeferredIds(
  tasks: Task[],
  deferredIds: string[],
  currentFocusId: string,
): string[] {
  const activeIds = new Set(tasks.filter((t) => !t.completed).map((t) => t.id));
  const cleaned = deferredIds.filter((id) => activeIds.has(id) && id !== currentFocusId);
  cleaned.push(currentFocusId);
  return cleaned;
}

/**
 * Classifies an incomplete task into Smart Horizon buckets:
 * 马上处理 (immediate) / 近期推进 (upcoming) / 顺手收尾 (later)
 */
export function classifyTaskHorizon(task: Task, todayStr: string): HorizonKey {
  const diff = daysUntilDue(task.dueDate, todayStr);
  if (task.priority === 'P0' || (diff !== null && diff <= 1)) {
    return 'immediate';
  }
  if (task.priority === 'P1' || (diff !== null && diff <= 7)) {
    return 'upcoming';
  }
  return 'later';
}

const HORIZON_CONFIG: Array<{ key: HorizonKey; label: string; description: string }> = [
  {
    key: 'immediate',
    label: '马上处理',
    description: 'P0 紧急或今明两天 DDL',
  },
  {
    key: 'upcoming',
    label: '近期推进',
    description: 'P1 重要或一周内需要推进的备赛与课程',
  },
  {
    key: 'later',
    label: '顺手收尾',
    description: 'P2 常规事项与宽裕节奏任务',
  },
];

/**
 * Filters tasks by keyword across title, category, note, and subtask titles, plus optional priority filter.
 */
export function filterTasks(
  tasks: Task[],
  keyword: string,
  priorityFilter: Priority | 'ALL' = 'ALL',
): Task[] {
  const normalized = keyword.trim().toLowerCase();
  return tasks.filter((task) => {
    if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) {
      return false;
    }
    if (!normalized) return true;
    const matchMain =
      task.title.toLowerCase().includes(normalized) ||
      task.category.toLowerCase().includes(normalized) ||
      task.note.toLowerCase().includes(normalized);
    if (matchMain) return true;
    return task.subtasks.some((st) => st.title.toLowerCase().includes(normalized));
  });
}

/**
 * Groups incomplete tasks either by Smart Horizon or by Category.
 */
export function groupActiveTasks(
  tasks: Task[],
  mode: GroupMode,
  todayStr: string,
): TaskGroup[] {
  const active = tasks.filter((t) => !t.completed).sort(compareTasksByUrgency);

  if (mode === 'horizon') {
    const buckets: Record<HorizonKey, Task[]> = {
      immediate: [],
      upcoming: [],
      later: [],
    };
    for (const task of active) {
      buckets[classifyTaskHorizon(task, todayStr)].push(task);
    }

    return HORIZON_CONFIG.map((cfg) => ({
      key: cfg.key,
      label: cfg.label,
      description: cfg.description,
      tasks: buckets[cfg.key],
    })).filter((group) => group.tasks.length > 0);
  }

  const byCategory = new Map<string, Task[]>();
  for (const task of active) {
    const cat = task.category.trim() || '日常琐事';
    const existing = byCategory.get(cat);
    if (existing) {
      existing.push(task);
    } else {
      byCategory.set(cat, [task]);
    }
  }

  return Array.from(byCategory.entries())
    .sort(([, listA], [, listB]) => compareTasksByUrgency(listA[0], listB[0]))
    .map(([category, list]) => ({
      key: category,
      label: category,
      description: `${list.length} 项待办`,
      tasks: list,
    }));
}

/**
 * Computes summary counts and completion percentage for the panorama header.
 */
export function calculateStats(tasks: Task[], todayStr: string): TaskStats {
  const total = tasks.length;
  let completed = 0;
  let urgentOrToday = 0;

  for (const task of tasks) {
    if (task.completed) {
      completed += 1;
      continue;
    }
    const diff = daysUntilDue(task.dueDate, todayStr);
    if (task.priority === 'P0' || (diff !== null && diff <= 0)) {
      urgentOrToday += 1;
    }
  }

  const remaining = total - completed;
  const completionPercent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    remaining,
    urgentOrToday,
    completed,
    total,
    completionPercent,
  };
}

/**
 * Formats seconds into MM:SS with zero padding.
 */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Default editable campus milestone countdown.
 */
export function createDefaultMilestone(baseDate: Date = new Date()): MilestoneCountdown {
  return {
    title: '工创赛校赛',
    targetDate: addDaysISO(baseDate, 18),
  };
}

/**
 * Builds realistic engineering student & competition maker sample tasks with sub-tasks.
 */
export function createSeedTasks(baseDate: Date = new Date()): Task[] {
  const now = baseDate.getTime();
  return [
    {
      id: 'campus-seed-1',
      title: '三轴云台电源短路排查与上电联调',
      priority: 'P0',
      category: '硬件调试',
      dueDate: addDaysISO(baseDate, 0),
      note: '实验室 302 稳压源限流 0.5A · Hardware/Gimbal-v2/power-log.md',
      subtasks: [
        { id: 'st-1-1', title: '断电核对电源输入正负极与防反接芯片', done: true },
        { id: 'st-1-2', title: '万用表蜂鸣档测 24V / 5V / 3.3V 对地短路', done: false },
        { id: 'st-1-3', title: '限流上电并用逻辑分析仪测 CAN 线波形', done: false },
      ],
      completed: false,
      completedAt: null,
      createdAt: now - 3600_000 * 6,
      focusSessions: 1,
    },
    {
      id: 'campus-seed-2',
      title: 'PPT 高级应用实验报告补填学院信息并提交',
      priority: 'P1',
      category: '课程作业 / DDL',
      dueDate: addDaysISO(baseDate, 1),
      note: '教务实验提交系统 · 导出 PDF 前核对封面学院与学号',
      subtasks: [
        { id: 'st-2-1', title: '补填封面学院、专业班级与实验日期', done: false },
        { id: 'st-2-2', title: '导出 PDF 检查版式无错位并上传系统', done: false },
      ],
      completed: false,
      completedAt: null,
      createdAt: now - 3600_000 * 5,
      focusSessions: 0,
    },
    {
      id: 'campus-seed-3',
      title: 'FPGA 小眼睛杯工程烧录与串口联调',
      priority: 'P1',
      category: '竞赛备赛',
      dueDate: addDaysISO(baseDate, 3),
      note: 'Projects/fpga-cup/top_module.v · 核对引脚约束表与波特率',
      subtasks: [
        { id: 'st-3-1', title: '核对约束文件引脚映射与 50MHz 时钟', done: false },
        { id: 'st-3-2', title: '生成 bitstream 烧录开发板确认 LED 心跳', done: false },
        { id: 'st-3-3', title: '串口助手验证上位机数据包帧头与校验位', done: false },
      ],
      completed: false,
      completedAt: null,
      createdAt: now - 3600_000 * 4,
      focusSessions: 0,
    },
    {
      id: 'campus-seed-4',
      title: '嘉立创 EDA 导入专业版工程并复查核心板封装',
      priority: 'P2',
      category: '硬件调试',
      dueDate: addDaysISO(baseDate, 9),
      note: 'PCB/MainBoard_Rev3.epro · 核对 0603 封装与丝印位号',
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: now - 3600_000 * 3,
      focusSessions: 0,
    },
    {
      id: 'campus-seed-5',
      title: '高数 & 大物本周习题册整理并上传雨课堂',
      priority: 'P1',
      category: '课程作业 / DDL',
      dueDate: addDaysISO(baseDate, 0),
      note: '第 4 章积分练习与电磁学课后题',
      subtasks: [
        { id: 'st-5-1', title: '完成高数习题并核对参考步骤', done: true },
        { id: 'st-5-2', title: '清晰扫描合并 PDF 上传雨课堂', done: true },
      ],
      completed: true,
      completedAt: now - 3600_000,
      createdAt: now - 3600_000 * 9,
      focusSessions: 2,
    },
  ];
}

/**
 * Serializes tasks and milestone into a clean, versioned JSON backup string.
 */
export function serializeBackup(
  tasks: Task[],
  milestone?: MilestoneCountdown,
  now: Date = new Date(),
): string {
  const payload: BackupPayload = {
    version: 2,
    exportedAt: now.toISOString(),
    ...(milestone ? { milestone } : {}),
    tasks,
  };
  return JSON.stringify(payload, null, 2);
}

function isValidPriority(value: unknown): value is Priority {
  return value === 'P0' || value === 'P1' || value === 'P2';
}

function sanitizeDateString(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : '';
}

function normalizeSubtasks(raw: unknown, taskIndex: number): SubTask[] {
  if (!Array.isArray(raw)) return [];
  const list: SubTask[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    if (!title) return;
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `sub-${Date.now()}-${taskIndex}-${idx}`;
    list.push({
      id,
      title,
      done: Boolean(obj.done),
    });
  });
  return list;
}

/**
 * Validates and normalizes an imported JSON backup string (v1 & v2 compatible).
 */
export function parseBackupJson(rawText: string): BackupParseResult | BackupParseError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: '无法解析 JSON 文件，请检查文件格式是否完整。' };
  }

  let candidateList: unknown;
  let milestone: MilestoneCountdown | undefined;

  if (Array.isArray(parsed)) {
    candidateList = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).tasks)) {
    const record = parsed as Record<string, unknown>;
    candidateList = record.tasks;
    if (record.milestone && typeof record.milestone === 'object') {
      const m = record.milestone as Record<string, unknown>;
      const mTitle = typeof m.title === 'string' ? m.title.trim() : '';
      const mDate = sanitizeDateString(m.targetDate);
      if (mTitle && mDate) {
        milestone = { title: mTitle, targetDate: mDate };
      }
    }
  } else {
    return { ok: false, error: '备份文件缺少有效的 tasks 任务列表。' };
  }

  const rawTasks = candidateList as unknown[];
  const normalized: Task[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < rawTasks.length; i += 1) {
    const item = rawTasks[i];
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `第 ${i + 1} 条任务数据格式无效。` };
    }
    const obj = item as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    if (!title) {
      return { ok: false, error: `第 ${i + 1} 条任务缺少有效标题。` };
    }

    let id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `imported-${Date.now()}-${i}`;
    if (seenIds.has(id)) {
      id = `${id}-${i}`;
    }
    seenIds.add(id);

    const priority: Priority = isValidPriority(obj.priority) ? obj.priority : 'P1';
    const category =
      typeof obj.category === 'string' && obj.category.trim() ? obj.category.trim() : '日常琐事';
    const dueDate = sanitizeDateString(obj.dueDate);
    const note = typeof obj.note === 'string' ? obj.note.trim() : '';
    const subtasks = normalizeSubtasks(obj.subtasks, i);
    const completed = Boolean(obj.completed);
    const createdAt =
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
        ? obj.createdAt
        : Date.now() - (rawTasks.length - i) * 1000;
    const completedAt = completed
      ? typeof obj.completedAt === 'number' && Number.isFinite(obj.completedAt)
        ? obj.completedAt
        : Date.now()
      : null;
    const focusSessions =
      typeof obj.focusSessions === 'number' && Number.isFinite(obj.focusSessions) && obj.focusSessions >= 0
        ? Math.floor(obj.focusSessions)
        : 0;

    normalized.push({
      id,
      title,
      priority,
      category,
      dueDate,
      note,
      subtasks,
      completed,
      completedAt,
      createdAt,
      focusSessions,
    });
  }

  return { ok: true, tasks: normalized, ...(milestone ? { milestone } : {}) };
}

/**
 * Extracts all unique categories combining defaults and custom user categories.
 */
export function collectCategories(tasks: Task[], defaults: readonly string[]): string[] {
  const set = new Set<string>(defaults);
  for (const task of tasks) {
    const trimmed = task.category.trim();
    if (trimmed) set.add(trimmed);
  }
  return Array.from(set);
}
