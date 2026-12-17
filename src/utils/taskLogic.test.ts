import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStats,
  classifyTaskHorizon,
  compareTasksByUrgency,
  computeNextDeferredIds,
  createDefaultMilestone,
  createSeedTasks,
  daysUntilDue,
  filterTasks,
  formatCountdown,
  formatDueDateLabel,
  formatMilestoneCountdown,
  getSubtaskProgress,
  groupActiveTasks,
  parseBackupJson,
  selectNowFocusTask,
  serializeBackup,
} from './taskLogic';
import { buildStandaloneHtml } from './standaloneExport';
import type { Task } from '../types/task';

function makeTask(overrides: Partial<Task> & { id: string; title: string }): Task {
  return {
    priority: 'P1',
    category: '竞赛备赛',
    dueDate: '',
    note: '',
    subtasks: [],
    completed: false,
    completedAt: null,
    createdAt: 1000,
    focusSessions: 0,
    ...overrides,
  };
}

test('compareTasksByUrgency prioritizes P0 > earliest dueDate > P1/P2', () => {
  const p0NoDate = makeTask({ id: '1', title: 'P0 无日期', priority: 'P0', dueDate: '' });
  const p1Today = makeTask({ id: '2', title: 'P1 今晚', priority: 'P1', dueDate: '2026-12-17' });
  const p2Tomorrow = makeTask({ id: '3', title: 'P2 明天', priority: 'P2', dueDate: '2026-12-18' });
  const p1NextWeek = makeTask({ id: '4', title: 'P1 下周', priority: 'P1', dueDate: '2026-12-25' });
  const p1SameDay = makeTask({ id: '5', title: 'P1 明天', priority: 'P1', dueDate: '2026-12-18' });

  const sorted = [p1NextWeek, p2Tomorrow, p1Today, p0NoDate, p1SameDay].sort(compareTasksByUrgency);
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['1', '2', '5', '3', '4'],
  );
});

test('selectNowFocusTask rotates smoothly through tasks when deferred and respects pinned task', () => {
  const tasks = [
    makeTask({ id: 'a', title: '三轴云台排查', priority: 'P0', dueDate: '2026-12-17' }),
    makeTask({ id: 'b', title: 'FPGA 烧录', priority: 'P1', dueDate: '2026-12-18' }),
    makeTask({ id: 'c', title: '嘉立创导入', priority: 'P2', dueDate: '2026-12-22' }),
  ];

  assert.equal(selectNowFocusTask(tasks, [], null)?.id, 'a');
  assert.equal(selectNowFocusTask(tasks, [], 'c')?.id, 'c');

  const def1 = computeNextDeferredIds(tasks, [], 'a');
  assert.equal(selectNowFocusTask(tasks, def1, null)?.id, 'b');

  const def2 = computeNextDeferredIds(tasks, def1, 'b');
  assert.equal(selectNowFocusTask(tasks, def2, null)?.id, 'c');

  const def3 = computeNextDeferredIds(tasks, def2, 'c');
  assert.equal(selectNowFocusTask(tasks, def3, null)?.id, 'a');
});

test('classifyTaskHorizon and groupActiveTasks bucket college tasks accurately', () => {
  const today = '2026-12-17';
  const tImmediate = makeTask({ id: '1', title: '云台短路', priority: 'P0', dueDate: '' });
  const tTomorrow = makeTask({ id: '2', title: '实验报告', priority: 'P2', dueDate: '2026-12-18' });
  const tUpcoming = makeTask({ id: '3', title: 'FPGA 联调', priority: 'P1', dueDate: '2026-12-20' });
  const tLater = makeTask({ id: '4', title: '嘉立创封装', priority: 'P2', dueDate: '2026-12-28' });

  assert.equal(classifyTaskHorizon(tImmediate, today), 'immediate');
  assert.equal(classifyTaskHorizon(tTomorrow, today), 'immediate');
  assert.equal(classifyTaskHorizon(tUpcoming, today), 'upcoming');
  assert.equal(classifyTaskHorizon(tLater, today), 'later');

  const horizonGroups = groupActiveTasks([tLater, tUpcoming, tImmediate, tTomorrow], 'horizon', today);
  assert.deepEqual(
    horizonGroups.map((g) => g.label),
    ['马上处理', '近期推进', '顺手收尾'],
  );

  const categoryGroups = groupActiveTasks(
    [
      makeTask({ id: 'x', title: 'X', category: '硬件调试', priority: 'P0' }),
      makeTask({ id: 'y', title: 'Y', category: '课程作业 / DDL', priority: 'P2' }),
    ],
    'category',
    today,
  );
  assert.deepEqual(
    categoryGroups.map((g) => g.label),
    ['硬件调试', '课程作业 / DDL'],
  );
});

