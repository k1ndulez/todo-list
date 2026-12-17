import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import { Task } from '../types/task';

interface CompletedDrawerProps {
  tasks: Task[];
  onRestoreTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onClearCompleted: () => void;
}

export const CompletedDrawer: React.FC<CompletedDrawerProps> = ({
  tasks,
  onRestoreTask,
  onDeleteTask,
  onClearCompleted,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (tasks.length === 0) return null;

  return (
    <section
      aria-label="已完成任务收纳区"
      className="rounded-2xl border border-[#E6EAF0] dark:border-[#242D3F] bg-white/75 dark:bg-[#191F2C]/75 overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3.5 sm:px-5">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex items-center gap-2 text-sm font-medium text-[#5C6678] dark:text-[#9BA6B8] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99] rounded-md"
        >
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-[#8B95A6]" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#8B95A6]" aria-hidden="true" />
          )}
          <span>已完成</span>
          <span className="tabular-nums text-xs text-[#8B95A6] dark:text-[#6E7B8F]">
            {tasks.length} 项
          </span>
        </button>

        {expanded && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="text-xs font-medium text-[#8B95A6] hover:text-[#C9685D] dark:hover:text-[#DF8075] transition-colors whitespace-nowrap"
          >
            清空已完成
          </button>
        )}
      </div>

      {expanded && (
        <div className="border-t border-[#EFF2F6] dark:border-[#222A3B] divide-y divide-[#EFF2F6] dark:divide-[#222A3B]">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="group flex items-start gap-3.5 px-4 py-3 sm:px-5 hover:bg-[#F8FAFC] dark:hover:bg-[#1E2534] transition-colors"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={true}
                aria-label={`取消完成「${task.title}」`}
                onClick={() => onRestoreTask(task.id)}
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#5A8F7B] bg-[#5A8F7B] text-white hover:bg-[#4B7C69] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A8F7B]"
              >
                <Check className="h-3 w-3 stroke-[2.8]" aria-hidden="true" />
              </button>

              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm text-[#8B95A6] dark:text-[#6E7B8F] line-through leading-snug">
                  {task.title}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#9BA4B4] dark:text-[#5E6A80]">
                  <span>{task.category}</span>
                  {task.note && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[300px]">{task.note}</span>
                    </>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDeleteTask(task.id)}
                aria-label={`永久删除已完成任务「${task.title}」`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8B95A6] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 hover:bg-[#C9685D]/12 hover:text-[#C9685D] dark:hover:text-[#DF8075] transition-all"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
