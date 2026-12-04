"use client";

import { DEFAULT_B2C_MATERIAL_REWARDS } from "@/lib/b2cMaterialRewardsDefaults";
import { donationCo2Saved, dispositionCo2Saved } from "@/lib/b2cCo2";
import { B2C_DEMO_STATE_STORAGE_KEY } from "@/lib/demo/constants";

const B2C_DEMO_USER_ID = "b2c-demo-usr-0001";
const B2C_DEMO_EMAIL = "linh.nguyen@weavecarbon.demo";
const B2C_DEMO_FULL_NAME = "Nguyễn Thị Linh";

const daysAgo = (n: number) =>
  new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();

type DemoDonation = {
  id: string;
  category: string;
  delivery_method: string;
  status: string;
  disposition?: "reuse" | "recycle" | "waste" | null;
  disposition_note?: string | null;
  disposition_at?: string | null;
  base_points: number;
  bonus_points: number;
  total_points: number;
  co2_saved: number;
  total_items: number;
  total_weight_kg: number;
  item_description: string | null;
  shipping_tracking_number: string | null;
  confirmation_method: string | null;
  created_at: string;
  confirmed_at: string | null;
  completed_at: string | null;
  collection_point: {
    id: string;
    name: string;
    address: string;
    city: string;
    district?: string | null;
  } | null;
  image_available: boolean;
  source_image: null;
  items: {
    id: string;
    item_name: string;
    item_type: string;
    condition: string;
    material_id: string;
    material_name: string | null;
    material_category: string | null;
    weight_kg: number;
    points_earned: number;
    co2_saved: number;
    created_at: string;
  }[];
};

const DEMO_DONATIONS: DemoDonation[] = [
  {
    id: "don-demo-001",
    category: "charity",
    delivery_method: "drop_off",
    status: "completed",
    base_points: 80,
    bonus_points: 40,
    total_points: 120,
    co2_saved: 2.8,
    total_items: 3,
    total_weight_kg: 2.5,
    item_description: "Áo khoác, quần jeans, áo thun",
    shipping_tracking_number: null,
    confirmation_method: "gps",
    created_at: daysAgo(2),
    confirmed_at: daysAgo(2),
    completed_at: daysAgo(2),
    collection_point: {
      id: "cp-hcm-001",
      name: "Trung tâm Tái chế Xanh Quận 1",
      address: "123 Lê Lợi",
      city: "TP. Hồ Chí Minh",
      district: "Quận 1",
    },
    image_available: false,
    source_image: null,
    items: [
      {
        id: "item-001-a",
        item_name: "Áo khoác mùa đông",
        item_type: "Jacket",
        condition: "good",
        material_id: "10a00000-0000-4000-8000-000000000001",
        material_name: "Cotton 100%",
        material_category: "fabric",
        weight_kg: 1.2,
        points_earned: 38,
        co2_saved: 1.1,
        created_at: daysAgo(2),
      },
      {
        id: "item-001-b",
        item_name: "Quần jeans",
        item_type: "Jeans",
        condition: "good",
        material_id: "10a00000-0000-4000-8000-000000000001",
        material_name: "Cotton 100%",
        material_category: "fabric",
        weight_kg: 0.9,
        points_earned: 29,
        co2_saved: 0.9,
        created_at: daysAgo(2),
      },
      {
        id: "item-001-c",
        item_name: "Áo thun cotton",
        item_type: "T-shirt",
        condition: "fair",
        material_id: "10a00000-0000-4000-8000-000000000001",
        material_name: "Cotton 100%",
        material_category: "fabric",
        weight_kg: 0.4,
        points_earned: 13,
        co2_saved: 0.8,
        created_at: daysAgo(2),
      },
    ],
  },
  {
    id: "don-demo-002",
    category: "recycle",
    delivery_method: "drop_off",
    status: "completed",
    base_points: 85,
    bonus_points: 0,
    total_points: 85,
    co2_saved: 3.1,
    total_items: 5,
    total_weight_kg: 3.8,
    item_description: "Áo thun cotton cũ",
    shipping_tracking_number: null,
    confirmation_method: "gps",
    created_at: daysAgo(7),
    confirmed_at: daysAgo(7),
    completed_at: daysAgo(7),
    collection_point: {
      id: "cp-hcm-002",
      name: "Điểm Thu Gom VRG Bình Thạnh",
      address: "45 Đinh Bộ Lĩnh",
      city: "TP. Hồ Chí Minh",
      district: "Bình Thạnh",
    },
    image_available: false,
    source_image: null,
    items: [
      {
        id: "item-002-a",
        item_name: "Áo thun cotton",
        item_type: "T-shirt",
        condition: "worn",
        material_id: "10a00000-0000-4000-8000-000000000001",
        material_name: "Cotton 100%",
        material_category: "fabric",
        weight_kg: 0.76,
        points_earned: 17,
        co2_saved: 0.62,
        created_at: daysAgo(7),
      },
    ],
  },
  {
    id: "don-demo-003",
    category: "charity",
    delivery_method: "shipping",
    status: "pending",
    base_points: 0,
    bonus_points: 0,
    total_points: 0,
    co2_saved: 0,
    total_items: 8,
    total_weight_kg: 5.2,
    item_description: "Quần áo trẻ em",
    shipping_tracking_number: "VN929384756",
    confirmation_method: null,
    created_at: daysAgo(1),
    confirmed_at: null,
    completed_at: null,
    collection_point: null,
    image_available: false,
    source_image: null,
    items: [],
  },
];

