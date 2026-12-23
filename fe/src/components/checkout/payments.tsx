/**
 * src/components/checkout/payments.tsx  (payment logic extracted unchanged from the old CheckoutPage)
 *
 * Payment flows:
 *   - PayPal  → native @paypal/react-paypal-js (no Stripe)
 *   - Google Pay → native Google Pay API (no Stripe)
 *   - COD     → direct order placement (no payment processor)
 *   - All others (card, apple_pay, etc.) → Stripe Elements
 */

import React, { useState, useEffect, useRef } from "react";
import styled from "styled-components";
import { spin } from '../../styles/animations';
import {
  Lock,
  Loader,
  ShoppingBag,
} from "lucide-react";
import { loadStripe } from "@stripe/stripe-js";
import {
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { PayPalButtons } from "@paypal/react-paypal-js";

import { useAppDispatch } from "../../store";
import { clearCart } from "../../store/cartSlice";
import { showToast } from "../../store/uiSlice";
import { theme } from "../../styles/theme";
import {
  Button,
} from "../../styles/shared";
import {
  ordersApi,
  stripeApi,
  paypalApi,
  OrderPayment,
} from "../../api/storefront";
import { ApiError } from "../../api/client";

// ─── Stripe publishable key ────────────────────────────────────────────────────
export const stripePromise = loadStripe(
  process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || "",
);

// ─── Apple Pay test mode detection ───────────────────────────────────────────
export const isApplePayAvailable = (): boolean => {
  // ApplePaySession is only available in Safari / WebKit
  return (
    typeof (window as any).ApplePaySession !== "undefined" &&
    (window as any).ApplePaySession.canMakePayments?.() === true
  );
};

export const isTestMode = (
  process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || ""
).startsWith("pk_test_");

// ─── Animations ───────────────────────────────────────────────────────────────

// ─── Layout ───────────────────────────────────────────────────────────────────
const Label = styled.label`
  font-size: 13px;
  font-weight: ${theme.fontWeights.medium};
  color: ${theme.colors.text};
`;

// ─── Payment styles ────────────────────────────────────────────────────────────
export const InfoBox = styled.div`
  font-size: 12px;
  color: ${theme.colors.text};
  margin-top: 4px;
  margin-bottom: 6px;
  padding: 10px 14px;
  background: rgba(70,174,136, 0.06);
  border-radius: 4px;
  line-height: 1.6;
`;
const SpinIcon = styled(Loader)`
  animation: ${spin} 0.8s linear infinite;
`;

// Stripe PaymentElement wrapper styles
const StripeBox = styled.div`
  .StripeElement {
    padding: 12px;
    border: 1px solid #dee6e3;
    border-radius: 4px;
    background: #fff;
    &--focus {
      border-color: ${theme.colors.primary};
    }
    &--invalid {
      border-color: #c8665b;
    }
  }
`;

// ─── Order summary ─────────────────────────────────────────────────────────────

// ─── Apple Pay test mode banner ───────────────────────────────────────────────
export const TestModeBanner = styled.div`
  background: #f8f3e8;
  border: 1px solid #e3ce9e;
  border-radius: 6px;
  padding: 10px 14px;
  font-size: 12px;
  color: #794d48;
  margin-bottom: 12px;
  line-height: 1.6;
  strong {
    color: #5d3b37;
  }
`;
export const ApplePayNote = styled.div`
  background: #e5f5ef;
  border: 1px solid #94d7be;
  border-radius: 6px;
  padding: 10px 14px;
  font-size: 12px;
  color: #2c745a;
  margin-top: 8px;
  line-height: 1.6;
`;
export const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  zip: "",
  country: "PL",
};
export type BillingForm = typeof INITIAL_FORM;

// ─── Payment methods data ──────────────────────────────────────────────────────
export type PayMethod =
  | "card"
  | "apple_pay"
  | "google_pay"
  | "paypal"
  | "klarna"
  | "revolut"
  | "sepa_debit"
  | "ideal"
  | "bancontact"
  | "sofort"
  | "giropay"
  | "eps"
  | "przelewy24"
  | "blik"
  | "cod";

export interface MethodDef {
  id: PayMethod;
  label: string;
  icon: string;
  badge?: string;
  info: string;
  group: "digital" | "bnpl" | "bank" | "local" | "offline";
}

