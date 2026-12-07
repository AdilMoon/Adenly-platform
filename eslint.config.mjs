import js from '@eslint/js';
import globals from 'globals';
export default [js.configs.recommended,{files:['dist/**/*.mjs','scripts/**/*.mjs','worker/**/*.mjs','server/**/*.mjs','backend/**/*.mjs','frontend/**/*.mjs'],languageOptions:{globals:{...globals.browser,...globals.node,__ASSETS__:'readonly'}},rules:{'no-unused-vars':['error',{args:'none',caughtErrors:'none'}]}},{ignores:['node_modules/**']}];
