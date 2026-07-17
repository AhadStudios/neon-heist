/**
 * Convert vanilla window.NEON scripts into ES modules under lib/game.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'vanilla-backup', 'js');
const outDir = path.join(root, 'lib', 'game');

const files = [
  'config.js',
  'collision.js',
  'input.js',
  'audio.js',
  'particles.js',
  'difficulty.js',
  'weapons.js',
  'level-generator.js',
  'levels.js',
  'player.js',
  'guard.js',
  'hacking.js',
  'ui.js',
  'game.js'
];

fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(
  path.join(outDir, 'neon.js'),
  `/** Shared mutable namespace (compat with vanilla NEON.* code). */\nconst NEON = {};\nexport default NEON;\n`
);

for (const file of files) {
  let code = fs.readFileSync(path.join(srcDir, file), 'utf8');

  // Remove window bootstrap
  code = code.replace(/window\.NEON\s*=\s*window\.NEON\s*\|\|\s*\{\};\s*/g, '');

  // Prefix import
  const header =
    `import NEON from "./neon.js";\n` +
    (file === 'game.js'
      ? `import "./config.js";\nimport "./collision.js";\nimport "./input.js";\nimport "./audio.js";\nimport "./particles.js";\nimport "./difficulty.js";\nimport "./weapons.js";\nimport "./level-generator.js";\nimport "./levels.js";\nimport "./player.js";\nimport "./guard.js";\nimport "./hacking.js";\nimport "./ui.js";\n`
      : file === 'config.js'
        ? ''
        : `import "./config.js";\n`);

  // Extra side-effect imports for files that need peers loaded
  let extra = '';
  if (file === 'collision.js') extra = '';
  if (file === 'level-generator.js') extra = `import "./difficulty.js";\nimport "./collision.js";\n`;
  if (file === 'levels.js') extra = `import "./difficulty.js";\nimport "./level-generator.js";\n`;
  if (file === 'weapons.js') extra = `import "./collision.js";\n`;
  if (file === 'player.js') extra = `import "./collision.js";\n`;
  if (file === 'guard.js') extra = `import "./collision.js";\nimport "./weapons.js";\n`;
  if (file === 'ui.js') extra = `import "./difficulty.js";\n`;
  if (file === 'input.js') extra = '';
  if (file === 'hacking.js') extra = '';
  if (file === 'difficulty.js') extra = '';

  if (file === 'game.js') {
    // Remove auto-boot at bottom
    code = code.replace(
      /\/\*\s*-+\s*Boot\s*-+\s*\*\/\s*document\.addEventListener\('DOMContentLoaded'[\s\S]*$/m,
      ''
    );
    code += `\nexport { NEON };\nexport default NEON.Game;\n`;
  } else if (file === 'config.js') {
    code += `\nexport { NEON };\nexport default NEON;\n`;
  } else {
    code += `\nexport { NEON };\nexport default NEON;\n`;
  }

  const out = `${header}${extra}${code}`;
  fs.writeFileSync(path.join(outDir, file), out);
  console.log('wrote', file);
}

// storage.js re-export helper
fs.writeFileSync(
  path.join(outDir, 'storage.js'),
  `import NEON from "./neon.js";\nimport "./config.js";\n\nexport function loadGameProgress() {\n  return NEON.Storage.load();\n}\n\nexport function saveGameProgress(progress) {\n  NEON.Storage.save(progress);\n  return progress;\n}\n\nexport function resetGameProgress() {\n  return NEON.Storage.resetProgress();\n}\n\nexport function updateGameProgress(partial) {\n  return NEON.Storage.update(partial);\n}\n\nexport { NEON };\n`
);

// camera.js re-export SecurityCamera from guard (requested structure)
fs.writeFileSync(
  path.join(outDir, 'camera.js'),
  `import "./guard.js";\nimport NEON from "./neon.js";\n\nexport const SecurityCamera = NEON.SecurityCamera;\nexport default NEON.SecurityCamera;\n`
);

// ui-events.js - thin event helper
fs.writeFileSync(
  path.join(outDir, 'ui-events.js'),
  `/** Simple pub/sub for React bridge. */\nexport function createUIEventBus() {\n  const listeners = {};\n  return {\n    on(event, fn) {\n      listeners[event] = fn;\n    },\n    emit(event, payload) {\n      if (listeners[event]) listeners[event](payload);\n    },\n    off(event) {\n      delete listeners[event];\n    }\n  };\n}\n`
);

console.log('done');
