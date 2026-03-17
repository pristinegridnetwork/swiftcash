import nextConfig from "eslint-config-next";

const eslintConfig = [
  ...nextConfig,
  {
    ignores: ["node_modules/**"],
    rules: {
      // Allow setState in useEffect for direct localStorage reads (no async, no external system)
      "react-hooks/set-state-in-effect": "off",
      // Allow calling store helper functions during render (pure reads from localStorage)
      "react/no-impure-component": "off",
    },
  },
];

export default eslintConfig;