test('calculateStats and subtask progress work on campus seed tasks', () => {
  const baseDate = new Date(2026, 11, 17);
  const seed = createSeedTasks(baseDate);
  const stats = calculateStats(seed, '2026-12-17');

  assert.equal(stats.total, 5);
  assert.equal(stats.remaining, 4);
  assert.equal(stats.urgentOrToday, 1);
  assert.equal(stats.completed, 1);
  assert.equal(stats.completionPercent, 20);

  const gimbalProgress = getSubtaskProgress(seed[0].subtasks);
  assert.equal(gimbalProgress.done, 1);
  assert.equal(gimbalProgress.total, 3);
  assert.equal(gimbalProgress.percent, 33);
});

test('filterTasks matches title, category, note, and subtask titles', () => {
  const tasks = createSeedTasks(new Date(2026, 11, 17));
  assert.equal(filterTasks(tasks, '万用表').length, 1);
  assert.equal(filterTasks(tasks, '竞赛备赛').length, 1);
  assert.equal(filterTasks(tasks, '', 'P0').length, 1);
  assert.equal(filterTasks(tasks, '不存在的词').length, 0);
});

test('humanized DDL countdowns and milestone countdown format cleanly', () => {
  assert.equal(formatCountdown(1500), '25:00');
  assert.equal(daysUntilDue('2026-12-15', '2026-12-17'), -2);

  assert.equal(formatDueDateLabel('2026-12-16', '2026-12-17')?.label, '已逾期 1 天');
  assert.equal(formatDueDateLabel('2026-12-17', '2026-12-17')?.label, '今晚截止');
  assert.equal(formatDueDateLabel('2026-12-18', '2026-12-17')?.label, '明天截止');
  assert.equal(formatDueDateLabel('2026-12-20', '2026-12-17')?.label, '还剩 3 天');

  const msFuture = formatMilestoneCountdown({ title: '工创赛校赛', targetDate: '2026-12-31' }, '2026-12-17');
  assert.equal(msFuture.prefix, '距离 工创赛校赛 还有');
  assert.equal(msFuture.highlight, '14 天');
  assert.equal(msFuture.isUrgent, false);

  const msToday = formatMilestoneCountdown({ title: '期末周', targetDate: '2026-12-17' }, '2026-12-17');
  assert.equal(msToday.highlight, '就在今天');
  assert.equal(msToday.isUrgent, true);

  const msPast = formatMilestoneCountdown({ title: '电赛校选', targetDate: '2026-12-15' }, '2026-12-17');
  assert.equal(msPast.highlight, '2 天');
});

test('serializeBackup and parseBackupJson round-trip subtasks + milestone and remain v1-compatible', () => {
  const baseDate = new Date(2026, 11, 17);
  const seed = createSeedTasks(baseDate);
  const milestone = createDefaultMilestone(baseDate);
  const json = serializeBackup(seed, milestone);
  const parsed = parseBackupJson(json);

  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.tasks.length, seed.length);
    assert.equal(parsed.tasks[0].subtasks.length, 3);
    assert.equal(parsed.milestone?.title, '工创赛校赛');
  }

  // Legacy backup without subtasks still parses cleanly
  const legacyParsed = parseBackupJson(
    JSON.stringify({ version: 1, tasks: [{ id: 'old-1', title: '旧版任务', priority: 'P1' }] }),
  );
  assert.equal(legacyParsed.ok, true);
  if (legacyParsed.ok) {
    assert.deepEqual(legacyParsed.tasks[0].subtasks, []);
  }
});

test('buildStandaloneHtml outputs valid self-contained HTML with escaped campus task payload', () => {
  const baseDate = new Date(2026, 11, 17);
  const seed = createSeedTasks(baseDate);
  seed[0].note = '</script><script>alert(1)</script>';
  const html = buildStandaloneHtml(seed, 'dark', createDefaultMilestone(baseDate));

  assert.equal(html.startsWith('<!doctype html>'), true);
  assert.equal(html.includes('class="dark"'), true);
  assert.equal(html.includes('</script><script>alert(1)</script>'), false);
  assert.equal(html.includes('三轴云台电源短路排查与上电联调'), true);
});