export const METHODS: MethodDef[] = [
  {
    id: "card",
    label: "Credit / Debit Card",
    icon: "💳",
    group: "digital",
    info: "Visa, Mastercard, Amex, Maestro — enter your card details securely via Stripe.",
  },
  {
    id: "apple_pay",
    label: "Apple Pay",
    icon: "🍎",
    group: "digital",
    info: "Tap to pay with Face ID / Touch ID. Available on Safari & iOS devices.",
  },
  {
    id: "google_pay",
    label: "Google Pay",
    icon: "🔵",
    group: "digital",
    info: "One-tap checkout with your saved Google Pay card. Powered directly by the Google Pay API — no Stripe required.",
  },
  {
    id: "paypal",
    label: "PayPal",
    icon: "🅿️",
    badge: "Popular",
    group: "bnpl",
    info: "Pay now or use PayPal Pay Later. You will be redirected to PayPal.",
  },
  {
    id: "blik",
    label: "BLIK",
    icon: "📱",
    badge: "Poland",
    group: "local",
    info: "Poland — generate a 6-digit code in your banking app.",
  },
  {
    id: "cod",
    label: "Cash on Delivery",
    icon: "💵",
    group: "offline",
    info: "Pay in cash when your order arrives. No card needed.",
  },
];
export const GROUP_ORDER = ["digital", "bnpl", "bank", "local", "offline"] as const;

// ─── BLIK Payment Form ────────────────────────────────────────────────────────
// BLIK is a Polish instant payment — user generates a 6-digit code in their
// banking app and enters it here. Stripe captures it via confirmBlikPayment().
// Flow:
//   1. Create order (pending) on backend
//   2. Create PaymentIntent (PLN, payment_method_types: ['blik']) on backend
//   3. User enters 6-digit BLIK code
//   4. stripe.confirmBlikPayment() — Stripe calls the bank in real-time
//   5. Bank approves → paymentIntent status = 'succeeded'
//   6. Update order to paid + deduct stock

interface BlikFormProps {
  billing: typeof INITIAL_FORM;
  total: number;
  items: any[];
  onSuccess: (orderNum: string, firstName: string, email: string) => void;
  onError: (msg: string) => void;
}

const BlikDigitInput = styled.input`
  width: 44px;
  height: 56px;
  text-align: center;
  font-size: 22px;
  font-weight: 700;
  border: 2px solid #dee6e3;
  border-radius: 8px;
  outline: none;
  color: ${theme.colors.textDark};
  transition: border-color 0.15s;
  &:focus {
    border-color: ${theme.colors.primary};
    box-shadow: 0 0 0 3px rgba(70,174,136, 0.15);
  }
  &::-webkit-inner-spin-button,
  &::-webkit-outer-spin-button {
    -webkit-appearance: none;
  }
  -moz-appearance: textfield;
`;

const BlikTimerBar = styled.div<{ $pct: number }>`
  height: 3px;
  background: #e9efed;
  border-radius: 2px;
  margin-top: 10px;
  overflow: hidden;
  &::after {
    content: "";
    display: block;
    height: 100%;
    width: ${({ $pct }) => $pct}%;
    background: ${({ $pct }) => ($pct > 30 ? theme.colors.primary : "#c8665b")};
    transition:
      width 1s linear,
      background 0.3s;
  }
`;

