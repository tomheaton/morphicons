import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/server.ts", "src/http.ts", "src/bin.ts"],
  platform: "neutral",
  target: "es2023",
  dts: true,
});
