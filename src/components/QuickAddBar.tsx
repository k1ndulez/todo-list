import React, { useState } from 'react';
import { ChevronDown, FileText, Folder, Plus } from 'lucide-react';
import { Priority } from '../types/task';
import { addDaysISO } from '../utils/taskLogic';

export interface NewTaskInput {
  title: string;
  priority: Priority;
  category: string;
  dueDate: string;
  note: string;
}

interface QuickAddBarProps {
  categories: string[];
  inputRef: React.RefObject<HTMLInputElement | null>;
  onAddTask: (input: NewTaskInput) => void;
}

export const QuickAddBar: React.FC<QuickAddBarProps> = ({
  categories,
  inputRef,
  onAddTask,
}) => {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('P1');
  const [category, setCategory] = useState(categories[0] ?? '课程作业 / DDL');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('请先输入任务标题');
      inputRef.current?.focus();
      return;
    }

    onAddTask({
      title: trimmedTitle,
      priority,
      category: category.trim() || '日常琐事',
      dueDate,
      note: note.trim(),
    });

    setTitle('');
    setPriority('P1');
    setDueDate('');
    setNote('');
    setError('');
  };

  const applyQuickDate = (offsetDays: number) => {
    setDueDate(addDaysISO(new Date(), offsetDays));
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="快速添加任务"
      noValidate
      className="rounded-2xl border border-[#E6EAF0] dark:border-[#242D3F] bg-white dark:bg-[#191F2C] p-4 sm:p-5 card-surface"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1 min-w-0">
          <label htmlFor="quick-add-title" className="sr-only">
            任务标题
          </label>
          <input
            ref={inputRef}
            id="quick-add-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="记一件待办或 DDL，例如：高数第 5 章作业、排查云台 CAN 线..."
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'quick-add-error' : undefined}
            className="h-11 w-full rounded-xl border border-[#E4E8EF] dark:border-[#293347] bg-[#F9FAFC] dark:bg-[#141A26] px-4 text-sm text-[#1C2331] dark:text-[#E6EAF2] placeholder:text-[#8B95A6] dark:placeholder:text-[#667389] focus:border-[#5B7C99] dark:focus:border-[#7BA0C0] focus:bg-white dark:focus:bg-[#1A2130] focus:outline-none focus:ring-2 focus:ring-[#5B7C99]/18 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          <label htmlFor="quick-add-priority" className="sr-only">
            优先级
          </label>
          <div className="relative flex-1 sm:flex-initial">
            <select
              id="quick-add-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="h-11 w-full appearance-none rounded-xl border border-[#E4E8EF] dark:border-[#293347] bg-[#F9FAFC] dark:bg-[#141A26] pl-3.5 pr-8 text-sm font-medium text-[#1C2331] dark:text-[#E6EAF2] focus:border-[#5B7C99] focus:outline-none focus:ring-2 focus:ring-[#5B7C99]/18"
            >
              <option value="P0">P0 紧急</option>
              <option value="P1">P1 重要</option>
              <option value="P2">P2 常规</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B95A6]"
              aria-hidden="true"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-11 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl bg-[#5B7C99] hover:bg-[#4D6C88] px-4 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#191F2C]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>添加任务</span>
          </button>
        </div>
      </div>

      {error && (
        <p id="quick-add-error" role="alert" className="mt-2 text-xs font-medium text-[#C9685D] dark:text-[#DF8075]">
          {error}
        </p>
      )}

      {/* Secondary Metadata Fields: Category, Due Date (+ quick picks), Note / Path */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <div className="relative sm:col-span-3">
          <Folder
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B95A6]"
            aria-hidden="true"
          />
          <label htmlFor="quick-add-category" className="sr-only">
            任务分类
          </label>
          <input
            id="quick-add-category"
            type="text"
            list="focus-board-categories"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="分类（可自定义）"
            className="h-9 w-full rounded-xl border border-[#EAEFF5] dark:border-[#262F42] bg-[#F7F9FB] dark:bg-[#151B28] pl-8 pr-3 text-xs text-[#3B4659] dark:text-[#C5CFDF] placeholder:text-[#8B95A6] focus:border-[#5B7C99] focus:bg-white dark:focus:bg-[#1B2231] focus:outline-none transition-colors"
          />
          <datalist id="focus-board-categories">
            {categories.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>
        </div>

        <div className="flex items-center gap-1.5 sm:col-span-4">
          <div className="flex-1 min-w-0">
            <label htmlFor="quick-add-due" className="sr-only">
              截止日期
            </label>
            <input
              id="quick-add-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#EAEFF5] dark:border-[#262F42] bg-[#F7F9FB] dark:bg-[#151B28] px-3 text-xs text-[#3B4659] dark:text-[#C5CFDF] focus:border-[#5B7C99] focus:bg-white dark:focus:bg-[#1B2231] focus:outline-none transition-colors tabular-nums"
            />
          </div>
          <button
            type="button"
            onClick={() => applyQuickDate(0)}
            className="h-9 rounded-lg px-2.5 text-xs text-[#5C6678] dark:text-[#9BA6B8] hover:bg-[#ECEFF4] dark:hover:bg-[#232B3D] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors whitespace-nowrap shrink-0"
          >
            今天
          </button>
          <button
            type="button"
            onClick={() => applyQuickDate(1)}
            className="h-9 rounded-lg px-2.5 text-xs text-[#5C6678] dark:text-[#9BA6B8] hover:bg-[#ECEFF4] dark:hover:bg-[#232B3D] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors whitespace-nowrap shrink-0"
          >
            明天
          </button>
        </div>

        <div className="relative sm:col-span-5">
          <FileText
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B95A6]"
            aria-hidden="true"
          />
          <label htmlFor="quick-add-note" className="sr-only">
            备注或关联路径
          </label>
          <input
            id="quick-add-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="备注 / 工程路径 / 教务或网盘链接（选填）"
            className="h-9 w-full rounded-xl border border-[#EAEFF5] dark:border-[#262F42] bg-[#F7F9FB] dark:bg-[#151B28] pl-8 pr-3 text-xs text-[#3B4659] dark:text-[#C5CFDF] placeholder:text-[#8B95A6] focus:border-[#5B7C99] focus:bg-white dark:focus:bg-[#1B2231] focus:outline-none transition-colors"
          />
        </div>
      </div>
    </form>
  );
};
