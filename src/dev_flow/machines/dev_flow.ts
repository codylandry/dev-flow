import fs from "fs";
import path from "path";
import {assign, setup, log} from "xstate";

import {WORKSPACE_DIR_PATH} from "../../constants";
import {getNormalizedWorkspaceName, initializeWorkspace} from "../../workspace";
import {DevFlowContext, DevFlowOutput} from "../types";


export const devFlowMachine = setup({
  types: {
    context: {} as DevFlowContext,
    input: {} as Partial<DevFlowContext>,
    output: {} as DevFlowOutput
  },
  actions: {
    stopForAgentResponse: ({self}) => {
      self.stop();
    },
    assignPromptStep: assign(({context}, params: { step: string }) => ({
      ...context,
      prompt: params.step
    })),
    updateStateContext: ({context}) => {
      const stateFilePath = path.join(context.workspacePath, "state.json");
      const stateJson = JSON.parse(fs.readFileSync(stateFilePath).toString('utf-8'));
      stateJson.context = context;
      fs.writeFileSync(stateFilePath, JSON.stringify(stateJson, null, 2));
    },
    saveCheckpoint: ({context, self}) => {
      if (!context.workspacePath) {
        console.warn("Cannot save checkpoint: workspace path is not set");
        return;
      }

      const snapshot = self.getPersistedSnapshot();
      const stateFilePath = path.join(context.workspacePath, "state.json");
      fs.writeFileSync(stateFilePath, JSON.stringify(snapshot, null, 2));
    },
    setupWorkspace: assign(({context}) => {
      if (!context.workspaceName) {
        throw new Error("Workspace name is required");
      }

      console.log(`Workspace setup complete, prompt: ${context.prompt}`);

      return {
        ...context,
        workspacePath: initializeWorkspace(context.workspaceName)
      };
    }),
  },
  guards: {
    shouldPromptAgent: ({context}, params: { prompt: string }) => {
      console.log('shouldPromptAgent check', {currentPrompt: context.prompt, paramPrompt: params.prompt});
      return context.prompt !== params.prompt;
    },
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

      return !stateFileExists;
    },
    workspaceIsInitialized: ({context}) => {
      // Logic to check if the workspace is initialized
      return !!context.workspacePath;
    },
  },
}).createMachine({
  id: "dev-flow",
  initial: "initialization",
  context: ({input}) => ({
    workspacePath: input?.workspacePath ?? null,
    workspaceName: input?.workspaceName ?? null,
    prompt: '',
  }),
  states: {
    initialization: {
      after: {
        0: [
          {
            guard: "ensureIsNewWorkflow",
            target: "initializingWorkspace",
          },
        ]
      },
    },
    initializingWorkspace: {
      entry: ["setupWorkspace"],
      after: {
        0: [{target: "researching"}]
      }
    },
    researching: {
      after: {
        0: [
          {
            guard: {type: 'shouldPromptAgent', params: {prompt: './machine_prompts/researching.md'}},
            actions: [
              {type: 'assignPromptStep', params: {step: './machine_prompts/researching.md'}},
            ],
            target: "waitingForAgentResponse",
          }
        ]
      },
      provideContext: {
        target: "planning",
      },
    },
    planning: {
      after: {
        0: [
          {
            actions: [
              {type: 'assignPromptStep', params: {step: './machine_prompts/planning.md'}}
            ],
          }
        ]
      },
    },
    waitingForAgentResponse: {
      entry: "updateStateContext",
      type: "final",
    },
  },
  output: ({context}) => ({
    prompt: context.prompt,
    workspaceName: context.workspaceName,
    workspacePath: context.workspacePath,
  })
});
