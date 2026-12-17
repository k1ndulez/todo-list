/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CompletedDrawer } from './components/CompletedDrawer';
import { NowFocusCard } from './components/NowFocusCard';
import { PanoramaSummary } from './components/PanoramaSummary';
import { NewTaskInput, QuickAddBar } from './components/QuickAddBar';
import { TaskRow } from './components/TaskRow';
import { ToastBar, ToastMessage } from './components/ToastBar';
import { TopBar } from './components/TopBar';
import {
  BoardState,
  DEFAULT_CATEGORIES,
  GroupMode,
  MilestoneCountdown,
  Priority,
  Task,
} from './types/task';
import { playGentleChime } from './utils/sound';
import { buildStandaloneHtml } from './utils/standaloneExport';
import { loadBoardState, saveBoardState } from './utils/storage';
import {
  POMODORO_SECONDS,
  calculateStats,
  collectCategories,
  computeNextDeferredIds,
  filterTasks,
  formatCountdown,
  formatDateISO,
  groupActiveTasks,
  parseBackupJson,
  selectNowFocusTask,
  serializeBackup,
} from './utils/taskLogic';

const BASE_DOCUMENT_TITLE = '我的备赛与 DDL 看板 · 今天搞定这一件';

export default function App() {
  const [board, setBoard] = useState<BoardState>(() => loadBoardState());
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'ALL'>('ALL');
  const [completingIds, setCompletingIds] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Integrated 25-minute Pomodoro timer state
  const [timerActive, setTimerActive] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(POMODORO_SECONDS);
  const [timerTotalSeconds, setTimerTotalSeconds] = useState(POMODORO_SECONDS);

  const quickAddInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const todayStr = useMemo(() => formatDateISO(new Date()), []);

  // Persist board state to localStorage automatically
  useEffect(() => {
    saveBoardState(board);
  }, [board]);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', board.theme === 'dark');
  }, [board.theme]);

  const showToast = useCallback(
    (
      text: string,
      options?: {
        tone?: ToastMessage['tone'];
        undoLabel?: string;
        onUndo?: () => void;
      },
    ) => {
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
      }
      setToast({
        id: Date.now(),
        text,
        tone: options?.tone ?? 'neutral',
        undoLabel: options?.undoLabel,
        onUndo: options?.onUndo,
      });
      toastTimeoutRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4200);
    },
    [],
  );

  const nowFocusTask = useMemo(
    () => selectNowFocusTask(board.tasks, board.deferredIds, board.pinnedFocusId),
    [board.tasks, board.deferredIds, board.pinnedFocusId],
  );

  const stats = useMemo(() => calculateStats(board.tasks, todayStr), [board.tasks, todayStr]);

  const categories = useMemo(
    () => collectCategories(board.tasks, DEFAULT_CATEGORIES),
    [board.tasks],
  );

  const filteredTasks = useMemo(
    () => filterTasks(board.tasks, searchQuery, priorityFilter),
    [board.tasks, searchQuery, priorityFilter],
  );

  const activeGroups = useMemo(
    () => groupActiveTasks(filteredTasks, board.groupMode, todayStr),
    [filteredTasks, board.groupMode, todayStr],
  );

  const completedTasks = useMemo(
    () =>
      filteredTasks
        .filter((t) => t.completed)
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
    [filteredTasks],
  );

  // Sync document.title when Pomodoro is active
  useEffect(() => {
    if (timerActive && nowFocusTask) {
      document.title = `${formatCountdown(timerSeconds)} · ${nowFocusTask.title}`;
    } else {
      document.title = BASE_DOCUMENT_TITLE;
    }
    return () => {
      document.title = BASE_DOCUMENT_TITLE;
    };
  }, [timerActive, timerSeconds, nowFocusTask]);

  // Countdown tick
  useEffect(() => {
    if (!timerActive || !timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setTimerRunning(false);
          setTimerActive(false);
          playGentleChime();
          if (nowFocusTask) {
            setBoard((curr) => ({
              ...curr,
              tasks: curr.tasks.map((t) =>
                t.id === nowFocusTask.id ? { ...t, focusSessions: t.focusSessions + 1 } : t,
              ),
            }));
          }
          showToast('25 分钟专注完成！喝口水活动下颈椎吧', { tone: 'success' });
          return POMODORO_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerActive, timerRunning, nowFocusTask, showToast]);

  const stopTimer = useCallback(() => {
    setTimerActive(false);
    setTimerRunning(false);
    setTimerSeconds(POMODORO_SECONDS);
    setTimerTotalSeconds(POMODORO_SECONDS);
  }, []);

  const handleToggleTheme = () => {
    setBoard((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleFocusQuickAdd = () => {
    quickAddInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      quickAddInputRef.current?.focus();
    }, 120);
  };

  const handleSaveMilestone = (next: MilestoneCountdown) => {
    setBoard((prev) => ({ ...prev, milestone: next }));
    showToast(`重要节点已更新为「${next.title}」`, { tone: 'success' });
  };

  const handleAddTask = (input: NewTaskInput) => {
    const newTask: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: input.title,
      priority: input.priority,
      category: input.category,
      dueDate: input.dueDate,
      note: input.note,
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: Date.now(),
      focusSessions: 0,
    };

    setBoard((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));

    showToast(`已记下「${newTask.title}」`, { tone: 'success' });
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setBoard((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((st) =>
                st.id === subtaskId ? { ...st, done: !st.done } : st,
              ),
            }
          : t,
      ),
    }));
  };

  const handleAddSubtask = (taskId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const newSub = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      done: false,
    };
    setBoard((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, subtasks: [...t.subtasks, newSub] } : t,
      ),
    }));
  };

  const handleDeleteSubtask = (taskId: string, subtaskId: string) => {
    setBoard((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: t.subtasks.filter((st) => st.id !== subtaskId) }
          : t,
      ),
    }));
  };

  const commitCompleteTask = useCallback(
    (taskId: string) => {
      const target = board.tasks.find((t) => t.id === taskId);
      if (!target) return;

      const wasCompleted = target.completed;
      const prevPinned = board.pinnedFocusId;
      const prevDeferred = board.deferredIds;

      if (!wasCompleted && nowFocusTask?.id === taskId && timerActive) {
        stopTimer();
      }

      setBoard((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                completed: !wasCompleted,
                completedAt: !wasCompleted ? Date.now() : null,
              }
            : t,
        ),
        pinnedFocusId: !wasCompleted && prev.pinnedFocusId === taskId ? null : prev.pinnedFocusId,
        deferredIds: !wasCompleted
          ? prev.deferredIds.filter((id) => id !== taskId)
          : prev.deferredIds,
      }));

      if (!wasCompleted) {
        showToast(`搞定「${target.title}」啦！`, {
          tone: 'success',
          undoLabel: '撤销',
          onUndo: () => {
            setBoard((curr) => ({
              ...curr,
              tasks: curr.tasks.map((t) =>
                t.id === taskId ? { ...t, completed: false, completedAt: null } : t,
              ),
              pinnedFocusId: prevPinned,
              deferredIds: prevDeferred,
            }));
          },
        });
      } else {
        showToast(`已把「${target.title}」放回待办`);
      }
    },
    [board.tasks, board.pinnedFocusId, board.deferredIds, nowFocusTask, timerActive, stopTimer, showToast],
  );

  const handleToggleCompleteWithAnimation = useCallback(
    (taskId: string) => {
      const target = board.tasks.find((t) => t.id === taskId);
      if (!target) return;

      if (target.completed) {
        commitCompleteTask(taskId);
        return;
      }

      setCompletingIds((prev) => {
        const next = new Set(prev);
        next.add(taskId);
        return next;
      });

      window.setTimeout(() => {
        setCompletingIds((prev) => {
          const next = new Set(prev);
          next.delete(taskId);
          return next;
        });
        commitCompleteTask(taskId);
      }, 210);
    },
    [board.tasks, commitCompleteTask],
  );

  const handleCompleteFromFocus = (taskId: string) => {
    commitCompleteTask(taskId);
  };

  const handleDeferFocus = (taskId: string) => {
    if (timerActive) {
      stopTimer();
    }
    setBoard((prev) => ({
      ...prev,
      pinnedFocusId: null,
      deferredIds: computeNextDeferredIds(prev.tasks, prev.deferredIds, taskId),
    }));
    showToast('先暂缓这一件，切到下一项待办');
  };

  const handlePinFocus = (taskId: string) => {
    if (timerActive && nowFocusTask?.id !== taskId) {
      stopTimer();
    }
    const target = board.tasks.find((t) => t.id === taskId);
    setBoard((prev) => ({
      ...prev,
      pinnedFocusId: taskId,
    }));
    if (target) {
      showToast(`已把「${target.title}」置顶为当下焦点`);
    }
  };

  const handleClearPin = () => {
    setBoard((prev) => ({
      ...prev,
      pinnedFocusId: null,
    }));
    showToast('已恢复按紧急度与最近 DDL 自动精选');
  };

  const handleStartOrToggleFocus = () => {
    if (!timerActive) {
      setTimerActive(true);
      setTimerRunning(true);
      setTimerSeconds(POMODORO_SECONDS);
      setTimerTotalSeconds(POMODORO_SECONDS);
      return;
    }
    setTimerRunning((prev) => !prev);
  };

  const handleResetFocus = () => {
    setTimerSeconds(POMODORO_SECONDS);
    setTimerTotalSeconds(POMODORO_SECONDS);
    setTimerRunning(false);
  };

  const handleAddFiveMinutes = () => {
    setTimerSeconds((prev) => prev + 5 * 60);
    setTimerTotalSeconds((prev) => prev + 5 * 60);
  };

  const handleUpdateTask = (
    taskId: string,
    patch: Partial<Pick<Task, 'title' | 'priority' | 'category' | 'dueDate' | 'note'>>,
  ) => {
    setBoard((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    }));
    showToast('已保存任务修改');
  };

  const handleDeleteTask = (taskId: string) => {
    const target = board.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const snapshotTasks = board.tasks;
    const snapshotPinned = board.pinnedFocusId;
    const snapshotDeferred = board.deferredIds;

    if (nowFocusTask?.id === taskId && timerActive) {
      stopTimer();
    }

    setBoard((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      pinnedFocusId: prev.pinnedFocusId === taskId ? null : prev.pinnedFocusId,
      deferredIds: prev.deferredIds.filter((id) => id !== taskId),
    }));

    showToast(`已删除「${target.title}」`, {
      undoLabel: '撤销',
      onUndo: () => {
        setBoard((curr) => ({
          ...curr,
          tasks: snapshotTasks,
          pinnedFocusId: snapshotPinned,
          deferredIds: snapshotDeferred,
        }));
      },
    });
  };

  const handleClearCompleted = () => {
    const completedSnapshot = board.tasks;
    setBoard((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => !t.completed),
    }));
    showToast('已清空已完成列表', {
      undoLabel: '撤销',
      onUndo: () => {
        setBoard((curr) => ({
          ...curr,
          tasks: completedSnapshot,
        }));
      },
    });
  };

  const handleCopyNote = async (note: string) => {
    try {
      await navigator.clipboard.writeText(note);
      showToast('已复制备注路径到剪贴板');
    } catch {
      showToast('当前环境不支持自动复制，请手动选中文本');
    }
  };

  const handleExportJson = () => {
    const content = serializeBackup(board.tasks, board.milestone);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `campus-ddl-backup-${todayStr}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`已导出 ${board.tasks.length} 条任务备份`, { tone: 'success' });
  };

  const handleExportStandaloneHtml = () => {
    const html = buildStandaloneHtml(board.tasks, board.theme, board.milestone);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `campus-ddl-offline-${todayStr}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('已生成单文件离线版 HTML，双击即可在浏览器运行', { tone: 'success' });
  };

  const handleImportJsonFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawText = typeof reader.result === 'string' ? reader.result : '';
      const result = parseBackupJson(rawText);
      if (!result.ok) {
        showToast(result.error, { tone: 'error' });
        return;
      }
      const prevTasks = board.tasks;
      const prevMilestone = board.milestone;
      if (timerActive) stopTimer();
      setBoard((prev) => ({
        ...prev,
        tasks: result.tasks,
        milestone: result.milestone ?? prev.milestone,
        deferredIds: [],
        pinnedFocusId: null,
      }));
      showToast(`已导入 ${result.tasks.length} 条任务备份`, {
        tone: 'success',
        undoLabel: '恢复原数据',
        onUndo: () => {
          setBoard((curr) => ({
            ...curr,
            tasks: prevTasks,
            milestone: prevMilestone,
          }));
        },
      });
    };
    reader.onerror = () => {
      showToast('读取备份文件失败，请重试', { tone: 'error' });
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleChangeGroupMode = (mode: GroupMode) => {
    setBoard((prev) => ({ ...prev, groupMode: mode }));
  };

  const hasActiveFilter = searchQuery.trim().length > 0 || priorityFilter !== 'ALL';

  return (
    <div id="top" className="min-h-screen bg-[#F7F8FA] dark:bg-[#12161F] text-[#1C2331] dark:text-[#E6EAF2]">
      <TopBar
        theme={board.theme}
        onToggleTheme={handleToggleTheme}
        onExportJson={handleExportJson}
        onExportStandaloneHtml={handleExportStandaloneHtml}
        onImportJsonFile={handleImportJsonFile}
        onFocusQuickAdd={handleFocusQuickAdd}
      />

      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8 space-y-8">
        {/* 1. Now Focus Hero Card */}
        <NowFocusCard
          task={nowFocusTask}
          remainingCount={stats.remaining}
          todayStr={todayStr}
          isPinned={Boolean(board.pinnedFocusId && nowFocusTask?.id === board.pinnedFocusId)}
          timerActive={timerActive}
          timerRunning={timerRunning}
          timerSeconds={timerSeconds}
          timerTotalSeconds={timerTotalSeconds}
          onComplete={handleCompleteFromFocus}
          onDefer={handleDeferFocus}
          onClearPin={handleClearPin}
          onStartOrToggleFocus={handleStartOrToggleFocus}
          onResetFocus={handleResetFocus}
          onStopFocus={stopTimer}
          onAddFiveMinutes={handleAddFiveMinutes}
          onCopyNote={handleCopyNote}
          onFocusQuickAdd={handleFocusQuickAdd}
          onToggleSubtask={handleToggleSubtask}
          onAddSubtask={handleAddSubtask}
          onDeleteSubtask={handleDeleteSubtask}
        />

        {/* 2. Quick Add Composer */}
        <QuickAddBar
          categories={categories}
          inputRef={quickAddInputRef}
          onAddTask={handleAddTask}
        />

        {/* 3. Remaining Tasks Panorama */}
        <section aria-label="剩余任务全景区" className="space-y-5">
          <PanoramaSummary
            stats={stats}
            milestone={board.milestone}
            todayStr={todayStr}
            groupMode={board.groupMode}
            searchQuery={searchQuery}
            priorityFilter={priorityFilter}
            onSaveMilestone={handleSaveMilestone}
            onChangeGroupMode={handleChangeGroupMode}
            onChangeSearch={setSearchQuery}
            onChangePriorityFilter={setPriorityFilter}
          />

          {/* Grouped Active Tasks */}
          {activeGroups.length > 0 ? (
            <div className="space-y-5">
              {activeGroups.map((group) => (
                <div
                  key={group.key}
                  data-testid={`task-group-${group.key}`}
                  className="rounded-2xl border border-[#E6EAF0] dark:border-[#242D3F] bg-white dark:bg-[#191F2C] overflow-hidden card-surface"
                >
                  <div className="flex items-baseline justify-between gap-3 border-b border-[#EFF2F6] dark:border-[#222A3B] px-4 py-3 sm:px-5">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <h3 className="text-sm font-semibold text-[#1C2331] dark:text-[#E6EAF2] whitespace-nowrap">
                        {group.label}
                      </h3>
                      <span className="truncate text-xs text-[#8B95A6] dark:text-[#6E7B8F]">
                        {group.description}
                      </span>
                    </div>
                    <span className="font-mono-nums text-xs text-[#8B95A6] dark:text-[#6E7B8F] shrink-0">
                      {group.tasks.length}
                    </span>
                  </div>

                  <div className="divide-y divide-[#EFF2F6] dark:divide-[#222A3B]">
                    {group.tasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        todayStr={todayStr}
                        isCurrentFocus={nowFocusTask?.id === task.id}
                        isCompleting={completingIds.has(task.id)}
                        categories={categories}
                        onToggleComplete={handleToggleCompleteWithAnimation}
                        onPinFocus={handlePinFocus}
                        onUpdateTask={handleUpdateTask}
                        onDeleteTask={handleDeleteTask}
                        onToggleSubtask={handleToggleSubtask}
                        onAddSubtask={handleAddSubtask}
                        onDeleteSubtask={handleDeleteSubtask}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E6EAF0] dark:border-[#242D3F] bg-white dark:bg-[#191F2C] px-6 py-10 text-center card-surface">
              {hasActiveFilter ? (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-[#3B4659] dark:text-[#C5CFDF]">
                    没有找到匹配当前筛选条件的待办事项
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setPriorityFilter('ALL');
                    }}
                    className="inline-flex h-9 items-center rounded-xl border border-[#DCE2EB] dark:border-[#303B52] bg-[#F7F9FB] dark:bg-[#202736] px-4 text-xs font-medium text-[#4A5568] dark:text-[#B8C3D4] hover:bg-[#ECEFF4] dark:hover:bg-[#293246] transition-colors"
                  >
                    清除筛选条件
                  </button>
                </div>
              ) : (
                <p className="text-sm text-[#6B768A] dark:text-[#8E9BB0]">
                  手头待办都清光啦，有新作业或调试想法随时记在上面。
                </p>
              )}
            </div>
          )}

          {/* 4. Collapsed Completed Tasks Drawer */}
          <CompletedDrawer
            tasks={completedTasks}
            onRestoreTask={(id) => commitCompleteTask(id)}
            onDeleteTask={handleDeleteTask}
            onClearCompleted={handleClearCompleted}
          />
        </section>
      </main>

      <footer className="mx-auto max-w-5xl px-4 pb-10 pt-2 sm:px-6 lg:px-8">
        <p className="text-xs text-[#8B95A6] dark:text-[#5E6A80]">
          所有待办与重要节点自动保存在浏览器本地，点击右上角「备份」可随时导出 JSON 或下载双击即用的离线单文件。
        </p>
      </footer>

      <ToastBar toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
