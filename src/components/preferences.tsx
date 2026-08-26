"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";

export type Locale = "en" | "ru" | "hi";
type Theme = "light" | "dark";

type Dictionary = Record<string, string>;

const en: Dictionary = {
  signIn: "Sign in", getStarted: "Get started", createAccount: "Create account", email: "Email address", password: "Password",
  welcomeBack: "Welcome back", loginDesc: "Enter your details to access your workspace.", createTitle: "Create your account", registerDesc: "Start organizing and sharing your files.",
  wait: "Please wait", signedIn: "Signed in successfully.", accountCreated: "Account created. Welcome!", atLeast: "At least 8 characters", enterPassword: "Enter your password",
  files: "All files", shared: "Shared", recent: "Recent", trash: "Trash", workspace: "Personal workspace", overview: "Workspace overview",
  filesTitle: "Your files", filesSubtitle: "Everything you need, organized in one secure place.", sharedTitle: "Shared files", recentTitle: "Recent files", trashTitle: "Trash",
  totalFiles: "Total files", storage: "Storage", sharedFiles: "Shared files", used: "used", available: "available",
  uploadTitle: "Upload files", uploadDesc: "Files start uploading as soon as you select them.", maximum: "Up to 20 files, 100 MB each",
  drop: "Drop files here", browse: "browse your device", formats: "Images, video, audio, PDF, DOCX, TXT and ZIP", privateFile: "Private files", publicLink: "Public links",
  privateHint: "Only you can access new uploads", publicHint: "Anyone with the link can download", uploading: "Uploading", preparing: "Preparing", finishing: "Finishing", cancel: "Stop", retry: "Try again",
  uploadComplete: "Upload complete", uploadFailed: "Upload failed", uploadCancelled: "Upload stopped", search: "Search files", visibility: "Visibility", all: "All", private: "Private", public: "Public",
  from: "From", to: "To", clear: "Clear filters", noFiles: "No files found", noFilesHint: "Upload files or change your filters.", noTrash: "Trash is empty", noTrashHint: "Deleted files will appear here.",
  download: "Download", share: "Share", makePrivate: "Make private", copyLink: "Copy link", openLink: "Open link", moveTrash: "Move to trash", moveSelected: "Move selected to trash", selectAll: "Select all", clearSelection: "Clear selection", selected: "selected", selectFile: "Select file", restore: "Restore", deleteForever: "Delete forever", emptyTrash: "Empty trash",
  moveTitle: "Move file to trash?", moveText: "You can restore this file later.", deleteTitle: "Delete permanently?", deleteText: "This removes the file forever and cannot be undone.",
  logout: "Sign out", deleteAccount: "Delete account", deleteAccountTitle: "Delete your account?", deleteAccountText: "All files and account data will be permanently removed.",
  theme: "Theme", language: "Language", menu: "Menu", success: "Success", error: "Something went wrong", notice: "Notice",
  heroBadge: "Private cloud storage made simple", heroTitle: "Your files. Clear, quick, and always yours.", heroText: "Keep work and personal files in one calm workspace. Preview anything, share only when you choose, and stay in control.",
  startFree: "Start free", existingAccount: "I have an account", privateDefault: "Private by default", fiveGb: "5 GB workspace", smartPreview: "Instant previews",
  featureOrganize: "Stay organized", featureOrganizeText: "Find recent, shared, private, and deleted files without losing time.", featureShare: "Share with control", featureShareText: "Create a public link, copy it in one click, or make the file private again.", featureFast: "Upload without waiting", featureFastText: "Select many files and upload directly to cloud storage with live progress.",
  sharedFile: "Shared file", loadingPreview: "Loading preview", previewUnavailable: "Preview is unavailable", downloadStill: "You can still download this file.", preparingDownload: "Preparing download…",
  trustNotice: "This file was shared publicly. Download it only if you trust the sender.", unavailable: "File unavailable", home: "Go to homepage"
};

