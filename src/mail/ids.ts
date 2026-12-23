export const MAIL_IDS = ["gmail", "outlook", "yahoo", "icloud", "proton", "yandex", "mailru"] as const;

export type MailId = typeof MAIL_IDS[number];
