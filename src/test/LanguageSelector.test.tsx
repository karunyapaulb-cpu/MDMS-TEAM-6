import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import i18n from "../i18n";
import LanguageSelector from "../shared/components/LanguageSelector";
import PageHeader from "../shared/components/PageHeader";
import useFormatters from "../shared/hooks/useFormatters";

vi.unmock("react-i18next");

function BillValues() {
  const { money, calendarDate } = useFormatters();
  return (
    <>
      <output aria-label="Bill amount">{money(7302.37)}</output>
      <output aria-label="Due date">{calendarDate("2026-12-09")}</output>
    </>
  );
}

it("switches the page between English, Kannada and Hindi, and saves the selection", async () => {
  const user = userEvent.setup();
  await i18n.changeLanguage("en");
  try {
    render(
      <>
        <LanguageSelector />
        <PageHeader title="User management" />
        <BillValues />
      </>,
    );

    const selector = screen.getByRole("combobox");
    expect(screen.getByRole("heading", { name: "User management" })).toBeVisible();

    for (const language of ["kn", "hi", "en"]) {
      await user.selectOptions(selector, language);
      const title = i18n.getFixedT(language)("User management");
      if (language !== "en") expect(title).not.toBe("User management");
      expect(screen.getByRole("heading", { name: title })).toBeVisible();
      expect(localStorage.getItem("mdms-language")).toBe(language);
      expect(document.documentElement.lang).toBe(language);
      expect(screen.getByLabelText("Bill amount")).toHaveTextContent("7,302.37");
      expect(screen.getByLabelText("Due date")).toHaveTextContent("09");
    }
  } finally {
    localStorage.removeItem("mdms-language");
  }
});