const ru: Dictionary = {
  signIn: "Войти", getStarted: "Начать", createAccount: "Создать аккаунт", email: "Электронная почта", password: "Пароль", welcomeBack: "С возвращением", loginDesc: "Введите данные для входа.", createTitle: "Создайте аккаунт", registerDesc: "Начните хранить и делиться файлами.", wait: "Подождите", signedIn: "Вход выполнен.", accountCreated: "Аккаунт создан. Добро пожаловать!", atLeast: "Минимум 8 символов", enterPassword: "Введите пароль",
  files: "Все файлы", shared: "Общие", recent: "Недавние", trash: "Корзина", workspace: "Личное пространство", overview: "Обзор", filesTitle: "Ваши файлы", filesSubtitle: "Все нужные файлы в одном безопасном месте.", sharedTitle: "Общие файлы", recentTitle: "Недавние файлы", trashTitle: "Корзина", totalFiles: "Всего файлов", storage: "Хранилище", sharedFiles: "Общие файлы", used: "использовано", available: "свободно",
  uploadTitle: "Загрузить файлы", uploadDesc: "Загрузка начнётся сразу после выбора.", maximum: "До 20 файлов, по 100 МБ", drop: "Перетащите файлы сюда", browse: "выбрать на устройстве", formats: "Фото, видео, аудио, PDF, DOCX, TXT и ZIP", privateFile: "Личные файлы", publicLink: "Публичные ссылки", privateHint: "Доступны только вам", publicHint: "Скачать может любой по ссылке", uploading: "Загрузка", preparing: "Подготовка", finishing: "Завершение", cancel: "Стоп", uploadComplete: "Загрузка завершена", uploadFailed: "Ошибка загрузки", uploadCancelled: "Загрузка остановлена",
  search: "Поиск файлов", visibility: "Доступ", all: "Все", private: "Личные", public: "Публичные", from: "От", to: "До", clear: "Сбросить", noFiles: "Файлы не найдены", noFilesHint: "Загрузите файл или измените фильтры.", noTrash: "Корзина пуста", noTrashHint: "Удалённые файлы появятся здесь.", download: "Скачать", share: "Поделиться", makePrivate: "Сделать личным", copyLink: "Копировать ссылку", openLink: "Открыть ссылку", moveTrash: "В корзину", moveSelected: "Переместить выбранные в корзину", selectAll: "Выбрать все", clearSelection: "Снять выбор", selected: "выбрано", selectFile: "Выбрать файл", restore: "Восстановить", deleteForever: "Удалить навсегда", emptyTrash: "Очистить корзину",
  logout: "Выйти", deleteAccount: "Удалить аккаунт", theme: "Тема", language: "Язык", heroBadge: "Простое личное облако", heroTitle: "Ваши файлы — быстро, понятно и безопасно.", heroText: "Храните рабочие и личные файлы вместе. Просматривайте, делитесь и управляйте доступом.", startFree: "Начать бесплатно", existingAccount: "У меня есть аккаунт", privateDefault: "Личные по умолчанию", fiveGb: "5 ГБ места", smartPreview: "Быстрый просмотр"
};

const hi: Dictionary = {
  signIn: "साइन इन", getStarted: "शुरू करें", createAccount: "खाता बनाएँ", email: "ईमेल पता", password: "पासवर्ड", welcomeBack: "वापसी पर स्वागत है", loginDesc: "अपने कार्यक्षेत्र में जाने के लिए जानकारी भरें।", createTitle: "अपना खाता बनाएँ", registerDesc: "फ़ाइलों को रखना और साझा करना शुरू करें।", wait: "कृपया प्रतीक्षा करें", signedIn: "साइन इन हो गया।", accountCreated: "खाता बन गया। स्वागत है!", atLeast: "कम से कम 8 अक्षर", enterPassword: "पासवर्ड लिखें",
  files: "सभी फ़ाइलें", shared: "साझा", recent: "हाल की", trash: "ट्रैश", workspace: "निजी कार्यक्षेत्र", overview: "कार्यस्थल सारांश", filesTitle: "आपकी फ़ाइलें", filesSubtitle: "सभी फ़ाइलें एक सुरक्षित जगह पर।", sharedTitle: "साझा फ़ाइलें", recentTitle: "हाल की फ़ाइलें", trashTitle: "ट्रैश", totalFiles: "कुल फ़ाइलें", storage: "स्टोरेज", sharedFiles: "साझा फ़ाइलें", used: "उपयोग", available: "उपलब्ध",
  uploadTitle: "फ़ाइलें अपलोड करें", uploadDesc: "चुनते ही अपलोड शुरू हो जाएगा।", maximum: "20 फ़ाइलें तक, हर फ़ाइल 100 MB", drop: "फ़ाइलें यहाँ छोड़ें", browse: "डिवाइस से चुनें", formats: "चित्र, वीडियो, ऑडियो, PDF, DOCX, TXT और ZIP", privateFile: "निजी फ़ाइलें", publicLink: "सार्वजनिक लिंक", privateHint: "केवल आप देख सकते हैं", publicHint: "लिंक वाला कोई भी डाउनलोड कर सकता है", uploading: "अपलोड हो रहा है", preparing: "तैयार हो रहा है", finishing: "पूरा हो रहा है", cancel: "रोकें", uploadComplete: "अपलोड पूरा हुआ", uploadFailed: "अपलोड विफल", uploadCancelled: "अपलोड रोका गया",
  search: "फ़ाइल खोजें", visibility: "दिखाई देना", all: "सभी", private: "निजी", public: "सार्वजनिक", from: "से", to: "तक", clear: "फ़िल्टर हटाएँ", noFiles: "कोई फ़ाइल नहीं मिली", noFilesHint: "फ़ाइल अपलोड करें या फ़िल्टर बदलें।", noTrash: "ट्रैश खाली है", noTrashHint: "हटाई गई फ़ाइलें यहाँ दिखेंगी।", download: "डाउनलोड", share: "साझा करें", makePrivate: "निजी करें", copyLink: "लिंक कॉपी करें", openLink: "लिंक खोलें", moveTrash: "ट्रैश में भेजें", moveSelected: "चुनी हुई फ़ाइलें ट्रैश में भेजें", selectAll: "सभी चुनें", clearSelection: "चयन हटाएँ", selected: "चुनी गई", selectFile: "फ़ाइल चुनें", restore: "वापस लाएँ", deleteForever: "हमेशा के लिए हटाएँ", emptyTrash: "ट्रैश खाली करें",
  logout: "साइन आउट", deleteAccount: "खाता हटाएँ", theme: "थीम", language: "भाषा", heroBadge: "सरल निजी क्लाउड स्टोरेज", heroTitle: "आपकी फ़ाइलें। साफ़, तेज़ और आपकी।", heroText: "काम और निजी फ़ाइलें एक जगह रखें। देखें, साझा करें और नियंत्रण में रहें।", startFree: "मुफ़्त शुरू करें", existingAccount: "मेरा खाता है", privateDefault: "पहले से निजी", fiveGb: "5 GB जगह", smartPreview: "तुरंत प्रीव्यू"
};

