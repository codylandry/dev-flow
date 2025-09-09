import {assign, createMachine} from "xstate";

import {getNormalizedWorkspaceName, initializeWorkspace} from "../../workspace";
import fs from "fs";
import path from "path";
import {WORKSPACE_DIR_PATH} from "../../constants";
import {DevFlowContext} from "../types";

// context type definition

const EVENT_PROMPTS = {}

export const devFlowMachine = createMachine(
  {
    id: "dev-flow",
    types: {
      context: {} as DevFlowContext,
      input: {} as Partial<DevFlowContext>,
    },
    initial: "initialization",
    context: ({input}) => ({
      workspacePath: input?.workspacePath ?? null,
      workspaceName: input?.workspaceName ?? null,
      eventData: null
    }),
    states: {
      initialization: {
        always: [
          {
            guard: "ensureIsNewWorkflow",
            target: "initializingWorkspace",
          },
        ],
      },
      initializingWorkspace: {
        entry: ["setupWorkspace"],
        always: [{target: "researching"}]
      },
      researching: {
        meta: {
          prompt: "Look up this jira ticket using jira cli and summarize the requirements. Invoke /dev-flow:provide-context with the summary.",
        },
        on: {
          provideContext: {
            target: "planning",
            // save event data to context
            actions: assign({
              eventData: ({event}) => event
            })
          }
        }
      },
      planning: {
        meta: {
          prompt: "Create a detailed plan for implementing the feature or task.",
        },
        always: [{target: "executing"}]
      },
      executing: {
        type: "final",
      }
    },
  },
  {
    actions: {
      setupWorkspace: ({context}: { context: DevFlowContext }) => {
        if (!context.workspaceName) {
          throw new Error("Workspace name is required");
        }

        context.workspacePath = initializeWorkspace(context.workspaceName);
      },
    },
    guards: {
      ensureIsNewWorkflow: ({context}) => {
        // Logic to determine if it's a new workflow
        if (!context.workspaceName) {
          return false;
        }

        const noPathInContext = context.workspaceName && !context.workspacePath;

        if (noPathInContext) {
          return true;
        }

        const stateFilePath = path.join(WORKSPACE_DIR_PATH, getNormalizedWorkspaceName(context.workspaceName), 'state.json');
        const stateFileExists = fs.existsSync(stateFilePath);

        if (stateFileExists) {
          return false;
        }

        return true
      },
      workspaceIsInitialized: ({context}) => {
        // Logic to check if the workspace is initialized
        return !!context.workspacePath;
      },
    },
  },
);
