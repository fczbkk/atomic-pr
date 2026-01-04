import * as fs from 'fs';

/**
 * Result of parsing a markdown file
 */
export interface MarkdownParseResult {
  title: string | null;
  message: string;
}

/**
 * Parse a markdown file and extract title and message
 * - If the file contains a level 1 headline (# Title), it will be used as title
 * - If multiple level 1 headlines exist, the first one will be used
 * - The message will be the rest of the content (excluding the title line)
 */
export function parseMarkdownFile(filePath: string): MarkdownParseResult {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  
  let title: string | null = null;
  let titleLineIndex = -1;
  
  // Find the first level 1 heading
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('# ')) {
      const extractedTitle = line.substring(2).trim();
      if (extractedTitle) {
        title = extractedTitle;
        titleLineIndex = i;
        break;
      }
    }
  }
  
  // Helper function to check if array has any non-empty lines
  function hasContent(lines: string[]): boolean {
    for (const line of lines) {
      if (line.trim() !== '') {
        return true;
      }
    }
    return false;
  }
  
  // Build message from all content except the title line
  let messageLines: string[];
  if (titleLineIndex >= 0) {
    const before = lines.slice(0, titleLineIndex);
    const after = lines.slice(titleLineIndex + 1);
    
    // If there's content both before and after, we need to join them properly
    if (hasContent(before) && hasContent(after)) {
      // Remove trailing empty lines from before
      while (before.length > 0 && before[before.length - 1].trim() === '') {
        before.pop();
      }
      // Remove leading empty lines from after
      while (after.length > 0 && after[0].trim() === '') {
        after.shift();
      }
      // Join with a blank line
      messageLines = [...before, '', ...after];
    } else {
      // Only content on one side, just concatenate
      messageLines = [...before, ...after];
    }
  } else {
    messageLines = lines;
  }
  
  // Remove leading and trailing empty lines from message
  while (messageLines.length > 0 && messageLines[0].trim() === '') {
    messageLines.shift();
  }
  while (messageLines.length > 0 && messageLines[messageLines.length - 1].trim() === '') {
    messageLines.pop();
  }
  
  const message = messageLines.join('\n');
  
  return {
    title,
    message
  };
}
