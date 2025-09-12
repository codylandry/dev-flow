import { describe, expect, it, vi } from "vitest";
import { createActor, assign } from "xstate";

import { devFlowMachine } from "./dev_flow";

// Mock the workspace module
vi.mock("../workspace", () => ({
  initializeWorkspace: vi.fn((name: string) => `/mock/workspace/${name}`),
}));

describe("DevFlow State Machine", () => {
  it("should have correct initial context and machine properties", () => {
    const actor = createActor(devFlowMachine, { input: {} });
    const snapshot = actor.getSnapshot();

    // Test initial context values
    expect(snapshot.context.workspaceName).toBeNull();
    expect(snapshot.context.workspacePath).toBeNull();

    // Test machine structure
    expect(devFlowMachine.id).toBe("dev-flow");
  });

  it("should initialize the workspace", () => {
    // Create a machine with mocked setupWorkspace to avoid errors
    const testMachine = devFlowMachine.provide({
      actions: {
        setupWorkspace: assign(({ context }) => {
          if (context.workspaceName) {
            return {
              ...context,
              workspacePath: `/mock/workspace/${context.workspaceName}`
            };
          }
          return context;
        }),
        saveCheckpoint: ({ context }) => {
          if (context.workspacePath) {
            console.log("Checkpoint saved");
          }
        },
      },
    });

    const actor = createActor(testMachine, {
      input: {
        workspaceName: "Test Project",
        workspacePath: null,
      },
    });
    actor.start();

    // Since the machine transitions automatically, we can check the context after starting
    const snapshot = actor.getSnapshot();

    expect(snapshot.context.workspacePath).toBe("/mock/workspace/Test Project");
  });
});
