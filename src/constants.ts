import path from "path";

export const DEVFLOW_DIR_PATH = path.join(
  process.env.HOME || process.env.USERPROFILE || ".",
  ".devflow",
);
export const WORKSPACE_DIR_PATH = path.join(DEVFLOW_DIR_PATH, "workspaces");
export const CONFIG_FILE_PATH = path.join(DEVFLOW_DIR_PATH, "config.json");

