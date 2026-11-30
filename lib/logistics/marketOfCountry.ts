/**
 * Gán quốc gia đích của lô hàng vào thị trường lọc trên trang Logistics.
 * Trước đây bộ lọc so chuỗi con ("jp" trong "japan") nên JP/US/EU/KR không bao giờ khớp.
 */
export type LogisticsMarket = "us" | "eu" | "jp" | "kr" | "viet";

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const EU_COUNTRIES = [
  "austria", "belgium", "bulgaria", "croatia", "cyprus", "czech republic", "czechia", "denmark", "estonia",
  "finland", "france", "germany", "greece", "hungary", "ireland", "italy", "latvia", "lithuania", "luxembourg",
  "malta", "netherlands", "the netherlands", "poland", "portugal", "romania", "slovakia", "slovenia", "spain", "sweden",
  "ao", "bi", "bulgari", "croatia", "sip", "sec", "dan mach", "estonia", "phan lan", "phap", "duc", "hy lap", "hungary",
  "ai len", "y", "latvia", "litva", "luxembourg", "malta", "ha lan", "ba lan", "bo dao nha", "romania", "slovakia",
  "slovenia", "tay ban nha", "thuy dien"
];

const MARKET_COUNTRIES: Record<LogisticsMarket, string[]> = {
  us: ["united states", "united states of america", "usa", "us", "hoa ky", "my"],
  eu: EU_COUNTRIES,
  jp: ["japan", "nhat ban", "nhat", "jp"],
  kr: ["south korea", "korea", "republic of korea", "han quoc", "kr"],
  viet: ["vietnam", "viet nam", "vn"]
};

export function marketOfCountry(country: string | null | undefined): LogisticsMarket | null {
  const key = normalize(String(country ?? ""));
  if (!key) return null;
  for (const [market, names] of Object.entries(MARKET_COUNTRIES) as Array<[LogisticsMarket, string[]]>) {
    if (names.includes(key)) return market;
  }
  return null;
}