export const BlikPaymentForm: React.FC<BlikFormProps> = ({
  billing,
  total,
  items,
  onSuccess,
  onError,
}) => {
  const stripe = useStripe();
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<"input" | "waiting" | "done">("input");
  const [secondsLeft, setSecondsLeft] = useState(120); // BLIK codes valid 2 min
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const dispatch = useAppDispatch();

  // Countdown timer — starts when user clicks Pay
  // Use a ref to avoid stale closure inside the setInterval callback
  const stageRef = useRef(stage);
  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    if (stage !== "waiting") return;
    setSecondsLeft(120);
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current!);
          // Use ref — not closed-over stage — to get the current value
          if (stageRef.current === "waiting") {
            setStage("input");
            onError(
              "BLIK code expired. Please generate a new code and try again.",
            );
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [stage, onError]);

  const handleDigit = (idx: number, val: string) => {
    if (!/^[0-9]?$/.test(val)) return;
    const next = [...code];
    next[idx] = val;
    setCode(next);
    if (val && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !code[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (pasted.length === 6) {
      setCode(pasted.split(""));
      inputRefs.current[5]?.focus();
    }
    e.preventDefault();
  };

  const fullCode = code.join("");

  const handlePay = async () => {
    if (!stripe) {
      onError("Stripe is not loaded.");
      return;
    }
    if (fullCode.length !== 6) {
      onError("Enter the full 6-digit BLIK code.");
      return;
    }
    if (
      !billing.firstName ||
      !billing.email ||
      !billing.address ||
      !billing.city
    ) {
      onError("Please fill in all required shipping fields.");
      return;
    }
    if (items.length === 0) {
      onError("Your cart is empty.");
      return;
    }

    setLoading(true);
    setStage("waiting");

    try {
      // 1. Create pending order
      const orderRes = await ordersApi.place({
        items: items.map((i) => ({
          productId: i.id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          image: i.image,
        })),
        billing: {
          firstName: billing.firstName,
          lastName: billing.lastName,
          email: billing.email,
          phone: billing.phone,
          address: billing.address,
          city: billing.city,
          state: billing.state,
          zip: billing.zip,
          country: billing.country,
        },
        payment: { method: "blik", status: "pending" },
      });

      const appOrderId = (orderRes.data as any)?.id || "";

      // 2. Create PaymentIntent (PLN, blik-only) on backend
      //    Pass appOrderId so the webhook can link payment → order
      const piRes = await stripeApi.createPaymentIntent({
        amount: total,
        payMethod: "blik",
        customerEmail: billing.email,
        orderId: appOrderId,
        billing: {
          firstName: billing.firstName,
          lastName: billing.lastName,
          email: billing.email,
          phone: billing.phone,
          address: billing.address,
          city: billing.city,
          state: billing.state,
          zip: billing.zip,
          country: billing.country,
        },
      });

      const { clientSecret } = piRes.data;
      if (!clientSecret) {
        onError("Payment setup failed. Please try again.");
        setStage("input");
        setLoading(false);
        return;
      }

      // 3. Confirm BLIK payment with the 6-digit code
      const { error, paymentIntent } = await stripe.confirmBlikPayment(
        clientSecret,
        {
          payment_method: {
            blik: {},
            billing_details: {
              name: `${billing.firstName} ${billing.lastName}`.trim(),
              email: billing.email,
            },
          },
          payment_method_options: {
            blik: { code: fullCode },
          },
        },
      );

      clearInterval(timerRef.current!);

      if (error) {
        setStage("input");
        setCode(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
        onError(error.message || "BLIK payment failed. Please try again.");
        setLoading(false);
        return;
      }

      if (paymentIntent?.status === "succeeded") {
        // 4. Payment confirmed — the Stripe webhook (payment_intent.succeeded)
        //    will mark the order as paid and deduct stock server-side.
        //    We just clear the cart and show success to the user.
        dispatch(clearCart());
        dispatch(
          showToast({
            message: "BLIK payment successful! 🎉",
            type: "success",
          }),
        );
        setStage("done");
        onSuccess(
          (orderRes.data as any)?.orderNumber || "",
          billing.firstName,
          billing.email,
        );
      }
    } catch (err) {
      clearInterval(timerRef.current!);
      setStage("input");
      setCode(["", "", "", "", "", ""]);
      onError(
        err instanceof ApiError
          ? err.message
          : "BLIK payment failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Code input */}
      <div style={{ marginBottom: 16 }}>
        <Label style={{ display: "block", marginBottom: 10, fontSize: 14 }}>
          📱 Enter your 6-digit BLIK code
        </Label>
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          {code.map((digit, idx) => (
            <BlikDigitInput
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="number"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigit(idx, e.target.value.slice(-1))}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={idx === 0 ? handlePaste : undefined}
              disabled={loading}
              autoFocus={idx === 0}
            />
          ))}
        </div>

        {stage === "waiting" && (
          <>
            <div
              style={{
                textAlign: "center",
                marginTop: 12,
                fontSize: 13,
                color: theme.colors.text,
              }}
            >
              ⏳ Waiting for bank approval… {Math.floor(secondsLeft / 60)}:
              {String(secondsLeft % 60).padStart(2, "0")}
            </div>
            <BlikTimerBar $pct={(secondsLeft / 120) * 100} />
          </>
        )}

        <div
          style={{
            textAlign: "center",
            marginTop: 10,
            fontSize: 12,
            color: "#888",
          }}
        >
          Open your banking app → BLIK → copy the 6-digit code here
        </div>
      </div>

      <Button
        style={{ width: "100%", justifyContent: "center", gap: 8 }}
        onClick={handlePay}
        disabled={loading || fullCode.length !== 6 || !stripe}
      >
        {loading ? (
          <>
            <SpinIcon size={14} /> Waiting for bank…
          </>
        ) : (
          <>
            <ShoppingBag size={16} /> Pay with BLIK
          </>
        )}
      </Button>

      <p
        style={{
          textAlign: "center",
          fontSize: 11,
          color: theme.colors.text,
          marginTop: 10,
        }}
      >
        <Lock size={11} style={{ verticalAlign: "middle", marginRight: 4 }} />
        Secured by Stripe — BLIK code is never stored
      </p>
    </div>
  );
};

// ─── Stripe Payment Form (inner — uses hooks that need <Elements>) ─────────────
interface StripeFormProps {
  billing: typeof INITIAL_FORM;
  payMethod: PayMethod;
  total: number;
  onSuccess: (orderNum: string, firstName: string, email: string) => void;
  onError: (msg: string) => void;
  items: any[];
}

export const StripePaymentForm: React.FC<StripeFormProps> = ({
  billing,
  payMethod,
  total,
  onSuccess,
  onError,
  items,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const dispatch = useAppDispatch();

  const handleSubmit = async () => {
    if (!stripe || !elements) {
      onError("Stripe is not loaded yet. Please wait a moment.");
      return;
    }

    if (
      !billing.firstName ||
      !billing.email ||
      !billing.address ||
      !billing.city
    ) {
      onError("Please fill in all required shipping fields.");
      return;
    }

    if (items.length === 0) {
      onError("Your cart is empty.");
      return;
    }

    setLoading(true);

    try {
      // 1. Submit the Elements form (validates card fields)
      const { error: submitError } = await elements.submit();
      if (submitError) {
        onError(submitError.message || "Please check your card details.");
        setLoading(false);
        return;
      }

      // 2. Create PaymentIntent on backend (only on Place Order click)
      const piRes = await stripeApi.createPaymentIntent({
        amount: total,
        payMethod,
        customerEmail: billing.email,
        billing: {
          firstName: billing.firstName,
          lastName: billing.lastName,
          email: billing.email,
          phone: billing.phone,
          address: billing.address,
          city: billing.city,
          state: billing.state,
          zip: billing.zip,
          country: billing.country,
        },
      });

      const { clientSecret } = piRes.data;
      if (!clientSecret) {
        onError("Payment setup failed. Please try again.");
        setLoading(false);
        return;
      }

      // 3. Confirm payment with the fresh clientSecret
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: window.location.origin + "/checkout?stripe_return=1",
          payment_method_data: {
            billing_details: {
              name: `${billing.firstName} ${billing.lastName}`.trim(),
              email: billing.email,
              phone: billing.phone || undefined,
              address: {
                line1: billing.address,
                city: billing.city,
                state: billing.state || undefined,
                postal_code: billing.zip || undefined,
                country: billing.country || "PL",
              },
            },
          },
        },
        redirect: "if_required",
      });

      if (error) {
        onError(error.message || "Payment failed. Please try again.");
        setLoading(false);
        return;
      }

      const stripePaymentIntentId = paymentIntent?.id || "";
      const stripeStatus = paymentIntent?.status || "succeeded";

      // 4. Retrieve card details from Stripe PaymentMethod (gives us last4, expiry, brand)
      //    paymentIntent.payment_method is a string PM id after confirmPayment
      let resolvedCardDetails: OrderPayment["cardDetails"] | undefined;
      const pmId =
        typeof (paymentIntent as any)?.payment_method === "string"
          ? ((paymentIntent as any).payment_method as string)
          : "";

      if (pmId && pmId.startsWith("pm_")) {
        try {
          const pmRes = await stripeApi.getPaymentMethod(
            pmId,
            `${billing.firstName} ${billing.lastName}`.trim(),
          );
          if (pmRes.success && pmRes.data?.cardDetails) {
            resolvedCardDetails = pmRes.data.cardDetails;
          }
        } catch (_pmErr) {
          // Non-fatal — card details can be patched by webhook later
          console.warn("Could not retrieve payment method details:", _pmErr);
        }
      }

      // 5. Place order on backend with confirmed paymentIntentId + card details
      const orderPayment: OrderPayment = {
        method: payMethod,
        status: "paid" as any,
        transactionId: stripePaymentIntentId,
        orderPaymentStatus: stripeStatus,
        cardDetails: resolvedCardDetails,
      };

      const res = await ordersApi.place({
        items: items.map((i) => ({
          productId: i.id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          image: i.image,
        })),
        billing: {
          firstName: billing.firstName,
          lastName: billing.lastName,
          email: billing.email,
          phone: billing.phone,
          address: billing.address,
          city: billing.city,
          state: billing.state,
          zip: billing.zip,
          country: billing.country,
        },
        payment: orderPayment,
      });

      if (res.success) {
        dispatch(clearCart());
        dispatch(
          showToast({
            message: "Order placed successfully! 🎉",
            type: "success",
          }),
        );
        onSuccess(
          (res.data as any)?.orderNumber || "",
          billing.firstName,
          billing.email,
        );
      }
    } catch (err) {
      onError(
        err instanceof ApiError
          ? err.message
          : "Order failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Stripe PaymentElement renders the correct UI per payment method.
          Apple Pay / Google Pay wallet buttons appear here automatically
          when the browser/device supports them — no extra code needed. */}
      <StripeBox>
        <PaymentElement
          options={{
            // 'tabs' layout shows each PM as a tab; 'accordion' stacks them.
            // google_pay is handled outside Stripe — this block never runs for it.
            layout:
              payMethod === "apple_pay"
                ? { type: "tabs", defaultCollapsed: false }
                : "tabs",
            wallets: {
              // Only show Apple Pay button for apple_pay method.
              // For BLIK and other local methods, suppress wallets so Stripe
              // does not render a confusing saved-card / Link UI on top.
              applePay: payMethod === "apple_pay" ? "auto" : "never",
              googlePay: "never", // Google Pay is handled natively, never via Stripe
            },
          }}
        />
      </StripeBox>
      <p style={{ fontSize: 11, color: "#5c6660", marginTop: 10 }}>
        🔒 Your payment details are securely handled by Stripe. We never see
        your card number.
      </p>
      <Button
        style={{
          width: "100%",
          marginTop: 16,
          justifyContent: "center",
          gap: 8,
        }}
        onClick={handleSubmit}
        disabled={loading || !stripe}
      >
        {loading ? (
          <>
            <SpinIcon size={14} /> Processing…
          </>
        ) : (
          <>
            <ShoppingBag size={16} /> Place Order
          </>
        )}
      </Button>
      <p
        style={{
          textAlign: "center",
          fontSize: 11,
          color: theme.colors.text,
          marginTop: 10,
        }}
      >
        <Lock size={11} style={{ verticalAlign: "middle", marginRight: 4 }} />
        Secured by Stripe — 256-bit SSL encryption
      </p>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 6,
          marginTop: 10,
          flexWrap: "wrap",
        }}
      >
        {[
          "💳",
          "🍎",
          "🔵",
          "🅿️",
          "🟣",
          "🔷",
          "🏦",
          "🇳🇱",
          "🇧🇪",
          "⚡",
          "🇩🇪",
          "🇦🇹",
          "🇵🇱",
          "📱",
          "💵",
        ].map((icon, i) => (
          <span key={i} style={{ fontSize: 16 }}>
            {icon}
          </span>
        ))}
      </div>
    </div>
  );
};

