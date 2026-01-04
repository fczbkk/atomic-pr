import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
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
  isDraft: boolean,
  branchPrefix: string = 'atomic-pr'
): Promise<string> {
  let currentBranch: string;
  let branchCreated = false;
  
  try {
    // Get current branch
    currentBranch = execSync('git rev-parse --abbrev-ref HEAD', {
      cwd: repoRoot,
      encoding: 'utf-8',
    }).trim();
  } catch (error) {
    throw new Error(`Failed to get current branch: ${error}`);
  }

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
  const branchName = `${branchPrefix}/${Date.now()}-${Math.random().toString(36).substring(7)}`;
  
  try {
    execSync(`git checkout -b ${branchName}`, { cwd: repoRoot });
    branchCreated = true;

    // Stage and commit only the files in this group
    for (const file of group.files) {
      try {
        execSync(`git add "${file}"`, { cwd: repoRoot });
      } catch (e) {
        console.warn(`Warning: Could not add file ${file}`);
      }
    }

    // Create commit - write message to temp file to avoid shell injection
    const tmpFile = path.join(os.tmpdir(), `commit-msg-${Date.now()}.txt`);
    const commitMessage = `${title}\n\n${message}`;
    fs.writeFileSync(tmpFile, commitMessage, 'utf-8');
    
    try {
      execSync(`git commit -F "${tmpFile}"`, { cwd: repoRoot });
    } finally {
      fs.unlinkSync(tmpFile);
    }

    // Push the branch
    execSync(`git push -u origin ${branchName}`, { cwd: repoRoot });

    // Create PR using GitHub CLI - write body to temp file to avoid shell injection
    const bodyFile = path.join(os.tmpdir(), `pr-body-${Date.now()}.txt`);
    fs.writeFileSync(bodyFile, message, 'utf-8');
    
    try {
      // Escape title for shell - escape backslashes first, then quotes
      const escapedTitle = title.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const draftFlag = isDraft ? '--draft' : '';
      const prCommand = `gh pr create --title "${escapedTitle}" --body-file "${bodyFile}" --base ${baseBranch} ${draftFlag}`;
      const prUrl = execSync(prCommand, {
        cwd: repoRoot,
        encoding: 'utf-8',
      }).trim();
      
      return prUrl;
    } finally {
      fs.unlinkSync(bodyFile);
    }
  } catch (error) {
    throw new Error(`Failed to create PR: ${error}`);
  } finally {
    // Always switch back to original branch
    try {
      execSync(`git checkout ${currentBranch}`, { cwd: repoRoot });
    } catch (e) {
      console.error(`Warning: Failed to switch back to branch ${currentBranch}`);
    }
  }
}
