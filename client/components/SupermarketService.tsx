import { useState, useEffect } from "react";
import {
  createSupermercadoPedido,
  fetchHorariosDisponibles,
  fetchColonias,
  getColoniaByNombre,
  type SupermercadoPedido,
  type HorarioAutomatico,
  type Colonia,
} from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  ShoppingCart,
  AlertCircle,
  Clock,
  DollarSign,
  Upload,
  X,
} from "lucide-react";

const SUPERMERCADOS = [
  "Walmart",
  "Maxi Despensa",
  "Despensa",
  "La Colonia",
  "Paiz",
];

// Calculate commission based on subtotal
function calculateCommission(subtotal: number): number {
  if (subtotal < 2000) return 10;
  if (subtotal < 4000) return 15;
  return 20;
}

interface SupermarketServiceProps {
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  onSuccess?: (pedido: SupermercadoPedido) => void;
  onCancel?: () => void;
}

export default function SupermarketService({
  clientName,
  clientPhone,
  clientAddress,
  onSuccess,
  onCancel,
}: SupermarketServiceProps) {
  const [modo, setModo] = useState<"nosotros_eligen" | "cliente_ve">(
    "nosotros_eligen"
  );
  const [supermercado, setSupermercado] = useState<string>("");
  const [supermercadoPersonalizado, setSupermercadoPersonalizado] =
    useState<string>("");
  const [listaCompra, setListaCompra] = useState<string>("");
  const [fotos, setFotos] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedHorario, setSelectedHorario] = useState<HorarioAutomatico | null>(null);
  const [subtotalEstimado, setSubtotalEstimado] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [horariosDisponibles, setHorariosDisponibles] = useState<HorarioAutomatico[]>([]);
  const [horariosLoading, setHorariosLoading] = useState(false);
  const [colonias, setColonias] = useState<Colonia[]>([]);
  const [coloniaSeleccionada, setColoniaSeleccionada] = useState<string>("");
  const [coloniasLoading, setColoniasLoading] = useState(true);

  // Calculate costs dynamically
  const TARIFA_ENVIO = 75;
  const tarifaCompra = subtotalEstimado > 0 ? Math.round(subtotalEstimado * (calculateCommission(subtotalEstimado) / 100)) : 0;
  const porcentajeComision = subtotalEstimado > 0 ? calculateCommission(subtotalEstimado) : 0;
  const total = subtotalEstimado + tarifaCompra + TARIFA_ENVIO;

  useEffect(() => {
    loadColonias();
  }, []);

  useEffect(() => {
    if (selectedDate && supermercado) {
      loadHorariosDisponibles();
    }
  }, [selectedDate, supermercado]);

  const loadColonias = async () => {
    try {
      setColoniasLoading(true);
      const data = await fetchColonias();
      setColonias(data);
    } catch (error) {
      console.error("Error loading colonias:", error);
    } finally {
      setColoniasLoading(false);
    }
  };

  const loadHorariosDisponibles = async () => {
    try {
      setHorariosLoading(true);
      const horarios = await fetchHorariosDisponibles(supermercado, selectedDate);
      setHorariosDisponibles(horarios);
      setSelectedHorario(null); // Reset selection

      if (horarios.length === 0) {
        toast.info(
          "No hay horarios disponibles. Puedes solicitar fuera de horario."
        );
      }
    } catch (error) {
      console.error("Error loading horarios:", error);
      toast.error("Error al cargar horarios disponibles");
    } finally {
      setHorariosLoading(false);
    }
  };

  const handleFotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      for (let i = 0; i < files.length; i++) {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            setFotos((prev) => [...prev, event.target?.result as string]);
          }
        };
        reader.readAsDataURL(files[i]);
      }
    }
  };

  const removeFoto = (index: number) => {
    setFotos((prev) => prev.filter((_, i) => i !== index));
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!supermercado) {
      toast.error("Selecciona un supermercado");
      return;
    }

    if (!coloniaSeleccionada) {
      toast.error("Selecciona tu colonia");
      return;
    }

    if (!listaCompra.trim()) {
      toast.error("Especifica qué necesitas comprar");
      return;
    }

    if (!selectedDate) {
      toast.error("Selecciona una fecha de entrega");
      return;
    }

    if (horariosDisponibles.length > 0 && !selectedHorario) {
      toast.error("Selecciona un horario disponible");
      return;
    }

    try {
      setSubmitting(true);

      const horaEntrega = selectedHorario
        ? selectedHorario.hora_inicio
        : "06:00";

      const nuevoPedido = await createSupermercadoPedido({
        nombre_cliente: clientName,
        telefono: clientPhone,
        direccion_detallada: clientAddress,
        colonia: coloniaSeleccionada,
        supermercado:
          supermercado === "Otro" ? supermercadoPersonalizado : supermercado,
        supermercado_personalizado:
          supermercado === "Otro" ? supermercadoPersonalizado : undefined,
        modo,
        lista_compra: listaCompra,
        lista_compra_fotos: fotos.length > 0 ? fotos : undefined,
        fecha_entrega_solicitada: `${selectedDate}T${horaEntrega}:00`,
        hora_inicio: "06:00:00",
        hora_fin: "21:00:00",
        estado: selectedHorario ? "agendado" : "pendiente",
        tarifa_compra: tarifaCompra,
        tarifa_envio: TARIFA_ENVIO,
        total,
        numero_llamadas: 0,
        pago_deposito_confirmado: false,
        pago_final_confirmado: false,
      });

      if (!nuevoPedido) {
        toast.error("Error al crear el pedido");
        return;
      }

      toast.success(
        "¡Pedido registrado! Número: " + nuevoPedido.numero_seguimiento
      );

      // Send WhatsApp message
      const message = `📦 *Pedido de Supermercado*\n\n🛒 *Supermercado:* ${
        supermercado === "Otro" ? supermercadoPersonalizado : supermercado
      }\n👤 *Modo:* ${modo === "nosotros_eligen" ? "Nosotros elegimos" : "Cliente ve"}\n📋 *Lista:*\n${listaCompra}\n\n💰 *Costos:*\nCompra: ${tarifaCompra > 0 ? "L. " + tarifaCompra : "Por definir"}\nEnvío: L. 75\n\n📅 *Fecha solicitada:* ${selectedDate}\n⏰ *Hora:* ${selectedTime}\n\n🎫 *Seguimiento:* ${nuevoPedido.numero_seguimiento}`;

      const whatsappUrl = `https://wa.me/50489634995?text=${encodeURIComponent(
        message
      )}`;
      window.open(whatsappUrl, "_blank");

      if (onSuccess) {
        onSuccess(nuevoPedido);
      }

      // Reset form
      setModo("nosotros_eligen");
      setSupermercado("");
      setSupermercadoPersonalizado("");
      setListaCompra("");
      setFotos([]);
      setSelectedDate("");
      setSelectedHorario(null);
      setColoniaSeleccionada("");
      setSubtotalEstimado(0);
    } catch (error) {
      console.error("Error:", error);
      toast.error("Error al procesar el pedido");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex gap-3">
        <ShoppingCart className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
        <p className="text-sm text-blue-900">
          Compra desde la comodidad de tu casa. Especifica qué necesitas y
          nosotros lo conseguimos en tu supermercado preferido.
        </p>
      </div>

      {/* Modo Selection */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-3">
          ¿Cómo prefieres que sea la compra? *
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setModo("nosotros_eligen")}
            className={`p-4 rounded-lg border-2 transition-all text-left ${
              modo === "nosotros_eligen"
                ? "border-emerald-500 bg-emerald-50"
                : "border-slate-200 bg-white hover:border-emerald-300"
            }`}
          >
            <p className="font-semibold text-slate-900">Nosotros elegimos</p>
            <p className="text-xs text-slate-600 mt-1">
              Envías tu lista y nosotros seleccionamos los mejores productos
            </p>
          </button>
          <button
            type="button"
            onClick={() => setModo("cliente_ve")}
            className={`p-4 rounded-lg border-2 transition-all text-left ${
              modo === "cliente_ve"
                ? "border-emerald-500 bg-emerald-50"
                : "border-slate-200 bg-white hover:border-emerald-300"
            }`}
          >
            <p className="font-semibold text-slate-900">Cliente ve productos</p>
            <p className="text-xs text-slate-600 mt-1">
              Ves las opciones durante la videollamada y eliges lo que quieres
            </p>
          </button>
        </div>
      </div>

      {/* Supermercado Selection */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          Supermercado *
        </label>
        <div className="grid grid-cols-2 md:grid-cols-2 gap-2 mb-3">
          {SUPERMERCADOS.map((sm) => (
            <button
              key={sm}
              type="button"
              onClick={() => setSupermercado(sm)}
              className={`p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                supermercado === sm
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 text-slate-700 hover:border-emerald-300"
              }`}
            >
              {sm}
            </button>
          ))}
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setSupermercado(supermercado === "Otro" ? "" : "Otro")
            }
            className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
              supermercado === "Otro"
                ? "border-emerald-500 bg-emerald-50"
                : "border-slate-200 hover:border-emerald-300"
            }`}
          >
            <p className="text-sm font-medium">Otro supermercado</p>
          </button>
        </div>
        {supermercado === "Otro" && (
          <Input
            type="text"
            placeholder="Especifica el nombre del supermercado"
            value={supermercadoPersonalizado}
            onChange={(e) => setSupermercadoPersonalizado(e.target.value)}
            className="mt-2 border-2 border-emerald-200 focus:border-emerald-500"
          />
        )}
      </div>

      {/* Colonia Selection */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          Tu colonia (Tegucigalpa) *
        </label>
        {coloniasLoading ? (
          <div className="p-3 bg-slate-100 rounded-lg text-center text-sm text-slate-600">
            Cargando colonias...
          </div>
        ) : colonias.length > 0 ? (
          <select
            value={coloniaSeleccionada}
            onChange={(e) => setColoniaSeleccionada(e.target.value)}
            disabled={submitting}
            className="w-full p-3 border-2 border-emerald-200 focus:border-emerald-500 rounded-lg font-medium transition-colors"
          >
            <option value="">Selecciona tu colonia</option>
            {colonias.map((col) => (
              <option key={col.id} value={col.nombre}>
                {col.nombre}
                {col.costo_envio_adicional > 0 && ` (+L. ${col.costo_envio_adicional.toFixed(2)})`}
              </option>
            ))}
          </select>
        ) : (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            No hay colonias disponibles
          </div>
        )}
      </div>

      {/* Fecha de entrega */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          Fecha de entrega *
        </label>
        <Input
          type="date"
          min={getMinDate()}
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          disabled={submitting}
          className="border-2 border-emerald-200 focus:border-emerald-500"
        />
      </div>

      {/* Horarios disponibles */}
      {selectedDate && supermercado && (
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Horario preferido {horariosDisponibles.length > 0 ? "*" : "(fuera de horario)"}
          </label>
          {horariosLoading ? (
            <div className="p-3 bg-slate-100 rounded-lg text-center text-sm text-slate-600">
              Cargando horarios...
            </div>
          ) : horariosDisponibles.length > 0 ? (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {horariosDisponibles.map((horario) => (
                <button
                  key={horario.id}
                  type="button"
                  onClick={() => setSelectedHorario(horario)}
                  disabled={horario.reservas_actuales >= horario.capacidad_maxima}
                  className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                    selectedHorario?.id === horario.id
                      ? "border-emerald-500 bg-emerald-50"
                      : horario.reservas_actuales >= horario.capacidad_maxima
                      ? "border-red-200 bg-red-50 opacity-50 cursor-not-allowed"
                      : "border-slate-200 hover:border-emerald-300"
                  }`}
                >
                  <div className="font-semibold text-sm">
                    {horario.hora_inicio} - {horario.hora_fin}
                  </div>
                  <div className="text-xs text-slate-600">
                    {horario.capacidad_maxima - horario.reservas_actuales} espacios disponibles
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-700">
              No hay horarios disponibles para esta fecha. Puedes solicitar fuera de horario (sujeto a disponibilidad).
            </div>
          )}
        </div>
      )}

      {/* Lista de Compra */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          ¿Qué necesitas comprar? *
        </label>
        <Textarea
          placeholder="Ej: 2 Kg de arroz, 1 cartón de huevos, detergente, leche..."
          value={listaCompra}
          onChange={(e) => setListaCompra(e.target.value)}
          disabled={submitting}
          rows={4}
          maxLength={500}
          className="border-2 border-emerald-200 focus:border-emerald-500 resize-none"
        />
        <p className="text-xs text-slate-500 mt-1">
          {listaCompra.length}/500 caracteres
        </p>
      </div>

      {/* Subtotal Estimado */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          Subtotal estimado de la compra (L.) (opcional)
        </label>
        <Input
          type="number"
          min="0"
          step="50"
          placeholder="Ej: 2500"
          value={subtotalEstimado > 0 ? subtotalEstimado : ""}
          onChange={(e) => setSubtotalEstimado(parseFloat(e.target.value) || 0)}
          disabled={submitting}
          className="border-2 border-emerald-200 focus:border-emerald-500"
        />
        <p className="text-xs text-slate-500 mt-1">
          Si no conoces el total, dejalo en blanco y se definirá en la llamada
        </p>
      </div>

      {/* Fotos */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          Fotos de referencia (opcional)
        </label>
        <div className="border-2 border-dashed border-emerald-300 rounded-lg p-4">
          <label className="flex flex-col items-center gap-2 cursor-pointer">
            <Upload size={24} className="text-emerald-600" />
            <span className="text-sm font-medium text-emerald-600">
              Haz clic para subir fotos
            </span>
            <span className="text-xs text-slate-600">
              Puedes compartir fotos de marcas/modelos específicos
            </span>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFotoUpload}
              className="hidden"
              disabled={submitting}
            />
          </label>
        </div>
        {fotos.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {fotos.map((foto, idx) => (
              <div key={idx} className="relative">
                <img
                  src={foto}
                  alt={`Foto ${idx + 1}`}
                  className="w-full h-20 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => removeFoto(idx)}
                  className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 hover:bg-red-700"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>


      {/* Resumen de ubicación y horario */}
      {coloniaSeleccionada && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-2">
          <h4 className="font-semibold text-emerald-900 flex items-center gap-2">
            📍 Detalles de entrega
          </h4>
          <div className="text-sm space-y-1 text-emerald-800">
            <div className="flex justify-between">
              <span>Colonia:</span>
              <span className="font-medium">{coloniaSeleccionada}</span>
            </div>
            {selectedHorario && (
              <>
                <div className="flex justify-between">
                  <span>Fecha:</span>
                  <span className="font-medium">{selectedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span>Horario:</span>
                  <span className="font-medium">{selectedHorario.hora_inicio} - {selectedHorario.hora_fin}</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Costos */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
        <h4 className="font-semibold text-slate-900 flex items-center gap-2">
          <DollarSign size={18} />
          Desglose de costos
        </h4>
        <div className="text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-slate-600">Compra:</span>
            <span className="font-medium">
              {subtotalEstimado > 0 ? `L. ${subtotalEstimado.toFixed(2)}` : "Por definir en llamada"}
            </span>
          </div>
          {subtotalEstimado > 0 && (
            <div className="flex justify-between bg-white p-2 rounded border border-slate-200">
              <span className="text-slate-600">Comisión ({porcentajeComision}%):</span>
              <span className="font-medium text-emerald-600">L. {tarifaCompra.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-600">Envío:</span>
            <span className="font-medium">L. 75.00</span>
          </div>
        </div>
        {subtotalEstimado > 0 ? (
          <div className="border-t border-slate-300 pt-2 flex justify-between font-semibold">
            <span>Total:</span>
            <span className="text-lg text-emerald-600">L. {total.toFixed(2)}</span>
          </div>
        ) : (
          <div className="border-t border-slate-300 pt-2 flex justify-between font-semibold">
            <span>Total:</span>
            <span>Será confirmado en llamada</span>
          </div>
        )}
        <div className="mt-3 text-xs bg-white p-2 rounded border border-slate-200">
          <p className="font-semibold text-slate-900 mb-1">📊 Sistema de comisión:</p>
          <ul className="space-y-0.5 text-slate-600">
            <li>• L. 1 - L. 2,000: 10% de comisión</li>
            <li>• L. 2,000 - L. 4,000: 15% de comisión</li>
            <li>• L. 4,000+: 20% de comisión</li>
          </ul>
        </div>
        <p className="text-xs text-slate-600 mt-2">
          💳 Pago: 50% de depósito antes • 50% antes de entregar (solo transferencias)
        </p>
      </div>

      {/* Buttons */}
      <div className="flex gap-3">
        <Button
          type="submit"
          disabled={submitting}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-6 rounded-lg transition-all hover:shadow-lg disabled:opacity-70"
        >
          {submitting ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
              Registrando...
            </>
          ) : (
            <>
              <ShoppingCart size={20} className="mr-2" />
              Agendar compra por videollamada
            </>
          )}
        </Button>
        {onCancel && (
          <Button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            variant="outline"
            className="px-6 py-6"
          >
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
