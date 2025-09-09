import { randomUUID } from "crypto";
import { FastMCP } from "fastmcp";
import { z } from "zod";

import { render } from "./templates";
import {getMetaValue, progressDevFlow, startDevFlow} from "./dev_flow";

const server = new FastMCP({
  name: "Addition",
  version: "1.0.0",
  roots: {
    enabled: true,
  },
  authenticate: async (message) => {
    // Whatever you return here will be accessible in the `context.session` object.
    return {
      id: randomUUID(),
      message,
    };
  },
});

// // Configure task management tooling
// server.addTool({
//   name: "config:task-management",
//   annotations: {
//     openWorldHint: false, // This tool doesn't interact with external systems
//     readOnlyHint: false, // This tool doesn't modify anything
//     title: "Config: Task Management",
//   },
//   description: "Configure task management tooling",
//   execute: async (args) => {
//     // TODO: Save in DB or file system
//     return `The task management tool is set to ${args.tool} with access method ${args.access_method}. Usage note: ${args.usage_note}`;
//   },
//   parameters: z.object({
//     tool: z
//       .string()
//       .describe(
//         "The task management tool of choice for the user such as Jira, Trello, github issues, asana, none etc.",
//       ),
//     access_method: z
//       .string()
//       .describe(
//         "The access method for the task management tool such as MCP server, API, CLI",
//       ),
//     usage_note: z
//       .string()
//       .describe(
//         "Notes on how to properly use the task management tool such as CLI reference commands, MCP tools, API endpoints, etc.'",
//       ),
//   }),
// });

server.addTool({
  name: "start-workflow",
  annotations: {
    openWorldHint: false, // This tool doesn't interact with external systems
    readOnlyHint: true, // This tool doesn't modify anything
    title: "Start the workflow",
  },
  parameters: z.object({
    project_context: z
      .string()
      .describe("Ticket number and/or explanation of the task"),
    workspace_name: z
      .string()
      .describe("A short name for the project or task at hand, usually the ticket number or else a 3-5 word short name"),
  }),
  description: "Start the dev flow process",
  execute: async ({workspace_name}) => {
    const state = await startDevFlow(workspace_name);
    return getMetaValue(state, 'prompt') || "The workflow has completed.";
  }
})

// tool that allows agent to send project context and requirements.  uses progressDevFlow function
server.addTool({
  name: "provide-context",
  annotations: {
    openWorldHint: false, // This tool doesn't interact with external systems
    readOnlyHint: true, // This tool doesn't modify anything
    title: "Provide Context",
  },
  parameters: z.object({
    workspace_name: z
      .string(),
    context: z
      .string()
      .describe("The project context, requirements, and any other relevant information"),
  }),
  description: "Provide project context and requirements to the dev flow",
  execute: async ({ context, workspace_name }) => {
    const newState = await progressDevFlow(workspace_name, "provideContext", { context });
    return getMetaValue(newState, 'prompt') || "The workflow has completed.";
  }
});

//
// server.addResource({
//   async load() {
//     return {
//       text: "Example log content",
//     };
//   },
//   mimeType: "text/plain",
//   name: "Application Logs",
//   uri: "file:///logs/app.log",
// });

// Start a new dev-flow
server.addPrompt({
  name: "new",
  arguments: [
    {
      description: "Ticket number and/or explanation of the task",
      name: "project_context",
      required: true,
    },
  ],
  description: "Start a new dev-flow",
  load: async ({ project_context }) => {
    return render("./prompts/new_workflow.md", { project_context });
  },
});

server.addPrompt({
  name: "debug:context",
  description: "Debug: return context",
  load: async (args, context) => {
    const session = server.sessions[0];
    const clientCapabilities = session?.clientCapabilities || {};
    const roots = session?.roots || {};
    const value = JSON.stringify(
      { args, context, session, clientCapabilities, roots },
      null,
      2,
    );
    return "Display the following as-is: " + value;
  },
});

// start task management wizard
server.addPrompt({
  name: "config:task-management",
  arguments: [
    {
      description:
        "The tool you prefer to use for task management, such as Jira, Trello, GitHub Issues, Asana, etc. and how to use it (MCP, CLI, API, etc.) and any notes you want to add.",
      name: "tool_description",
      required: false,
    },
  ],
  description: "Set up task management tooling for dev-flow",
  load: async ({ tool_description }) => {
    return render("./wizards/config_task_management.md", {
      tool_description: tool_description?.trim(),
    });
  },
});

// server.start({
//   transportType: "stdio",
// });

server.start({
  transportType: "httpStream",
  httpStream: {
    port: 8080,
  },
});