const messages: Record<Locale, Dictionary> = { en, ru, hi };
type MessageKey = string;

const PreferencesContext = createContext<{
  locale: Locale;
  theme: Theme;
  setLocale: (locale: Locale) => void;
  toggleTheme: () => void;
  t: (key: MessageKey) => string;
} | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const savedLocale = localStorage.getItem("lumavault-locale") as Locale | null;
    const savedTheme = localStorage.getItem("lumavault-theme") as Theme | null;
    const task = window.setTimeout(() => {
      if (savedLocale && messages[savedLocale]) setLocaleState(savedLocale);
      if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
    }, 0);
    return () => window.clearTimeout(task);
  }, []);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  function setLocale(nextLocale: Locale) {
    setLocaleState(nextLocale);
    localStorage.setItem("lumavault-locale", nextLocale);
  }

  function toggleTheme() {
    setTheme((current) => {
      const next = current === "light" ? "dark" : "light";
      localStorage.setItem("lumavault-theme", next);
      return next;
    });
  }

  const t = (key: MessageKey) => messages[locale][key] ?? en[key] ?? key;
  return <PreferencesContext.Provider value={{ locale, theme, setLocale, toggleTheme, t }}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("usePreferences must be used inside PreferencesProvider");
  return context;
}

export function PreferenceControls({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, theme, toggleTheme, t } = usePreferences();
  return <div className={`preference-controls${compact ? " compact" : ""}`}>
    <LanguagePicker locale={locale} setLocale={setLocale} label={t("language")} />
    <button type="button" onClick={toggleTheme} title={t("theme")} aria-label={t("theme")}><Icon name={theme === "light" ? "moon" : "sun"} size={17} /></button>
  </div>;
}

function LanguagePicker({ locale, setLocale, label }: { locale: Locale; setLocale: (locale: Locale) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const options: Array<{ value: Locale; label: string; name: string }> = [
    { value: "en", label: "EN", name: "English" },
    { value: "ru", label: "RU", name: "Русский" },
    { value: "hi", label: "हिं", name: "हिन्दी" }
  ];
  const current = options.find((option) => option.value === locale) ?? options[0];

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  return <div className={`language-picker${open ? " open" : ""}`} ref={pickerRef}>
    <button type="button" className="language-trigger" onClick={() => setOpen((value) => !value)} title={label} aria-label={label} aria-haspopup="listbox" aria-expanded={open}>
      <span>{current.label}</span><Icon name="chevronDown" size={13} />
    </button>
    {open && <div className="language-menu" role="listbox" aria-label={label}>
      {options.map((option) => <button type="button" role="option" aria-selected={option.value === locale} className={option.value === locale ? "active" : ""} key={option.value} onClick={() => { setLocale(option.value); setOpen(false); }}><span className="language-option-code">{option.label}</span><span>{option.name}</span>{option.value === locale && <Icon name="check" size={14} />}</button>)}
    </div>}
  </div>;
}