export const getDemoB2CAccount = () => ({
  profile: {
    id: B2C_DEMO_USER_ID,
    user_id: B2C_DEMO_USER_ID,
    full_name: B2C_DEMO_FULL_NAME,
    email: B2C_DEMO_EMAIL,
    company_id: null,
    created_at: daysAgo(60),
  },
  company: null,
  roles: ["b2c"],
  company_membership: null,
});

type DemoRewardTransaction = {
  id: string;
  donation_id: string | null;
  transaction_type: string;
  points: number;
  description: string;
  created_at: string;
};

type DemoRecentActivity = {
  id: string;
  donation_id: string | null;
  transaction_type: string;
  type: string;
  title: string;
  item_label: string;
  item_count: number;
  points: number;
  status: string;
  created_at: string;
};

type DemoB2CState = {
  donations: DemoDonation[];
  co2Adjustment: number;
  pointsDelta: number;
  couponStockById: Record<string, number>;
  redeemedCountById: Record<string, number>;
  rewardTransactions: DemoRewardTransaction[];
  recentActivity: DemoRecentActivity[];
};

const BASE_TOTAL_POINTS = 1_250;
const BASE_TOTAL_DONATIONS = 15;
const BASE_TOTAL_ITEMS = 38;
const BASE_TOTAL_WEIGHT_KG = 19.5;
const BASE_TOTAL_CO2_SAVED = 47.3;

const INITIAL_RECENT_ACTIVITY: DemoRecentActivity[] = [
  {
    id: "act-demo-001",
    donation_id: "don-demo-001",
    transaction_type: "points_earned",
    type: "charity",
    title: "Quyên góp áo khoác mùa đông",
    item_label: "Áo khoác + Quần jeans + Áo thun (3 món)",
    item_count: 3,
    points: 120,
    status: "completed",
    created_at: daysAgo(2),
  },
  {
    id: "act-demo-002",
    donation_id: "don-demo-002",
    transaction_type: "points_earned",
    type: "recycle",
    title: "Tái chế vải cotton cũ",
    item_label: "Áo thun cotton (5 món)",
    item_count: 5,
    points: 85,
    status: "completed",
    created_at: daysAgo(7),
  },
  {
    id: "act-demo-003",
    donation_id: "don-demo-003",
    transaction_type: "pending",
    type: "charity",
    title: "Quyên góp quần áo trẻ em",
    item_label: "Quần áo trẻ em (8 món)",
    item_count: 8,
    points: 0,
    status: "pending",
    created_at: daysAgo(1),
  },
];

