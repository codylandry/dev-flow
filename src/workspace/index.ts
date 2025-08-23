import fs from "fs";
import path from "path";

import { render } from "../templates";

const WORKSPACE_DIR = "~/.devflow/workspaces";

/**
 * Initializes a new workspace directory with the specified structure and files.
 *
 * Tree representation of the workspace structure:
 * workspace/
 * ├── context.md      - Project context, notes and resource guide
 * ├── logs/           - Directory for log files
 * ├── resources/      - Directory for additional resources (jira tickets, design docs, slack messages, etc.)
 * ├── state.json      - JSON file to store the state of the workflow (xstate snapshot)
 * └── checkpoints/    - Directory for checkpoint files (snapshots of xstate at particular points in the workflow)
 */
export function initializeWorkspace(workspaceName: string): string {
  const normalizedWorkspaceName = workspaceName
    .toLowerCase()
    .replace(/\s+/g, "-");
  const workspacePath = `${WORKSPACE_DIR}/${normalizedWorkspaceName}`;

  fs.mkdirSync(workspacePath, { recursive: true });

  console.log(`Workspace initialized at ${workspacePath}`);

  console.log(`Creating initial files and folders in ${workspacePath}`);
  const contextContent = render("./workspace/context.md", { workspaceName });
  fs.writeFileSync(path.join(workspacePath, "context.md"), contextContent);
  fs.mkdirSync(path.join(workspacePath, "logs"), { recursive: true });
  fs.mkdirSync(path.join(workspacePath, "resources"), { recursive: true });
  fs.writeFileSync(path.join(workspacePath, "state.json"), "{}");
  fs.mkdirSync(path.join(workspacePath, "checkpoints"), { recursive: true });
  console.log("Initial files and folders created.");

  return workspacePath;
}
