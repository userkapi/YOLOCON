// Email Notification Handler - Configure with SendGrid or Mailgun credentials

export interface EmailRequest {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailResponse {
  success: boolean;
  message_id?: string;
  error?: string;
}

// SendGrid implementation
async function sendViasendGrid(
  request: EmailRequest
): Promise<EmailResponse> {
  const sendgridApiKey = process.env.SENDGRID_API_KEY;

  if (!sendgridApiKey) {
    return {
      success: false,
      error: "SendGrid API key not configured",
    };
  }

  try {
    const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sendgridApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        personalizations: [
          {
            to: [{ email: request.to }],
          },
        ],
        from: {
          email: process.env.SENDGRID_FROM_EMAIL || "noreply@yotelloconsigo.com",
          name: "Yo Te Lo Consigo",
        },
        subject: request.subject,
        content: [
          {
            type: "text/html",
            value: request.html,
          },
          {
            type: "text/plain",
            value: request.text || request.html,
          },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return {
        success: false,
        error: error || "SendGrid send failed",
      };
    }

    // SendGrid returns 202 for successful sends
    return {
      success: true,
      message_id: response.headers.get("x-message-id") || "sent",
    };
  } catch (error) {
    console.error("SendGrid error:", error);
    return {
      success: false,
      error: "Email send failed",
    };
  }
}

// Mailgun implementation (alternative)
async function sendViaMailgun(
  request: EmailRequest
): Promise<EmailResponse> {
  const mailgunApiKey = process.env.MAILGUN_API_KEY;
  const mailgunDomain = process.env.MAILGUN_DOMAIN;

  if (!mailgunApiKey || !mailgunDomain) {
    return {
      success: false,
      error: "Mailgun credentials not configured",
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.append("from", `Yo Te Lo Consigo <noreply@${mailgunDomain}>`);
    formData.append("to", request.to);
    formData.append("subject", request.subject);
    formData.append("html", request.html);
    if (request.text) {
      formData.append("text", request.text);
    }

    const response = await fetch(
      `https://api.mailgun.net/v3/${mailgunDomain}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(
            `api:${mailgunApiKey}`
          ).toString("base64")}`,
        },
        body: formData,
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.message || "Mailgun send failed",
      };
    }

    const data = await response.json();
    return {
      success: true,
      message_id: data.id,
    };
  } catch (error) {
    console.error("Mailgun error:", error);
    return {
      success: false,
      error: "Email send failed",
    };
  }
}

export async function sendEmail(request: EmailRequest): Promise<EmailResponse> {
  // Try SendGrid first if key is present
  if (process.env.SENDGRID_API_KEY) {
    return sendViasendGrid(request);
  }

  // Fall back to Mailgun
  if (process.env.MAILGUN_API_KEY && process.env.MAILGUN_DOMAIN) {
    return sendViaMailgun(request);
  }

  return {
    success: false,
    error: "No email service configured",
  };
}

// Email template functions
export function getPedidoConfirmationEmail(
  clientName: string,
  trackingNumber: string,
  productName: string
): string {
  return `
    <h2>¡Tu solicitud fue recibida!</h2>
    <p>Hola ${clientName},</p>
    <p>Hemos recibido tu solicitud para: <strong>${productName}</strong></p>
    <p>Tu número de seguimiento es: <strong>${trackingNumber}</strong></p>
    <p>Nos pondremos en contacto contigo pronto a través de WhatsApp.</p>
    <p>Gracias por usar Yo Te Lo Consigo.</p>
  `;
}

export function getPaymentConfirmationEmail(
  clientName: string,
  orderNumber: string,
  amount: number,
  currency: string = "USD"
): string {
  return `
    <h2>¡Pago Confirmado!</h2>
    <p>Hola ${clientName},</p>
    <p>Tu pago de ${currency} ${amount.toFixed(2)} ha sido confirmado exitosamente.</p>
    <p>Número de orden: <strong>${orderNumber}</strong></p>
    <p>Tu pedido está siendo procesado. Te contactaremos pronto con más información.</p>
    <p>Gracias por tu compra.</p>
  `;
}

export function getOrderStatusChangeEmail(
  clientName: string,
  orderNumber: string,
  newStatus: string
): string {
  const statusMessages: Record<string, string> = {
    procesado: "Tu pedido está siendo procesado",
    entregado: "Tu pedido ha sido entregado",
    cancelado: "Tu pedido ha sido cancelado",
  };

  const message = statusMessages[newStatus] || `Tu pedido ha cambiado a ${newStatus}`;

  return `
    <h2>Actualización de tu Pedido</h2>
    <p>Hola ${clientName},</p>
    <p>${message}.</p>
    <p>Número de orden: <strong>${orderNumber}</strong></p>
    <p>Gracias por tu confianza en Yo Te Lo Consigo.</p>
  `;
}
