import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Square,
} from 'lucide-react';
import { PRIORITY_META, Task } from '../types/task';
import { POMODORO_SECONDS, formatCountdown, formatDueDateLabel } from '../utils/taskLogic';
import { SubtaskChecklist } from './SubtaskChecklist';

interface NowFocusCardProps {
  task: Task | null;
  remainingCount: number;
  todayStr: string;
  isPinned: boolean;
  timerActive: boolean;
  timerRunning: boolean;
  timerSeconds: number;
  timerTotalSeconds: number;
  onComplete: (taskId: string) => void;
  onDefer: (taskId: string) => void;
  onClearPin: () => void;
  onStartOrToggleFocus: () => void;
  onResetFocus: () => void;
  onStopFocus: () => void;
  onAddFiveMinutes: () => void;
  onCopyNote: (note: string) => void;
  onFocusQuickAdd: () => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
}

function extractUrl(text: string): string | null {
  const match = /(https?:\/\/[^\s]+)/i.exec(text);
  return match ? match[1] : null;
}

export const NowFocusCard: React.FC<NowFocusCardProps> = ({
  task,
  remainingCount,
  todayStr,
  isPinned,
  timerActive,
  timerRunning,
  timerSeconds,
  timerTotalSeconds,
  onComplete,
  onDefer,
  onClearPin,
  onStartOrToggleFocus,
  onResetFocus,
  onStopFocus,
  onAddFiveMinutes,
  onCopyNote,
  onFocusQuickAdd,
  onToggleSubtask,
  onAddSubtask,
  onDeleteSubtask,
}) => {
  const [showEmptySubtaskComposer, setShowEmptySubtaskComposer] = useState(false);

  if (!task) {
    return (
      <section
        aria-labelledby="now-focus-heading"
        className="rounded-2xl border border-[#E6EAF0] dark:border-[#242D3F] bg-white dark:bg-[#191F2C] p-6 sm:p-8 card-surface"
      >
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <p className="text-xs font-medium tracking-wide text-[#5A8F7B] dark:text-[#6FA992]">
              今天搞定这一件 · 清空状态
            </p>
            <h1
              id="now-focus-heading"
              className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#1C2331] dark:text-[#E6EAF2] text-balance"
            >
              手头 DDL 全清零啦，安心喘口气吧
            </h1>
            <p className="text-sm text-[#5C6678] dark:text-[#9BA6B8]">
              作业、实验和备赛任务都搞定了。想到下一件要做的事随时记下来就好。
            </p>
          </div>
          <button
            type="button"
            onClick={onFocusQuickAdd}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#5A8F7B] hover:bg-[#4B7C69] px-5 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A8F7B] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#191F2C]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>记下新待办</span>
          </button>
        </div>
      </section>
    );
  }

  const dueInfo = formatDueDateLabel(task.dueDate, todayStr);
  const noteUrl = extractUrl(task.note);
  const progressRatio =
    timerTotalSeconds > 0 ? Math.min(1, Math.max(0, (timerTotalSeconds - timerSeconds) / timerTotalSeconds)) : 0;

  const priorityClass =
    task.priority === 'P0'
      ? 'text-[#C9685D] dark:text-[#DF8075] font-semibold'
      : task.priority === 'P1'
        ? 'text-[#9A723A] dark:text-[#D2A76A] font-medium'
        : 'text-[#5C6678] dark:text-[#9BA6B8]';

  const shouldShowSubtasks = task.subtasks.length > 0 || showEmptySubtaskComposer;

  return (
    <section
      aria-labelledby="now-focus-heading"
      data-testid="now-focus-card"
      className="rounded-2xl border border-[#E6EAF0] dark:border-[#242D3F] bg-white dark:bg-[#191F2C] p-6 sm:p-8 card-surface transition-colors"
    >
      {/* Quiet 1-line header kicker */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B768A] dark:text-[#8E9BB0]">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#5B7C99] dark:text-[#7BA0C0]">今天搞定这一件</span>
          <span aria-hidden="true">·</span>
          <span>{isPinned ? '已手动置顶' : '按紧急度与最近 DDL 自动精选'}</span>
          {isPinned && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onClearPin}
                className="text-[#5B7C99] dark:text-[#7BA0C0] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99] rounded"
              >
                恢复自动推荐
              </button>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 tabular-nums">
          {task.focusSessions > 0 && (
            <>
              <span>已专注 {task.focusSessions} 次</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>待办队列 1 / {remainingCount}</span>
        </div>
      </div>

      {/* Main focal title & unboxed metadata */}
      <div className="mt-4 space-y-3">
        <h1
          id="now-focus-heading"
          className="text-2xl sm:text-[28px] font-semibold leading-snug tracking-tight text-[#1C2331] dark:text-[#E6EAF2] text-balance"
        >
          {task.title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#5C6678] dark:text-[#9BA6B8]">
          <span className={priorityClass}>{PRIORITY_META[task.priority].label}</span>
          <span aria-hidden="true" className="text-[#C7CFD9] dark:text-[#3A455C]">
            ·
          </span>
          <span>{task.category}</span>
          {dueInfo && (
            <>
              <span aria-hidden="true" className="text-[#C7CFD9] dark:text-[#3A455C]">
                ·
              </span>
              <span
                title={`截止日期：${task.dueDate}`}
                className={
                  dueInfo.isOverdue || dueInfo.isToday
                    ? 'font-semibold text-[#C9685D] dark:text-[#DF8075]'
                    : dueInfo.isSoon
                      ? 'font-medium text-[#9A723A] dark:text-[#D2A76A]'
                      : 'text-[#5B7C99] dark:text-[#7BA0C0]'
                }
              >
                {dueInfo.label}
              </span>
            </>
          )}
          {!shouldShowSubtasks && (
            <>
              <span aria-hidden="true" className="text-[#C7CFD9] dark:text-[#3A455C]">
                ·
              </span>
              <button
                type="button"
                onClick={() => setShowEmptySubtaskComposer(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5B7C99] dark:text-[#7BA0C0] hover:underline"
              >
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                <span>拆解小步骤</span>
              </button>
            </>
          )}
        </div>

        {task.note && (
          <div className="flex items-start justify-between gap-3 rounded-xl bg-[#F4F6F9] dark:bg-[#202736] px-4 py-3 text-sm text-[#556072] dark:text-[#A4B0C2]">
            <p className="min-w-0 break-words leading-relaxed">{task.note}</p>
            <div className="flex items-center gap-1 shrink-0">
              {noteUrl && (
                <a
                  href={noteUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="打开关联链接"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5C6678] dark:text-[#9BA6B8] hover:bg-white dark:hover:bg-[#2B3448] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onCopyNote(task.note)}
                aria-label="复制备注或路径"
                title="复制备注或路径"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5C6678] dark:text-[#9BA6B8] hover:bg-white dark:hover:bg-[#2B3448] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Sub-task step breakdown directly accessible on the focal task */}
        {shouldShowSubtasks && (
          <SubtaskChecklist
            taskId={task.id}
            subtasks={task.subtasks}
            onToggleSubtask={onToggleSubtask}
            onAddSubtask={onAddSubtask}
            onDeleteSubtask={onDeleteSubtask}
          />
        )}
      </div>

      {/* Integrated Calm Pomodoro Timer panel (only visible when active) */}
      {timerActive && (
        <div
          data-testid="focus-timer-panel"
          className="mt-6 rounded-xl border border-[#DCE5EE] dark:border-[#2C374D] bg-[#F5F8FB] dark:bg-[#1E2636] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#5B7C99] dark:text-[#7BA0C0]">
                {timerRunning ? '专注计时进行中 · 手机先放远点，稳稳推进这一步' : '专注计时已暂停'}
              </p>
              <div className="font-mono-nums text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C2331] dark:text-[#E6EAF2]">
                {formatCountdown(timerSeconds)}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onAddFiveMinutes}
                className="inline-flex h-9 items-center rounded-xl border border-[#D8E0EA] dark:border-[#323E54] bg-white dark:bg-[#232C3E] px-3 text-xs font-medium text-[#4A5568] dark:text-[#B8C3D4] hover:bg-[#F3F5F8] dark:hover:bg-[#2B354A] transition-colors whitespace-nowrap"
              >
                +5 分钟
              </button>
              <button
                type="button"
                onClick={onResetFocus}
                aria-label="重置 25 分钟计时"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#D8E0EA] dark:border-[#323E54] bg-white dark:bg-[#232C3E] px-3 text-xs font-medium text-[#4A5568] dark:text-[#B8C3D4] hover:bg-[#F3F5F8] dark:hover:bg-[#2B354A] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>重置</span>
              </button>
              <button
                type="button"
                onClick={onStopFocus}
                className="inline-flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-medium text-[#6B768A] dark:text-[#8E9BB0] hover:bg-[#E9EEF4] dark:hover:bg-[#2A3346] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors whitespace-nowrap"
              >
                <Square className="h-3 w-3" aria-hidden="true" />
                <span>结束专注</span>
              </button>
            </div>
          </div>

          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#E3EAF2] dark:bg-[#2B3548]">
            <div
              className="h-full w-full origin-left rounded-full bg-[#5B7C99] dark:bg-[#7BA0C0] transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
        </div>
      )}

      {/* Three Big Clear Action Buttons */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onComplete(task.id)}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#5A8F7B] hover:bg-[#4B7C69] active:scale-[0.99] px-5 py-3 text-sm font-semibold text-white transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A8F7B] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#191F2C]"
        >
          <Check className="h-4 w-4 stroke-[2.4]" aria-hidden="true" />
          <span>完成此项</span>
        </button>

        <button
          type="button"
          onClick={onStartOrToggleFocus}
          className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#191F2C] ${
            timerActive
              ? 'bg-[#E8F0F7] text-[#3E5C76] hover:bg-[#DDE8F2] dark:bg-[#233246] dark:text-[#A4C4DF] dark:hover:bg-[#2A3B52]'
              : 'bg-[#EEF3F8] text-[#3F5C77] hover:bg-[#E3ECF4] dark:bg-[#212B3D] dark:text-[#9BBBD6] dark:hover:bg-[#29354B]'
          }`}
        >
          {timerActive && timerRunning ? (
            <>
              <Pause className="h-4 w-4" aria-hidden="true" />
              <span>暂停专注 ({formatCountdown(timerSeconds)})</span>
            </>
          ) : timerActive && !timerRunning ? (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>继续专注 ({formatCountdown(timerSeconds)})</span>
            </>
          ) : (
            <>
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>专注 {Math.round(POMODORO_SECONDS / 60)} 分钟</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onDefer(task.id)}
          disabled={remainingCount <= 1}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#E2E7EF] dark:border-[#2A3346] bg-[#FAFBFD] hover:bg-[#F1F4F8] dark:bg-[#1E2534] dark:hover:bg-[#262E40] px-5 py-3 text-sm font-medium text-[#4A5568] dark:text-[#B8C3D4] transition-all whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#191F2C]"
        >
          <SkipForward className="h-4 w-4" aria-hidden="true" />
          <span>暂缓 / 换下一项</span>
        </button>
      </div>
    </section>
  );
};
