import { BoardState, GroupMode, ThemeMode } from '../types/task';
import { createDefaultMilestone, createSeedTasks, parseBackupJson } from './taskLogic';

const STORAGE_KEY = 'campus-ddl-board:v2';

export function loadBoardState(): BoardState {
  const defaultTheme: ThemeMode =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';

  if (typeof window === 'undefined') {
    return {
      tasks: createSeedTasks(),
      deferredIds: [],
      pinnedFocusId: null,
      groupMode: 'horizon',
      theme: 'light',
      milestone: createDefaultMilestone(),
    };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        tasks: createSeedTasks(),
        deferredIds: [],
        pinnedFocusId: null,
        groupMode: 'horizon',
        theme: defaultTheme,
        milestone: createDefaultMilestone(),
      };
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const taskCheck = parseBackupJson(
      JSON.stringify({ tasks: parsed.tasks, milestone: parsed.milestone }),
    );
    const tasks = taskCheck.ok ? taskCheck.tasks : createSeedTasks();
    const milestone = taskCheck.ok && taskCheck.milestone ? taskCheck.milestone : createDefaultMilestone();
    const deferredIds = Array.isArray(parsed.deferredIds)
      ? parsed.deferredIds.filter((id): id is string => typeof id === 'string')
      : [];
    const pinnedFocusId = typeof parsed.pinnedFocusId === 'string' ? parsed.pinnedFocusId : null;
    const groupMode: GroupMode = parsed.groupMode === 'category' ? 'category' : 'horizon';
    const theme: ThemeMode =
      parsed.theme === 'dark' ? 'dark' : parsed.theme === 'light' ? 'light' : defaultTheme;

    return {
      tasks,
      deferredIds,
      pinnedFocusId,
      groupMode,
      theme,
      milestone,
    };
  } catch {
    return {
      tasks: createSeedTasks(),
      deferredIds: [],
      pinnedFocusId: null,
      groupMode: 'horizon',
      theme: defaultTheme,
      milestone: createDefaultMilestone(),
    };
  }
}

export function saveBoardState(state: BoardState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures silently
  }
}
