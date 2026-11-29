import { useEffect, useState } from "react";

export type SiteTheme = "light" | "dark";

const read = (): SiteTheme =>
  document.documentElement.classList.contains("dark") ? "dark" : "light";

/** Follows the docs site's theme, which Fumadocs sets as a class on `<html>`. */
export function useSiteTheme(): SiteTheme {
  const [theme, setTheme] = useState<SiteTheme>("dark");

  useEffect(() => {
    const root = document.documentElement;
    setTheme(read());
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return theme;
}
