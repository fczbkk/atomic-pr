import { getChangedFiles, createPullRequest } from '../git';
import { execSync } from 'child_process';
import * as fs from 'fs';

// Mock child_process and fs
jest.mock('child_process');
jest.mock('fs');
const mockExecSync = execSync as jest.MockedFunction<typeof execSync>;
const mockWriteFileSync = fs.writeFileSync as jest.MockedFunction<typeof fs.writeFileSync>;
const mockUnlinkSync = fs.unlinkSync as jest.MockedFunction<typeof fs.unlinkSync>;

describe('git', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getChangedFiles', () => {
    it('should return changed files from git diff', () => {
      mockExecSync.mockReturnValueOnce('file1.js\nfile2.ts\n' as any);
      mockExecSync.mockReturnValueOnce('' as any);

      const files = getChangedFiles('/test/repo');

      expect(files).toEqual(['file1.js', 'file2.ts']);
      expect(mockExecSync).toHaveBeenCalledWith(
        'git diff --name-only HEAD',
        expect.objectContaining({ cwd: '/test/repo' })
      );
    });

    it('should include untracked files', () => {
      mockExecSync.mockReturnValueOnce('modified.js\n' as any);
      mockExecSync.mockReturnValueOnce('untracked.ts\n' as any);

      const files = getChangedFiles('/test/repo');

      expect(files).toEqual(['modified.js', 'untracked.ts']);
    });

    it('should deduplicate files that appear in both lists', () => {
      mockExecSync.mockReturnValueOnce('file.js\n' as any);
      mockExecSync.mockReturnValueOnce('file.js\n' as any);

      const files = getChangedFiles('/test/repo');

      expect(files).toEqual(['file.js']);
    });

    it('should handle errors gracefully', () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('Not a git repository');
      });

      const files = getChangedFiles('/test/repo');

      expect(files).toEqual([]);
    });

    it('should filter out empty lines', () => {
      mockExecSync.mockReturnValueOnce('file1.js\n\n\nfile2.ts\n  \n' as any);
      mockExecSync.mockReturnValueOnce('' as any);

      const files = getChangedFiles('/test/repo');

      expect(files).toEqual(['file1.js', 'file2.ts']);
    });
  });

  describe('createPullRequest', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      // Default mock responses for common commands
      mockExecSync.mockImplementation((cmd: any) => {
        if (typeof cmd === 'string') {
          if (cmd.includes('git rev-parse --abbrev-ref HEAD')) {
            return 'main' as any;
          }
          if (cmd.includes('git symbolic-ref refs/remotes/origin/HEAD')) {
            return 'refs/remotes/origin/main' as any;
          }
          if (cmd.includes('gh pr create')) {
            return 'https://github.com/test/repo/pull/1' as any;
          }
        }
        return '' as any;
      });
      mockWriteFileSync.mockImplementation(() => {});
      mockUnlinkSync.mockImplementation(() => {});
    });

    it('should use default branch prefix "atomic-pr" when not provided', async () => {
      const group = { files: ['file1.js'], owners: [] };
      
      await createPullRequest('/test/repo', group, 'Test PR', 'Test message', false);
      
      const checkoutCall = (mockExecSync.mock.calls.find(call => 
        typeof call[0] === 'string' && call[0].includes('git checkout -b')
      ) || [])[0] as string;
      
      expect(checkoutCall).toMatch(/git checkout -b atomic-pr\/\d+-[a-z0-9]+/);
    });

    it('should use custom branch prefix when provided', async () => {
      const group = { files: ['file1.js'], owners: [] };
      
      await createPullRequest('/test/repo', group, 'Test PR', 'Test message', false, 'my-custom-prefix');
      
      const checkoutCall = (mockExecSync.mock.calls.find(call => 
        typeof call[0] === 'string' && call[0].includes('git checkout -b')
      ) || [])[0] as string;
      
      expect(checkoutCall).toMatch(/git checkout -b my-custom-prefix\/\d+-[a-z0-9]+/);
    });

    it('should always append random suffix to branch name', async () => {
      const group = { files: ['file1.js'], owners: [] };
      
      await createPullRequest('/test/repo', group, 'Test PR', 'Test message', false, 'feature');
      
      const checkoutCall = (mockExecSync.mock.calls.find(call => 
        typeof call[0] === 'string' && call[0].includes('git checkout -b')
      ) || [])[0] as string;
      
      // Should have format: prefix/timestamp-randomstring
      expect(checkoutCall).toMatch(/git checkout -b feature\/\d+-[a-z0-9]+/);
      expect(checkoutCall).not.toBe('git checkout -b feature/');
    });
  });
});
