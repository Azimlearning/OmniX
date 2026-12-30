import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Other people's code: cloned sources, the ported OpenCut and MotionForge code, and the tour engine.
    "vendor/**",
    "engines/**",
    "reference/**",
    "ditto.site/**",
    "components/video/opencut/**",
    "components/video/motionforge/**",
    "public/**",
  ]),
  {
    rules: {
      // Pictures here are previews made in the browser, which next/image cannot optimise.
      "@next/next/no-img-element": "off",
      // Provider answers are loosely typed at the edge, so this is a nudge and not a failure.
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
]);

export default eslintConfig;
