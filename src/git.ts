import { execSync } from 'child_process';

/**
 * Get list of changed files in the current git repository
 */
export function getChangedFiles(repoRoot: string): string[] {
  try {
    // Get all changed files (staged, unstaged, and untracked)
    const output = execSync('git diff --name-only HEAD && git ls-files --others --exclude-standard', {
      cwd: repoRoot,
      encoding: 'utf-8',
    });

    return output
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  } catch (error) {
    // If not in a git repository or other error, return empty array
    console.error('Error getting changed files:', error);
    return [];
  }
}
