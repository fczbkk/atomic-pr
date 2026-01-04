# atomic-pr

Tool for creating atomic PRs for large changes.

## Overview

`atomic-pr` is a CLI tool that helps you break down large changesets into smaller, more manageable pull requests. It intelligently groups changed files based on CODEOWNERS and allows you to further split groups by a maximum file count.

## Prerequisites

- **Git**: The tool requires Git to be installed
- **GitHub CLI** (`gh`): Required only if you want to create pull requests (for `--action draft` or `--action pr`)
  - Install from: https://cli.github.com/
  - Must be authenticated: Run `gh auth login` before using PR creation features

## Installation

```bash
npm install -g @fczbkk/atomic-pr
```

Or use locally in a project:

```bash
npm install --save-dev @fczbkk/atomic-pr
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
- `-a, --action <mode>` - Action to perform after grouping:
  - `dry-run` (default) - Display groups without creating PRs
  - `draft` - Create draft pull requests
  - `pr` - Create pull requests ready for review
- `--message <text>` - PR description message (required for `draft` and `pr` actions, will prompt if not provided)
- `--title <text>` - PR title to use for all PRs (if not provided, a default title will be generated). Takes precedence over titles extracted from `--message-file`
- `--message-file <path>` - Path to a markdown file containing the PR message. If the file contains a level 1 heading (`# Title`), it will be used as the PR title (unless `--title` is also provided). Takes precedence over `--message` for the description
- `-b, --branch-prefix <prefix>` - Custom branch name prefix (default: `atomic-pr`)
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

**Create draft PRs with a custom message:**
```bash
atomic-pr --action draft --message "Refactoring to improve code quality"
```

**Create PRs with a custom title:**
```bash
atomic-pr --action draft --title "Code Refactoring" --message "Various improvements"
```

**Create PRs using a markdown file:**
```bash
atomic-pr --action draft --message-file ./PR_TEMPLATE.md
```

Example markdown file (`PR_TEMPLATE.md`):
```markdown
# Refactoring to Improve Code Quality

This PR refactors the codebase to improve:
- Code readability
- Performance
- Maintainability
```

The title "Refactoring to Improve Code Quality" will be extracted from the level 1 heading, and the rest will be used as the PR description.

**Create PRs ready for review (interactive message prompt):**
```bash
atomic-pr --action pr
# You will be prompted to enter a PR description
```

**Use a custom branch prefix:**
```bash
atomic-pr --action draft --message "Refactoring" --branch-prefix feature/refactor
# Creates branches like: feature/refactor/1704398829123-a1b2c3d
```

**Dry run to preview groups (default behavior):**
```bash
atomic-pr
# or explicitly:
atomic-pr --action dry-run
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

4. **Pull Request Creation**: Based on the `--action` option:
   - **dry-run** (default): Only displays the groups without creating any PRs
   - **draft**: Creates draft PRs for each group
   - **pr**: Creates regular PRs ready for review
   
   When creating PRs:
   - Each group gets its own branch and pull request
   - Branch names follow the pattern: `<prefix>/<timestamp>-<random>` (e.g., `atomic-pr/1704398829123-a1b2c3d`)
   - The prefix can be customized using the `--branch-prefix` option (default: `atomic-pr`)
   - PR titles can be customized using `--title`, or auto-generated with group number and owners
   - PR titles can also be extracted from a markdown file using `--message-file` (from level 1 heading)
   - All PRs use the same description message (provided via `--message`, `--message-file`, or interactive prompt)
   - Requires GitHub CLI (`gh`) to be installed and authenticated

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

