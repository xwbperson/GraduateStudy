import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { useNoteStore, NoteStatus, statusConfig, parseTags, tagsToString } from '@/stores/noteStore';

export function NoteEditor() {
  const { theme } = useTheme();
  const { currentNote, currentContent, saveNoteContent, updateNote, setCurrentNote } = useNoteStore();
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editStatus, setEditStatus] = useState<NoteStatus>('not_started');
  const [editProgress, setEditProgress] = useState(0);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const metadataTimerRef = useRef<NodeJS.Timeout | null>(null);
  const metadataAutoSaveIdRef = useRef<string | null>(null);
  const metadataSavedSignatureRef = useRef('');

  useEffect(() => {
    setContent(currentContent);
  }, [currentContent]);

  useEffect(() => {
    if (currentNote) {
      setEditTitle(currentNote.title);
      setEditTags(tagsToString(currentNote.tags));
      setEditStatus(currentNote.status);
      setEditProgress(currentNote.progress);
      metadataAutoSaveIdRef.current = currentNote.id;
      metadataSavedSignatureRef.current = JSON.stringify({
        title: currentNote.title,
        tags: currentNote.tags,
        status: currentNote.status,
        progress: currentNote.progress,
      });
    }
  }, [currentNote]);

  useEffect(() => {
    if (!showEditDialog || !currentNote) return;
    const payload = {
      title: editTitle,
      tags: parseTags(editTags),
      status: editStatus,
      progress: editProgress,
    };
    const signature = JSON.stringify(payload);

    if (metadataAutoSaveIdRef.current !== currentNote.id) {
      metadataAutoSaveIdRef.current = currentNote.id;
      metadataSavedSignatureRef.current = signature;
      return;
    }
    if (signature === metadataSavedSignatureRef.current) return;

    if (metadataTimerRef.current) {
      clearTimeout(metadataTimerRef.current);
    }

    metadataTimerRef.current = setTimeout(async () => {
      await updateNote(currentNote.id, payload);
      metadataSavedSignatureRef.current = signature;
    }, 800);

    return () => {
      if (metadataTimerRef.current) {
        clearTimeout(metadataTimerRef.current);
      }
    };
  }, [currentNote, editProgress, editStatus, editTags, editTitle, showEditDialog, updateNote]);

  // 自动保存（延迟 1 秒）
  const handleContentChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);
    
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    
    saveTimerRef.current = setTimeout(async () => {
      setIsSaving(true);
      await saveNoteContent(newContent);
      setIsSaving(false);
    }, 1000);
  }, [saveNoteContent]);

  // 手动保存
  const handleSave = async () => {
    setIsSaving(true);
    await saveNoteContent(content);
    setIsSaving(false);
  };

  // 关闭编辑器
  const handleClose = () => {
    setCurrentNote(null);
  };

  // 保存笔记信息编辑
  const handleSaveEdit = async () => {
    if (!currentNote) return;
    
    const tags = parseTags(editTags);
    await updateNote(currentNote.id, {
      title: editTitle,
      tags,
      status: editStatus,
      progress: editProgress,
    });
    metadataSavedSignatureRef.current = JSON.stringify({
      title: editTitle,
      tags,
      status: editStatus,
      progress: editProgress,
    });
    setShowEditDialog(false);
  };

  if (!currentNote) {
    return (
      <div
        className="flex items-center justify-center h-full rounded-xl"
        style={{
          background: theme.colors.background.tertiary,
          border: `1px solid ${theme.colors.border.default}`,
        }}
      >
        <div className="text-center" style={{ color: theme.colors.foreground.tertiary }}>
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ margin: '0 auto 16px' }}
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          <p className="text-sm">选择或创建一个笔记开始编辑</p>
        </div>
      </div>
    );
  }

  const status = statusConfig[currentNote.status];

  return (
    <div
      className="flex flex-col h-full rounded-xl overflow-hidden"
      style={{
        background: theme.card.background,
        border: `1px solid ${theme.card.border}`,
        boxShadow: theme.card.shadow,
      }}
    >
      {/* 编辑信息对话框 */}
      {showEditDialog && (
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

      {/* 编辑器头部 */}
      <div
        className="px-4 py-3 flex items-center justify-between border-b"
        style={{ borderColor: theme.colors.border.default }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:opacity-80 transition-opacity"
            style={{ color: theme.colors.foreground.secondary }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
          <div>
            <h3 className="font-semibold text-sm" style={{ color: theme.colors.foreground.primary }}>
              {currentNote.title}
            </h3>
            {currentNote.tags.length > 0 && (
              <div className="flex gap-1 mt-1">
                {currentNote.tags.map((tag, index) => (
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
              </div>
            )}
          </div>
          {isSaving && (
            <span className="text-xs" style={{ color: theme.colors.foreground.tertiary }}>
              保存中...
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span
            className="px-2 py-1 rounded text-xs font-medium"
            style={{ background: status.bg, color: status.color }}
          >
            {status.label}
          </span>
          <span
            className="px-2 py-1 rounded text-xs"
            style={{
              background: theme.colors.background.tertiary,
              color: theme.colors.foreground.secondary,
            }}
          >
            {currentNote.progress}%
          </span>
          <button
            onClick={() => setShowEditDialog(true)}
            className="p-1.5 rounded-lg hover:opacity-80 transition-opacity"
            style={{ color: theme.colors.foreground.secondary }}
            title="编辑笔记信息"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
          <button
            onClick={handleSave}
            className="px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{
              background: theme.colors.primary[500],
              color: '#fff',
            }}
          >
            保存
          </button>
        </div>
      </div>

      {/* 编辑区 */}
      <div className="flex-1 overflow-hidden">
        <textarea
          value={content}
          onChange={handleContentChange}
          className="w-full h-full p-4 resize-none outline-none font-mono text-sm"
          style={{
            background: theme.colors.background.primary,
            color: theme.colors.foreground.primary,
          }}
          placeholder="输入 Markdown 内容..."
        />
      </div>
    </div>
  );
}
