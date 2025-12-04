import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updatePedidoPayment } from "@/lib/supabase";
import { toast } from "sonner";
import {
  createPaymentIntent,
  verifyPaymentStatus,
  initializeStripe,
  STRIPE_PUBLIC_KEY,
} from "@/lib/stripe";
import { CreditCard, X, Loader2, CheckCircle2 } from "lucide-react";

interface StripeCheckoutProps {
  pedidoId: string;
  amount: number;
  clientEmail: string;
  clientName: string;
  onSuccess: (paymentId: string) => void;
  onCancel: () => void;
}

export default function StripeCheckout({
  pedidoId,
  amount,
  clientEmail,
  clientName,
  onSuccess,
  onCancel,
}: StripeCheckoutProps) {
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [stripe, setStripe] = useState<any>(null);
  const [elements, setElements] = useState<any>(null);
  const [paymentIntent, setPaymentIntent] = useState<any>(null);

  useEffect(() => {
    const setupStripe = async () => {
      try {
        const stripeInstance = await initializeStripe();
        if (stripeInstance) {
          setStripe(stripeInstance);
          // Create Elements instance
          const elementsInstance = stripeInstance.elements();
          setElements(elementsInstance);
        }
      } catch (error) {
        console.error("Failed to initialize Stripe:", error);
        toast.error("Error loading payment form");
      }
    };

    setupStripe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      toast.error("Payment form not ready");
      return;
    }

    // Validate card details
    if (!cardNumber || !expiry || !cvc) {
      toast.error("Please fill in all payment details");
      return;
    }

    try {
      setProcessing(true);

      // Step 1: Create payment intent on backend
      const intentResult = await createPaymentIntent({
        pedido_id: pedidoId,
        amount,
        currency: "USD",
        description: `Pedido ${pedidoId}`,
        customer_email: clientEmail,
        customer_name: clientName,
      });

      if (!intentResult.success || !intentResult.client_secret) {
        toast.error(intentResult.error || "Failed to create payment intent");
        return;
      }

      setPaymentIntent(intentResult);

      // Step 2: Create payment method
      const cardElement = elements.create("card");
      const { paymentMethod, error: pmError } =
        await stripe.createPaymentMethod({
          type: "card",
          card: {
            number: cardNumber.replace(/\s/g, ""),
            exp_month: parseInt(expiry.split("/")[0]),
            exp_year: parseInt("20" + expiry.split("/")[1]),
            cvc: cvc,
          },
        });

      if (pmError) {
        toast.error(pmError.message);
        return;
      }

      // Step 3: Confirm payment
      const { paymentIntent: confirmedPI, error: confirmError } =
        await stripe.confirmCardPayment(intentResult.client_secret, {
          payment_method: paymentMethod.id,
        });

      if (confirmError) {
        toast.error(confirmError.message);
        return;
      }

      if (
        confirmedPI.status === "succeeded" ||
        confirmedPI.status === "processing"
      ) {
        // Save payment ID to database
        const updateResult = await updatePedidoPayment(pedidoId, confirmedPI.id);
        if (updateResult) {
          toast.success("¡Pago procesado exitosamente!");
          onSuccess(confirmedPI.id);
        } else {
          toast.error("Pago completado pero hubo error al guardar");
          onSuccess(confirmedPI.id);
        }
      } else {
        toast.error("Payment could not be completed");
      }
    } catch (error) {
      console.error("Payment error:", error);
      toast.error("An error occurred during payment");
    } finally {
      setProcessing(false);
    }
  };

  // Format card number with spaces
  const handleCardNumberChange = (value: string) => {
    const cleaned = value.replace(/\s/g, "");
    const formatted = cleaned
      .replace(/(\d{4})/g, "$1 ")
      .trim()
      .slice(0, 19);
    setCardNumber(formatted);
  };

  // Format expiry as MM/YY
  const handleExpiryChange = (value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length >= 2) {
      const formatted = cleaned.slice(0, 2) + "/" + cleaned.slice(2, 4);
      setExpiry(formatted);
    } else {
      setExpiry(cleaned);
    }
  };

  // Format CVC (numbers only, max 4)
  const handleCvcChange = (value: string) => {
    const cleaned = value.replace(/\D/g, "").slice(0, 4);
    setCvc(cleaned);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
        {/* Header */}
        <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 rounded-lg p-2">
              <CreditCard size={20} className="text-blue-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Pago Seguro</h3>
          </div>
          <button
            onClick={onCancel}
            disabled={processing}
            className="text-slate-400 hover:text-slate-600 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Order Summary */}
          <div className="bg-blue-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-blue-900 mb-2">Resumen de pago</p>
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-blue-700">Pedido:</span>
              <span className="font-mono text-sm text-blue-900">{pedidoId}</span>
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-sm text-blue-700">Total:</span>
              <span className="text-2xl font-bold text-blue-900">
                ${amount.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Payment Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Card Number */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Número de tarjeta
              </label>
              <Input
                type="text"
                placeholder="4242 4242 4242 4242"
                value={cardNumber}
                onChange={(e) => handleCardNumberChange(e.target.value)}
                maxLength={19}
                disabled={processing}
                className="border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500"
              />
              <p className="text-xs text-slate-500 mt-1">
                Para pruebas: 4242 4242 4242 4242
              </p>
            </div>

            {/* Expiry and CVC */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Vencimiento
                </label>
                <Input
                  type="text"
                  placeholder="MM/YY"
                  value={expiry}
                  onChange={(e) => handleExpiryChange(e.target.value)}
                  maxLength={5}
                  disabled={processing}
                  className="border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500"
                />
                <p className="text-xs text-slate-500 mt-1">Para pruebas: 12/25</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  CVC
                </label>
                <Input
                  type="text"
                  placeholder="123"
                  value={cvc}
                  onChange={(e) => handleCvcChange(e.target.value)}
                  maxLength={4}
                  disabled={processing}
                  className="border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500"
                />
                <p className="text-xs text-slate-500 mt-1">3-4 dígitos</p>
              </div>
            </div>

            {/* Cardholder Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Titular de la tarjeta
              </label>
              <Input
                type="text"
                placeholder={clientName}
                disabled={processing}
                className="border-2 border-slate-200 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={processing || !stripe}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-6 flex items-center justify-center gap-2 rounded-lg transition-all hover:shadow-lg disabled:opacity-70"
            >
              {processing ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Procesando...
                </>
              ) : (
                <>
                  <CreditCard size={20} />
                  Pagar ${amount.toFixed(2)}
                </>
              )}
            </Button>

            {/* Security Notice */}
            <div className="text-center">
              <p className="text-xs text-slate-500">
                🔒 Pago seguro con Stripe
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
