import * as fs from 'fs';
import * as path from 'path';
import { parseCodeowners, getFileOwners, findCodeowners } from '../codeowners';

describe('codeowners', () => {
  describe('parseCodeowners', () => {
    it('should parse a simple CODEOWNERS file', () => {
      const tmpFile = path.join('/tmp', `codeowners-${Date.now()}`);
      fs.writeFileSync(
        tmpFile,
        `# Comment
*.js @team-frontend
*.css @team-design
`
      );

      const rules = parseCodeowners(tmpFile);
      expect(rules).toHaveLength(2);
      expect(rules[0]).toEqual({ pattern: '*.js', owners: ['@team-frontend'] });
      expect(rules[1]).toEqual({ pattern: '*.css', owners: ['@team-design'] });

      fs.unlinkSync(tmpFile);
    });

    it('should handle multiple owners', () => {
      const tmpFile = path.join('/tmp', `codeowners-${Date.now()}`);
      fs.writeFileSync(tmpFile, '*.css @team-frontend @team-design\n');

      const rules = parseCodeowners(tmpFile);
      expect(rules).toHaveLength(1);
      expect(rules[0]).toEqual({
        pattern: '*.css',
        owners: ['@team-frontend', '@team-design'],
      });

      fs.unlinkSync(tmpFile);
    });

    it('should skip empty lines and comments', () => {
      const tmpFile = path.join('/tmp', `codeowners-${Date.now()}`);
      fs.writeFileSync(
        tmpFile,
        `
# Comment
*.js @team-frontend

# Another comment
*.css @team-design
`
      );

      const rules = parseCodeowners(tmpFile);
      expect(rules).toHaveLength(2);

      fs.unlinkSync(tmpFile);
    });

    it('should return empty array for non-existent file', () => {
      const rules = parseCodeowners('/non/existent/file');
      expect(rules).toEqual([]);
    });
  });

  describe('getFileOwners', () => {
    const rules = [
      { pattern: '*.js', owners: ['@team-frontend'] },
      { pattern: '*.css', owners: ['@team-design'] },
      { pattern: '/api/', owners: ['@team-backend'] },
      { pattern: '/docs/', owners: ['@team-docs'] },
    ];

    it('should match simple patterns', () => {
      expect(getFileOwners('app.js', rules)).toEqual(['@team-frontend']);
      expect(getFileOwners('style.css', rules)).toEqual(['@team-design']);
    });

    it('should match directory patterns', () => {
      expect(getFileOwners('api/server.go', rules)).toEqual(['@team-backend']);
      expect(getFileOwners('docs/README.md', rules)).toEqual(['@team-docs']);
    });

    it('should return empty array for unmatched files', () => {
      expect(getFileOwners('random.txt', rules)).toEqual([]);
    });

    it('should use last matching rule', () => {
      const rulesWithOverride = [
        { pattern: '*.js', owners: ['@team-frontend'] },
        { pattern: '/special/*.js', owners: ['@team-special'] },
      ];

      expect(getFileOwners('special/app.js', rulesWithOverride)).toEqual([
        '@team-special',
      ]);
    });
  });

  describe('findCodeowners', () => {
    it('should find CODEOWNERS in standard locations', () => {
      const tmpDir = path.join('/tmp', `repo-${Date.now()}`);
      const githubDir = path.join(tmpDir, '.github');
      
      fs.mkdirSync(githubDir, { recursive: true });
      fs.writeFileSync(path.join(githubDir, 'CODEOWNERS'), '# test\n');

      const found = findCodeowners(tmpDir);
      expect(found).toBe(path.join(githubDir, 'CODEOWNERS'));

      fs.unlinkSync(path.join(githubDir, 'CODEOWNERS'));
      fs.rmdirSync(githubDir);
      fs.rmdirSync(tmpDir);
    });

    it('should return null if CODEOWNERS not found', () => {
      const tmpDir = path.join('/tmp', `repo-${Date.now()}`);
      fs.mkdirSync(tmpDir);

      const found = findCodeowners(tmpDir);
      expect(found).toBeNull();

      fs.rmdirSync(tmpDir);
    });
  });
});
