// Stripe frontend utilities
export const STRIPE_PUBLIC_KEY = "pk_test_51SYEGIRikRIR4DqXEqxrLgNnBzWFxyfAbMfYksvL4MJLqIND92Pe06QAhWwOK5yPGRooL4t5hKEGV1DyDSShC3hC00W0jfHhAt";

export interface CreatePaymentIntentRequest {
  pedido_id: string;
  amount: number;
  currency?: string;
  description?: string;
  customer_email: string;
  customer_name?: string;
}

export interface PaymentIntentResponse {
  success: boolean;
  payment_id?: string;
  client_secret?: string;
  error?: string;
}

/**
 * Create a Stripe payment intent via backend
 */
export async function createPaymentIntent(
  request: CreatePaymentIntentRequest
): Promise<PaymentIntentResponse> {
  try {
    const response = await fetch("/api/payments/create-intent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.error || "Failed to create payment intent",
      };
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Payment intent creation error:", error);
    return {
      success: false,
      error: "Payment request failed",
    };
  }
}

/**
 * Verify payment status
 */
export async function verifyPaymentStatus(
  paymentIntentId: string
): Promise<{
  status: string;
  amount: number;
  currency: string;
} | null> {
  try {
    const response = await fetch(
      `/api/payments/verify/${paymentIntentId}`,
      {
        method: "GET",
      }
    );

    if (!response.ok) {
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error("Payment verification error:", error);
    return null;
  }
}

/**
 * Load Stripe.js library
 */
export async function loadStripe(): Promise<any> {
  if ((window as any).Stripe) {
    return (window as any).Stripe;
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://js.stripe.com/v3/";
    script.onload = () => {
      resolve((window as any).Stripe);
    };
    script.onerror = () => {
      reject(new Error("Failed to load Stripe"));
    };
    document.head.appendChild(script);
  });
}

/**
 * Initialize Stripe instance
 */
export async function initializeStripe() {
  try {
    const Stripe = await loadStripe();
    return Stripe(STRIPE_PUBLIC_KEY);
  } catch (error) {
    console.error("Error initializing Stripe:", error);
    return null;
  }
}
