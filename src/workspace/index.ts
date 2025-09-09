import fs from "fs";
import path from "path";

import { WORKSPACE_DIR_PATH } from "../constants";
import { render } from "../templates";

export function getNormalizedWorkspaceName(workspaceName: string): string {
  return workspaceName.toLowerCase().replace(/\s+/g, "-");
}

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
  const normalizedWorkspaceName = getNormalizedWorkspaceName(workspaceName);
  const workspacePath = path.join(WORKSPACE_DIR_PATH, normalizedWorkspaceName);

  fs.mkdirSync(workspacePath, { recursive: true });

  console.log(`Workspace initialized at ${workspacePath}`);

  console.log(`Creating initial files and folders in ${workspacePath}`);
  const contextContent = render("workspace/context.md", { workspaceName });
  fs.writeFileSync(path.join(workspacePath, "context.md"), contextContent);
  fs.mkdirSync(path.join(workspacePath, "logs"), { recursive: true });
  fs.mkdirSync(path.join(workspacePath, "resources"), { recursive: true });
  fs.writeFileSync(path.join(workspacePath, "state.json"), "{}");
  fs.mkdirSync(path.join(workspacePath, "checkpoints"), { recursive: true });
  console.log("Initial files and folders created.");

  return workspacePath;
}
