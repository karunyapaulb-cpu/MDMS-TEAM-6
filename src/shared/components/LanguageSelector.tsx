import { useTranslation } from "react-i18next";

export default function LanguageSelector() {
  const { t, i18n } = useTranslation();

  return (
    <select
      className="language-selector"
      aria-label={t("Language")}
      value={i18n.resolvedLanguage ?? i18n.language ?? "en"}
      onChange={(event) => {
        const language = event.target.value;
        localStorage.setItem("mdms-language", language);
        void i18n.changeLanguage(language);
      }}
    >
      <option value="en" lang="en">English</option>
      <option value="kn" lang="kn">ಕನ್ನಡ</option>
      <option value="hi" lang="hi">हिन्दी</option>
    </select>
  );
}
