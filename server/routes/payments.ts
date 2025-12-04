import { Router, Request, Response } from "express";
import { createPaymentIntent, verifyPaymentStatus } from "../lib/stripe";
import { sendEmail, getPaymentConfirmationEmail } from "../lib/email";

const router = Router();

// POST /api/payments/create-intent
// Create a Stripe payment intent for a pedido
router.post("/create-intent", async (req: Request, res: Response) => {
  try {
    const { pedido_id, amount, currency, description, customer_email } =
      req.body;

    // Validate input
    if (!pedido_id || !amount || !customer_email) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: pedido_id, amount, customer_email",
      });
    }

    // Create payment intent with Stripe
    const result = await createPaymentIntent({
      pedido_id,
      amount,
      currency: currency || "USD",
      description: description || `Pedido ${pedido_id}`,
      customer_email,
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.json(result);
  } catch (error) {
    console.error("Payment creation error:", error);
    res.status(500).json({
      success: false,
      error: "Payment creation failed",
    });
  }
});

// GET /api/payments/verify/:payment_intent_id
// Verify payment status with Stripe
router.get("/verify/:payment_intent_id", async (req: Request, res: Response) => {
  try {
    const { payment_intent_id } = req.params;

    const paymentStatus = await verifyPaymentStatus(payment_intent_id);

    if (!paymentStatus) {
      return res.status(404).json({
        success: false,
        error: "Payment not found",
      });
    }

    return res.json({
      success: true,
      status: paymentStatus.status,
      amount: paymentStatus.amount,
      currency: paymentStatus.currency,
    });
  } catch (error) {
    console.error("Payment verification error:", error);
    res.status(500).json({
      success: false,
      error: "Payment verification failed",
    });
  }
});

// POST /api/payments/webhook
// Handle Stripe webhook events
router.post("/webhook", async (req: Request, res: Response) => {
  try {
    const event = req.body;

    // Stripe webhook types to handle
    switch (event.type) {
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object;
        const pedidoId = paymentIntent.metadata?.pedido_id;
        const customerEmail = paymentIntent.receipt_email;

        // Send payment confirmation email
        if (customerEmail) {
          const emailResult = await sendEmail({
            to: customerEmail,
            subject: "Pago Confirmado - Yo Te Lo Consigo",
            html: getPaymentConfirmationEmail(
              "Cliente",
              pedidoId || "Unknown",
              paymentIntent.amount / 100
            ),
          });
          console.log("Payment confirmation email:", emailResult);
        }

        // Here you would update the pedido status in the database
        console.log("Payment succeeded for pedido:", pedidoId);
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object;
        const pedidoId = paymentIntent.metadata?.pedido_id;

        console.log("Payment failed for pedido:", pedidoId);
        // Here you would update the pedido status or send failure notification
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object;
        console.log("Charge refunded:", charge.id);
        // Handle refunds
        break;
      }

      default:
        // Unhandled event type
        console.log("Unhandled event type:", event.type);
    }

    // Always return 200 to acknowledge receipt
    res.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);
    res.status(500).json({
      success: false,
      error: "Webhook processing failed",
    });
  }
});

export default router;
