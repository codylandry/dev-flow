import { Eta } from 'eta';
import path from 'path';
import { dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const templates = new Eta({ views: path.join(__dirname, "templates") });

export const render = templates.render.bind(templates);
