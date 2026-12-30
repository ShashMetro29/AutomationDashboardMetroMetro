import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// jsdom implements neither of these.
Element.prototype.scrollIntoView = vi.fn();
window.matchMedia = (query) => ({
  matches: true, // desktop layout: the history sidebar is always visible
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
});

afterEach(cleanup);
