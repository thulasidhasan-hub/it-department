import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

// Public and protected route maps — keep in sync with src/App.tsx
const PUBLIC_ROUTES = ["/", "/student-login", "/admin-login", "/performance"];
const PROTECTED_PREFIXES = ["/admin/", "/student/"];

const robots = readFileSync(resolve(__dirname, "../../public/robots.txt"), "utf8");

describe("robots.txt", () => {
  it("allows every public route", () => {
    for (const route of PUBLIC_ROUTES) {
      expect(robots, `missing Allow: ${route}`).toMatch(
        new RegExp(`Allow:\\s*${route.replace(/\//g, "\\/")}(\\s|$)`, "m")
      );
    }
  });

  it("disallows every protected route prefix", () => {
    for (const prefix of PROTECTED_PREFIXES) {
      expect(robots, `missing Disallow: ${prefix}`).toMatch(
        new RegExp(`Disallow:\\s*${prefix.replace(/\//g, "\\/")}`, "m")
      );
    }
  });

  it("includes a sitemap reference", () => {
    expect(robots).toMatch(/Sitemap:\s*https?:\/\/.+\/sitemap\.xml/);
  });

  it("has a wildcard user-agent rule", () => {
    expect(robots).toMatch(/User-agent:\s*\*/);
  });
});