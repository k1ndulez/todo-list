import React, { useEffect, useRef, useState } from 'react';
import { CalendarClock, Check, Pencil, X } from 'lucide-react';
import { MILESTONE_PRESETS, MilestoneCountdown } from '../types/task';
import { formatMilestoneCountdown } from '../utils/taskLogic';

interface MilestoneCapsuleProps {
  milestone: MilestoneCountdown;
  todayStr: string;
  onSaveMilestone: (next: MilestoneCountdown) => void;
}

export const MilestoneCapsule: React.FC<MilestoneCapsuleProps> = ({
  milestone,
  todayStr,
  onSaveMilestone,
}) => {
  const [open, setOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState(milestone.title);
  const [draftDate, setDraftDate] = useState(milestone.targetDate);
  const [error, setError] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleOpen = () => {
    setDraftTitle(milestone.title);
    setDraftDate(milestone.targetDate);
    setError('');
    setOpen((prev) => !prev);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setError('请输入节点名称，例如：期末周');
      return;
    }
    if (!draftDate) {
      setError('请选择目标日期');
      return;
    }
    onSaveMilestone({ title: trimmed, targetDate: draftDate });
    setOpen(false);
  };

  const display = formatMilestoneCountdown(milestone, todayStr);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleOpen}
        aria-expanded={open}
        aria-haspopup="dialog"
        data-testid="milestone-capsule"
        title="点击修改重要节点名称和日期"
        className={`group inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors tabular-nums whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99] ${
          display.isUrgent
            ? 'bg-[#C9685D]/10 text-[#B45348] hover:bg-[#C9685D]/16 dark:bg-[#DF8075]/14 dark:text-[#E8968C] dark:hover:bg-[#DF8075]/20'
            : 'bg-[#EEF3F8] text-[#3B5770] hover:bg-[#E2ECF5] dark:bg-[#202B3D] dark:text-[#A4C1DA] dark:hover:bg-[#27344A]'
        }`}
      >
        <CalendarClock className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
        <span>
          {display.prefix}{' '}
          <strong className="font-semibold">{display.highlight}</strong>
        </span>
        <Pencil
          className="h-3 w-3 shrink-0 opacity-50 group-hover:opacity-100 transition-opacity"
          aria-hidden="true"
        />
      </button>

      {open && (
        <form
          onSubmit={handleSubmit}
          role="dialog"
          aria-label="编辑重要节点倒计时"
          noValidate
          className="absolute left-0 sm:left-auto sm:right-0 z-30 mt-2 w-72 sm:w-80 rounded-2xl border border-[#E6EAF0] dark:border-[#283144] bg-white dark:bg-[#191F2C] p-4 card-surface space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#1C2331] dark:text-[#E6EAF2]">
              编辑重要节点
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="关闭节点编辑"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#8B95A6] hover:bg-[#F1F4F8] dark:hover:bg-[#252E42] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MILESTONE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setDraftTitle(preset);
                  if (error) setError('');
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  draftTitle === preset
                    ? 'bg-[#5B7C99] text-white'
                    : 'bg-[#F1F4F8] dark:bg-[#232B3D] text-[#5C6678] dark:text-[#9BA6B8] hover:text-[#1C2331] dark:hover:text-[#E6EAF2]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            <div>
              <label
                htmlFor="milestone-title-input"
                className="block text-xs font-medium text-[#5C6678] dark:text-[#9BA6B8] mb-1"
              >
                节点名称
              </label>
              <input
                id="milestone-title-input"
                type="text"
                value={draftTitle}
                onChange={(e) => {
                  setDraftTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="例如：工创赛校赛、期末周"
                className="h-9 w-full rounded-xl border border-[#DCE2EB] dark:border-[#303B52] bg-[#F9FAFC] dark:bg-[#141A26] px-3 text-sm text-[#1C2331] dark:text-[#E6EAF2] focus:border-[#5B7C99] focus:outline-none focus:ring-2 focus:ring-[#5B7C99]/18"
              />
            </div>

            <div>
              <label
                htmlFor="milestone-date-input"
                className="block text-xs font-medium text-[#5C6678] dark:text-[#9BA6B8] mb-1"
              >
                目标日期
              </label>
              <input
                id="milestone-date-input"
                type="date"
                value={draftDate}
                onChange={(e) => {
                  setDraftDate(e.target.value);
                  if (error) setError('');
                }}
                className="h-9 w-full rounded-xl border border-[#DCE2EB] dark:border-[#303B52] bg-[#F9FAFC] dark:bg-[#141A26] px-3 text-sm text-[#1C2331] dark:text-[#E6EAF2] tabular-nums focus:border-[#5B7C99] focus:outline-none focus:ring-2 focus:ring-[#5B7C99]/18"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#C9685D] dark:text-[#DF8075]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-8 rounded-lg px-3 text-xs font-medium text-[#5C6678] dark:text-[#9BA6B8] hover:bg-[#F1F4F8] dark:hover:bg-[#252E42] transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#5A8F7B] hover:bg-[#4B7C69] px-3.5 text-xs font-medium text-white transition-colors"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>保存节点</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
