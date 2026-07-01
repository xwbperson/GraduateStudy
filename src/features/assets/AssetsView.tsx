import { useState } from 'react';
import { AlertTriangle, Archive, Trash2, Upload } from 'lucide-react';
import { PageShell, useSurfaceStyle } from '@/components/ui/PageLayout';
import { useTheme } from '@/hooks/useTheme';
import { useFileStore } from '@/stores/fileStore';
import { useToastStore } from '@/stores/toastStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { formatFileSize } from '@/lib/fileUtils';

const archiveCategories = [
  { value: 'literature', label: '文献资料' },
  { value: 'research', label: '科研项目' },
  { value: 'course', label: '课程学习' },
  { value: 'career', label: '成果求职' },
  { value: 'certificate', label: '证书材料' },
  { value: 'dataset', label: '数据集' },
  { value: 'code', label: '代码工程' },
  { value: 'other', label: '其他' },
];

type ConfirmRequest = {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
};

export function AssetsView() {
  const { theme } = useTheme();
  const { inboxFiles, files, addFile, updateFile, removeFile } = useFileStore();
  const { showToast } = useToastStore();
  const { rootPath } = useWorkspaceStore();
  const [dragActive, setDragActive] = useState(false);
  const [archiveCategoryById, setArchiveCategoryById] = useState<Record<string, string>>({});
  const [working, setWorking] = useState(false);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const indexedFiles = files.filter((file) => file.status !== 'inbox');

  const cardStyle = useSurfaceStyle();

  const ensureDesktopRuntime = () => {
    if (typeof window !== 'undefined' && window.electronAPI) return true;
    showToast('文件操作需要在 Graduate OS 桌面应用中使用。', 'warning');
    return false;
  };

  const addImportedFiles = async (importedFiles: WorkspaceFilePayload[]) => {
    for (const file of importedFiles) {
      await addFile(file);
    }
  };

  const handleImportFiles = async () => {
    if (!ensureDesktopRuntime()) return;
    setWorking(true);
    try {
      const importedFiles = await window.electronAPI.files.importAssetFiles();
      await addImportedFiles(importedFiles);
    } finally {
      setWorking(false);
    }
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    if (!ensureDesktopRuntime()) return;

    const droppedPaths = Array.from(event.dataTransfer.files)
      .map((file) => (file as File & { path?: string }).path || '')
      .filter(Boolean);

    if (droppedPaths.length === 0) return;

    setWorking(true);
    try {
      const importedFiles = await window.electronAPI.files.copyDroppedAssetFiles(droppedPaths);
      await addImportedFiles(importedFiles);
    } finally {
      setWorking(false);
    }
  };

  const handleArchiveFile = async (fileId: string, relativePath: string) => {
    if (!ensureDesktopRuntime()) return;
    const category = archiveCategoryById[fileId] || 'other';

    setWorking(true);
    try {
      const archived = await window.electronAPI.files.archiveAssetFile(relativePath, category);
      if (!archived) return;

      await updateFile(fileId, {
        name: archived.name,
        extension: archived.extension,
        category: archived.category,
        size: archived.size,
        hash: archived.hash,
        relativePath: archived.relativePath,
        status: 'archived',
        tags: archived.tags,
      });
    } finally {
      setWorking(false);
    }
  };

  const handleDeleteInboxFile = (fileId: string, fileName: string) => {
    setConfirmRequest({
      title: '删除待归档文件',
      description: `确定从未分类资产箱删除「${fileName || '未命名文件'}」吗？这会移除文件索引，工作区里的源文件不会被物理删除。`,
      confirmLabel: '删除',
      onConfirm: async () => {
        setWorking(true);
        try {
          await removeFile(fileId);
        } finally {
          setWorking(false);
        }
      },
    });
  };

  const handleConfirm = async () => {
    const action = confirmRequest?.onConfirm;
    setConfirmRequest(null);
    await action?.();
  };

  return (
    <PageShell>
      {/* 工作区信息 */}
      <div
        className="theme-surface rounded-lg overflow-hidden transition-all duration-200"
        style={cardStyle}
      >
        <div
          className="px-6 py-4"
          style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
        >
          <h3
            className="text-lg font-semibold"
            style={{ color: theme.colors.foreground.primary }}
          >
            Workspace Root
          </h3>
        </div>
        <div className="px-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div
                className="text-sm mb-1"
                style={{ color: theme.colors.foreground.tertiary }}
              >
                Windows Root
              </div>
              <div
                className="px-3 py-2 rounded-lg text-sm"
                style={{
                  background: theme.colors.background.tertiary,
                  color: rootPath ? theme.colors.foreground.primary : theme.colors.foreground.tertiary,
                }}
              >
                {rootPath || '未设置'}
              </div>
            </div>
            <div>
              <div
                className="text-sm mb-1"
                style={{ color: theme.colors.foreground.tertiary }}
              >
                路径策略
              </div>
              <div
                className="px-3 py-2 rounded-lg text-sm"
                style={{
                  background: theme.colors.background.tertiary,
                  color: theme.colors.foreground.primary,
                }}
              >
                数据库保存相对路径
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 未分类资产箱 */}
      <div
        className="theme-surface rounded-lg overflow-hidden transition-all duration-200"
        style={cardStyle}
      >
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
        >
          <div>
            <h3
              className="text-lg font-semibold"
              style={{ color: theme.colors.foreground.primary }}
            >
              未分类资产箱
            </h3>
            <p
              className="text-sm mt-1"
              style={{ color: theme.colors.foreground.tertiary }}
            >
              承接 Windows 拖拽、下载目录扫描和后续 Android 上传素材
            </p>
          </div>
          <span
            className="px-3 py-1 rounded-full text-sm font-medium"
            style={{
              background: theme.badge.warning.background,
              color: theme.badge.warning.text,
            }}
          >
            {inboxFiles.length} 个待处理
          </span>
        </div>
        <div className="p-6">
          <div
            onDragEnter={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragActive(false);
            }}
            onDrop={handleDrop}
            className="mb-5 rounded-lg border border-dashed px-5 py-6 flex items-center justify-between gap-4"
            style={{
              background: dragActive ? 'rgba(59, 130, 246, 0.08)' : theme.colors.background.tertiary,
              borderColor: dragActive ? theme.colors.primary[500] : theme.colors.border.default,
            }}
          >
            <div className="min-w-0">
              <div className="text-sm font-semibold" style={{ color: theme.colors.foreground.primary }}>
                拖拽文件到这里，或点击导入放入未分类资产箱
              </div>
              <div className="text-xs mt-1" style={{ color: theme.colors.foreground.tertiary }}>
                文件会复制到工作区的 files/inbox，确认用途后再归档到 archive 分类目录。
              </div>
            </div>
            <button
              type="button"
              onClick={handleImportFiles}
              disabled={working}
              className="h-10 px-4 rounded-lg text-sm font-medium inline-flex items-center gap-2 flex-shrink-0 disabled:opacity-60"
              style={{ background: theme.colors.primary[500], color: '#fff' }}
            >
              <Upload size={16} />
              导入文件
            </button>
          </div>

          {inboxFiles.length === 0 ? (
            <div
              className="text-center py-12"
              style={{ color: theme.colors.foreground.tertiary }}
            >
              <p>未分类资产箱为空</p>
              <p className="text-sm mt-1">导入或拖拽文件后，会先出现在这里等待归档。</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}>
                    <th
                      className="text-left py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      文件名
                    </th>
                    <th
                      className="text-left py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      来源
                    </th>
                    <th
                      className="text-left py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      大小
                    </th>
                    <th
                      className="text-left py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      状态
                    </th>
                    <th
                      className="text-left py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      归档分类
                    </th>
                    <th
                      className="text-right py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {inboxFiles.map((file) => (
                    <tr
                      key={file.id}
                      className="hover:opacity-80 cursor-pointer"
                      style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
                    >
                      <td className="py-3 px-4">
                        <div
                          className="font-medium"
                          style={{ color: theme.colors.foreground.primary }}
                        >
                          {file.name}
                        </div>
                        <div
                          className="text-xs mt-1"
                          style={{ color: theme.colors.foreground.tertiary }}
                        >
                          {file.extension.toUpperCase()}
                        </div>
                      </td>
                      <td
                        className="py-3 px-4 text-sm"
                        style={{ color: theme.colors.foreground.secondary }}
                      >
                        {file.source === 'manual' ? '手动导入' : 
                         file.source === 'drag_drop' ? '拖拽导入' : 
                         file.source === 'scan' ? '扫描' : 'Android'}
                      </td>
                      <td
                        className="py-3 px-4 text-sm"
                        style={{ color: theme.colors.foreground.secondary }}
                      >
                        {formatFileSize(file.size)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className="px-2 py-1 rounded text-xs"
                          style={{
                            background: theme.badge.warning.background,
                            color: theme.badge.warning.text,
                          }}
                        >
                          待归档
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={archiveCategoryById[file.id] || 'other'}
                          onChange={(event) => setArchiveCategoryById((current) => ({ ...current, [file.id]: event.target.value }))}
                          className="px-3 py-2 rounded-lg text-sm"
                          style={{
                            background: theme.colors.background.tertiary,
                            border: `1px solid ${theme.colors.border.default}`,
                            color: theme.colors.foreground.primary,
                          }}
                        >
                          {archiveCategories.map((category) => (
                            <option key={category.value} value={category.value}>
                              {category.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleArchiveFile(file.id, file.relativePath)}
                            disabled={working}
                            className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
                            style={{ background: theme.button.secondary.background, color: theme.button.secondary.text, border: `1px solid ${theme.button.secondary.border}` }}
                          >
                            <Archive size={15} />
                            归档
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteInboxFile(file.id, file.name)}
                            disabled={working}
                            className="px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
                            style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626', border: '1px solid rgba(220, 38, 38, 0.18)' }}
                          >
                            <Trash2 size={15} />
                            删除
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 文件索引 */}
      <div
        className="theme-surface rounded-lg overflow-hidden transition-all duration-200"
        style={cardStyle}
      >
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
        >
          <div>
            <h3
              className="text-lg font-semibold"
              style={{ color: theme.colors.foreground.primary }}
            >
              文件索引
            </h3>
            <p
              className="text-sm mt-1"
              style={{ color: theme.colors.foreground.tertiary }}
            >
              文件记录 hash、相对路径、关联对象和缺失状态
            </p>
          </div>
          <span
            className="px-3 py-1 rounded-full text-sm font-medium"
            style={{
              background: theme.badge.info.background,
              color: theme.badge.info.text,
            }}
          >
            {indexedFiles.length} 个文件
          </span>
        </div>
        <div className="p-6">
          {indexedFiles.length === 0 ? (
            <div
              className="text-center py-12"
              style={{ color: theme.colors.foreground.tertiary }}
            >
              <p>暂无已索引文件</p>
              <p className="text-sm mt-1">从资产箱归档文件后将显示在此处</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}>
                    <th
                      className="text-left py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      文件名
                    </th>
                    <th
                      className="text-left py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      相对路径
                    </th>
                    <th
                      className="text-left py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      大小
                    </th>
                    <th
                      className="text-left py-3 px-4 text-sm font-medium"
                      style={{ color: theme.colors.foreground.tertiary }}
                    >
                      状态
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {indexedFiles.map((file) => (
                    <tr
                      key={file.id}
                      className="hover:opacity-80 cursor-pointer"
                      style={{ borderBottom: `1px solid ${theme.colors.border.default}` }}
                    >
                      <td className="py-3 px-4">
                        <div
                          className="font-medium"
                          style={{ color: theme.colors.foreground.primary }}
                        >
                          {file.name}
                        </div>
                      </td>
                      <td
                        className="py-3 px-4 text-sm"
                        style={{ color: theme.colors.foreground.secondary }}
                      >
                        {file.relativePath}
                      </td>
                      <td
                        className="py-3 px-4 text-sm"
                        style={{ color: theme.colors.foreground.secondary }}
                      >
                        {formatFileSize(file.size)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className="px-2 py-1 rounded text-xs"
                          style={{
                            background: file.status === 'indexed' || file.status === 'archived'
                              ? theme.badge.success.background 
                              : file.status === 'missing'
                              ? theme.badge.error.background
                              : theme.badge.gray.background,
                            color: file.status === 'indexed' || file.status === 'archived'
                              ? theme.badge.success.text 
                              : file.status === 'missing'
                              ? theme.badge.error.text
                              : theme.badge.gray.text,
                          }}
                        >
                          {file.status === 'indexed' ? '已索引' : 
                           file.status === 'linked' ? '已关联' : 
                           file.status === 'archived' ? '已归档' :
                           file.status === 'missing' ? '缺失' : file.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {confirmRequest && (
        <ConfirmDialog
          request={confirmRequest}
          onCancel={() => setConfirmRequest(null)}
          onConfirm={handleConfirm}
        />
      )}
    </PageShell>
  );
}

function ConfirmDialog({ request, onCancel, onConfirm }: { request: ConfirmRequest; onCancel: () => void; onConfirm: () => void | Promise<void> }) {
  const { theme } = useTheme();

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center px-4">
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
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg p-2" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626' }}>
            <AlertTriangle size={18} />
          </div>
          <div>
            <h3 className="text-base font-semibold">{request.title}</h3>
            <p className="mt-2 text-sm leading-6" style={{ color: theme.colors.foreground.secondary }}>
              {request.description}
            </p>
          </div>
        </div>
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
