import { randomUUID } from "crypto";
import { FastMCP } from "fastmcp";
import { z } from "zod";

import { render } from "./templates";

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

// Configure task management tooling
server.addTool({
  name: "config:task-management",
  annotations: {
    openWorldHint: false, // This tool doesn't interact with external systems
    readOnlyHint: false, // This tool doesn't modify anything
    title: "Config: Task Management",
  },
  description: "Configure task management tooling",
  execute: async (args) => {
    // TODO: Save in DB or file system
    return `The task management tool is set to ${args.tool} with access method ${args.access_method}. Usage note: ${args.usage_note}`;
  },
  parameters: z.object({
    tool: z
      .string()
      .describe(
        "The task management tool of choice for the user such as Jira, Trello, github issues, asana, none etc.",
      ),
    access_method: z
      .string()
      .describe(
        "The access method for the task management tool such as MCP server, API, CLI",
      ),
    usage_note: z
      .string()
      .describe(
        "Notes on how to properly use the task management tool such as CLI reference commands, MCP tools, API endpoints, etc.'",
      ),
  }),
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

server.start({
  transportType: "stdio",
});
