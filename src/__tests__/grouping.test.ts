import { groupFilesByOwners, splitGroupsByMaxSize, createAtomicGroups } from '../grouping';
import { CodeOwnerRule } from '../codeowners';

describe('grouping', () => {
  describe('groupFilesByOwners', () => {
    const rules: CodeOwnerRule[] = [
      { pattern: '*.js', owners: ['@team-frontend'] },
      { pattern: '*.css', owners: ['@team-frontend', '@team-design'] },
      { pattern: '*.go', owners: ['@team-backend'] },
    ];

    it('should group files by same owners', () => {
      const files = ['app.js', 'index.js', 'server.go'];
      const groups = groupFilesByOwners(files, rules);

      expect(groups).toHaveLength(2);
      
      const frontendGroup = groups.find(g => 
        g.owners.length === 1 && g.owners[0] === '@team-frontend'
      );
      expect(frontendGroup?.files).toEqual(['app.js', 'index.js']);

      const backendGroup = groups.find(g => 
        g.owners.length === 1 && g.owners[0] === '@team-backend'
      );
      expect(backendGroup?.files).toEqual(['server.go']);
    });

    it('should create separate groups for files with multiple owners', () => {
      const files = ['app.js', 'style.css'];
      const groups = groupFilesByOwners(files, rules);

      expect(groups).toHaveLength(2);

      const jsGroup = groups.find(g => 
        g.owners.length === 1 && g.owners[0] === '@team-frontend'
      );
      expect(jsGroup?.files).toEqual(['app.js']);

      const cssGroup = groups.find(g => 
        g.owners.length === 2
      );
      expect(cssGroup?.owners).toContain('@team-frontend');
      expect(cssGroup?.owners).toContain('@team-design');
      expect(cssGroup?.files).toEqual(['style.css']);
    });

    it('should group files with no owners together', () => {
      const files = ['unknown.txt', 'random.xyz'];
      const groups = groupFilesByOwners(files, rules);

      expect(groups).toHaveLength(1);
      expect(groups[0].owners).toEqual([]);
      expect(groups[0].files).toEqual(['unknown.txt', 'random.xyz']);
    });
  });

  describe('splitGroupsByMaxSize', () => {
    it('should not split groups smaller than max size', () => {
      const groups = [
        { owners: ['@team-a'], files: ['file1.js', 'file2.js'] },
        { owners: ['@team-b'], files: ['file3.js'] },
      ];

      const result = splitGroupsByMaxSize(groups, 3);
      expect(result).toHaveLength(2);
      expect(result).toEqual(groups);
    });

    it('should split groups larger than max size', () => {
      const groups = [
        { 
          owners: ['@team-a'], 
          files: ['file1.js', 'file2.js', 'file3.js', 'file4.js', 'file5.js'] 
        },
      ];

      const result = splitGroupsByMaxSize(groups, 2);
      expect(result).toHaveLength(3);
      
      expect(result[0].owners).toEqual(['@team-a']);
      expect(result[0].files).toEqual(['file1.js', 'file2.js']);
      
      expect(result[1].owners).toEqual(['@team-a']);
      expect(result[1].files).toEqual(['file3.js', 'file4.js']);
      
      expect(result[2].owners).toEqual(['@team-a']);
      expect(result[2].files).toEqual(['file5.js']);
    });

    it('should handle mixed scenarios', () => {
      const groups = [
        { owners: ['@team-a'], files: ['file1.js', 'file2.js', 'file3.js'] },
        { owners: ['@team-b'], files: ['file4.js'] },
      ];

      const result = splitGroupsByMaxSize(groups, 2);
      expect(result).toHaveLength(3);
      
      // First group split into 2
      expect(result[0].files).toEqual(['file1.js', 'file2.js']);
      expect(result[1].files).toEqual(['file3.js']);
      
      // Second group unchanged
      expect(result[2].files).toEqual(['file4.js']);
    });
  });

  describe('createAtomicGroups', () => {
    const rules: CodeOwnerRule[] = [
      { pattern: '*.js', owners: ['@team-frontend'] },
      { pattern: '*.go', owners: ['@team-backend'] },
    ];

    it('should create groups without max size', () => {
      const files = ['app.js', 'index.js', 'server.go'];
      const groups = createAtomicGroups(files, rules);

      expect(groups).toHaveLength(2);
    });

    it('should create groups with max size', () => {
      const files = ['app.js', 'index.js', 'util.js', 'server.go'];
      const groups = createAtomicGroups(files, rules, 2);

      expect(groups).toHaveLength(3);
      
      // Frontend files split into 2 groups
      const frontendGroups = groups.filter(g => 
        g.owners.includes('@team-frontend')
      );
      expect(frontendGroups).toHaveLength(2);
      expect(frontendGroups[0].files).toHaveLength(2);
      expect(frontendGroups[1].files).toHaveLength(1);
    });

    it('should handle empty files array', () => {
      const groups = createAtomicGroups([], rules);
      expect(groups).toEqual([]);
    });
  });
});
