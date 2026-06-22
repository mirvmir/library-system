export class ApiError extends Error {
  constructor(status, message, code, payload) {
    super(message);
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

export function safeJson(text) {
  try { return JSON.parse(text); } catch { return { message: text }; }
}

export function toQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (k === "availableOnly") return;
    if (v !== undefined && v !== null && v !== "") search.set(k, String(v));
  });
  const q = search.toString();
  return q ? `?${q}` : "";
}

export function cleanOrderFilters(filters) {
  return {
    type: filters.type || "ORDER",
    filtered: filters.filtered,
    direction: filters.direction || "ASC",
    field: filters.field || "PRICE",
    from: filters.filtered ? toLocalDateTime(filters.from) : "",
    to: filters.filtered ? toLocalDateTime(filters.to) : "",
  };
}

export function cleanBookFilters(filters) {
  return {
    type: filters.type || "BOOK",
    direction: filters.direction || "ASC",
    field: filters.field || "TITLE",
  };
}

export function matchesBookSearch(book, query) {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  if (!words.length) return true;

  const haystack = normalizeSearch(`${book?.title || ""} ${book?.author || ""}`);
  return words.every((word) => haystack.includes(word));
}

export function normalizeSearch(value) {
  return String(value || "").toLowerCase().replace(/ё/g, "е").trim();
}

export function toLocalDateTime(value) { return value || ""; }

export function money(value) {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function isPaymentException(error) {
  const code = String(error?.code || "").toUpperCase();
  const msg = String(error?.message || "").toLowerCase();
  return code.includes("PAYMENT") || code.includes("BANK") || msg.includes("оплат") || msg.includes("payment") || msg.includes("bank");
}
