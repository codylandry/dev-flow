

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


Explain your role and how you will help with this task
