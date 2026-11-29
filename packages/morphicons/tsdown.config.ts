import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/icons.ts", "src/metadata.ts", "src/react.tsx"],
  platform: "neutral",
  target: "es2023",
  dts: true,
});