const INITIAL_REWARD_TRANSACTIONS: DemoRewardTransaction[] = [
  {
    id: "txn-demo-001",
    donation_id: "don-demo-001",
    transaction_type: "points_earned",
    points: 120,
    description: "Quyên góp 3 món — Áo khoác, quần jeans, áo thun",
    created_at: daysAgo(2),
  },
  {
    id: "txn-demo-002",
    donation_id: "don-demo-002",
    transaction_type: "points_earned",
    points: 85,
    description: "Tái chế 5 áo thun cotton",
    created_at: daysAgo(7),
  },
  {
    id: "txn-demo-003",
    donation_id: null,
    transaction_type: "coupon_redeemed",
    points: -200,
    description: "Đổi coupon: Giảm 15% tại UNIQLO",
    created_at: daysAgo(10),
  },
  {
    id: "txn-demo-004",
    donation_id: "don-old-001",
    transaction_type: "points_earned",
    points: 95,
    description: "Tái chế vải len cũ (4 món)",
    created_at: daysAgo(20),
  },
  {
    id: "txn-demo-005",
    donation_id: null,
    transaction_type: "bonus",
    points: 50,
    description: "Thưởng hoàn thành huy hiệu Eco Starter",
    created_at: daysAgo(25),
  },
];

const cloneB2CJson = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const createInitialB2CState = (): DemoB2CState => ({
  donations: cloneB2CJson(DEMO_DONATIONS),
  co2Adjustment: 0,
  pointsDelta: 0,
  couponStockById: {},
  redeemedCountById: {},
  rewardTransactions: cloneB2CJson(INITIAL_REWARD_TRANSACTIONS),
  recentActivity: cloneB2CJson(INITIAL_RECENT_ACTIVITY),
});

let cachedB2CState: DemoB2CState | null = null;

const getB2CStorage = (): Storage | null => {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage || window.localStorage || null;
  } catch {
    return null;
  }
};

const readB2CState = (): DemoB2CState => {
  if (cachedB2CState) return cachedB2CState;
  const storage = getB2CStorage();
  if (storage) {
    try {
      const raw = storage.getItem(B2C_DEMO_STATE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DemoB2CState>;
        if (Array.isArray(parsed.donations)) {
          cachedB2CState = {
            ...createInitialB2CState(),
            ...parsed,
          };
          return cachedB2CState;
        }
      }
    } catch {
      // ignore corrupted session entry and recreate seed
    }
  }
  cachedB2CState = createInitialB2CState();
  return cachedB2CState;
};

