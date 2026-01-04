#!/usr/bin/env node

import { Command } from 'commander';
import * as path from 'path';
import { findCodeowners, parseCodeowners } from './codeowners';
import { createAtomicGroups } from './grouping';
import { getChangedFiles } from './git';

const program = new Command();

program
  .name('atomic-pr')
  .description('Tool for creating atomic PRs for large changes')
  .version('1.0.0')
  .option('-m, --max-size <number>', 'Maximum number of files per group', parseInt)
  .option('-r, --repo <path>', 'Path to repository root', process.cwd())
  .option('-f, --files <files...>', 'Specific files to group (instead of auto-detecting changed files)')
  .parse(process.argv);

const options = program.opts();

function main() {
  const repoRoot = path.resolve(options.repo);
  const maxSize = options.maxSize;

  console.log('Atomic PR Grouper');
  console.log('=================\n');
  console.log(`Repository: ${repoRoot}`);
  if (maxSize) {
    console.log(`Max files per group: ${maxSize}`);
  }
  console.log();

  // Find CODEOWNERS file
  const codeownersPath = findCodeowners(repoRoot);
  let rules: ReturnType<typeof parseCodeowners> = [];
  
  if (codeownersPath) {
    console.log(`Found CODEOWNERS: ${codeownersPath}`);
    rules = parseCodeowners(codeownersPath);
    console.log(`Loaded ${rules.length} CODEOWNERS rules\n`);
  } else {
    console.log('No CODEOWNERS file found\n');
  }

  // Get files to group
  let files: string[];
  if (options.files && options.files.length > 0) {
    files = options.files;
    console.log(`Using ${files.length} specified files`);
  } else {
    files = getChangedFiles(repoRoot);
    console.log(`Found ${files.length} changed files`);
  }

  if (files.length === 0) {
    console.log('\nNo files to group. Exiting.');
    return;
  }

  console.log();

  // Create groups
  const groups = createAtomicGroups(files, rules, maxSize);

  // Output results
  console.log(`Created ${groups.length} atomic groups:\n`);

  groups.forEach((group, index) => {
    console.log(`Group ${index + 1}:`);
    if (group.owners.length > 0) {
      console.log(`  Owners: ${group.owners.join(', ')}`);
    } else {
      console.log(`  Owners: (none)`);
    }
    console.log(`  Files (${group.files.length}):`);
    group.files.forEach((file) => {
      console.log(`    - ${file}`);
    });
    console.log();
  });
}

try {
  main();
} catch (error) {
  console.error('Error:', error);
  process.exit(1);
}
