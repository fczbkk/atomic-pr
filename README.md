# atomic-pr

Tool for creating atomic PRs for large changes.

## Overview

`atomic-pr` is a CLI tool that helps you break down large changesets into smaller, more manageable pull requests. It intelligently groups changed files based on CODEOWNERS and allows you to further split groups by a maximum file count.

## Installation

```bash
npm install -g atomic-pr
```

Or use locally in a project:

```bash
npm install --save-dev atomic-pr
```

## Usage

### Basic Usage

Run in a repository with changed files:

```bash
atomic-pr
```

This will:
1. Find the CODEOWNERS file (if present)
2. Detect all changed files in the repository
3. Group files by their owners
4. Display the suggested groups for creating atomic PRs

### Options

- `-r, --repo <path>` - Path to repository root (default: current directory)
- `-f, --files <files...>` - Specific files to group (instead of auto-detecting changed files)
- `-m, --max-size <number>` - Maximum number of files per group
- `-V, --version` - Output the version number
- `-h, --help` - Display help

### Examples

**Group specific files:**
```bash
atomic-pr -f src/app.js src/index.ts api/server.go
```

**Limit group size to 5 files:**
```bash
atomic-pr --max-size 5
```

**Use a different repository:**
```bash
atomic-pr --repo /path/to/repo
```

## How It Works

1. **CODEOWNERS Detection**: The tool searches for a CODEOWNERS file in standard locations:
   - `CODEOWNERS`
   - `.github/CODEOWNERS`
   - `.gitlab/CODEOWNERS`
   - `docs/CODEOWNERS`

2. **File Grouping**: Files are grouped by their owners according to CODEOWNERS rules:
   - Files with the same owner(s) are grouped together
   - Files with multiple owners form their own groups
   - Files without owners are grouped separately

3. **Size Limiting**: If the `--max-size` option is provided:
   - Groups exceeding the limit are split into smaller chunks
   - Each chunk maintains the same owner information

## Example Output

```
Atomic PR Grouper
=================

Repository: /path/to/repo
Max files per group: 3

Found CODEOWNERS: /path/to/repo/.github/CODEOWNERS
Loaded 6 CODEOWNERS rules

Found 8 changed files

Created 3 atomic groups:

Group 1:
  Owners: @team-frontend
  Files (3):
    - src/app.js
    - src/index.ts
    - src/utils.js

Group 2:
  Owners: @team-frontend, @team-design
  Files (1):
    - styles/main.css

Group 3:
  Owners: @team-backend
  Files (2):
    - api/server.go
    - api/handler.go
```

## CODEOWNERS Format

The tool supports standard CODEOWNERS file format:

```
# Pattern followed by one or more owners
*.js @team-frontend
*.css @team-frontend @team-design
/docs/ @team-docs
/api/ @team-backend
```

## License

MIT