const writeB2CState = (next: DemoB2CState) => {
  cachedB2CState = next;
  const storage = getB2CStorage();
  if (!storage) return;
  try {
    storage.setItem(B2C_DEMO_STATE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
};

export const resetDemoB2CState = () => {
  cachedB2CState = createInitialB2CState();
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage?.removeItem(B2C_DEMO_STATE_STORAGE_KEY);
    window.localStorage?.removeItem(B2C_DEMO_STATE_STORAGE_KEY);
  } catch {
    // ignore
  }
};

const resolveB2CLevel = (totalPoints: number) => {
  if (totalPoints >= 2000) return "Eco Champion";
  if (totalPoints >= 1000) return "Green Member";
  return "Eco Starter";
};

export const getDemoB2CDashboard = () => {
  const state = readB2CState();
  const extraDonationsCount = Math.max(0, state.donations.length - DEMO_DONATIONS.length);
  const addedDonations = state.donations.slice(0, extraDonationsCount);
  const addedItems = addedDonations.reduce((sum, d) => sum + (Number(d.total_items) || 0), 0);
  const addedWeight = addedDonations.reduce((sum, d) => sum + (Number(d.total_weight_kg) || 0), 0);
  const addedCo2 = addedDonations.reduce((sum, d) => sum + (Number(d.co2_saved) || 0), 0);

  const totalPoints = Math.max(0, BASE_TOTAL_POINTS + state.pointsDelta);
  const totalCo2 = Number(Math.max(0, BASE_TOTAL_CO2_SAVED + addedCo2 + state.co2Adjustment).toFixed(2));

  return {
    profile: {
      id: B2C_DEMO_USER_ID,
      email: B2C_DEMO_EMAIL,
      full_name: B2C_DEMO_FULL_NAME,
      avatar_url: null,
    },
    rewards_summary: {
      total_points: totalPoints,
      total_donations: BASE_TOTAL_DONATIONS + extraDonationsCount,
      total_items_donated: BASE_TOTAL_ITEMS + addedItems,
      total_weight_kg: Number((BASE_TOTAL_WEIGHT_KG + addedWeight).toFixed(2)),
      total_co2_saved: totalCo2,
      current_level: resolveB2CLevel(totalPoints),
      trees_equivalent: Math.max(0, Math.round(totalCo2 / 21)),
    },
    recent_activity: state.recentActivity.slice(0, 10),
    recent_donations: state.donations.slice(0, 5),
  };
};

const DEMO_COLLECTION_POINTS = [
  {
    id: "cp-hcm-001",
    name: "Trung tâm Tái chế Xanh Quận 1",
    address: "123 Lê Lợi",
    district: "Quận 1",
    city: "TP. Hồ Chí Minh",
    phone: "028 3822 1234",
    operating_hours: "08:00–18:00 Thứ 2–7",
    latitude: 10.7769,
    longitude: 106.7009,
    accepts_charity: true,
    accepts_recycle: true,
    distance_km: null as number | null,
  },
  {
    id: "cp-hcm-002",
    name: "Điểm Thu Gom VRG Bình Thạnh",
    address: "45 Đinh Bộ Lĩnh",
    district: "Bình Thạnh",
    city: "TP. Hồ Chí Minh",
    phone: "028 3510 8888",
    operating_hours: "07:30–17:30 Thứ 2–6",
    latitude: 10.8143,
    longitude: 106.7144,
    accepts_charity: false,
    accepts_recycle: true,
    distance_km: null as number | null,
  },
  {
    id: "cp-hcm-003",
    name: "Cửa hàng WeaveCarbon Gò Vấp",
    address: "88 Phan Văn Trị",
    district: "Gò Vấp",
    city: "TP. Hồ Chí Minh",
    phone: "028 3895 4321",
    operating_hours: "09:00–19:00 hằng ngày",
    latitude: 10.8380,
    longitude: 106.6900,
    accepts_charity: true,
    accepts_recycle: true,
    distance_km: null as number | null,
  },
  {
    id: "cp-hn-001",
    name: "Trung tâm Circular Hub Hoàn Kiếm",
    address: "22 Hàng Bài",
    district: "Hoàn Kiếm",
    city: "Hà Nội",
    phone: "024 3936 5555",
    operating_hours: "08:00–18:00 Thứ 2–7",
    latitude: 21.0245,
    longitude: 105.8412,
    accepts_charity: true,
    accepts_recycle: true,
    distance_km: null as number | null,
  },
  {
    id: "cp-hn-002",
    name: "Điểm Thu Gom Tây Hồ",
    address: "10 Xuân Diệu",
    district: "Tây Hồ",
    city: "Hà Nội",
    phone: "024 3718 2200",
    operating_hours: "08:30–17:30 Thứ 2–6",
    latitude: 21.0555,
    longitude: 105.8371,
    accepts_charity: true,
    accepts_recycle: false,
    distance_km: null as number | null,
  },
];

const toRadians = (deg: number) => (deg * Math.PI) / 180;

const haversineKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
) => {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const getDemoB2CCollectionPoints = (params?: {
  search?: string;
  city?: string;
  category?: "all" | "charity" | "recycle";
  lat?: number;
  lng?: number;
  limit?: number;
}) => {
  let items = DEMO_COLLECTION_POINTS.map((cp) => ({ ...cp }));

  if (params?.search) {
    const q = params.search.toLowerCase();
    items = items.filter(
      (cp) =>
        cp.name.toLowerCase().includes(q) ||
        cp.address.toLowerCase().includes(q) ||
        cp.district.toLowerCase().includes(q) ||
        cp.city.toLowerCase().includes(q)
    );
  }

  if (params?.city) {
    const c = params.city.toLowerCase();
    items = items.filter((cp) => cp.city.toLowerCase().includes(c));
  }

  if (params?.category === "charity") {
    items = items.filter((cp) => cp.accepts_charity);
  } else if (params?.category === "recycle") {
    items = items.filter((cp) => cp.accepts_recycle);
  }

  if (typeof params?.lat === "number" && typeof params?.lng === "number") {
    items = items.map((cp) => ({
      ...cp,
      distance_km:
        typeof cp.latitude === "number" && typeof cp.longitude === "number"
          ? Math.round(haversineKm(params.lat!, params.lng!, cp.latitude, cp.longitude) * 10) / 10
          : null,
    }));
    items.sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));
  }

  const limit = params?.limit ?? 20;
  return {
    items: items.slice(0, limit),
    current_location:
      typeof params?.lat === "number"
        ? { latitude: params.lat, longitude: params.lng }
        : undefined,
  };
};

