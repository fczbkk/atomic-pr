import * as fs from 'fs';
import * as path from 'path';
import { minimatch } from 'minimatch';

export interface CodeOwnerRule {
  pattern: string;
  owners: string[];
}

/**
 * Parse CODEOWNERS file and return rules
 */
export function parseCodeowners(codeownersPath: string): CodeOwnerRule[] {
  if (!fs.existsSync(codeownersPath)) {
    return [];
  }

  const content = fs.readFileSync(codeownersPath, 'utf-8');
  const rules: CodeOwnerRule[] = [];

  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    
    // Skip empty lines and comments
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    // Parse line: pattern owner1 owner2 ...
    const parts = trimmed.split(/\s+/);
    if (parts.length < 2) {
      continue;
    }

    const pattern = parts[0];
    const owners = parts.slice(1);

    rules.push({ pattern, owners });
  }

  return rules;
}

/**
 * Find CODEOWNERS file in standard locations
 */
export function findCodeowners(repoRoot: string): string | null {
  const possiblePaths = [
    path.join(repoRoot, 'CODEOWNERS'),
    path.join(repoRoot, '.github', 'CODEOWNERS'),
    path.join(repoRoot, '.gitlab', 'CODEOWNERS'),
    path.join(repoRoot, 'docs', 'CODEOWNERS'),
  ];

  for (const codePath of possiblePaths) {
    if (fs.existsSync(codePath)) {
      return codePath;
    }
  }

  return null;
}

/**
 * Match a file path against a CODEOWNERS pattern
 */
function matchPattern(filePath: string, pattern: string): boolean {
  // Normalize paths
  const normalizedFile = filePath.replace(/\\/g, '/');
  let normalizedPattern = pattern.replace(/\\/g, '/');

  // Handle patterns that start with / (match from root)
  if (normalizedPattern.startsWith('/')) {
    normalizedPattern = normalizedPattern.slice(1);
  }

  // Handle patterns that end with / (directory patterns)
  if (normalizedPattern.endsWith('/')) {
    // Match files within this directory
    normalizedPattern = normalizedPattern + '**';
  }

  // Use minimatch for pattern matching
  return minimatch(normalizedFile, normalizedPattern, { matchBase: !pattern.startsWith('/') });
}

/**
 * Get owners for a specific file based on CODEOWNERS rules
 */
export function getFileOwners(filePath: string, rules: CodeOwnerRule[]): string[] {
  const owners: string[] = [];

  // Process rules in order, later rules override earlier ones
  for (const rule of rules) {
    if (matchPattern(filePath, rule.pattern)) {
      // Clear previous owners and use the new ones
      owners.length = 0;
      owners.push(...rule.owners);
    }
  }

  return owners;
}
