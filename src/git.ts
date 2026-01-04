import { execSync } from 'child_process';

/**
 * Get list of changed files in the current git repository
 */
export function getChangedFiles(repoRoot: string): string[] {
  try {
    const files = new Set<string>();

    // Get modified and staged files
    try {
      const diffOutput = execSync('git diff --name-only HEAD', {
        cwd: repoRoot,
        encoding: 'utf-8',
      });
      diffOutput.split('\n').forEach(line => {
        const trimmed = line.trim();
        if (trimmed) files.add(trimmed);
      });
    } catch (e) {
      // Ignore error if no diff
    }

    // Get untracked files
    try {
      const untrackedOutput = execSync('git ls-files --others --exclude-standard', {
        cwd: repoRoot,
        encoding: 'utf-8',
      });
      untrackedOutput.split('\n').forEach(line => {
        const trimmed = line.trim();
        if (trimmed) files.add(trimmed);
      });
    } catch (e) {
      // Ignore error if no untracked files
    }

    return Array.from(files);
  } catch (error) {
    // If not in a git repository or other error, return empty array
    console.error('Error getting changed files:', error);
    return [];
  }
}
