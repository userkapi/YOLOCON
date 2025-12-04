// Stripe Payment Handler - Configure with your Stripe API key

export interface PaymentRequest {
  pedido_id: string;
  amount: number;
  currency: string;
  description: string;
  customer_email: string;
}

export interface PaymentResponse {
  success: boolean;
  payment_id?: string;
  client_secret?: string;
  error?: string;
}

export async function createPaymentIntent(
  request: PaymentRequest
): Promise<PaymentResponse> {
  const stripeApiKey = process.env.STRIPE_SECRET_KEY;

  if (!stripeApiKey) {
    return {
      success: false,
      error: "Stripe API key not configured",
    };
  }

  try {
    // Create payment intent with Stripe API
    const response = await fetch("https://api.stripe.com/v1/payment_intents", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Bearer ${stripeApiKey}`,
      },
      body: new URLSearchParams({
        amount: Math.round(request.amount * 100).toString(), // Stripe expects cents
        currency: request.currency,
        description: request.description,
        receipt_email: request.customer_email,
        metadata: JSON.stringify({
          pedido_id: request.pedido_id,
        }),
      }).toString(),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.error?.message || "Payment intent creation failed",
      };
    }

    const data = await response.json();
    return {
      success: true,
      payment_id: data.id,
      client_secret: data.client_secret,
    };
  } catch (error) {
    console.error("Stripe error:", error);
    return {
      success: false,
      error: "Payment processing failed",
    };
  }
}

export async function verifyPaymentStatus(paymentIntentId: string): Promise<{
  status: string;
  amount: number;
  currency: string;
} | null> {
  const stripeApiKey = process.env.STRIPE_SECRET_KEY;

  if (!stripeApiKey) {
    return null;
  }

  try {
    const response = await fetch(
      `https://api.stripe.com/v1/payment_intents/${paymentIntentId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${stripeApiKey}`,
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return {
      status: data.status,
      amount: data.amount / 100,
      currency: data.currency,
    };
  } catch (error) {
    console.error("Error verifying payment:", error);
    return null;
  }
}
