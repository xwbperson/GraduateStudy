import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { usePlanStore, PlanType, Plan, Task, TaskPriority, TaskStatus, Countdown, CountdownStatus } from '@/stores/planStore';
import { useNavigationStore } from '@/stores/navigationStore';

type ConfirmRequest = {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
};

const planTypeLabels: Record<PlanType, string> = {
  three_year: '三年规划',
  year: '年度计划',
  semester: '学期计划',
  month: '月计划',
  week: '周计划',
};

const priorityConfig: Record<TaskPriority, { label: string; bg: string; text: string }> = {
  urgent: { label: '紧急', bg: 'rgba(239, 68, 68, 0.1)', text: '#dc2626' },
  high: { label: '高', bg: 'rgba(245, 158, 11, 0.1)', text: '#d97706' },
  medium: { label: '中', bg: 'rgba(59, 130, 246, 0.1)', text: '#2563eb' },
  low: { label: '低', bg: 'rgba(107, 114, 128, 0.1)', text: '#4b5563' },
};

const statusConfig: Record<string, { label: string; bg: string; text: string }> = {
  planned: { label: '计划中', bg: 'rgba(107, 114, 128, 0.1)', text: '#4b5563' },
  active: { label: '进行中', bg: 'rgba(59, 130, 246, 0.1)', text: '#2563eb' },
  completed: { label: '已完成', bg: 'rgba(34, 197, 94, 0.1)', text: '#16a34a' },
  paused: { label: '已暂停', bg: 'rgba(245, 158, 11, 0.1)', text: '#d97706' },
  archived: { label: '已归档', bg: 'rgba(107, 114, 128, 0.1)', text: '#6b7280' },
};

const countdownStatusConfig: Record<CountdownStatus, { label: string; bg: string; text: string }> = {
  active: { label: '进行中', bg: 'rgba(59, 130, 246, 0.1)', text: '#2563eb' },
  paused: { label: '已暂停', bg: 'rgba(245, 158, 11, 0.1)', text: '#d97706' },
  done: { label: '已结束', bg: 'rgba(34, 197, 94, 0.1)', text: '#16a34a' },
  archived: { label: '已归档', bg: 'rgba(107, 114, 128, 0.1)', text: '#6b7280' },
};

function draftSignature(value: unknown): string {
  return JSON.stringify(value);
}

