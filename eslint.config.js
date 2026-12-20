// ESLint flat config. Style rules follow the Twodsix system's own config, so the code looks the same as Ledger's.
import js from "@eslint/js";
import globals from "globals";

/** Foundry's globals that the module uses (only the Foundry files may use them, see CLAUDE.md). */
const foundryGlobals = {
  game: "readonly",
  foundry: "readonly",
  Hooks: "readonly",
  ui: "readonly",
  CONFIG: "readonly",
  CONST: "readonly",
  ChatMessage: "readonly",
  Roll: "readonly",
  fromUuid: "readonly",
  fromUuidSync: "readonly"
};

export default [
  {
    ignores: ["node_modules/**", "coverage/**", "*.json"]
  },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser, ...foundryGlobals }
    },
    rules: {
      semi: "warn",
      curly: "warn",
      "brace-style": 1,
      indent: ["warn", 2, { SwitchCase: 1 }],
      "no-trailing-spaces": ["error"],
      "eol-last": ["error", "always"],
      "key-spacing": ["error"],
      "no-unused-vars": ["error", { args: "none" }]
    }
  },
  {
    files: ["tests/**/*.js", "*.config.js"],
    languageOptions: { globals: { ...globals.node } }
  }
];
