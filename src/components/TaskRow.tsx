import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Crosshair, ListChecks, Pencil, Trash2, X } from 'lucide-react';
import { PRIORITY_META, Priority, Task } from '../types/task';
import { formatDueDateLabel, getSubtaskProgress } from '../utils/taskLogic';
import { SubtaskChecklist } from './SubtaskChecklist';

interface TaskRowProps {
  task: Task;
  todayStr: string;
  isCurrentFocus: boolean;
  isCompleting: boolean;
  categories: string[];
  onToggleComplete: (taskId: string) => void;
  onPinFocus: (taskId: string) => void;
  onUpdateTask: (
    taskId: string,
    patch: Partial<Pick<Task, 'title' | 'priority' | 'category' | 'dueDate' | 'note'>>,
  ) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
}

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  todayStr,
  isCurrentFocus,
  isCompleting,
  categories,
  onToggleComplete,
  onPinFocus,
  onUpdateTask,
  onDeleteTask,
  onToggleSubtask,
  onAddSubtask,
  onDeleteSubtask,
}) => {
  const [editing, setEditing] = useState(false);
  const [subtasksOpen, setSubtasksOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);
  const [draftPriority, setDraftPriority] = useState<Priority>(task.priority);
  const [draftCategory, setDraftCategory] = useState(task.category);
  const [draftDueDate, setDraftDueDate] = useState(task.dueDate);
  const [draftNote, setDraftNote] = useState(task.note);
  const [editError, setEditError] = useState('');

  const startEdit = () => {
    setDraftTitle(task.title);
    setDraftPriority(task.priority);
    setDraftCategory(task.category);
    setDraftDueDate(task.dueDate);
    setDraftNote(task.note);
    setEditError('');
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setEditError('');
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setEditError('任务标题不能为空');
      return;
    }
    onUpdateTask(task.id, {
      title: trimmed,
      priority: draftPriority,
      category: draftCategory.trim() || '日常琐事',
      dueDate: draftDueDate,
      note: draftNote.trim(),
    });
    setEditing(false);
  };

  if (editing) {
    return (
      <form
        onSubmit={saveEdit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') cancelEdit();
        }}
        className="bg-[#F8FAFC] dark:bg-[#1E2636] px-4 py-4 sm:px-5 space-y-3"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => {
              setDraftTitle(e.target.value);
              if (editError) setEditError('');
            }}
            aria-label="编辑任务标题"
            autoFocus
            className="h-9 flex-1 rounded-xl border border-[#CFD8E3] dark:border-[#344059] bg-white dark:bg-[#151B28] px-3 text-sm text-[#1C2331] dark:text-[#E6EAF2] focus:border-[#5B7C99] focus:outline-none focus:ring-2 focus:ring-[#5B7C99]/18"
          />
          <select
            value={draftPriority}
            onChange={(e) => setDraftPriority(e.target.value as Priority)}
            aria-label="编辑优先级"
            className="h-9 rounded-xl border border-[#CFD8E3] dark:border-[#344059] bg-white dark:bg-[#151B28] px-2.5 text-xs font-medium text-[#1C2331] dark:text-[#E6EAF2] focus:border-[#5B7C99] focus:outline-none"
          >
            <option value="P0">P0 紧急</option>
            <option value="P1">P1 重要</option>
            <option value="P2">P2 常规</option>
          </select>
        </div>

        {editError && (
          <p role="alert" className="text-xs font-medium text-[#C9685D] dark:text-[#DF8075]">
            {editError}
          </p>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            type="text"
            list="focus-board-categories"
            value={draftCategory}
            onChange={(e) => setDraftCategory(e.target.value)}
            aria-label="编辑分类"
            placeholder="分类"
            className="h-9 sm:col-span-3 rounded-xl border border-[#DCE2EB] dark:border-[#303B52] bg-white dark:bg-[#151B28] px-3 text-xs text-[#3B4659] dark:text-[#C5CFDF] focus:border-[#5B7C99] focus:outline-none"
          />
          <input
            type="date"
            value={draftDueDate}
            onChange={(e) => setDraftDueDate(e.target.value)}
            aria-label="编辑截止日期"
            className="h-9 sm:col-span-3 rounded-xl border border-[#DCE2EB] dark:border-[#303B52] bg-white dark:bg-[#151B28] px-3 text-xs text-[#3B4659] dark:text-[#C5CFDF] tabular-nums focus:border-[#5B7C99] focus:outline-none"
          />
          <input
            type="text"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            aria-label="编辑备注或关联路径"
            placeholder="备注、工程路径或提交链接"
            className="h-9 sm:col-span-6 rounded-xl border border-[#DCE2EB] dark:border-[#303B52] bg-white dark:bg-[#151B28] px-3 text-xs text-[#3B4659] dark:text-[#C5CFDF] focus:border-[#5B7C99] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={cancelEdit}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-medium text-[#5C6678] dark:text-[#9BA6B8] hover:bg-[#E9EEF4] dark:hover:bg-[#2A3346] transition-colors"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>取消</span>
          </button>
          <button
            type="submit"
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#5A8F7B] hover:bg-[#4B7C69] px-3.5 text-xs font-medium text-white transition-colors"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>保存修改</span>
          </button>
        </div>

        <datalist id="inline-edit-categories">
          {categories.map((cat) => (
            <option key={cat} value={cat} />
          ))}
        </datalist>
      </form>
    );
  }

  const dueInfo = formatDueDateLabel(task.dueDate, todayStr);
  const subProgress = getSubtaskProgress(task.subtasks);

  const priorityClass =
    task.priority === 'P0'
      ? 'text-[#C9685D] dark:text-[#DF8075] font-semibold'
      : task.priority === 'P1'
        ? 'text-[#9A723A] dark:text-[#D2A76A] font-medium'
        : 'text-[#6B768A] dark:text-[#8E9BB0]';

  return (
    <div
      className={`group px-4 py-3.5 sm:px-5 transition-colors hover:bg-[#F9FAFC] dark:hover:bg-[#1E2534] ${
        isCompleting ? 'task-completing' : ''
      }`}
    >
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          role="checkbox"
          aria-checked={task.completed || isCompleting}
          aria-label={task.completed ? `恢复任务「${task.title}」` : `完成任务「${task.title}」`}
          onClick={() => onToggleComplete(task.id)}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5A8F7B] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#191F2C] ${
            task.completed || isCompleting
              ? 'border-[#5A8F7B] bg-[#5A8F7B] text-white'
              : task.priority === 'P0'
                ? 'border-[#C9685D]/65 hover:border-[#C9685D] hover:bg-[#C9685D]/8'
                : 'border-[#C4CCD8] dark:border-[#414D66] hover:border-[#5A8F7B] hover:bg-[#5A8F7B]/8'
          }`}
        >
          {(task.completed || isCompleting) && <Check className="h-3 w-3 stroke-[2.8]" aria-hidden="true" />}
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <button
              type="button"
              onClick={startEdit}
              title="点击行内编辑"
              className={`text-left text-[15px] font-medium leading-snug transition-colors hover:text-[#4D6C88] dark:hover:text-[#9BBBD6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99] rounded ${
                task.completed || isCompleting
                  ? 'line-through text-[#8B95A6] dark:text-[#667389]'
                  : 'text-[#1C2331] dark:text-[#E6EAF2]'
              }`}
            >
              {task.title}
            </button>
            {isCurrentFocus && !task.completed && (
              <span className="text-xs font-medium text-[#5B7C99] dark:text-[#7BA0C0] whitespace-nowrap shrink-0">
                · 当下焦点
              </span>
            )}
          </div>

          {/* Clean unboxed metadata row with humanized DDL countdown & subtask progress */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B768A] dark:text-[#8E9BB0]">
            <span className={priorityClass}>{PRIORITY_META[task.priority].label}</span>
            <span aria-hidden="true" className="text-[#CBD2DC] dark:text-[#3A455C]">
              ·
            </span>
            <span>{task.category}</span>
            {dueInfo && (
              <>
                <span aria-hidden="true" className="text-[#CBD2DC] dark:text-[#3A455C]">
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
            {subProgress.total > 0 && (
              <>
                <span aria-hidden="true" className="text-[#CBD2DC] dark:text-[#3A455C]">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setSubtasksOpen((prev) => !prev)}
                  aria-expanded={subtasksOpen}
                  aria-label={`展开或收起「${task.title}」的小步骤`}
                  className="inline-flex items-center gap-0.5 font-medium text-[#4B7C69] dark:text-[#8AC4AD] hover:underline tabular-nums"
                >
                  {subtasksOpen ? (
                    <ChevronDown className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>
                    步骤 {subProgress.done}/{subProgress.total}
                  </span>
                </button>
              </>
            )}
            {task.note && (
              <>
                <span aria-hidden="true" className="text-[#CBD2DC] dark:text-[#3A455C]">
                  ·
                </span>
                <span className="truncate max-w-[240px] sm:max-w-[360px]" title={task.note}>
                  {task.note}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Quiet row actions */}
        <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => setSubtasksOpen((prev) => !prev)}
            aria-expanded={subtasksOpen}
            aria-label={`拆解「${task.title}」的小步骤`}
            title="拆解小步骤"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99] ${
              subtasksOpen
                ? 'bg-[#EEF3F8] text-[#5B7C99] dark:bg-[#233246] dark:text-[#7BA0C0]'
                : 'text-[#6B768A] dark:text-[#8E9BB0] hover:bg-[#ECEFF4] dark:hover:bg-[#293246] hover:text-[#1C2331] dark:hover:text-[#E6EAF2]'
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          {!task.completed && !isCurrentFocus && (
            <button
              type="button"
              onClick={() => onPinFocus(task.id)}
              aria-label={`将「${task.title}」设为当下焦点`}
              title="设为当下焦点"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6B768A] dark:text-[#8E9BB0] hover:bg-[#ECEFF4] dark:hover:bg-[#293246] hover:text-[#5B7C99] dark:hover:text-[#7BA0C0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99]"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={startEdit}
            aria-label={`编辑「${task.title}」`}
            title="行内编辑"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6B768A] dark:text-[#8E9BB0] hover:bg-[#ECEFF4] dark:hover:bg-[#293246] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99]"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteTask(task.id)}
            aria-label={`删除「${task.title}」`}
            title="删除任务"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6B768A] dark:text-[#8E9BB0] hover:bg-[#C9685D]/12 hover:text-[#C9685D] dark:hover:text-[#DF8075] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9685D]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Expandable inline sub-task checklist */}
      {subtasksOpen && (
        <div className="pl-8">
          <SubtaskChecklist
            taskId={task.id}
            subtasks={task.subtasks}
            compact
            onToggleSubtask={onToggleSubtask}
            onAddSubtask={onAddSubtask}
            onDeleteSubtask={onDeleteSubtask}
          />
        </div>
      )}
    </div>
  );
};
