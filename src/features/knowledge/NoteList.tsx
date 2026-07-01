import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { useNoteStore, Note, NoteStatus, statusConfig, parseTags, tagsToString } from '@/stores/noteStore';

export function NoteList() {
  const { theme } = useTheme();
  const { notes, loadNoteContent, deleteNote, createNote, updateNote, currentNote } = useNoteStore();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newTags, setNewTags] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editStatus, setEditStatus] = useState<NoteStatus>('not_started');
  const [editProgress, setEditProgress] = useState(0);
  const editAutoSaveIdRef = useRef<string | null>(null);
  const editSavedSignatureRef = useRef('');

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    const tags = parseTags(newTags);
    await createNote(newTitle, tags);
    setNewTitle('');
    setNewTags('');
    setShowCreateDialog(false);
  };

  const handleDeleteClick = (e: React.MouseEvent, note: Note) => {
    e.stopPropagation();
    setDeletingNote(note);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingNote) return;
    await deleteNote(deletingNote.id);
    setShowDeleteDialog(false);
    setDeletingNote(null);
  };

  const handleCancelDelete = () => {
    setShowDeleteDialog(false);
    setDeletingNote(null);
  };

  const handleEdit = (e: React.MouseEvent, note: Note) => {
    e.stopPropagation();
    setEditingNote(note);
    setEditTitle(note.title);
    setEditTags(tagsToString(note.tags));
    setEditStatus(note.status);
    setEditProgress(note.progress);
    editAutoSaveIdRef.current = note.id;
    editSavedSignatureRef.current = JSON.stringify({
      title: note.title,
      tags: note.tags,
      status: note.status,
      progress: note.progress,
    });
    setShowEditDialog(true);
  };

  const handleSaveEdit = async () => {
    if (!editingNote) return;
    const tags = parseTags(editTags);
    const payload = {
      title: editTitle,
      tags,
      status: editStatus,
      progress: editProgress,
    };
    await updateNote(editingNote.id, payload);
    editSavedSignatureRef.current = JSON.stringify(payload);
    setShowEditDialog(false);
    setEditingNote(null);
  };

  useEffect(() => {
    if (!showEditDialog || !editingNote) return;
    const payload = {
      title: editTitle,
      tags: parseTags(editTags),
      status: editStatus,
      progress: editProgress,
    };
    const signature = JSON.stringify(payload);

    if (editAutoSaveIdRef.current !== editingNote.id) {
      editAutoSaveIdRef.current = editingNote.id;
      editSavedSignatureRef.current = signature;
      return;
    }
    if (signature === editSavedSignatureRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      await updateNote(editingNote.id, payload);
      editSavedSignatureRef.current = signature;
    }, 800);
    return () => window.clearTimeout(timeoutId);
  }, [editProgress, editStatus, editTags, editTitle, editingNote, showEditDialog, updateNote]);

  const getProgressColor = (progress: number) => {
    if (progress >= 100) return '#16a34a';
    if (progress >= 50) return '#2563eb';
    if (progress > 0) return '#f59e0b';
    return '#9ca3af';
  };

  return (
    <div
      className="flex flex-col h-full rounded-xl overflow-hidden"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
        boxShadow: theme.card.shadow,
      }}
    >
      {/* 头部 */}
      <div
        className="px-4 py-3 flex items-center justify-between border-b"
        style={{ borderColor: theme.colors.border.default }}
      >
        <h3 className="font-semibold text-sm" style={{ color: theme.colors.foreground.primary }}>
          笔记列表
        </h3>
        <button
          onClick={() => setShowCreateDialog(true)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium"
          style={{
            background: theme.colors.primary[500],
            color: '#fff',
          }}
        >
          新建笔记
        </button>
      </div>

      {/* 创建对话框 */}
      {showCreateDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
          onClick={() => setShowCreateDialog(false)}
        >
          <div
            className="w-[400px] rounded-2xl overflow-hidden shadow-xl"
            style={{ background: theme.card.background }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b" style={{ borderColor: theme.colors.border.default }}>
              <h3 className="text-base font-semibold" style={{ color: theme.colors.foreground.primary }}>
                新建笔记
              </h3>
            </div>
            <div className="px-5 py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>
                  标题
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="输入笔记标题"
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: theme.colors.background.tertiary,
                    border: `1px solid ${theme.colors.border.default}`,
                    color: theme.colors.foreground.primary,
                  }}
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>
                  标签（用逗号分隔）
                </label>
                <input
                  type="text"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder="标签1, 标签2, 标签3"
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: theme.colors.background.tertiary,
                    border: `1px solid ${theme.colors.border.default}`,
                    color: theme.colors.foreground.primary,
                  }}
                />
              </div>
            </div>
            <div className="px-5 py-4 border-t flex justify-end gap-3" style={{ borderColor: theme.colors.border.default }}>
              <button
                onClick={() => setShowCreateDialog(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{
                  background: theme.colors.background.tertiary,
                  color: theme.colors.foreground.secondary,
                }}
              >
                取消
              </button>
              <button
                onClick={handleCreate}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{
                  background: theme.colors.primary[500],
                  color: '#fff',
                }}
              >
                创建
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 删除确认对话框 */}
      {showDeleteDialog && deletingNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
          onClick={handleCancelDelete}
        >
          <div
            className="w-[360px] rounded-2xl overflow-hidden shadow-xl"
            style={{ background: theme.card.background }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b" style={{ borderColor: theme.colors.border.default }}>
              <h3 className="text-base font-semibold" style={{ color: theme.colors.foreground.primary }}>
                确认删除
              </h3>
            </div>
            <div className="px-5 py-4">
              <p className="text-sm" style={{ color: theme.colors.foreground.secondary }}>
                确定删除笔记 <strong>"{deletingNote.title}"</strong> 吗？此操作不可撤销。
              </p>
            </div>
            <div className="px-5 py-4 border-t flex justify-end gap-3" style={{ borderColor: theme.colors.border.default }}>
              <button
                onClick={handleCancelDelete}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{
                  background: theme.colors.background.tertiary,
                  color: theme.colors.foreground.secondary,
                }}
              >
                取消
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{
                  background: theme.colors.semantic.error,
                  color: '#fff',
                }}
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 编辑笔记信息对话框 */}
      {showEditDialog && editingNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
          onClick={() => setShowEditDialog(false)}
        >
          <div
            className="w-[400px] rounded-2xl overflow-hidden shadow-xl"
            style={{ background: theme.card.background }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b" style={{ borderColor: theme.colors.border.default }}>
              <h3 className="text-base font-semibold" style={{ color: theme.colors.foreground.primary }}>
                编辑笔记信息
              </h3>
            </div>
            <div className="px-5 py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>
                  标题
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: theme.colors.background.tertiary,
                    border: `1px solid ${theme.colors.border.default}`,
                    color: theme.colors.foreground.primary,
                  }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>
                  标签（用逗号分隔）
                </label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="标签1, 标签2, 标签3"
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: theme.colors.background.tertiary,
                    border: `1px solid ${theme.colors.border.default}`,
                    color: theme.colors.foreground.primary,
                  }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>
                  状态
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => {
                    const newStatus = e.target.value as NoteStatus;
                    setEditStatus(newStatus);
                    // 根据状态自动设置进度
                    if (newStatus === 'not_started') setEditProgress(0);
                    else if (newStatus === 'completed') setEditProgress(100);
                    else if (newStatus === 'discarded') setEditProgress(0);
                  }}
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{
                    background: theme.colors.background.tertiary,
                    border: `1px solid ${theme.colors.border.default}`,
                    color: theme.colors.foreground.primary,
                  }}
                >
                  {Object.entries(statusConfig).map(([value, config]) => (
                    <option key={value} value={value}>{config.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: theme.colors.foreground.secondary }}>
                  进度：{editProgress}%
                </label>
                <input
                  type="range"
                  min="1"
                  max="100"
                  step="1"
                  value={editProgress}
                  onChange={(e) => setEditProgress(Number(e.target.value))}
                  className="w-full"
                  disabled={editStatus !== 'writing'}
                  style={{ opacity: editStatus !== 'writing' ? 0.5 : 1 }}
                />
                <p className="text-xs mt-1" style={{ color: theme.colors.foreground.tertiary }}>
                  {editStatus === 'not_started' && '待开始状态进度为 0'}
                  {editStatus === 'writing' && '拖动滑块调整进度'}
                  {editStatus === 'completed' && '已完成状态进度为 100'}
                  {editStatus === 'discarded' && '废弃状态进度为 0'}
                </p>
              </div>
            </div>
            <div className="px-5 py-4 border-t flex justify-end gap-3" style={{ borderColor: theme.colors.border.default }}>
              <button
                onClick={() => setShowEditDialog(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{
                  background: theme.colors.background.tertiary,
                  color: theme.colors.foreground.secondary,
                }}
              >
                取消
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{
                  background: theme.colors.primary[500],
                  color: '#fff',
                }}
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 笔记列表 */}
      <div className="flex-1 overflow-y-auto p-3">
        {notes.length === 0 ? (
          <div className="p-4 text-center" style={{ color: theme.colors.foreground.tertiary }}>
            <p className="text-sm">暂无笔记</p>
            <p className="text-xs mt-1">点击"新建笔记"创建</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notes.map((note) => {
              const status = statusConfig[note.status];
              const isActive = currentNote?.id === note.id;
              
              return (
                <div
                  key={note.id}
                  className="p-3 rounded-lg cursor-pointer transition-all hover:shadow-sm"
                  style={{
                    background: isActive ? theme.colors.primary[50] : theme.colors.background.tertiary,
                    border: `1px solid ${isActive ? theme.colors.primary[200] : theme.colors.border.default}`,
                  }}
                  onClick={() => loadNoteContent(note)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4
                      className="text-sm font-medium truncate flex-1"
                      style={{ color: theme.colors.foreground.primary }}
                    >
                      {note.title}
                    </h4>
                    <div className="flex items-center gap-1 ml-2">
                      <button
                        onClick={(e) => handleEdit(e, note)}
                        className="p-1 rounded hover:opacity-80"
                        style={{ color: theme.colors.primary[500] }}
                        title="编辑笔记信息"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => handleDeleteClick(e, note)}
                        className="p-1 rounded hover:opacity-80"
                        style={{ color: theme.colors.semantic.error }}
                        title="删除笔记"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className="px-1.5 py-0.5 rounded text-xs"
                      style={{ background: status.bg, color: status.color }}
                    >
                      {status.label}
                    </span>
                    <span
                      className="text-xs"
                      style={{ color: getProgressColor(note.progress) }}
                    >
                      {note.progress}%
                    </span>
                  </div>

                  {/* 进度条 */}
                  <div
                    className="h-1.5 rounded-full overflow-hidden mb-2"
                    style={{ background: theme.colors.border.default }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${note.progress}%`,
                        background: getProgressColor(note.progress),
                      }}
                    />
                  </div>

                  {/* 标签 */}
                  {note.tags.length > 0 && (
                    <div className="flex gap-1 flex-wrap">
                      {note.tags.slice(0, 3).map((tag, index) => (
                        <span
                          key={index}
                          className="px-1.5 py-0.5 rounded text-xs"
                          style={{
                            background: theme.colors.primary[50],
                            color: theme.colors.primary[600],
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                      {note.tags.length > 3 && (
                        <span className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>
                          +{note.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="text-xs mt-2" style={{ color: theme.colors.foreground.tertiary }}>
                    {new Date(note.updatedAt).toLocaleDateString('zh-CN')}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
