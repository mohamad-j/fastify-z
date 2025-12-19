#!/usr/bin/env node

import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { build } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, '..');

// Parse arguments - npm passes everything after -- as separate args
const args = process.argv.slice(2);
let libName;

// Check for --name=libName format
const nameArg = args.find(arg => arg.startsWith('--name='));
if (nameArg) {
  libName = nameArg.split('=')[1];
}

// If not found, try checking for environment or positional args
if (!libName) {
  libName = process.env.LIB_NAME || args[0];
}

if (!libName) {
  console.error('❌ Error: Library name is required');
  console.error('Usage: npm run build:lib -- --name=libName');
  console.error('Example: npm run build:lib -- --name=utils');
  process.exit(1);
}

// Verify library exists
const libPath = path.join(projectRoot, 'src', 'libs', libName);
if (!fs.existsSync(libPath)) {
  console.error(`❌ Error: Library not found at src/libs/${libName}`);
  console.error('Please create your library first:');
  console.error(`  - Create folder: src/libs/${libName}/`);
  console.error(`  - Create entry file: src/libs/${libName}/index.js`);
  process.exit(1);
}

const indexPath = path.join(libPath, 'index.js');
if (!fs.existsSync(indexPath)) {
  console.error(`❌ Error: Library entry point not found at src/libs/${libName}/index.js`);
  process.exit(1);
}

console.log(`🔨 Building library: ${libName}`);
console.log(`📁 Source: src/libs/${libName}/`);
console.log(`📦 Output: backend/public/libs/${libName}/`);

// Set environment variables for Vite
process.env.VITE_LIB_MODE = 'true';
process.env.VITE_LIB_NAME = libName;
process.env.NODE_ENV = 'production';

// Dynamically import and call vite build configuration
// We need to import the vite config to get the library configuration
const vitePath = `file://${path.join(projectRoot, 'vite.config.js')}`;
import(vitePath).then(async (configModule) => {
  try {
    // Call vite build with the config
    await build();
    console.log(`\n✅ Library built successfully: ${libName}`);
    console.log(`📦 Output directory: backend/public/libs/${libName}/`);
  } catch (error) {
    console.error(`\n❌ Build failed:`, error.message);
    process.exit(1);
  }
}).catch((error) => {
  console.error('❌ Failed to load Vite config:', error.message);
  process.exit(1);
});
