import js from '@eslint/js';
import globals from 'globals';
export default [js.configs.recommended,{files:['dist/**/*.mjs','scripts/**/*.mjs'],languageOptions:{globals:{...globals.browser,...globals.node}},rules:{'no-unused-vars':['error',{args:'none',caughtErrors:'none'}]}},{ignores:['node_modules/**']}];
