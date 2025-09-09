import fs from "fs";
import path from "path";
import {AnyMachineSnapshot, createActor, Snapshot} from "xstate";

import {WORKSPACE_DIR_PATH} from "../constants";
import {devFlowMachine} from "./machines/dev_flow";

/**
 * Helper to get meta values from a machine snapshot
 *
 * @param snapshot {AnyMachineSnapshot}
 * @param metaKey
 */
export function getMetaValue(snapshot: AnyMachineSnapshot, metaKey: string) {
  const meta = snapshot.getMeta();
  return meta[`dev-flow.${snapshot.value}`]?.[metaKey]
}

export async function progressDevFlow(workspaceName: string, event: string, eventData?: any): Promise<AnyMachineSnapshot> {
  const normalizedWorkspaceName = normalizeWorkspaceName(workspaceName);

  console.log(`Progressing dev flow for workspace: ${normalizedWorkspaceName} with event: ${event}`);

  const workspacePath = path.join(WORKSPACE_DIR_PATH, normalizedWorkspaceName);
  const stateFilePath = path.join(workspacePath, "state.json");

  if (!fs.existsSync(stateFilePath)) {
    throw new Error(`No existing workflow found for workspace "${normalizedWorkspaceName}". Please start a new workflow first.`);
  }

  const stateData = fs.readFileSync(stateFilePath, "utf-8");
  const initialState = JSON.parse(stateData) as AnyMachineSnapshot;

  const actor = createActor(devFlowMachine, {
    input: {
      workspaceName: normalizedWorkspaceName,
      workspacePath
    },
    snapshot: initialState
  });

  let previousState = actor.getSnapshot();
  const initialStateValue = previousState?.value;
  const initialPrompt = getMetaValue(previousState, 'prompt');
  const machineIsWaitingForInput = new Promise<AnyMachineSnapshot>((resolve) => {
    const subscription = actor.subscribe((state) => {
      const currentStateValue = state.value;

      saveState(state.context.workspacePath!, state);

      const stateChanged = initialStateValue !== currentStateValue;
      const newStatePrompt = getMetaValue(state, 'prompt') !== undefined;
      const promptChanged = initialPrompt !== newStatePrompt;
      const machineIsDone = state.status === 'done';

      // waits for next state with a prompt, signifying that we need to ask the agent something
      if (machineIsDone || stateChanged && newStatePrompt) {
        // stop listening to state changes
        subscription.unsubscribe();
        // we only progress the state machine to the next point where we need input from the agent
        actor.stop();
        return resolve(state);
      }

      previousState = state;
    });
  });

  actor.start();
  actor.send({ type: event, ...eventData });

  return await machineIsWaitingForInput;
}

/**
 * Starts a new development flow by creating and starting an actor from the devFlowMachine.
 * It listens for state changes and resolves when the machine reaches a state that requires user input.
 *
 * @param workspaceName {string} - The name of the workspace to be used in the development flow.
 * @returns {Promise<AnyMachineSnapshot>} - A promise that resolves with the machine's state when it requires user input.
 */
export async function startDevFlow(workspaceName: string): Promise<AnyMachineSnapshot> {
  const actor = createActor(devFlowMachine, {
    input: {
      workspaceName,
      workspacePath: null
    },
  });

  console.log(`Starting new dev flow for workspace: ${workspaceName}`);

  const machineIsWaitingForInput = new Promise<AnyMachineSnapshot>((resolve) => {
    let previousState = actor.getSnapshot();
    console.log('Initial state:', previousState.value);
    const subscription = actor.subscribe((state) => {
      const previousStateValue = previousState?.value;
      const currentStateValue = state.value;

      console.log(`${previousStateValue}->${currentStateValue}`);

      saveState(state.context.workspacePath!, actor.getPersistedSnapshot());

      // const stateChanged = previousStateValue !== currentStateValue;
      const newStatePrompt = getMetaValue(state, 'prompt') !== undefined;
      const machineIsDone = state.status === 'done';

      console.log( 'New state prompt:', newStatePrompt, 'Machine is done:', machineIsDone);

      // waits for next state with a prompt, signifying that we need to ask the agent something
      if (machineIsDone ||  newStatePrompt) {
        // stop listening to state changes
        subscription.unsubscribe();
        // we only progress the state machine to the next point where we need input from the agent
        actor.stop();
        return resolve(state);
      }

      previousState = state;
    });
  });

  actor.start();

  return await machineIsWaitingForInput;
}

function normalizeWorkspaceName(workspaceName: string): string {
  return workspaceName.toLowerCase().replace(/\s+/g, "-");
}

async function saveState(workspacePath: string, state: Snapshot<unknown>) {
  // save the state to state.json
  const stateFilePath = path.join(workspacePath, "state.json");
  fs.writeFileSync(stateFilePath, JSON.stringify(state, null, 2));
}