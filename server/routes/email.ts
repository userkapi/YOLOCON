import { Router, Request, Response } from "express";
import {
  sendEmail,
  getPedidoConfirmationEmail,
  getOrderStatusChangeEmail,
  getPaymentConfirmationEmail,
} from "../lib/email";

const router = Router();

// POST /api/email/send-order-confirmation
// Send order confirmation email to client
router.post("/send-order-confirmation", async (req: Request, res: Response) => {
  try {
    const { client_email, client_name, tracking_number, product_name } =
      req.body;

    // Validate input
    if (!client_email || !client_name || !tracking_number) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
      });
    }

    const htmlContent = getPedidoConfirmationEmail(
      client_name,
      tracking_number,
      product_name || "Tu solicitud"
    );

    const result = await sendEmail({
      to: client_email,
      subject: `Solicitud Recibida - Número: ${tracking_number}`,
      html: htmlContent,
      text: `Hola ${client_name}, hemos recibido tu solicitud con número de seguimiento ${tracking_number}`,
    });

    res.json(result);
  } catch (error) {
    console.error("Email send error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to send email",
    });
  }
});

// POST /api/email/send-status-update
// Send order status update email to client
router.post("/send-status-update", async (req: Request, res: Response) => {
  try {
    const { client_email, client_name, order_number, new_status } = req.body;

    // Validate input
    if (!client_email || !client_name || !order_number || !new_status) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
      });
    }

    const htmlContent = getOrderStatusChangeEmail(
      client_name,
      order_number,
      new_status
    );

    const result = await sendEmail({
      to: client_email,
      subject: `Actualización de tu Pedido ${order_number}`,
      html: htmlContent,
      text: `Tu pedido ${order_number} ha sido actualizado a: ${new_status}`,
    });

    res.json(result);
  } catch (error) {
    console.error("Email send error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to send email",
    });
  }
});

// POST /api/email/send-payment-confirmation
// Send payment confirmation email to client
router.post("/send-payment-confirmation", async (req: Request, res: Response) => {
  try {
    const { client_email, client_name, order_number, amount, currency } =
      req.body;

    // Validate input
    if (!client_email || !client_name || !order_number || !amount) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
      });
    }

    const htmlContent = getPaymentConfirmationEmail(
      client_name,
      order_number,
      amount,
      currency || "USD"
    );

    const result = await sendEmail({
      to: client_email,
      subject: `Pago Confirmado - Pedido ${order_number}`,
      html: htmlContent,
      text: `Tu pago de ${currency || "USD"} ${amount.toFixed(2)} para el pedido ${order_number} ha sido confirmado`,
    });

    res.json(result);
  } catch (error) {
    console.error("Email send error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to send email",
    });
  }
});

export default router;
