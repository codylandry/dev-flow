<%~ include("../wizards/wizard.md") %>

<% if (it.tool_description) { %>

### User Input

## The user has provided the following description of the task management tool they prefer to use:

## <% it.tool_description %>

You may be able to skip wizard steps if the user has already provided the necessary information. If you can skip steps, please do so and proceed to the next step in the wizard.

<% } %>

### Required Information:

- Preferred task management system (e.g., Jira, Trello, GitHub Issues)
- How the agent system should interact with the task management system (e.g., using an MCP server, CLI, API)
- The system must be tested with a sample task ID to ensure connectivity
- The /dev-flow:config:task-management tool must be called to save the configuration

### Wizard Steps:

- Request users preferred task management system such as jira, trello, github issues, etc.
- Ask how the agent system should interact with the task management system, like using an MCP server, CLI, API, etc. If there is no way to access the task management system, inform the user that they will need to include the task information such as task id, task name, and task description when starting new workflows
- If the task management system can be accessed, ask the user to provide a sample task id to test the connection. If the connection fails (you're unable to retrieve the task information), inform the user that they will need to set up a method to access the task management system, such as an MCP server, CLI, or API.
- When complete, call the /dev-flow:config:task-management mcp tool to save the configuration.
