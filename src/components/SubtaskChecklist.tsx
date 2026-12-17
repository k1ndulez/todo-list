import React, { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { SubTask } from '../types/task';
import { getSubtaskProgress } from '../utils/taskLogic';

interface SubtaskChecklistProps {
  taskId: string;
  subtasks: SubTask[];
  compact?: boolean;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
}

export const SubtaskChecklist: React.FC<SubtaskChecklistProps> = ({
  taskId,
  subtasks,
  compact = false,
  onToggleSubtask,
  onAddSubtask,
  onDeleteSubtask,
}) => {
  const [newStep, setNewStep] = useState('');
  const progress = getSubtaskProgress(subtasks);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStep.trim();
    if (!trimmed) return;
    onAddSubtask(taskId, trimmed);
    setNewStep('');
  };

  return (
    <div
      data-testid={`subtask-list-${taskId}`}
      className={
        compact
          ? 'mt-3 space-y-2 rounded-xl bg-[#F7F9FC] dark:bg-[#151B28] p-3 border border-[#EAEFF5] dark:border-[#242D3F]'
          : 'mt-4 space-y-3 rounded-xl bg-[#F7F9FC] dark:bg-[#1E2535] p-4 border border-[#EAEFF5] dark:border-[#273145]'
      }
    >
      {/* Header + subtle progress bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#5C6678] dark:text-[#9BA6B8]">
          <span className="font-medium text-[#3B4659] dark:text-[#C5CFDF]">小步骤拆解</span>
          {progress.total > 0 && (
            <span className="tabular-nums text-[#6B768A] dark:text-[#8E9BB0]">
              已完成 {progress.done} / {progress.total}
            </span>
          )}
        </div>

        {progress.total > 0 && (
          <div className="flex items-center gap-2 w-24 sm:w-32 shrink-0">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E3E8F0] dark:bg-[#2A3449]">
              <div
                className="h-full w-full origin-left rounded-full bg-[#5A8F7B] dark:bg-[#6FA992] transition-transform duration-200 ease-out"
                style={{ transform: `scaleX(${progress.percent / 100})` }}
              />
            </div>
            <span className="font-mono-nums text-[11px] text-[#6B768A] dark:text-[#8E9BB0]">
              {progress.percent}%
            </span>
          </div>
        )}
      </div>

      {/* Checklist items */}
      {subtasks.length > 0 && (
        <ul className="space-y-1.5">
          {subtasks.map((st) => (
            <li
              key={st.id}
              className="group/sub flex items-start gap-2.5 rounded-lg px-1 py-1 hover:bg-white/70 dark:hover:bg-[#242D3F]/70 transition-colors"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={st.done}
                aria-label={st.done ? `取消完成步骤「${st.title}」` : `完成步骤「${st.title}」`}
                onClick={() => onToggleSubtask(taskId, st.id)}
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A8F7B] ${
                  st.done
                    ? 'border-[#5A8F7B] bg-[#5A8F7B] text-white'
                    : 'border-[#C1C9D6] dark:border-[#43506B] bg-white dark:bg-[#191F2C] hover:border-[#5A8F7B]'
                }`}
              >
                {st.done && <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />}
              </button>

              <span
                className={`flex-1 text-xs sm:text-[13px] leading-snug transition-colors ${
                  st.done
                    ? 'line-through text-[#8B95A6] dark:text-[#667389]'
                    : 'text-[#2D3748] dark:text-[#D5DCE8]'
                }`}
              >
                {st.title}
              </span>

              <button
                type="button"
                onClick={() => onDeleteSubtask(taskId, st.id)}
                aria-label={`删除步骤「${st.title}」`}
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#9BA4B4] opacity-100 sm:opacity-0 sm:group-hover/sub:opacity-100 sm:group-focus-within/sub:opacity-100 hover:text-[#C9685D] dark:hover:text-[#DF8075] transition-all"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {progress.total > 0 && progress.done === progress.total && !compact && (
        <p className="text-xs text-[#4B7C69] dark:text-[#8AC4AD]">
          所有小步骤都勾完啦，可以直接点下方「完成此项」收工！
        </p>
      )}

      {/* Inline quick-add sub-step */}
      <form onSubmit={handleAdd} className="flex items-center gap-2 pt-0.5">
        <input
          type="text"
          value={newStep}
          onChange={(e) => setNewStep(e.target.value)}
          placeholder="拆一个小步骤（如：万用表测阻值），回车添加..."
          aria-label="添加小步骤"
          className="h-8 flex-1 min-w-0 rounded-lg border border-[#E2E7EF] dark:border-[#2C364A] bg-white dark:bg-[#141A26] px-2.5 text-xs text-[#1C2331] dark:text-[#E6EAF2] placeholder:text-[#8B95A6] dark:placeholder:text-[#667389] focus:border-[#5B7C99] focus:outline-none focus:ring-2 focus:ring-[#5B7C99]/18"
        />
        <button
          type="submit"
          disabled={!newStep.trim()}
          className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#ECEFF4] hover:bg-[#E1E6EE] dark:bg-[#262F42] dark:hover:bg-[#303B52] px-2.5 text-xs font-medium text-[#3B4659] dark:text-[#C5CFDF] transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          <span>加一步</span>
        </button>
      </form>
    </div>
  );
};
