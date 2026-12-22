export function isRepositoryOwnedPath(path: string): boolean {
  return typeof path === 'string' && !!path.trim() && !/^[A-Za-z]:/.test(path)
    && !path.includes('\\') && !path.includes('\0')
    && path.split('/').every((part) => part !== '' && part !== '.' && part !== '..');
}

export function ownedPathsOverlap(leftPaths: readonly string[], rightPaths: readonly string[]): boolean {
  return leftPaths.some(left => rightPaths.some(right =>
    left === right || left.startsWith(`${right}/`) || right.startsWith(`${left}/`)));
}
