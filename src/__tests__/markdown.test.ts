import { parseMarkdownFile } from '../markdown';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

describe('markdown', () => {
  let tempDir: string;

  beforeEach(() => {
    // Create a temporary directory for test files
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'markdown-test-'));
  });

  afterEach(() => {
    // Clean up temporary directory
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  describe('parseMarkdownFile', () => {
    it('should extract title from level 1 heading', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = '# My Title\n\nThis is the message body.';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBe('My Title');
      expect(result.message).toBe('This is the message body.');
    });

    it('should use first level 1 heading when multiple exist', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = '# First Title\n\nSome content.\n\n# Second Title\n\nMore content.';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBe('First Title');
      expect(result.message).toBe('Some content.\n\n# Second Title\n\nMore content.');
    });

    it('should return null title when no level 1 heading exists', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = '## Level 2 Heading\n\nThis is the message.';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBeNull();
      expect(result.message).toBe('## Level 2 Heading\n\nThis is the message.');
    });

    it('should handle file with only title', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = '# Just a Title';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBe('Just a Title');
      expect(result.message).toBe('');
    });

    it('should handle file with no content', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = '';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBeNull();
      expect(result.message).toBe('');
    });

    it('should trim whitespace from title', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = '#    Title with spaces   \n\nMessage content.';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBe('Title with spaces');
      expect(result.message).toBe('Message content.');
    });

    it('should preserve content before title in message', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = 'Some intro text\n\n# My Title\n\nMessage body.';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBe('My Title');
      expect(result.message).toBe('Some intro text\n\nMessage body.');
    });

    it('should remove leading and trailing empty lines from message', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = '\n\n# Title\n\n\nMessage content.\n\n\n';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBe('Title');
      expect(result.message).toBe('Message content.');
    });

    it('should not treat # without space as heading', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = '#NoSpace\n\n# Proper Heading\n\nContent.';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBe('Proper Heading');
      expect(result.message).toBe('#NoSpace\n\nContent.');
    });

    it('should not treat # with only spaces as heading', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = '#   \n\n# Valid Title\n\nContent.';
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBe('Valid Title');
      expect(result.message).toBe('#   \n\nContent.');
    });

    it('should handle multiline content with various formatting', () => {
      const filePath = path.join(tempDir, 'test.md');
      const content = `# Main Title

This is a paragraph.

## Subsection

- List item 1
- List item 2

### Another subsection

Some code:
\`\`\`
code block
\`\`\`

Final paragraph.`;
      fs.writeFileSync(filePath, content);

      const result = parseMarkdownFile(filePath);

      expect(result.title).toBe('Main Title');
      expect(result.message).toContain('This is a paragraph.');
      expect(result.message).toContain('## Subsection');
      expect(result.message).toContain('- List item 1');
      expect(result.message).toContain('code block');
      expect(result.message).not.toContain('# Main Title');
    });
  });
});
