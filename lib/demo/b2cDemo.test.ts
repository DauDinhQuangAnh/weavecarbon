import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ensureAccessToken,
  setApiRequestAdapter,
  type ApiRequestAdapterRequest,
} from "@/lib/apiClient";
import { createDemoB2CApiRequestAdapter } from "@/lib/demo/apiAdapter";
import { resetDemoB2CState } from "@/lib/demo/domain/b2c";
import { B2C_DEMO_STATE_STORAGE_KEY } from "@/lib/demo/constants";
import { isDemoB2CPath } from "@/lib/demo/routes";

const makeReq = (
  path: string,
  method = "GET",
  body?: unknown
): ApiRequestAdapterRequest => ({
  path,
  url: `http://demo.local${path}`,
  method,
  options: {},
  headers: new Headers(),
  body: body as ApiRequestAdapterRequest["body"],
  hasExplicitAuthorization: false,
});

const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
};

describe("B2C local demo adapter & sessionStorage cache", () => {
  let session: Storage;

  beforeEach(() => {
    session = createMemoryStorage();
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { sessionStorage: session, localStorage: createMemoryStorage() },
    });
    resetDemoB2CState();
  });

  afterEach(() => {
    resetDemoB2CState();
    Reflect.deleteProperty(globalThis, "window");
  });

  it("persists donations, updates points & transactions, redeems coupons locally, and resets cleanly", async () => {
    const adapter = createDemoB2CApiRequestAdapter();

    const initialDash = await adapter(makeReq("/b2c/dashboard", "GET"));
    expect(initialDash.handled).toBe(true);
    const startPoints = (initialDash.value as { rewards_summary: { total_points: number } }).rewards_summary.total_points;
    expect(startPoints).toBe(1250);

    // 1. Create a donation
    const created = await adapter(
      makeReq("/b2c/donations", "POST", {
        category: "charity",
        delivery_method: "drop_off",
        collection_point_id: "cp-hcm-001",
        items: [
          {
            item_name: "Áo khoác jean demo",
            item_type: "Jacket",
            condition: "good",
            material_id: "10a00000-0000-4000-8000-000000000001",
            weight_kg: 1.5,
          },
        ],
      })
    );
    expect(created.handled).toBe(true);
    expect(created.error).toBeUndefined();
    expect(session.getItem(B2C_DEMO_STATE_STORAGE_KEY)).not.toBeNull();

    // 2. Redeem a coupon locally (cpn-demo-003 costs 150 points)
    const redeemRes = await adapter(makeReq("/b2c/coupons/cpn-demo-003/redeem", "POST", {}));
    expect(redeemRes.handled).toBe(true);
    expect(redeemRes.error).toBeUndefined();
    const redeemData = redeemRes.value as {
      coupon_id: string;
      redemption_code: string;
      points_spent: number;
      remaining_points: number;
    };
    expect(redeemData.coupon_id).toBe("cpn-demo-003");
    expect(redeemData.points_spent).toBe(150);
    expect(redeemData.redemption_code).toMatch(/^WC-DEMO-/);

    // 3. Verify reward transactions recorded both donation & redemption
    const txnsRes = await adapter(makeReq("/b2c/reward-transactions?limit=10", "GET"));
    const txns = (txnsRes.value as { items: Array<{ transaction_type: string }> }).items;
    expect(txns[0].transaction_type).toBe("coupon_redeemed");
    expect(txns[1].transaction_type).toBe("points_earned");

    // 4. Reset demo restores original points & clears sessionStorage
    resetDemoB2CState();
    expect(session.getItem(B2C_DEMO_STATE_STORAGE_KEY)).toBeNull();
    const afterReset = await adapter(makeReq("/b2c/dashboard", "GET"));
    expect(
      (afterReset.value as { rewards_summary: { total_points: number } }).rewards_summary.total_points
    ).toBe(1250);
  });

  it("identifies /demo/b2c paths and short-circuits ensureAccessToken when local demo adapter is active", async () => {
    expect(isDemoB2CPath("/demo/b2c")).toBe(true);
    expect(isDemoB2CPath("/demo/b2c/coupons")).toBe(true);
    expect(isDemoB2CPath("/demo/overview")).toBe(false);
    expect(isDemoB2CPath("/b2c")).toBe(false);

    const adapter = createDemoB2CApiRequestAdapter();
    setApiRequestAdapter(adapter);
    try {
      const token = await ensureAccessToken();
      expect(token).toBe("demo-local-token");
    } finally {
      setApiRequestAdapter(null);
    }
  });
});
