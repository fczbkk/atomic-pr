import { getChangedFiles } from '../git';
import { execSync } from 'child_process';

// Mock child_process
jest.mock('child_process');
const mockExecSync = execSync as jest.MockedFunction<typeof execSync>;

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
});
