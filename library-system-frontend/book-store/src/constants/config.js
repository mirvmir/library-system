export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/app";
export const ACCESS_TOKEN_KEY = "book_store_access_token";
export const AUTH_USER_KEY = "book_store_auth_user";
export const STORE_LOGO_URL = "/store-logo.png";

export const DEFAULT_COVER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="360" height="520" viewBox="0 0 360 520">
    <defs>
      <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
        <stop stop-color="#f1d1b9"/>
        <stop offset="1" stop-color="#f8eadf"/>
      </linearGradient>
    </defs>
    <rect width="360" height="520" rx="18" fill="url(#g)"/>
    <rect x="48" y="62" width="264" height="382" rx="18" fill="#fff8ef" opacity="0.9"/>
    <path d="M103 174h154M103 220h154M103 266h102" stroke="#4e3126" stroke-width="14" stroke-linecap="round"/>
    <circle cx="180" cy="350" r="48" fill="#d9853b" opacity="0.88"/>
    <text x="180" y="468" text-anchor="middle" font-size="25" font-family="Georgia" fill="#4e3126" font-weight="700">BOOK</text>
  </svg>`);

export const bookFilterDefaults = {
  type: "BOOK",
  direction: "ASC",
  field: "TITLE",
  availableOnly: false,
};

export const orderFilterDefaults = {
  type: "ORDER",
  filtered: false,
  direction: "ASC",
  field: "PRICE",
  from: "",
  to: "",
};

export const filterDictionaries = {
  type: ["BOOK", "STALE_BOOK"],
  orderType: ["ORDER", "COMPLETED_ORDER"],
  requestType: ["REQUEST"],
  direction: ["ASC", "DESC"],
  bookField: ["TITLE", "PRICE", "AVAILABILITY", "DELIVERY_DATE", "COUNT"],
  orderField: ["PRICE", "COMPLETION_DATE", "STATUS", "TITLE"],
};

export const optionLabels = {
  BOOK: "Книги",
  STALE_BOOK: "Архив",
  ORDER: "Заказы",
  COMPLETED_ORDER: "Завершённые",
  REQUEST: "Заявки",
  ASC: "Возрастанию",
  DESC: "Убыванию",
  TITLE: "Названию",
  PRICE: "Цене",
  AVAILABILITY: "Наличию",
  DELIVERY_DATE: "Доставке",
  COMPLETION_DATE: "Завершению",
  STATUS: "Статусу",
  COUNT: "Количеству",
};
