import type { Component } from "vue";
import IconGmail from "~icons/logos/google-gmail";
import IconOutlook from "~icons/simple-icons/microsoftoutlook";
import IconYahoo from "~icons/simple-icons/yahoo";
import IconICloud from "~icons/simple-icons/icloud";
import IconProton from "~icons/simple-icons/protonmail";
import IconYandex from "~icons/simple-icons/yandex";
import IconMailRu from "~icons/simple-icons/maildotru";
import type { MailId } from "./ids";

export interface MailProvider {
  name: string;
  url: string;
  icon: Component;
  // Brand colour for the single-colour icons; Gmail's logo has its own colours
  color?: string;
}

export const MAIL_PROVIDERS: Record<MailId, MailProvider> = {
  gmail: { name: "Gmail", url: "https://mail.google.com/mail/", icon: IconGmail },
  outlook: { name: "Outlook", url: "https://outlook.live.com/mail/", icon: IconOutlook, color: "#0078d4" },
  yahoo: { name: "Yahoo Mail", url: "https://mail.yahoo.com/", icon: IconYahoo, color: "#6001d2" },
  icloud: { name: "iCloud Mail", url: "https://www.icloud.com/mail/", icon: IconICloud, color: "#3693f3" },
  proton: { name: "Proton Mail", url: "https://mail.proton.me/", icon: IconProton, color: "#6d4aff" },
  yandex: { name: "Yandex Mail", url: "https://mail.yandex.ru/", icon: IconYandex, color: "#fc3f1d" },
  mailru: { name: "Mail.ru", url: "https://e.mail.ru/", icon: IconMailRu, color: "#005ff9" },
};
