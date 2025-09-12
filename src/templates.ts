import { Eta } from "eta";
import path from "path";
import { dirname } from "path";
import { fileURLToPath } from "url";

import { getConfig } from "./config_management";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const templates = new Eta({ views: path.join(__dirname, "templates") });

export const render = (templateName: string, data: any = {}) => {
  const context = {
    ...data,
    // inject config into all templates
    config: getConfig()
  };
  
  const result =  templates.render(templateName, context);

  // console.debug(`
  // ################################################################################################
  // Rendering template: ${templateName}
  // Context: ${context}
  // Result: ${result}
  // ################################################################################################`);

  return result;
};
