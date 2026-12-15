// Run from this directory with esbuild and three available in the module search path.
const esbuild = require('esbuild');
const {dirname, resolve} = require('node:path');
const base = resolve(dirname(require.resolve('three')), '..', '..');
const result = esbuild.buildSync({
  entryPoints: ['src/main.ts'], outdir: '.', bundle: true, splitting: true,
  format: 'esm', nodePaths: [base], target: 'es2020', minify:true, legalComments:'inline',
  chunkNames: 'studio-[hash]', metafile:true, charset:'utf8'
});
console.log(Object.keys(result.metafile.outputs).join(' '));
