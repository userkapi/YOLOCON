import { useState } from "react";
import { type Product } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  X,
  ShoppingCart,
  Plus,
  Minus,
  Info,
  Truck,
  Clock,
  TrendingUp,
  Zap,
  Package,
} from "lucide-react";

interface ProductPreviewModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export default function ProductPreviewModal({
  product,
  isOpen,
  onClose,
}: ProductPreviewModalProps) {
  const { addItem } = useCart();
  const [cantidad, setCantidad] = useState(1);
  const [urgencia, setUrgencia] = useState<"normal" | "express" | "urgente">(
    "normal"
  );
  const [nota, setNota] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const price = product.precio || 0;
  const subtotal = price * cantidad;

  const urgenciaInfo = {
    normal: {
      label: "Normal (3-5 días)",
      icon: Clock,
      multiplier: 1,
      cost: 0,
    },
    express: {
      label: "Express (1-2 días)",
      icon: TrendingUp,
      multiplier: 1.2,
      cost: Math.round(subtotal * 0.2),
    },
    urgente: {
      label: "Urgente (Hoy/Mañana)",
      icon: Zap,
      multiplier: 1.5,
      cost: Math.round(subtotal * 0.5),
    },
  };

  const selectedUrgencia = urgenciaInfo[urgencia];
  const SelectedIcon = selectedUrgencia.icon;
  const total = subtotal * selectedUrgencia.multiplier;

  const handleAddToCart = async () => {
    if (cantidad < 1) {
      toast.error("La cantidad debe ser mayor a 0");
      return;
    }

    try {
      setSubmitting(true);
      addItem(product, cantidad, urgencia, nota.trim() || undefined);
      toast.success(`${cantidad}x ${product.nombre} agregado al carrito`);
      onClose();
      setCantidad(1);
      setUrgencia("normal");
      setNota("");
    } catch (error) {
      console.error("Error:", error);
      toast.error("Error al agregar al carrito");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Detalles del Producto</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={24} className="text-slate-600" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Product Image & Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Image */}
            <div>
              {product.imagen_url ? (
                <div className="relative w-full bg-slate-100 rounded-lg overflow-hidden h-64">
                  <img
                    src={product.imagen_url}
                    alt={product.nombre}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-full bg-gradient-to-br from-slate-100 to-slate-200 rounded-lg h-64 flex items-center justify-center">
                  <Package size={48} className="text-slate-400" />
                </div>
              )}

              {/* Stock Badge */}
              <div className="mt-4 flex gap-2">
                {product.stock > 0 ? (
                  <div className="flex-1 bg-green-100 text-green-700 rounded-lg p-3 text-center">
                    <p className="font-semibold">{product.stock} en stock</p>
                  </div>
                ) : (
                  <div className="flex-1 bg-red-100 text-red-700 rounded-lg p-3 text-center">
                    <p className="font-semibold">Agotado</p>
                  </div>
                )}
              </div>
            </div>

            {/* Product Details */}
            <div className="space-y-4">
              {/* Name & Category */}
              <div>
                <h3 className="text-2xl font-bold text-slate-900 mb-2">
                  {product.nombre}
                </h3>
                {product.categoria && (
                  <span className="inline-block bg-emerald-100 text-emerald-700 text-xs font-semibold px-3 py-1 rounded-full">
                    {product.categoria}
                  </span>
                )}
              </div>

              {/* Description */}
              {product.descripcion && (
                <div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {product.descripcion}
                  </p>
                </div>
              )}

              {/* Price */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                <p className="text-sm text-emerald-700 mb-1">Precio unitario</p>
                <p className="text-3xl font-bold text-emerald-600">
                  L. {price.toFixed(2)}
                </p>
              </div>

              {/* Quantity Control */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Cantidad
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                    disabled={cantidad <= 1 || submitting}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-50 transition-colors"
                  >
                    <Minus size={20} />
                  </button>
                  <Input
                    type="number"
                    min="1"
                    max={product.stock}
                    value={cantidad}
                    onChange={(e) =>
                      setCantidad(Math.min(product.stock || 100, Math.max(1, parseInt(e.target.value) || 1)))
                    }
                    disabled={submitting}
                    className="text-center font-semibold"
                  />
                  <button
                    onClick={() => setCantidad(Math.min(product.stock || 100, cantidad + 1))}
                    disabled={cantidad >= (product.stock || 100) || submitting}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-50 transition-colors"
                  >
                    <Plus size={20} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200" />

          {/* Urgency Selection */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Tipo de entrega
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["normal", "express", "urgente"] as const).map((urg) => {
                const info = urgenciaInfo[urg];
                const Icon = info.icon;
                return (
                  <button
                    key={urg}
                    onClick={() => setUrgencia(urg)}
                    disabled={submitting}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      urgencia === urg
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <Icon size={20} className="mx-auto mb-1" />
                    <p className="text-xs font-semibold">{info.label.split("(")[0]}</p>
                    <p className="text-xs text-slate-600">
                      {info.cost > 0 && `+L. ${info.cost}`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Notas especiales (opcional)
            </label>
            <Textarea
              placeholder="Ej: Color específico, marca preferida, características especiales..."
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              disabled={submitting}
              rows={3}
              maxLength={200}
              className="border-2 border-slate-200 focus:border-emerald-500 resize-none"
            />
            <p className="text-xs text-slate-500 mt-1">
              {nota.length}/200
            </p>
          </div>

          <div className="border-t border-slate-200" />

          {/* Summary */}
          <div className="space-y-3 bg-slate-50 rounded-lg p-4">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Subtotal ({cantidad}x L. {price.toFixed(2)}):</span>
              <span className="font-semibold">L. {subtotal.toFixed(2)}</span>
            </div>
            {selectedUrgencia.cost > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Costo de urgencia:</span>
                <span className="font-semibold text-orange-600">+L. {selectedUrgencia.cost.toFixed(2)}</span>
              </div>
            )}
            <div className="border-t border-slate-200 pt-3 flex justify-between">
              <span className="font-bold">Total:</span>
              <span className="text-xl font-bold text-emerald-600">
                L. {total.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={handleAddToCart}
              disabled={product.stock < 1 || submitting}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-6 flex items-center justify-center gap-2 rounded-lg transition-all"
            >
              <ShoppingCart size={20} />
              {submitting ? "Agregando..." : "Agregar al carrito"}
            </Button>
            <Button
              onClick={onClose}
              disabled={submitting}
              variant="outline"
              className="px-6 py-6"
            >
              Cancelar
            </Button>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex gap-2">
            <Info className="text-blue-600 flex-shrink-0 mt-0.5" size={16} />
            <div className="text-xs text-blue-700">
              <p className="font-semibold mb-1">💡 Tienes un carrito virtual</p>
              <p>Puedes agregar varios productos antes de ir al checkout</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
