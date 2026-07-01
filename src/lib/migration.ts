import { getAbsolutePath, normalizePath } from './fileUtils';

export interface MigrationResult {
  success: boolean;
  migratedCount: number;
  errors: string[];
}

/**
 * 迁移文件到新的根目录
 * 注意：此函数仅更新数据库中的相对路径，实际文件移动需要在主进程中完成
 */
export async function migrateFilesToNewRoot(
  files: Array<{ id: string; relativePath: string }>,
  _oldRootPath: string,
  _newRootPath: string,
  updateFile: (id: string, updates: { relativePath: string }) => void
): Promise<MigrationResult> {
  const errors: string[] = [];
  let migratedCount = 0;
  
  for (const file of files) {
    try {
      // 计算相对于旧根目录的路径
      const relativeToOld = normalizePath(file.relativePath);
      
      // 在新根目录下保持相同的相对路径
      // 因为相对路径是相对于根目录的，所以不需要改变
      // 只需要确保文件实际移动到了新位置
      
      // 更新文件记录（相对路径保持不变）
      updateFile(file.id, {
        relativePath: relativeToOld,
      });
      
      migratedCount++;
    } catch (error) {
      errors.push(`文件 ${file.id} 迁移失败: ${error}`);
    }
  }
  
  return {
    success: errors.length === 0,
    migratedCount,
    errors,
  };
}

/**
 * 生成文件迁移计划
 */
export function generateMigrationPlan(
  files: Array<{ id: string; name: string; relativePath: string }>,
  oldRootPath: string,
  newRootPath: string
): Array<{ id: string; name: string; from: string; to: string }> {
  return files.map((file) => ({
    id: file.id,
    name: file.name,
    from: getAbsolutePath(oldRootPath, file.relativePath),
    to: getAbsolutePath(newRootPath, file.relativePath),
  }));
}

/**
 * 验证迁移可行性
 */
export function validateMigration(
  files: Array<{ id: string; relativePath: string }>,
  newRootPath: string
): { valid: boolean; warnings: string[] } {
  const warnings: string[] = [];
  
  // 检查新根目录是否存在（需要在主进程中验证）
  if (!newRootPath || newRootPath.trim() === '') {
    return { valid: false, warnings: ['新根目录路径为空'] };
  }
  
  // 检查是否有重复路径
  const paths = files.map((f) => f.relativePath);
  const uniquePaths = new Set(paths);
  if (paths.length !== uniquePaths.size) {
    warnings.push('存在重复的相对路径');
  }
  
  return {
    valid: true,
    warnings,
  };
}
