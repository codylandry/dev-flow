import fs from "fs";
import path from "path";
import {AnyMachineSnapshot, createActor, Snapshot, toPromise} from "xstate";

import {WORKSPACE_DIR_PATH} from "../constants";
import {devFlowMachine} from "./machines/dev_flow";
import {DevFlowOutput} from "./types";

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

  const subscription = actor.subscribe((state) => {
    console.log(`
    ################################################################################################################
    Current state: ${JSON.stringify(state, null, 2)}
    ################################################################################################################
    `);

    if (state.status !== 'done' && state.context.workspacePath) {
      saveState(state.context.workspacePath, state);
    }
  });

  actor.start();
  actor.send({ type: event, ...eventData });

  await toPromise(actor);
  subscription.unsubscribe();
  console.log(`Dev flow reached a state that requires user input`);
  return actor.getSnapshot();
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

  const subscription = actor.subscribe((state) => {
    console.log(`
    ################################################################################################################
    Current state: ${JSON.stringify(state, null, 2)}
    ################################################################################################################
    `);

    if (state.status !== 'done' && state.context.workspacePath) {
      saveState(state.context.workspacePath, state);
    }
  });

  actor.start();
  await toPromise(actor);

  subscription.unsubscribe();
  console.log(`Dev flow reached a state that requires user input`);
  return actor.getSnapshot();
}

function normalizeWorkspaceName(workspaceName: string): string {
  return workspaceName.toLowerCase().replace(/\s+/g, "-");
}

async function saveState(workspacePath: string, state: Snapshot<unknown>) {
  // save the state to state.json
  const stateFilePath = path.join(workspacePath, "state.json");
  fs.writeFileSync(stateFilePath, JSON.stringify(state, null, 2));
}