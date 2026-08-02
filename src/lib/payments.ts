import type { Instalment, PaymentIntent, PaymentPlan } from "./types";
import { addDays } from "./format";

/**
 * The payment layer is written against a provider interface rather than a
 * specific PSP, because the only thing standing between this and real money is
 * swapping `mockProvider` for a Stripe/Checkout.com/Telr implementation and
 * moving `confirm` behind a server route.
 *
 * Nothing here ever sees a full card number: the UI validates and formats the
 * PAN locally, then hands over only the last four digits, exactly as a real
 * integration would once the PAN has been exchanged for a token by the
 * provider's own SDK.
 */
export interface PaymentProvider {
  readonly name: string;
  createIntent(input: {
    amount: number;
    cardLast4: string;
    description: string;
  }): Promise<PaymentIntent>;
  confirm(intent: PaymentIntent): Promise<PaymentIntent>;
  refund(intent: PaymentIntent): Promise<PaymentIntent>;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function intentId() {
  return `pi_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Test cards mirror the ones a real PSP publishes, so the failure path is demoable. */
export const TEST_CARDS = {
  success: "4242 4242 4242 4242",
  declined: "4000 0000 0000 0002",
  insufficientFunds: "4000 0000 0000 9995",
};

const DECLINE_LAST4: Record<string, string> = {
  "0002": "Your bank declined the payment.",
  "9995": "Insufficient funds on this card.",
};

export const mockProvider: PaymentProvider = {
  name: "Koora Pay (sandbox)",

  async createIntent({ amount, cardLast4 }) {
    await sleep(220);
    return {
      id: intentId(),
      amount,
      currency: "AED",
      status: "requires_payment",
      cardLast4,
      createdAt: new Date().toISOString(),
    };
  },

  async confirm(intent) {
    // Authorisation, then capture — two hops, like the real thing.
    await sleep(520);
    const declineReason = DECLINE_LAST4[intent.cardLast4];
    if (declineReason) {
      return { ...intent, status: "failed", failureReason: declineReason };
    }
    await sleep(360);
    return { ...intent, status: "captured", capturedAt: new Date().toISOString() };
  },

  async refund(intent) {
    await sleep(400);
    return { ...intent, status: "refunded" };
  },
};

/* ── Payment plans ────────────────────────────────────────────────────────── */

export const PLAN_LABEL: Record<PaymentPlan, string> = {
  now: "Pay now",
  deposit: "Deposit now",
  instalments: "Pay in 3",
};

/**
 * How much of the organiser's own share is taken at checkout. The rest becomes
 * scheduled instalments held against the same card.
 */
export function dueToday(share: number, plan: PaymentPlan) {
  if (plan === "deposit") return round(share * 0.2);
  if (plan === "instalments") return round(share / 3);
  return round(share);
}

export function buildInstalments(
  share: number,
  plan: PaymentPlan,
  playDate: string,
  today: string,
): Instalment[] {
  const first = dueToday(share, plan);
  const paid: Instalment = {
    id: "i1",
    dueDate: today,
    amount: first,
    status: "paid",
  };

  if (plan === "now") return [paid];

  if (plan === "deposit") {
    return [
      paid,
      {
        id: "i2",
        // The balance is taken on the day of play, before you turn up.
        dueDate: playDate,
        amount: round(share - first),
        status: "scheduled",
      },
    ];
  }

  // Pay in 3: today, then two more a fortnight apart.
  const remainder = round(share - first);
  const second = round(remainder / 2);
  return [
    paid,
    { id: "i2", dueDate: addDays(today, 14), amount: second, status: "scheduled" },
    { id: "i3", dueDate: addDays(today, 28), amount: round(remainder - second), status: "scheduled" },
  ];
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

/** Split `total` across `n` people without losing fils to rounding. */
export function evenSplit(total: number, n: number): number[] {
  if (n <= 0) return [];
  const fils = Math.round(total * 100);
  const base = Math.floor(fils / n);
  const remainder = fils - base * n;
  return Array.from({ length: n }, (_, i) => (base + (i < remainder ? 1 : 0)) / 100);
}
