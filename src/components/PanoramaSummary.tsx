import React from 'react';
import { Search, X } from 'lucide-react';
import { GroupMode, MilestoneCountdown, Priority, TaskStats } from '../types/task';
import { MilestoneCapsule } from './MilestoneCapsule';

interface PanoramaSummaryProps {
  stats: TaskStats;
  milestone: MilestoneCountdown;
  todayStr: string;
  groupMode: GroupMode;
  searchQuery: string;
  priorityFilter: Priority | 'ALL';
  onSaveMilestone: (next: MilestoneCountdown) => void;
  onChangeGroupMode: (mode: GroupMode) => void;
  onChangeSearch: (value: string) => void;
  onChangePriorityFilter: (value: Priority | 'ALL') => void;
}

const PRIORITY_FILTER_OPTIONS: Array<{ value: Priority | 'ALL'; label: string }> = [
  { value: 'ALL', label: '全部' },
  { value: 'P0', label: 'P0 紧急' },
  { value: 'P1', label: 'P1 重要' },
  { value: 'P2', label: 'P2 常规' },
];

export const PanoramaSummary: React.FC<PanoramaSummaryProps> = ({
  stats,
  milestone,
  todayStr,
  groupMode,
  searchQuery,
  priorityFilter,
  onSaveMilestone,
  onChangeGroupMode,
  onChangeSearch,
  onChangePriorityFilter,
}) => {
  return (
    <div className="space-y-5">
      {/* Section Header + Editable Milestone Capsule + Numeric Capsules + Gentle Progress Bar */}
      <div className="rounded-2xl border border-[#E6EAF0] dark:border-[#242D3F] bg-white dark:bg-[#191F2C] p-5 sm:p-6 card-surface">
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#1C2331] dark:text-[#E6EAF2]">
              剩余任务全景
            </h2>
            <p className="mt-0.5 text-xs text-[#6B768A] dark:text-[#8E9BB0]">
              一眼看清所有 DDL 与备赛进度，做完的会自动收到底部
            </p>
          </div>

          <MilestoneCapsule
            milestone={milestone}
            todayStr={todayStr}
            onSaveMilestone={onSaveMilestone}
          />
        </div>

        {/* Stat Capsules + Soft Horizontal Progress Bar */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            data-testid="stats-capsules"
            className="flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F4F8] dark:bg-[#222A3B] px-3 py-1.5 text-[#3B4659] dark:text-[#C5CFDF]">
              <span className="text-[#6B768A] dark:text-[#8E9BB0]">总剩余</span>
              <strong data-testid="stat-remaining" className="font-semibold text-[#1C2331] dark:text-[#E6EAF2]">
                {stats.remaining}
              </strong>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
                stats.urgentOrToday > 0
                  ? 'bg-[#C9685D]/10 text-[#B45348] dark:bg-[#DF8075]/14 dark:text-[#E8968C]'
                  : 'bg-[#F1F4F8] dark:bg-[#222A3B] text-[#5C6678] dark:text-[#9BA6B8]'
              }`}
            >
              <span>今晚 / 紧急</span>
              <strong data-testid="stat-urgent" className="font-semibold">
                {stats.urgentOrToday}
              </strong>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5A8F7B]/10 dark:bg-[#6FA992]/14 px-3 py-1.5 text-[#3F7360] dark:text-[#8AC4AD]">
              <span>已搞定</span>
              <strong data-testid="stat-completed" className="font-semibold">
                {stats.completed}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3 sm:w-56 lg:w-64 shrink-0">
            <div
              role="progressbar"
              aria-label="任务总体完成进度"
              aria-valuenow={stats.completionPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 flex-1 overflow-hidden rounded-full bg-[#EEF1F5] dark:bg-[#242C3D]"
            >
              <div
                className="h-full w-full origin-left rounded-full bg-[#5A8F7B] dark:bg-[#6FA992] transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${stats.completionPercent / 100})` }}
              />
            </div>
            <span className="font-mono-nums text-xs font-medium text-[#5C6678] dark:text-[#9BA6B8] shrink-0">
              {stats.completionPercent}%
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Grouping Controls Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B95A6]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="搜课程、竞赛、硬件模块、步骤或备注..."
            aria-label="关键词搜索任务"
            className="h-10 w-full rounded-xl border border-[#E4E8EF] dark:border-[#262F42] bg-white dark:bg-[#191F2C] pl-10 pr-9 text-sm text-[#1C2331] dark:text-[#E6EAF2] placeholder:text-[#8B95A6] dark:placeholder:text-[#667389] focus:border-[#5B7C99] dark:focus:border-[#7BA0C0] focus:outline-none focus:ring-2 focus:ring-[#5B7C99]/18 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label="清空搜索关键词"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-md text-[#8B95A6] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Priority Filter + Grouping Mode Segmented Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="按优先级筛选"
            className="inline-flex items-center rounded-xl bg-[#ECEFF4] dark:bg-[#1E2535] p-1"
          >
            {PRIORITY_FILTER_OPTIONS.map((opt) => {
              const active = priorityFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangePriorityFilter(opt.value)}
                  aria-pressed={active}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-[#2B3448] text-[#1C2331] dark:text-[#E6EAF2] shadow-xs'
                      : 'text-[#5C6678] dark:text-[#9BA6B8] hover:text-[#1C2331] dark:hover:text-[#E6EAF2]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="任务分组方式"
            className="inline-flex items-center rounded-xl bg-[#ECEFF4] dark:bg-[#1E2535] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeGroupMode('horizon')}
              aria-pressed={groupMode === 'horizon'}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                groupMode === 'horizon'
                  ? 'bg-white dark:bg-[#2B3448] text-[#1C2331] dark:text-[#E6EAF2] shadow-xs'
                  : 'text-[#5C6678] dark:text-[#9BA6B8] hover:text-[#1C2331] dark:hover:text-[#E6EAF2]'
              }`}
            >
              按紧迫度分组
            </button>
            <button
              type="button"
              onClick={() => onChangeGroupMode('category')}
              aria-pressed={groupMode === 'category'}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                groupMode === 'category'
                  ? 'bg-white dark:bg-[#2B3448] text-[#1C2331] dark:text-[#E6EAF2] shadow-xs'
                  : 'text-[#5C6678] dark:text-[#9BA6B8] hover:text-[#1C2331] dark:hover:text-[#E6EAF2]'
              }`}
            >
              按分类分组
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
