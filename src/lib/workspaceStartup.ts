export interface WorkspaceStartupResolution {
  rootPath: string;
  shouldWriteRootPathToMain: boolean;
}

function normalizeRootPath(path: string | null | undefined): string {
  return (path || '').trim();
}

export function resolveWorkspaceStartup(
  mainProcessRootPath: string | null | undefined,
  persistedFrontendRootPath: string | null | undefined
): WorkspaceStartupResolution {
  const mainRootPath = normalizeRootPath(mainProcessRootPath);
  if (mainRootPath) {
    return {
      rootPath: mainRootPath,
      shouldWriteRootPathToMain: false,
    };
  }

  const frontendRootPath = normalizeRootPath(persistedFrontendRootPath);
  return {
    rootPath: frontendRootPath,
    shouldWriteRootPathToMain: Boolean(frontendRootPath),
  };
}
