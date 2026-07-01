/**
 * 获取文件扩展名
 */
export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  return lastDot > 0 ? filename.slice(lastDot + 1).toLowerCase() : '';
}

/**
 * 获取文件名（不含扩展名）
 */
export function getFileNameWithoutExt(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  return lastDot > 0 ? filename.slice(0, lastDot) : filename;
}

/**
 * 生成相对路径
 */
export function getRelativePath(rootPath: string, absolutePath: string): string {
  const normalizedRoot = normalizePath(rootPath);
  const normalizedAbsolute = normalizePath(absolutePath);
  
  if (normalizedAbsolute.startsWith(normalizedRoot)) {
    const relative = normalizedAbsolute.slice(normalizedRoot.length);
    return relative.startsWith('/') ? relative.slice(1) : relative;
  }
  
  return normalizedAbsolute;
}

/**
 * 从相对路径获取绝对路径
 */
export function getAbsolutePath(rootPath: string, relativePath: string): string {
  const normalizedRoot = normalizePath(rootPath);
  const normalizedRelative = normalizePath(relativePath);
  
  if (normalizedRoot.endsWith('/')) {
    return normalizedRoot + normalizedRelative;
  }
  return normalizedRoot + '/' + normalizedRelative;
}

/**
 * 根据文件扩展名判断文件类型
 */
export function getFileCategory(extension: string): string {
  const categories: Record<string, string[]> = {
    document: ['pdf', 'doc', 'docx', 'txt', 'md', 'rtf', 'odt'],
    spreadsheet: ['xls', 'xlsx', 'csv', 'ods'],
    presentation: ['ppt', 'pptx', 'odp'],
    image: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'],
    video: ['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv'],
    audio: ['mp3', 'wav', 'flac', 'aac', 'ogg'],
    archive: ['zip', 'rar', '7z', 'tar', 'gz'],
    code: ['js', 'ts', 'py', 'java', 'cpp', 'c', 'h', 'css', 'html'],
    data: ['json', 'xml', 'yaml', 'yml', 'sql', 'db'],
  };
  
  const ext = extension.toLowerCase();
  
  for (const [category, exts] of Object.entries(categories)) {
    if (exts.includes(ext)) {
      return category;
    }
  }
  
  return 'other';
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * 生成文件hash
 */
export async function generateFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * 验证路径是否有效
 */
export function isValidPath(pathStr: string): boolean {
  if (!pathStr || pathStr.trim() === '') return false;
  
  const illegalChars = /[<>"|?*]/;
  if (illegalChars.test(pathStr)) return false;
  
  return true;
}

/**
 * 规范化路径（统一使用正斜杠）
 */
export function normalizePath(pathStr: string): string {
  return pathStr.replace(/\\/g, '/');
}
