<%~ include("../roles/manager.md") %>

## User Input

<% if (it.project_context) { %>
You have provided the following project context:

---

<% it.project_context %>

---

<% } else { %>
<%~ include("../wizards/initial_context.tpl.md") %>
<% } %>

## Create a Workflow

Invoke the /dev-flow:start-workflow mcp tool

