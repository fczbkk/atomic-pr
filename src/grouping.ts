import { getFileOwners, CodeOwnerRule } from './codeowners';

export interface FileGroup {
  owners: string[];
  files: string[];
}

/**
 * Create a unique key for a set of owners
 */
function ownersKey(owners: string[]): string {
  return [...owners].sort().join(',');
}

/**
 * Group files by their codeowners
 * Files with multiple owners are grouped separately
 */
export function groupFilesByOwners(
  files: string[],
  rules: CodeOwnerRule[]
): FileGroup[] {
  const groups = new Map<string, FileGroup>();

  for (const file of files) {
    const owners = getFileOwners(file, rules);
    
    // If no owners, use empty array
    const ownersList = owners.length > 0 ? owners : [];
    const key = ownersKey(ownersList);

    if (!groups.has(key)) {
      groups.set(key, { owners: ownersList, files: [] });
    }

    groups.get(key)!.files.push(file);
  }

  return Array.from(groups.values());
}

/**
 * Split groups that exceed the maximum size
 */
export function splitGroupsByMaxSize(
  groups: FileGroup[],
  maxSize: number
): FileGroup[] {
  const result: FileGroup[] = [];

  for (const group of groups) {
    if (group.files.length <= maxSize) {
      result.push(group);
    } else {
      // Split into smaller groups
      for (let i = 0; i < group.files.length; i += maxSize) {
        const chunk = group.files.slice(i, i + maxSize);
        result.push({
          owners: group.owners,
          files: chunk,
        });
      }
    }
  }

  return result;
}

/**
 * Main function to group files for atomic PRs
 */
export function createAtomicGroups(
  files: string[],
  rules: CodeOwnerRule[],
  maxSize?: number
): FileGroup[] {
  // First, group by codeowners
  let groups = groupFilesByOwners(files, rules);

  // If maxSize is specified, split large groups
  if (maxSize && maxSize > 0) {
    groups = splitGroupsByMaxSize(groups, maxSize);
  }

  return groups;
}