export const getDemoB2CMaterialRewards = () => ({
  items: DEFAULT_B2C_MATERIAL_REWARDS.filter((m, i) => i < 12).map((m) => ({
    id: m.id,
    material_name: m.materialNameVi,
    material_category: m.materialCategory,
    points_per_kg: m.pointsPerKg,
    co2_saved_per_kg: m.co2SavedPerKg,
    description: m.descriptionVi,
    is_active: true,
  })),
});

const DEMO_COUPONS = [
  {
    id: "cpn-demo-001",
    title: "Giảm 15% tại UNIQLO",
    merchant_name: "UNIQLO Việt Nam",
    category: "shopping",
    description: "Áp dụng cho đơn hàng từ 500.000 đ trở lên tại cửa hàng UNIQLO toàn quốc.",
    points_cost: 200,
    discount_type: "percentage",
    discount_value: 15,
    currency: "VND",
    code: null,
    image_url: null,
    valid_from: daysAgo(30),
    valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    stock_total: 500,
    stock_remaining: 342,
    redemption_limit_per_user: 1,
    redemption_method: "in_store",
    terms: "Không áp dụng đồng thời với các chương trình khuyến mãi khác.",
    tags: ["fashion", "discount"],
    is_featured: true,
    is_active: true,
    created_at: daysAgo(30),
    updated_at: daysAgo(5),
  },
  {
    id: "cpn-demo-002",
    title: "Ly cà phê miễn phí tại The Coffee House",
    merchant_name: "The Coffee House",
    category: "coffee",
    description: "Đổi điểm lấy 1 ly cà phê size M bất kỳ.",
    points_cost: 100,
    discount_type: "free_item",
    discount_value: null,
    currency: "VND",
    code: null,
    image_url: null,
    valid_from: daysAgo(14),
    valid_until: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    stock_total: 1000,
    stock_remaining: 688,
    redemption_limit_per_user: 2,
    redemption_method: "in_store",
    terms: "Áp dụng cho tất cả chi nhánh The Coffee House trên toàn quốc.",
    tags: ["coffee", "free"],
    is_featured: true,
    is_active: true,
    created_at: daysAgo(14),
    updated_at: daysAgo(2),
  },
  {
    id: "cpn-demo-003",
    title: "Giảm 50.000 đ Grab Food",
    merchant_name: "GrabFood",
    category: "food",
    description: "Mã giảm giá 50.000 đ cho đơn hàng GrabFood từ 150.000 đ.",
    points_cost: 150,
    discount_type: "fixed",
    discount_value: 50000,
    currency: "VND",
    code: null,
    image_url: null,
    valid_from: daysAgo(7),
    valid_until: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    stock_total: 300,
    stock_remaining: 89,
    redemption_limit_per_user: 1,
    redemption_method: "app_code",
    terms: "Mỗi tài khoản chỉ được dùng 1 lần. Không áp dụng cho Grab Mart.",
    tags: ["food", "delivery"],
    is_featured: false,
    is_active: true,
    created_at: daysAgo(7),
    updated_at: daysAgo(1),
  },
  {
    id: "cpn-demo-004",
    title: "Tặng túi tote tái chế WeaveCarbon",
    merchant_name: "WeaveCarbon",
    category: "other",
    description: "Đổi điểm lấy 1 túi tote làm từ vải tái chế. Giao hàng tận nơi.",
    points_cost: 500,
    discount_type: "free_item",
    discount_value: null,
    currency: null,
    code: null,
    image_url: null,
    valid_from: daysAgo(60),
    valid_until: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    stock_total: 200,
    stock_remaining: 143,
    redemption_limit_per_user: 1,
    redemption_method: "delivery",
    terms: "Chỉ áp dụng cho địa chỉ trong lãnh thổ Việt Nam.",
    tags: ["eco", "gift"],
    is_featured: true,
    is_active: true,
    created_at: daysAgo(60),
    updated_at: daysAgo(10),
  },
  {
    id: "cpn-demo-005",
    title: "Giảm 20% tại Hasaki Beauty",
    merchant_name: "Hasaki Beauty",
    category: "beauty",
    description: "Áp dụng cho mọi sản phẩm chăm sóc da tại Hasaki (online & offline).",
    points_cost: 300,
    discount_type: "percentage",
    discount_value: 20,
    currency: "VND",
    code: null,
    image_url: null,
    valid_from: daysAgo(21),
    valid_until: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
    stock_total: 400,
    stock_remaining: 211,
    redemption_limit_per_user: 1,
    redemption_method: "in_store",
    terms: "Không áp dụng cho hàng sale, hàng nhập khẩu.",
    tags: ["beauty", "discount"],
    is_featured: false,
    is_active: true,
    created_at: daysAgo(21),
    updated_at: daysAgo(3),
  },
];

