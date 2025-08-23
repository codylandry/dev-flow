import {createMachine} from 'xstate';

import {initializeWorkspace} from '../workspace';

// context type definition

interface DevFlowContext {
  workspaceName: null | string;
  workspacePath: null | string;
}

export const devFlowMachine = createMachine({
    id: 'dev-flow',
    initial: 'initialization',
    context: {
      workspacePath: null,
      workspaceName: null,
    } as DevFlowContext,
    states: {
      initialization: {
        on: {
          always: [
            {
              guard: 'isNewWorkflow',
              target: 'initializeWorkspace'
            },
            {
              guard: 'workspaceIsInitialized',
              target: 'gatherRequirements'
            }
          ],
        },
      },
      initializeWorkspace: {
        entry: 'setupWorkspace',
        on: {
          always: ''
        }
      },
    }
  },
  {
    actions: {
      setupWorkspace: (context, event) => {
        if (!context.workspaceName) {
          throw new Error('Workspace name is required');
        }

        context.workspacePath = initializeWorkspace(context.workspaceName);
      }
    },
    guards: {
      isNewWorkflow: ({context}) => {
        // Logic to determine if it's a new workflow
        return !context.workspacePath;
      },
      workspaceIsInitialized: ({context}) => {
        // Logic to check if the workspace is initialized
        return !!context.workspacePath;
      }
    }
  });