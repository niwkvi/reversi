// JS lint for the game page. No imports, so it also runs inside the pre-commit environment.
const browser = Object.fromEntries(
  [
    "window",
    "document",
    "location",
    "history",
    "navigator",
    "console",
    "setTimeout",
    "setInterval",
    "clearInterval",
    "WebSocket",
    "URLSearchParams",
  ].map((name) => [name, "readonly"]),
);

export default [
  {
    files: ["src/main/resources/webroot/js/**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "script", globals: browser },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "error",
      "no-redeclare": "error",
      "no-shadow": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-const-assign": "error",
      "no-self-assign": "error",
      "no-cond-assign": "error",
      "no-constant-condition": "error",
      "no-fallthrough": "error",
      "no-empty": "error",
      "use-isnan": "error",
      "valid-typeof": "error",
      eqeqeq: "error",
      "prefer-const": "error",
      "no-var": "error",
    },
  },
];
