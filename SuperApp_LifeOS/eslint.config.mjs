import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const eslintConfig = [...nextCoreWebVitals, ...nextTypescript, {
  rules: {
    // ---------------------------------------------------------------------
    // Réarmement progressif du lint (Phase 1) :
    //  - « error » : règles non ambiguës — la CI casse si elles sont violées ;
    //  - « warn »  : règles d'hygiène — visibles mais non bloquantes le
    //    temps de rembourser la dette ; à promouvoir en « error » quand
    //    elles retombent à zéro ;
    //  - « off »   : dette encore trop lourde (à réarmer dans un 2e temps,
    //    voir LIFEOS_INSTRUCTIONS_IA_CODEUR.md).
    // ---------------------------------------------------------------------

    // Erreurs (bloquantes) — jamais acceptable en production
    "no-debugger": "error",
    "no-unreachable": "error",

    // Avertissements (dette visible, non bloquante)
    "prefer-const": "warn",
    "no-case-declarations": "warn",
    "no-fallthrough": "warn",
    "no-redeclare": "warn",
    "@typescript-eslint/no-unused-vars": [
      "warn",
      { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
    ],

    // TypeScript — dette trop lourde pour l'instant (off)
    "@typescript-eslint/no-explicit-any": "off",
    "@typescript-eslint/no-non-null-assertion": "off",
    "@typescript-eslint/ban-ts-comment": "off",
    "@typescript-eslint/prefer-as-const": "off",
    "@typescript-eslint/no-unused-disable-directive": "off",

    // React — dette trop lourde pour l'instant (off)
    "react-hooks/exhaustive-deps": "off",
    "react-hooks/purity": "off",
    "react/no-unescaped-entities": "off",
    "react/display-name": "off",
    "react/prop-types": "off",
    "react-compiler/react-compiler": "off",

    // Next.js (off — usages assumés dans les vues natives/webview)
    "@next/next/no-img-element": "off",
    "@next/next/no-html-link-for-pages": "off",

    // Général (off)
    "no-unused-vars": "off",
    "no-console": "off",
    "no-empty": "off",
    "no-irregular-whitespace": "off",
    "no-mixed-spaces-and-tabs": "off",
    "no-undef": "off",
    "no-useless-escape": "off",
  },
}, {
  ignores: [
    "node_modules/**",
    ".next/**",
    "out/**",
    "build/**",
    "android/**",
    "next-env.d.ts",
    "examples/**",
    "skills",
  ]
}];

export default eslintConfig;