// ─── PayPal Section (native — no Stripe) ─────────────────────────────────────
interface PayPalSectionProps {
  billing: typeof INITIAL_FORM;
  total: number;
  items: any[];
  onSuccess: (orderNum: string, firstName: string, email: string) => void;
  onError: (msg: string) => void;
  triggerRef?: React.MutableRefObject<(() => void) | null>;
}

export const PayPalSection: React.FC<PayPalSectionProps> = ({
  billing,
  total,
  items,
  onSuccess,
  onError,
  triggerRef,
}) => {
  const dispatch = useAppDispatch();
  const appOrderRef = useRef<string>("");
  const paypalButtonRef = useRef<HTMLDivElement>(null);

  // Expose a trigger so the Order Summary "Place Order" button can click the PayPal button
  useEffect(() => {
    if (triggerRef) {
      triggerRef.current = () => {
        // Find and click the PayPal button inside the hidden container
        const btn = paypalButtonRef.current?.querySelector(
          "button, .paypal-button",
        ) as HTMLElement | null;
        if (btn) {
          btn.click();
        }
      };
    }
    return () => {
      if (triggerRef) triggerRef.current = null;
    };
  }, [triggerRef]);

  return (
    <div>
      <InfoBox>
        🅿️ <strong>PayPal</strong> — Click the button below to pay securely via
        PayPal. You can use your PayPal balance, bank account, or any card saved
        in PayPal. No Stripe involved.
      </InfoBox>

      {!process.env.REACT_APP_PAYPAL_CLIENT_ID && (
        <div
          style={{
            background: "#f4ecd8",
            border: "1px solid #c79e3f",
            borderRadius: 6,
            padding: "10px 14px",
            fontSize: 12,
            color: "#6a541f",
            marginBottom: 12,
          }}
        >
          ⚠️ <strong>Setup required:</strong> Add{" "}
          <code>REACT_APP_PAYPAL_CLIENT_ID=your_sandbox_client_id</code> to your
          frontend <code>.env</code> file and restart the dev server.
        </div>
      )}

      {/* PayPalScriptProvider is mounted at CheckoutPage level (above) so the
          SDK is initialised only once and never re-mounts on re-render.
          PayPalButtons here are rendered inside that outer Provider. */}
      {/* PayPal buttons — visible inline */}
      <div ref={paypalButtonRef}>
        <PayPalButtons
          style={{
            layout: "vertical",
            color: "blue",
            shape: "rect",
            label: "pay",
            height: 45,
          }}
          forceReRender={[total]}
          createOrder={async () => {
            if (
              !billing.firstName ||
              !billing.email ||
              !billing.address ||
              !billing.city
            ) {
              onError(
                "Please fill in all required shipping fields before paying.",
              );
              throw new Error("Missing billing fields");
            }
            if (items.length === 0) {
              onError("Your cart is empty.");
              throw new Error("Empty cart");
            }

            try {
              // 1. Create a pending app order first
              const orderRes = await ordersApi.place({
                items: items.map((i) => ({
                  productId: i.id,
                  name: i.name,
                  price: i.price,
                  quantity: i.quantity,
                  image: i.image,
                })),
                billing: {
                  firstName: billing.firstName,
                  lastName: billing.lastName,
                  email: billing.email,
                  phone: billing.phone,
                  address: billing.address,
                  city: billing.city,
                  state: billing.state,
                  zip: billing.zip,
                  country: billing.country,
                },
                payment: { method: "paypal", status: "pending" },
              });

              appOrderRef.current = (orderRes.data as any)?.id || "";

              // 2. Create PayPal order linked to app order
              const ppRes = await paypalApi.createOrder({
                amount: total,
                currency: "USD",
                orderId: appOrderRef.current,
              });

              return ppRes.data.id; // PayPal order ID — returned to SDK
            } catch (err) {
              onError(
                err instanceof ApiError
                  ? err.message
                  : "Failed to start PayPal payment.",
              );
              throw err;
            }
          }}
          onApprove={async (data: { orderID: string }) => {
            try {
              const res = await paypalApi.captureOrder({
                paypalOrderId: data.orderID,
                appOrderId: appOrderRef.current,
              });

              if (res.success) {
                dispatch(clearCart());
                dispatch(
                  showToast({
                    message: "PayPal payment successful! 🎉",
                    type: "success",
                  }),
                );
                onSuccess(
                  (res.data as any)?.paypalOrderId || "",
                  billing.firstName,
                  billing.email,
                );
              } else {
                onError("PayPal capture failed. Please contact support.");
              }
            } catch (err) {
              onError(
                err instanceof ApiError
                  ? err.message
                  : "PayPal payment capture failed.",
              );
            }
          }}
          onError={(err: unknown) => {
            console.error("[PayPal] error:", err);
            onError(
              "PayPal encountered an error. Please try again or choose another payment method.",
            );
          }}
          onCancel={() => {
            dispatch(
              showToast({
                message: "PayPal payment cancelled.",
                type: "info",
              }),
            );
          }}
        />
      </div>

      <p
        style={{
          textAlign: "center",
          fontSize: 11,
          color: theme.colors.text,
          marginTop: 10,
        }}
      >
        <Lock size={11} style={{ verticalAlign: "middle", marginRight: 4 }} />
        Secured by PayPal — your financial details are never shared with us
      </p>
    </div>
  );
};

// ─── Initial form state ───────────────────────────────────────────────────────