export const getDemoB2CCoupons = (params?: {
  search?: string;
  category?: string;
  status?: "active" | "all";
  limit?: number;
}) => {
  const state = readB2CState();
  let items = DEMO_COUPONS.filter((c) => c.is_active).map((c) => ({
    ...c,
    stock_remaining:
      typeof state.couponStockById[c.id] === "number"
        ? state.couponStockById[c.id]
        : c.stock_remaining,
  }));

  if (params?.search) {
    const q = params.search.toLowerCase();
    items = items.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.merchant_name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }

  if (params?.category && params.category !== "all") {
    items = items.filter((c) => c.category === params.category);
  }

  return { items: items.slice(0, params?.limit ?? 48), total_count: items.length };
};

export const redeemDemoB2CCoupon = (couponId: string) => {
  const state = readB2CState();
  const coupon = DEMO_COUPONS.find((c) => c.id === couponId && c.is_active);
  if (!coupon) {
    return { error: "COUPON_NOT_FOUND" as const, message: "Không tìm thấy ưu đãi." };
  }

  const currentStock =
    typeof state.couponStockById[coupon.id] === "number"
      ? state.couponStockById[coupon.id]
      : coupon.stock_remaining;
  if (currentStock <= 0) {
    return { error: "OUT_OF_STOCK" as const, message: "Ưu đãi này đã hết lượt đổi." };
  }

  const alreadyRedeemed = state.redeemedCountById[coupon.id] || 0;
  if (coupon.redemption_limit_per_user > 0 && alreadyRedeemed >= coupon.redemption_limit_per_user) {
    return {
      error: "REDEMPTION_LIMIT_REACHED" as const,
      message: "Bạn đã đạt giới hạn đổi ưu đãi này trong phiên Demo.",
    };
  }

  const availablePoints = Math.max(0, BASE_TOTAL_POINTS + state.pointsDelta);
  if (availablePoints < coupon.points_cost) {
    return {
      error: "INSUFFICIENT_POINTS" as const,
      message: `Cần ${coupon.points_cost} điểm nhưng bạn hiện có ${availablePoints} điểm.`,
    };
  }

  const nowIso = new Date().toISOString();
  const redemptionCode = `WC-DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const remainingPoints = availablePoints - coupon.points_cost;

  const nextState: DemoB2CState = {
    ...state,
    pointsDelta: state.pointsDelta - coupon.points_cost,
    couponStockById: {
      ...state.couponStockById,
      [coupon.id]: Math.max(0, currentStock - 1),
    },
    redeemedCountById: {
      ...state.redeemedCountById,
      [coupon.id]: alreadyRedeemed + 1,
    },
    rewardTransactions: [
      {
        id: `txn-redeem-${Date.now()}`,
        donation_id: null,
        transaction_type: "coupon_redeemed",
        points: -coupon.points_cost,
        description: `Đổi coupon: ${coupon.title} (${redemptionCode})`,
        created_at: nowIso,
      },
      ...state.rewardTransactions,
    ],
    recentActivity: [
      {
        id: `act-redeem-${Date.now()}`,
        donation_id: null,
        transaction_type: "coupon_redeemed",
        type: "coupon",
        title: `Đổi ưu đãi: ${coupon.title}`,
        item_label: `Mã voucher: ${redemptionCode}`,
        item_count: 1,
        points: -coupon.points_cost,
        status: "completed",
        created_at: nowIso,
      },
      ...state.recentActivity,
    ],
  };

  writeB2CState(nextState);

  return {
    result: {
      redemption_id: `rdm-demo-${Date.now()}`,
      coupon_id: coupon.id,
      coupon_title: coupon.title,
      redemption_code: redemptionCode,
      points_spent: coupon.points_cost,
      remaining_points: remainingPoints,
      expires_at: coupon.valid_until,
    },
  };
};

export const getDemoB2CDonations = (limit = 20) => ({
  items: readB2CState().donations.slice(0, limit),
});

export const getDemoB2CDonationById = (id: string) =>
  readB2CState().donations.find((d) => d.id === id) ?? null;

const FALLBACK_VIRGIN_EF_PER_KG = 6.0; // "Other Material (Proxy)" default

export const applyDemoB2CDonationDisposition = (
  id: string,
  disposition: "reuse" | "recycle" | "waste",
  note?: string | null
) => {
  const state = readB2CState();
  const donationIndex = state.donations.findIndex((d) => d.id === id);
  if (donationIndex < 0) {
    return null;
  }

  const donation = cloneB2CJson(state.donations[donationIndex]);
  const materialRewards = getDemoB2CMaterialRewards().items;
  const efById = new Map(materialRewards.map((m) => [m.id, m.co2_saved_per_kg]));

  const previousCo2 = donation.co2_saved;
  let newTotalCo2 = 0;
  donation.items = donation.items.map((item) => {
    const virginEf = efById.get(item.material_id) ?? FALLBACK_VIRGIN_EF_PER_KG;
    const itemCo2 = Number(
      dispositionCo2Saved(disposition, virginEf, item.weight_kg).toFixed(4)
    );
    newTotalCo2 += itemCo2;
    return { ...item, co2_saved: itemCo2 };
  });

  newTotalCo2 = Number(newTotalCo2.toFixed(4));
  const delta = Number((newTotalCo2 - previousCo2).toFixed(4));

  donation.co2_saved = newTotalCo2;
  donation.disposition = disposition;
  donation.disposition_note = note ?? null;
  donation.disposition_at = new Date().toISOString();
  donation.status = "completed";
  donation.completed_at = donation.completed_at ?? new Date().toISOString();

  const nextDonations = [...state.donations];
  nextDonations[donationIndex] = donation;
  writeB2CState({
    ...state,
    donations: nextDonations,
    co2Adjustment: Number((state.co2Adjustment + delta).toFixed(4)),
  });

  return { ...donation, co2_delta: delta };
};

export const createDemoB2CDonation = (payload: Record<string, unknown>) => {
  const state = readB2CState();
  const items = Array.isArray(payload.items) ? payload.items : [];
  const materialRewards = getDemoB2CMaterialRewards().items;
  const materialMap = new Map(materialRewards.map((m) => [m.id, m]));
  const category = String(payload.category || "charity");

  let basePoints = 0;
  let co2Saved = 0;
  let totalWeightKg = 0;
  const nowIso = new Date().toISOString();
  const resolvedItems = items.map((item: Record<string, unknown>, idx: number) => {
    const weightKg = Number(item.weight_kg) || 0;
    const reward = materialMap.get(String(item.material_id || ""));
    const pointsEarned = reward ? Math.round(reward.points_per_kg * weightKg) : 0;
    const itemCo2 = reward ? donationCo2Saved(category, reward.co2_saved_per_kg, weightKg) : 0;
    basePoints += pointsEarned;
    co2Saved += itemCo2;
    totalWeightKg += weightKg;
    return {
      id: `item-new-${Date.now()}-${idx}`,
      item_name: String(item.item_name || ""),
      item_type: String(item.item_type || ""),
      condition: String(item.condition || "good"),
      material_id: String(item.material_id || ""),
      material_name: reward?.material_name ?? null,
      material_category: reward?.material_category ?? null,
      weight_kg: weightKg,
      points_earned: pointsEarned,
      co2_saved: Number(itemCo2.toFixed(4)),
      created_at: nowIso,
    };
  });

  const bonusPoints = category === "charity" ? Math.round(basePoints * 0.5) : 0;
  const totalPointsEarned = basePoints + bonusPoints;

  const donation: DemoDonation = {
    id: `don-demo-${Date.now()}`,
    category,
    delivery_method: String(payload.delivery_method || "drop_off"),
    status: "pending",
    base_points: basePoints,
    bonus_points: bonusPoints,
    total_points: totalPointsEarned,
    co2_saved: Number(co2Saved.toFixed(4)),
    total_items: resolvedItems.length,
    total_weight_kg: Number(totalWeightKg.toFixed(3)),
    item_description: resolvedItems.map((i) => i.item_name).join(", "),
    shipping_tracking_number: String(payload.shipping_tracking_number || "") || null,
    confirmation_method: null,
    created_at: nowIso,
    confirmed_at: null,
    completed_at: null,
    collection_point: null,
    image_available: false,
    source_image: null,
    items: resolvedItems,
  };

  if (payload.collection_point_id) {
    const cp = DEMO_COLLECTION_POINTS.find((c) => c.id === payload.collection_point_id);
    if (cp) {
      donation.collection_point = {
        id: cp.id,
        name: cp.name,
        address: cp.address,
        city: cp.city,
        district: cp.district,
      };
    }
  }

  const label = donation.item_description || `${resolvedItems.length} món đồ`;
  writeB2CState({
    ...state,
    donations: [donation, ...state.donations],
    pointsDelta: state.pointsDelta + totalPointsEarned,
    rewardTransactions: [
      {
        id: `txn-don-${Date.now()}`,
        donation_id: donation.id,
        transaction_type: "points_earned",
        points: totalPointsEarned,
        description: `${category === "charity" ? "Quyên góp" : "Tái chế"} ${resolvedItems.length} món — ${label}`,
        created_at: nowIso,
      },
      ...state.rewardTransactions,
    ],
    recentActivity: [
      {
        id: `act-don-${Date.now()}`,
        donation_id: donation.id,
        transaction_type: "points_earned",
        type: category,
        title: category === "charity" ? "Quyên góp mới (Demo)" : "Tái chế mới (Demo)",
        item_label: `${label} (${resolvedItems.length} món)`,
        item_count: resolvedItems.length,
        points: totalPointsEarned,
        status: "pending",
        created_at: nowIso,
      },
      ...state.recentActivity,
    ],
  });

  return donation;
};

export const getDemoB2CRewardTransactions = (limit = 30) => ({
  items: readB2CState().rewardTransactions.slice(0, limit),
});

export const getDemoB2CImageAnalysis = () => ({
  detected_items: [
    {
      material_id: "10a00000-0000-4000-8000-000000000001",
      material_name: "Cotton 100%",
      item_name: "Áo thun",
      item_type: "T-shirt",
      confidence: 0.87,
      estimated_weight_kg: 0.4,
      condition: "good",
    },
  ],
  total_detected: 1,
  analysis_confidence: 0.87,
  notes: "Demo — phân tích AI mô phỏng. Tải ảnh thật để có kết quả chính xác hơn.",
});
