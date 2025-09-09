<%~ include("../wizards/wizard.md") %>

<% if (it.context_description) { %>

### User Input

## The user has provided the following description of the context source they want to add:

## <% it.context_description %>

You may be able to skip wizard steps if the user has already provided the necessary information. If you can skip steps, please do so and proceed to the next step in the wizard.

<% } %>

### Required Information:

- Context source name (e.g., "jira", "github-issues", "trello", "documentation")
- Description of the context source including how to access it (e.g., using an MCP server, CLI, API, local files)
- If applicable, test connectivity with a sample identifier
- The /dev-flow:add-context-source tool must be called to save the configuration

### Wizard Steps:

- Request the name and type of context source the user wants to add (e.g., jira, trello, github issues, documentation system, etc.)
- Ask how the agent system should access this context source (e.g., using an MCP server, CLI, API, local files, etc.)
- If the context source is accessible programmatically, ask for a sample identifier to test connectivity
- If the connection test fails, inform the user they may need to set up proper access methods
- When complete, call the /dev-flow:add-context-source mcp tool to save the configuration.

### Final Step

Invoke the mcp tool /dev-flow:add-context-source with the context source name and description the user has provided.