import { execSync } from 'child_process';
import { FileGroup } from './grouping';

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
      diffOutput.split('\n').forEach((line: string) => {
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
      untrackedOutput.split('\n').forEach((line: string) => {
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

/**
 * Create a pull request for a group of files
 */
export async function createPullRequest(
  repoRoot: string,
  group: FileGroup,
  title: string,
  message: string,
  isDraft: boolean
): Promise<string> {
  // Get current branch
  const currentBranch = execSync('git rev-parse --abbrev-ref HEAD', {
    cwd: repoRoot,
    encoding: 'utf-8',
  }).trim();

  // Get default branch (main or master)
  let baseBranch: string;
  try {
    baseBranch = execSync('git symbolic-ref refs/remotes/origin/HEAD', {
      cwd: repoRoot,
      encoding: 'utf-8',
    }).trim().replace('refs/remotes/origin/', '');
  } catch (e) {
    // Fallback to 'main' if symbolic-ref fails
    baseBranch = 'main';
  }

  // Create a new branch for this group
  const branchName = `atomic-pr/${Date.now()}-${Math.random().toString(36).substring(7)}`;
  execSync(`git checkout -b ${branchName}`, { cwd: repoRoot });

  try {
    // Stage and commit only the files in this group
    for (const file of group.files) {
      try {
        execSync(`git add "${file}"`, { cwd: repoRoot });
      } catch (e) {
        console.warn(`Warning: Could not add file ${file}`);
      }
    }

    // Create commit
    const commitMessage = `${title}\n\n${message}`;
    execSync(`git commit -m "${commitMessage.replace(/"/g, '\\"')}"`, { cwd: repoRoot });

    // Push the branch
    execSync(`git push -u origin ${branchName}`, { cwd: repoRoot });

    // Create PR using GitHub CLI
    const draftFlag = isDraft ? '--draft' : '';
    const prCommand = `gh pr create --title "${title.replace(/"/g, '\\"')}" --body "${message.replace(/"/g, '\\"')}" --base ${baseBranch} ${draftFlag}`;
    const prUrl = execSync(prCommand, {
      cwd: repoRoot,
      encoding: 'utf-8',
    }).trim();

    return prUrl;
  } finally {
    // Switch back to original branch
    execSync(`git checkout ${currentBranch}`, { cwd: repoRoot });
  }
}
