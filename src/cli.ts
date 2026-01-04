#!/usr/bin/env node

import { Command } from 'commander';
import * as path from 'path';
import * as readline from 'readline';
import { findCodeowners, parseCodeowners } from './codeowners';
import { createAtomicGroups } from './grouping';
import { getChangedFiles, createPullRequest } from './git';
import { parseMarkdownFile } from './markdown';

const program = new Command();

program
  .name('atomic-pr')
  .description('Tool for creating atomic PRs for large changes')
  .version('1.0.0')
  .option('-m, --max-size <number>', 'Maximum number of files per group', parseInt)
  .option('-r, --repo <path>', 'Path to repository root', process.cwd())
  .option('-f, --files <files...>', 'Specific files to group (instead of auto-detecting changed files)')
  .option('-a, --action <mode>', 'Action to perform: dry-run (default), draft, or pr', 'dry-run')
  .option('--message <text>', 'PR description message')
  .option('--title <text>', 'PR title (used for all PRs in the batch)')
  .option('--message-file <path>', 'Path to markdown file containing PR message (and optionally title)')
  .option('-b, --branch-prefix <prefix>', 'Custom branch name prefix (default: atomic-pr)', 'atomic-pr')
  .parse(process.argv);

const options = program.opts();

/**
 * Prompt user for PR message if not provided
 */
async function promptForMessage(): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question('Please enter the PR description message: ', (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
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

  // Handle PR creation based on action mode
  const action = options.action;
  
  // Validate action parameter
  const validActions = ['dry-run', 'draft', 'pr'];
  if (!validActions.includes(action)) {
    console.error(`\nError: Invalid action '${action}'. Must be one of: ${validActions.join(', ')}`);
    process.exit(1);
  }
  
  if (action !== 'dry-run') {
    // Get PR message and title
    let message = options.message;
    let customTitle = options.title;
    
    // If message-file is provided, read message from it
    // Note: --message-file takes precedence over --message for the description
    if (options.messageFile) {
      const messageFilePath = path.resolve(options.messageFile);
      try {
        const parsed = parseMarkdownFile(messageFilePath);
        
        // If title was extracted from file and no explicit --title was provided, use it
        if (parsed.title && !customTitle) {
          customTitle = parsed.title;
        }
        
        // Use the message from file (this overrides --message if both are provided)
        message = parsed.message;
      } catch (error) {
        console.error(`\nError reading message file '${messageFilePath}':`, error);
        process.exit(1);
      }
    }
    
    // If still no message, prompt for it
    if (!message) {
      message = await promptForMessage();
      if (!message) {
        console.log('\nNo message provided. Exiting without creating PRs.');
        return;
      }
    }

    // Create PRs for each group
    const isDraft = action === 'draft';
    console.log(`\nCreating ${isDraft ? 'draft ' : ''}PRs...\n`);

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < groups.length; i++) {
      const group = groups[i];
      const groupNumber = i + 1;
      
      // Use custom title if provided, otherwise generate default title
      const title = customTitle 
        ? customTitle
        : `Atomic PR ${groupNumber}/${groups.length}${group.owners.length > 0 ? ` - ${group.owners.join(', ')}` : ''}`;
      
      try {
        const prUrl = await createPullRequest(repoRoot, group, title, message, isDraft, options.branchPrefix);
        console.log(`Group ${groupNumber}: Created PR - ${prUrl}`);
        successCount++;
      } catch (error) {
        console.error(`Group ${groupNumber}: Failed to create PR -`, error);
        failCount++;
      }
    }
    
    if (failCount === 0) {
      console.log('\nAll PRs created successfully!');
    } else {
      console.log(`\n${successCount} PR(s) created successfully, ${failCount} failed.`);
    }
  }
}

try {
  main().catch(error => {
    console.error('Error:', error);
    process.exit(1);
  });
} catch (error) {
  console.error('Error:', error);
  process.exit(1);
}
