import * as fs from 'fs';

import {CONFIG_FILE_PATH, DEVFLOW_DIR_PATH} from '../constants';

export function addContextSource(source_name: string, source_description: string) {
  ensureDevFlowConfigFile()
  const config = JSON.parse(fs.readFileSync(CONFIG_FILE_PATH, 'utf-8'));
  config.context_sources = config.context_sources || {};
  config.context_sources[source_name] = {
    name: source_name,
    description: source_description
  };
  fs.writeFileSync(CONFIG_FILE_PATH, JSON.stringify(config, null, 2));
}

export function ensureDevFlowConfigFile() {
  ensureDevFlowDirectories()

  if (!fs.existsSync(CONFIG_FILE_PATH)) {
    const defaultConfig = {
      context_sources: {
        // Add other default context sources here if needed
      }
    };

    fs.writeFileSync(CONFIG_FILE_PATH, JSON.stringify(defaultConfig, null, 2));
  }
}

export function ensureDevFlowDirectories() {
  if (!fs.existsSync(DEVFLOW_DIR_PATH)) {
    fs.mkdirSync(DEVFLOW_DIR_PATH, {recursive: true});
  }
}

export function getConfig() {
  ensureDevFlowConfigFile();
  try {
    return JSON.parse(fs.readFileSync(CONFIG_FILE_PATH, 'utf-8'));
  } catch {
    return {
      context_sources: {}
    };
  }
}
