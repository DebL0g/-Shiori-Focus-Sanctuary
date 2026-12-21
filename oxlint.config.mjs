import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cloudflare],
  options: {
    // Pure vanilla JS Electron app (no TypeScript compiler or tsconfig)
    typeAware: false,
    typeCheck: false,
  },
  ignorePatterns: [
    "node_modules/**",
    "dist/**",
    "My Shiori/**",
    "exports/**",
    ".gemini/**",
    ".impeccable/**",
  ],
  env: {
    browser: true,
    node: true,
    es2024: true,
  },
  globals: {
    YT: "readonly",
  },
  rules: {
    // Electron CommonJS main/preload and console diagnostics
    "import/no-commonjs": "off",
    "typescript/no-require-imports": "off",
    "no-console": "off",

    // Type-aware rules require a TypeScript project
    "typescript/unbound-method": "off",
    "typescript/no-misused-promises": "off",
    "typescript/no-floating-promises": "off",
    "typescript/switch-exhaustiveness-check": "off",
    "typescript/use-unknown-in-catch-callback-variable": "off",
    "typescript/no-unsafe-type-assertion": "off",
    "typescript/no-unnecessary-type-assertion": "off",

    // Deliberate Shiori style choices (keeps single-line guards & silent optional fallbacks concise)
    curly: "off",
    "no-empty": "off",
    "unicorn/numeric-separators-style": "off",
    "unicorn/prefer-dom-node-append": "off",
    "unicorn/consistent-function-scoping": "off",
    "unicorn/prefer-string-replace-all": "off",
    "unicorn/prefer-node-protocol": "off",
    "unicorn/catch-error-name": "off",
    "unicorn/prefer-at": "off",
    "unicorn/prefer-number-properties": "off",
    "unicorn/prefer-structured-clone": "off",
  },
});
