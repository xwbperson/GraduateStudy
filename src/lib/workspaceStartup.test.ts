import { describe, expect, it } from 'vitest';
import { resolveWorkspaceStartup } from './workspaceStartup';

describe('resolveWorkspaceStartup', () => {
  it('keeps the main-process workspace root authoritative over stale persisted frontend state', () => {
    expect(resolveWorkspaceStartup('D:\\GraduateOS-data', 'D:\\GraduateOS-data\\test')).toEqual({
      rootPath: 'D:\\GraduateOS-data',
      shouldWriteRootPathToMain: false,
    });
  });

  it('uses persisted frontend state only when the main process has no configured root', () => {
    expect(resolveWorkspaceStartup('', 'D:\\GraduateOS-data')).toEqual({
      rootPath: 'D:\\GraduateOS-data',
      shouldWriteRootPathToMain: true,
    });
  });
});
