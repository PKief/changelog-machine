#!/usr/bin/env node
import { run } from '../lib/cli/index.js';
run().catch((error) => {
  console.error(`Error: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
});