function toDateTimeInputValue(value: string | null | undefined): string {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T23:59`;
  return value.slice(0, 16);
}

function formatDateTimeLabel(value: string): string {
  if (!value) return '';
  return value.replace('T', ' ').slice(0, 16);
}

function addCalendarUnit(date: Date, unit: 'FullYear' | 'Month' | 'Date', amount: number): Date {
  const next = new Date(date);
  if (unit === 'FullYear') next.setFullYear(next.getFullYear() + amount);
  if (unit === 'Month') next.setMonth(next.getMonth() + amount);
  if (unit === 'Date') next.setDate(next.getDate() + amount);
  return next;
}

function calculateCountdownParts(targetAt: string, now: Date) {
  const target = new Date(targetAt);
  if (Number.isNaN(target.getTime())) {
    return { expired: false, parts: [{ value: 0, label: '分' }] };
  }

  const expired = target.getTime() < now.getTime();
  const start = new Date(expired ? target : now);
  const end = new Date(expired ? now : target);
  const units: Array<{ key: 'years' | 'months' | 'days'; unit: 'FullYear' | 'Month' | 'Date'; label: string }> = [
    { key: 'years', unit: 'FullYear', label: '年' },
    { key: 'months', unit: 'Month', label: '月' },
    { key: 'days', unit: 'Date', label: '天' },
  ];
  const values = { years: 0, months: 0, days: 0 };
  let cursor = start;

  for (const { key, unit } of units) {
    while (addCalendarUnit(cursor, unit, 1).getTime() <= end.getTime()) {
      cursor = addCalendarUnit(cursor, unit, 1);
      values[key] += 1;
    }
  }

  const remainingMs = Math.max(0, end.getTime() - cursor.getTime());
  const hours = Math.floor(remainingMs / 3600000);
  const minutes = Math.floor((remainingMs % 3600000) / 60000);
  const parts = [
    { value: values.years, label: '年' },
    { value: values.months, label: '月' },
    { value: values.days, label: '天' },
    { value: hours, label: '时' },
    { value: minutes, label: '分' },
  ];
  const firstMeaningfulIndex = parts.findIndex((part) => part.value > 0);

  return {
    expired,
    parts: firstMeaningfulIndex === -1 ? parts.slice(-1) : parts.slice(firstMeaningfulIndex),
  };
}

export function PlanView() {
  const { theme } = useTheme();
  const { target: navigationTarget, clearNavigationTarget } = useNavigationStore();
  const {
    plans,
    tasks,
    countdowns,
    addPlan,
    updatePlan,
    addTask,
    updateTask,
    toggleTaskStatus,
    deleteTask,
    deletePlan,
    addCountdown,
    updateCountdown,
    deleteCountdown,
  } = usePlanStore();
  const [activeTab, setActiveTab] = useState<'plans' | 'tasks' | 'countdowns'>('plans');
  const [selectedPlanType, setSelectedPlanType] = useState<PlanType | 'all'>('all');
  const [showAddPlan, setShowAddPlan] = useState(false);
  const [showEditPlan, setShowEditPlan] = useState<Plan | null>(null);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showEditTask, setShowEditTask] = useState<Task | null>(null);
  const [showAddCountdown, setShowAddCountdown] = useState(false);
  const [showEditCountdown, setShowEditCountdown] = useState<Countdown | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const [now, setNow] = useState(() => new Date());
  const editPlanAutoSaveIdRef = useRef<string | null>(null);
  const editPlanSavedSignatureRef = useRef('');
  const editTaskAutoSaveIdRef = useRef<string | null>(null);
  const editTaskSavedSignatureRef = useRef('');
  
  const [newPlan, setNewPlan] = useState({ title: '', description: '', startDate: '', endDate: '', type: 'semester' as PlanType });
  const [newTask, setNewTask] = useState<{
    title: string;
    description: string;
    priority: TaskPriority;
    deadline: string | null;
    planId: string | null;
  }>({ title: '', description: '', priority: 'medium', deadline: '', planId: null });
  const [newCountdown, setNewCountdown] = useState<{
    title: string;
    description: string;
    targetAt: string;
    status: CountdownStatus;
  }>({ title: '', description: '', targetAt: '', status: 'active' });

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!navigationTarget || navigationTarget.view !== 'plan') return;
    if (navigationTarget.section === 'plans' || navigationTarget.section === 'tasks' || navigationTarget.section === 'countdowns') {
      setActiveTab(navigationTarget.section);
    }
    if (navigationTarget.entityType === 'plan') {
      setSelectedPlanType('all');
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'plans') {
      setNewPlan({ title: '', description: '', startDate: '', endDate: '', type: 'semester' });
      setShowAddPlan(true);
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'tasks') {
      setNewTask({ title: '', description: '', priority: 'medium', deadline: '', planId: null });
      setShowAddTask(true);
    }
    if (navigationTarget.action === 'create' && navigationTarget.section === 'countdowns') {
      setNewCountdown({ title: '', description: '', targetAt: '', status: 'active' });
      setShowAddCountdown(true);
    }
    clearNavigationTarget(navigationTarget.requestId);
  }, [clearNavigationTarget, navigationTarget]);

  const handleAddPlan = () => {
    if (!newPlan.title.trim()) return;
    addPlan({ ...newPlan, status: 'planned', priority: 0, parentPlanId: null });
    setNewPlan({ title: '', description: '', startDate: '', endDate: '', type: 'semester' });
    setShowAddPlan(false);
  };

  const handleEditPlan = () => {
    if (!showEditPlan) return;
    const payload = { title: showEditPlan.title, description: showEditPlan.description, startDate: showEditPlan.startDate, endDate: showEditPlan.endDate, type: showEditPlan.type, status: showEditPlan.status };
    updatePlan(showEditPlan.id, payload);
    editPlanSavedSignatureRef.current = draftSignature(payload);
    setShowEditPlan(null);
  };

  const handleAddTask = () => {
    if (!newTask.title.trim()) return;
    addTask({ ...newTask, status: 'todo', estimateMinutes: null, completedAt: null });
    setNewTask({ title: '', description: '', priority: 'medium', deadline: '', planId: null });
    setShowAddTask(false);
  };

  const handleEditTask = () => {
    if (!showEditTask) return;
    const payload = { title: showEditTask.title, description: showEditTask.description, priority: showEditTask.priority, deadline: showEditTask.deadline, planId: showEditTask.planId, status: showEditTask.status };
    updateTask(showEditTask.id, payload);
    editTaskSavedSignatureRef.current = draftSignature(payload);
    setShowEditTask(null);
  };

  const handleAddCountdown = () => {
    if (!newCountdown.title.trim() || !newCountdown.targetAt) return;
    addCountdown(newCountdown);
    setNewCountdown({ title: '', description: '', targetAt: '', status: 'active' });
    setShowAddCountdown(false);
  };

  const handleEditCountdown = () => {
    if (!showEditCountdown) return;
    updateCountdown(showEditCountdown.id, {
      title: showEditCountdown.title,
      description: showEditCountdown.description,
      targetAt: showEditCountdown.targetAt,
      status: showEditCountdown.status,
    });
    setShowEditCountdown(null);
  };

  useEffect(() => {
    if (!showEditPlan) {
      editPlanAutoSaveIdRef.current = null;
      editPlanSavedSignatureRef.current = '';
      return;
    }

    const payload = { title: showEditPlan.title, description: showEditPlan.description, startDate: showEditPlan.startDate, endDate: showEditPlan.endDate, type: showEditPlan.type, status: showEditPlan.status };
    const signature = draftSignature(payload);
    if (editPlanAutoSaveIdRef.current !== showEditPlan.id) {
      editPlanAutoSaveIdRef.current = showEditPlan.id;
      editPlanSavedSignatureRef.current = signature;
      return;
    }
    if (signature === editPlanSavedSignatureRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      await updatePlan(showEditPlan.id, payload);
      editPlanSavedSignatureRef.current = signature;
    }, 700);
    return () => window.clearTimeout(timeoutId);
  }, [showEditPlan, updatePlan]);

  useEffect(() => {
    if (!showEditTask) {
      editTaskAutoSaveIdRef.current = null;
      editTaskSavedSignatureRef.current = '';
      return;
    }

    const payload = { title: showEditTask.title, description: showEditTask.description, priority: showEditTask.priority, deadline: showEditTask.deadline, planId: showEditTask.planId, status: showEditTask.status };
    const signature = draftSignature(payload);
    if (editTaskAutoSaveIdRef.current !== showEditTask.id) {
      editTaskAutoSaveIdRef.current = showEditTask.id;
      editTaskSavedSignatureRef.current = signature;
      return;
    }
    if (signature === editTaskSavedSignatureRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      await updateTask(showEditTask.id, payload);
      editTaskSavedSignatureRef.current = signature;
    }, 700);
    return () => window.clearTimeout(timeoutId);
  }, [showEditTask, updateTask]);

  const handleDeletePlan = (id: string) => {
    const plan = plans.find((item) => item.id === id);
    if (!plan) return;
    setConfirmRequest({
      title: '删除计划',
      description: `确定删除计划「${plan.title || '未命名计划'}」吗？`,
      confirmLabel: '删除计划',
      onConfirm: async () => {
        await deletePlan(id);
      },
    });
  };

  const handleDeleteTask = (id: string) => {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    setConfirmRequest({
      title: '删除待办',
      description: `确定删除待办「${task.title || '未命名待办'}」吗？`,
      confirmLabel: '删除待办',
      onConfirm: async () => {
        await deleteTask(id);
      },
    });
  };

  const handleDeleteCountdown = (id: string) => {
    const countdown = countdowns.find((item) => item.id === id);
    if (!countdown) return;
    setConfirmRequest({
      title: '删除倒计时',
      description: `确定删除倒计时「${countdown.title || '未命名倒计时'}」吗？`,
      confirmLabel: '删除倒计时',
      onConfirm: async () => {
        await deleteCountdown(id);
      },
    });
  };

  const handleConfirm = async () => {
    const action = confirmRequest?.onConfirm;
    setConfirmRequest(null);
    await action?.();
  };

  const filteredPlans = selectedPlanType === 'all' ? plans : plans.filter((p) => p.type === selectedPlanType);
  const pendingTasks = tasks.filter((t) => t.status !== 'done' && t.status !== 'cancelled');
  const completedTasks = tasks.filter((t) => t.status === 'done');
  const activeCountdowns = countdowns.filter((item) => item.status !== 'archived');
  const archivedCountdowns = countdowns.filter((item) => item.status === 'archived');
  const getPlanById = (id: string | null) => (id ? plans.find((p) => p.id === id) ?? null : null);

  const inputStyle = { background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}`, color: theme.colors.foreground.primary };

  return (
    <div className="space-y-6">
      {/* 标签页切换 */}
      <div className="flex gap-2 p-1 rounded-xl" style={{ background: theme.colors.background.tertiary, width: 'fit-content' }}>
        {[
          { id: 'plans' as const, label: '计划管理' },
          { id: 'tasks' as const, label: '待办任务' },
          { id: 'countdowns' as const, label: '倒计时' },
        ].map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className="px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200"
            style={{ background: activeTab === tab.id ? theme.card.background : 'transparent', color: activeTab === tab.id ? theme.colors.foreground.primary : theme.colors.foreground.tertiary, boxShadow: activeTab === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* 计划管理 */}
      {activeTab === 'plans' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {[{ value: 'all' as const, label: '全部' }, ...Object.entries(planTypeLabels).map(([v, l]) => ({ value: v as PlanType, label: l }))].map((item) => (
                <button key={item.value} onClick={() => setSelectedPlanType(item.value)}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
                  style={{ background: selectedPlanType === item.value ? theme.colors.primary[500] : theme.card.background, color: selectedPlanType === item.value ? '#fff' : theme.colors.foreground.secondary, border: `1px solid ${selectedPlanType === item.value ? theme.colors.primary[500] : theme.colors.border.default}` }}>
                  {item.label}
                </button>
              ))}
            </div>
            <button onClick={() => setShowAddPlan(true)} className="px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2"
              style={{ background: theme.colors.primary[500], color: '#fff', boxShadow: '0 2px 4px rgba(59,130,246,0.3)' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
              新建计划
            </button>
          </div>

          {filteredPlans.length === 0 ? (
            <EmptyState icon="📋" title="暂无计划" description="点击上方按钮创建您的第一个计划" />
          ) : (
            <div className="grid gap-4">{filteredPlans.map((plan) => <PlanCard key={plan.id} plan={plan} onEdit={setShowEditPlan} onDelete={handleDeletePlan} />)}</div>
          )}
        </div>
      )}

      {/* 待办任务 */}
      {activeTab === 'tasks' && (
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-semibold" style={{ color: theme.colors.foreground.primary }}>进行中</h3>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: theme.colors.primary[100], color: theme.colors.primary[700] }}>{pendingTasks.length}</span>
              </div>
              <button onClick={() => setShowAddTask(true)} className="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
                style={{ background: theme.colors.primary[500], color: '#fff' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                新建任务
              </button>
            </div>
            {pendingTasks.length === 0 ? (
              <EmptyState icon="✨" title="暂无待办" description="所有任务都已完成！" />
            ) : (
              <div className="grid gap-3">{pendingTasks.map((task) => <TaskCard key={task.id} task={task} plan={getPlanById(task.planId)} onToggle={toggleTaskStatus} onEdit={setShowEditTask} onDelete={handleDeleteTask} />)}</div>
            )}
          </div>

          {completedTasks.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <h3 className="text-base font-semibold" style={{ color: theme.colors.foreground.secondary }}>已完成</h3>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: 'rgba(34,197,94,0.1)', color: '#16a34a' }}>{completedTasks.length}</span>
              </div>
              <div className="grid gap-3">{completedTasks.map((task) => <TaskCard key={task.id} task={task} plan={getPlanById(task.planId)} onToggle={toggleTaskStatus} onEdit={setShowEditTask} onDelete={handleDeleteTask} />)}</div>
            </div>
          )}
        </div>
      )}

      {/* 倒计时 */}
      {activeTab === 'countdowns' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold" style={{ color: theme.colors.foreground.primary }}>关键节点倒计时</h3>
              <p className="text-sm mt-1" style={{ color: theme.colors.foreground.tertiary }}>用于毕业、学期、考试、项目交付等长期节点</p>
            </div>
            <button
              onClick={() => setShowAddCountdown(true)}
              className="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
              style={{ background: theme.colors.primary[500], color: '#fff' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
              新建倒计时
            </button>
          </div>

          {activeCountdowns.length === 0 ? (
            <EmptyState icon="⏳" title="暂无倒计时" description="添加毕业、学期或重要节点倒计时" />
          ) : (
            <div className="grid gap-4">
              {activeCountdowns.map((countdown) => (
                <CountdownCard
                  key={countdown.id}
                  countdown={countdown}
                  now={now}
                  onEdit={setShowEditCountdown}
                  onDelete={handleDeleteCountdown}
                />
              ))}
            </div>
          )}

          {archivedCountdowns.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <h3 className="text-base font-semibold" style={{ color: theme.colors.foreground.secondary }}>已归档</h3>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: theme.badge.gray.background, color: theme.badge.gray.text }}>{archivedCountdowns.length}</span>
              </div>
              <div className="grid gap-4">
                {archivedCountdowns.map((countdown) => (
                  <CountdownCard
                    key={countdown.id}
                    countdown={countdown}
                    now={now}
                    onEdit={setShowEditCountdown}
                    onDelete={handleDeleteCountdown}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 添加计划对话框 */}
      {showAddPlan && (
        <Dialog title="新建计划" onClose={() => setShowAddPlan(false)} onSave={handleAddPlan}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>计划类型</label>
          <select value={newPlan.type} onChange={(e) => setNewPlan({ ...newPlan, type: e.target.value as PlanType })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            {Object.entries(planTypeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>标题</label>
          <input type="text" value={newPlan.title} onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })} placeholder="输入计划标题" className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>描述</label>
          <textarea value={newPlan.description} onChange={(e) => setNewPlan({ ...newPlan, description: e.target.value })} placeholder="输入计划描述" rows={3} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>开始日期</label><input type="date" value={newPlan.startDate} onChange={(e) => setNewPlan({ ...newPlan, startDate: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} /></div>
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>结束日期</label><input type="date" value={newPlan.endDate} onChange={(e) => setNewPlan({ ...newPlan, endDate: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} /></div>
          </div>
        </Dialog>
      )}

      {/* 编辑计划对话框 */}
      {showEditPlan && (
        <Dialog title="编辑计划" onClose={() => setShowEditPlan(null)} onSave={handleEditPlan}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>计划类型</label>
          <select value={showEditPlan.type} onChange={(e) => setShowEditPlan({ ...showEditPlan, type: e.target.value as PlanType })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            {Object.entries(planTypeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>标题</label>
          <input type="text" value={showEditPlan.title} onChange={(e) => setShowEditPlan({ ...showEditPlan, title: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>描述</label>
          <textarea value={showEditPlan.description} onChange={(e) => setShowEditPlan({ ...showEditPlan, description: e.target.value })} rows={3} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>开始日期</label><input type="date" value={showEditPlan.startDate} onChange={(e) => setShowEditPlan({ ...showEditPlan, startDate: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} /></div>
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>结束日期</label><input type="date" value={showEditPlan.endDate} onChange={(e) => setShowEditPlan({ ...showEditPlan, endDate: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} /></div>
          </div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>状态</label>
          <select value={showEditPlan.status} onChange={(e) => setShowEditPlan({ ...showEditPlan, status: e.target.value as Plan['status'] })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            <option value="planned">计划中</option><option value="active">进行中</option><option value="completed">已完成</option><option value="paused">已暂停</option><option value="archived">已归档</option>
          </select>
        </Dialog>
      )}

      {/* 添加任务对话框 */}
      {showAddTask && (
        <Dialog title="新建任务" onClose={() => setShowAddTask(false)} onSave={handleAddTask}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>标题</label>
          <input type="text" value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} placeholder="输入任务标题" className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>描述</label>
          <textarea value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} placeholder="输入任务描述" rows={3} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>优先级</label>
              <select value={newTask.priority} onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as TaskPriority })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
                {Object.entries(priorityConfig).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
              </select></div>
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>截止日期</label>
              <input type="datetime-local" value={toDateTimeInputValue(newTask.deadline)} onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value || null })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} /></div>
          </div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>关联计划</label>
          <select value={newTask.planId || ''} onChange={(e) => setNewTask({ ...newTask, planId: e.target.value || null })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            <option value="">不关联计划</option>{plans.map((p) => <option key={p.id} value={p.id}>[{planTypeLabels[p.type]}] {p.title}</option>)}
          </select>
        </Dialog>
      )}

      {/* 编辑任务对话框 */}
      {showEditTask && (
        <Dialog title="编辑任务" onClose={() => setShowEditTask(null)} onSave={handleEditTask}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>标题</label>
          <input type="text" value={showEditTask.title} onChange={(e) => setShowEditTask({ ...showEditTask, title: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>描述</label>
          <textarea value={showEditTask.description} onChange={(e) => setShowEditTask({ ...showEditTask, description: e.target.value })} rows={3} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>优先级</label>
              <select value={showEditTask.priority} onChange={(e) => setShowEditTask({ ...showEditTask, priority: e.target.value as TaskPriority })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
                {Object.entries(priorityConfig).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
              </select></div>
            <div><label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>截止日期</label>
              <input type="datetime-local" value={toDateTimeInputValue(showEditTask.deadline)} onChange={(e) => setShowEditTask({ ...showEditTask, deadline: e.target.value || null })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} /></div>
          </div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>状态</label>
          <select value={showEditTask.status} onChange={(e) => setShowEditTask({ ...showEditTask, status: e.target.value as TaskStatus })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            <option value="todo">待办</option><option value="doing">进行中</option><option value="done">已完成</option><option value="blocked">阻塞</option><option value="cancelled">已取消</option>
          </select>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>关联计划</label>
          <select value={showEditTask.planId || ''} onChange={(e) => setShowEditTask({ ...showEditTask, planId: e.target.value || null })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
            <option value="">不关联计划</option>{plans.map((p) => <option key={p.id} value={p.id}>[{planTypeLabels[p.type]}] {p.title}</option>)}
          </select>
        </Dialog>
      )}

      {/* 添加倒计时对话框 */}
      {showAddCountdown && (
        <Dialog title="新建倒计时" onClose={() => setShowAddCountdown(false)} onSave={handleAddCountdown}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>名称</label>
          <input type="text" value={newCountdown.title} onChange={(e) => setNewCountdown({ ...newCountdown, title: e.target.value })} placeholder="例如：毕业倒计时、学期结束、论文送审" className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>详情</label>
          <textarea value={newCountdown.description} onChange={(e) => setNewCountdown({ ...newCountdown, description: e.target.value })} placeholder="记录这个节点的说明、目标或提醒" rows={3} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>截止时间</label>
              <input type="datetime-local" value={newCountdown.targetAt} onChange={(e) => setNewCountdown({ ...newCountdown, targetAt: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>状态</label>
              <select value={newCountdown.status} onChange={(e) => setNewCountdown({ ...newCountdown, status: e.target.value as CountdownStatus })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
                {Object.entries(countdownStatusConfig).map(([value, config]) => <option key={value} value={value}>{config.label}</option>)}
              </select>
            </div>
          </div>
        </Dialog>
      )}

      {/* 编辑倒计时对话框 */}
      {showEditCountdown && (
        <Dialog title="编辑倒计时" onClose={() => setShowEditCountdown(null)} onSave={handleEditCountdown}>
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>名称</label>
          <input type="text" value={showEditCountdown.title} onChange={(e) => setShowEditCountdown({ ...showEditCountdown, title: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>详情</label>
          <textarea value={showEditCountdown.description} onChange={(e) => setShowEditCountdown({ ...showEditCountdown, description: e.target.value })} rows={3} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>截止时间</label>
              <input type="datetime-local" value={toDateTimeInputValue(showEditCountdown.targetAt)} onChange={(e) => setShowEditCountdown({ ...showEditCountdown, targetAt: e.target.value })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>状态</label>
              <select value={showEditCountdown.status} onChange={(e) => setShowEditCountdown({ ...showEditCountdown, status: e.target.value as CountdownStatus })} className="w-full px-3 py-2.5 rounded-lg text-sm" style={inputStyle}>
                {Object.entries(countdownStatusConfig).map(([value, config]) => <option key={value} value={value}>{config.label}</option>)}
              </select>
            </div>
          </div>
        </Dialog>
      )}
      {confirmRequest && (
        <ConfirmDialog
          request={confirmRequest}
          onCancel={() => setConfirmRequest(null)}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
}

function EmptyState({ icon, title, description }: { icon: string; title: string; description: string }) {
  const { theme } = useTheme();
  return (
    <div className="text-center py-16 rounded-2xl" style={{ background: theme.card.background, border: `1px dashed ${theme.colors.border.default}` }}>
      <div className="text-4xl mb-4">{icon}</div>
      <p className="font-medium mb-1" style={{ color: theme.colors.foreground.primary }}>{title}</p>
      <p className="text-sm" style={{ color: theme.colors.foreground.tertiary }}>{description}</p>
    </div>
  );
}

function PlanCard({ plan, onEdit, onDelete }: { plan: Plan; onEdit: (plan: Plan) => void; onDelete: (id: string) => void }) {
  const { theme } = useTheme();
  const status = statusConfig[plan.status] || statusConfig.planned;

  return (
    <div className="group p-5 rounded-xl transition-all duration-200 hover:shadow-md cursor-pointer"
      style={{ background: theme.card.background, border: `1px solid ${theme.colors.border.default}` }}>
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <h4 className="text-base font-semibold mb-1 truncate" style={{ color: theme.colors.foreground.primary }}>{plan.title}</h4>
          {plan.description && <p className="text-sm line-clamp-2 mb-3" style={{ color: theme.colors.foreground.tertiary }}>{plan.description}</p>}
          <div className="flex items-center gap-4 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
            {plan.startDate && <span className="flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
              {plan.startDate}</span>}
            {plan.endDate && <span className="flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
              {plan.endDate}</span>}
          </div>
          {plan.progress > 0 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span style={{ color: theme.colors.foreground.tertiary }}>进度</span>
                <span style={{ color: theme.colors.primary[600] }}>{plan.progress}%</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: theme.colors.border.default }}>
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${plan.progress}%`, background: `linear-gradient(90deg, ${theme.colors.primary[400]}, ${theme.colors.primary[600]})` }} />
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <span className="px-2.5 py-0.5 rounded-md text-xs font-medium" style={{ background: theme.colors.primary[50], color: theme.colors.primary[700] }}>{planTypeLabels[plan.type]}</span>
          <span className="px-2.5 py-0.5 rounded-md text-xs font-medium" style={{ background: status.bg, color: status.text }}>{status.label}</span>
          <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button onClick={(e) => { e.stopPropagation(); onEdit(plan); }} className="p-2 rounded-lg hover:bg-gray-100 transition-colors" title="编辑">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
            </button>
            <button onClick={(e) => { e.stopPropagation(); onDelete(plan.id); }} className="p-2 rounded-lg hover:bg-red-50 transition-colors" style={{ color: '#ef4444' }} title="删除">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TaskCard({ task, plan, onToggle, onEdit, onDelete }: { task: Task; plan: Plan | null; onToggle: (id: string) => void; onEdit: (task: Task) => void; onDelete: (id: string) => void }) {
  const { theme } = useTheme();
  const priority = priorityConfig[task.priority];
  const isDone = task.status === 'done';

  return (
    <div className="group flex items-start gap-4 p-4 rounded-xl transition-all duration-200 hover:shadow-md"
      style={{ background: theme.card.background, border: `1px solid ${theme.colors.border.default}`, opacity: isDone ? 0.7 : 1 }}>
      <button onClick={() => onToggle(task.id)}
        className="flex-shrink-0 w-5 h-5 mt-0.5 rounded-md border-2 transition-all duration-200 flex items-center justify-center"
        style={{ borderColor: isDone ? '#22c55e' : theme.colors.border.strong, background: isDone ? '#22c55e' : 'transparent' }}>
        {isDone && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>}
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h4 className="text-sm font-medium" style={{ color: theme.colors.foreground.primary, textDecoration: isDone ? 'line-through' : 'none' }}>{task.title}</h4>
          <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: priority.bg, color: priority.text }}>{priority.label}</span>
        </div>
        {task.description && <p className="text-xs mb-2 line-clamp-1" style={{ color: theme.colors.foreground.tertiary }}>{task.description}</p>}
        <div className="flex items-center gap-3">
          {plan && <span className="px-2 py-0.5 rounded text-xs" style={{ background: theme.colors.primary[50], color: theme.colors.primary[600] }}>[{planTypeLabels[plan.type]}] {plan.title}</span>}
          {task.deadline && <span className="flex items-center gap-1 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
            {formatDateTimeLabel(task.deadline)}</span>}
        </div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button onClick={() => onEdit(task)} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
        </button>
        <button onClick={() => onDelete(task.id)} className="p-1.5 rounded-lg hover:bg-red-50 transition-colors" style={{ color: '#ef4444' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
        </button>
      </div>
    </div>
  );
}

function CountdownCard({
  countdown,
  now,
  onEdit,
  onDelete,
}: {
  countdown: Countdown;
  now: Date;
  onEdit: (countdown: Countdown) => void;
  onDelete: (id: string) => void;
}) {
  const { theme } = useTheme();
  const status = countdownStatusConfig[countdown.status] || countdownStatusConfig.active;
  const countdownParts = calculateCountdownParts(countdown.targetAt, now);
  const isMuted = countdown.status === 'archived' || countdown.status === 'done';

  return (
    <div
      className="group rounded-xl p-5 transition-all duration-200 hover:shadow-md"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.colors.border.default}`,
        opacity: isMuted ? 0.72 : 1,
      }}
    >
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h4 className="truncate text-base font-semibold" style={{ color: theme.colors.foreground.primary }}>
              {countdown.title}
            </h4>
            <span className="rounded-md px-2.5 py-0.5 text-xs font-medium" style={{ background: status.bg, color: status.text }}>
              {status.label}
            </span>
            {countdownParts.expired && (
              <span className="rounded-md px-2.5 py-0.5 text-xs font-medium" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626' }}>
                已超时
              </span>
            )}
          </div>
          {countdown.description && (
            <p className="mb-3 line-clamp-2 text-sm" style={{ color: theme.colors.foreground.tertiary }}>
              {countdown.description}
            </p>
          )}
          <div className="flex items-center gap-2 text-xs" style={{ color: theme.colors.foreground.tertiary }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            目标时间：{formatDateTimeLabel(countdown.targetAt)}
          </div>
        </div>

        <div className="flex flex-shrink-0 items-start justify-between gap-3 xl:justify-end">
          <div className="flex min-w-0 flex-wrap justify-start gap-2 xl:min-w-[280px] xl:justify-end">
            {countdownParts.parts.map((part) => (
              <div
                key={part.label}
                className="h-[64px] min-w-[48px] rounded-lg px-2 py-2 text-center"
                style={{ background: theme.colors.background.tertiary, border: `1px solid ${theme.colors.border.default}` }}
              >
                <div className="text-xl font-semibold leading-7 tabular-nums" style={{ color: countdownParts.expired ? '#dc2626' : theme.colors.foreground.primary }}>
                  {part.value}
                </div>
                <div className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>
                  {part.label}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <button onClick={() => onEdit(countdown)} className="rounded-lg p-1.5 transition-colors hover:bg-gray-100" title="编辑倒计时">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
            </button>
            <button onClick={() => onDelete(countdown.id)} className="rounded-lg p-1.5 transition-colors hover:bg-red-50" style={{ color: '#ef4444' }} title="删除倒计时">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConfirmDialog({
  request,
  onCancel,
  onConfirm,
}: {
  request: ConfirmRequest;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}) {
  const { theme } = useTheme();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
    >
      <button
        aria-label="关闭确认"
        className="absolute inset-0 cursor-default"
        style={{ background: 'rgba(15, 23, 42, 0.34)' }}
        onClick={onCancel}
      />
      <div
        className="relative w-full max-w-[420px] rounded-xl p-5 shadow-2xl"
        style={{
          background: theme.colors.background.secondary,
          border: `1px solid ${theme.colors.border.default}`,
          color: theme.colors.foreground.primary,
        }}
      >
        <h3 id="plan-confirm-title" className="text-base font-semibold">
          {request.title}
        </h3>
        <p className="mt-2 text-sm leading-6" style={{ color: theme.colors.foreground.secondary }}>
          {request.description}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 min-w-[88px] rounded-lg px-4 text-sm font-medium"
            style={{
              background: theme.colors.background.tertiary,
              color: theme.colors.foreground.secondary,
              border: `1px solid ${theme.colors.border.default}`,
            }}
          >
            取消
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-10 min-w-[96px] rounded-lg px-4 text-sm font-medium"
            style={{ background: '#dc2626', color: '#fff' }}
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function Dialog({ title, children, onClose, onSave }: { title: string; children: React.ReactNode; onClose: () => void; onSave: () => void }) {
  const { theme } = useTheme();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={onClose}>
      <div className="w-[480px] rounded-2xl overflow-hidden shadow-xl" style={{ background: theme.card.background }} onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b" style={{ borderColor: theme.colors.border.default }}>
          <h3 className="text-lg font-semibold" style={{ color: theme.colors.foreground.primary }}>{title}</h3>
        </div>
        <div className="px-6 py-5 space-y-4">{children}</div>
        <div className="px-6 py-4 border-t flex justify-end gap-3" style={{ borderColor: theme.colors.border.default }}>
          <button onClick={onClose} className="px-5 py-2.5 rounded-lg text-sm font-medium" style={{ background: theme.colors.background.tertiary, color: theme.colors.foreground.secondary }}>取消</button>
          <button onClick={onSave} className="px-5 py-2.5 rounded-lg text-sm font-medium" style={{ background: theme.colors.primary[500], color: '#fff' }}>保存</button>
        </div>
      </div>
    </div>
  );
}
