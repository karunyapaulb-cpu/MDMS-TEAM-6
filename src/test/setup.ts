import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";

import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
});

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (
      key: string,
      options?: Record<string, unknown>
    ) => {
      return key.replace(
        /\{\{(\w+)\}\}/g,
        (match, name: string) =>
          String(options?.[name] ?? match)
      );
    },

    i18n: {
      language: "en",
      changeLanguage: async () => {},
    },
  }),
}));