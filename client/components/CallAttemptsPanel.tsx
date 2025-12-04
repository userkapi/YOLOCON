import { useState, useEffect } from "react";
import { getIntentosLlamada, createIntentoLlamada, type SupermercadoPedido, type IntentoLlamada } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Phone, CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";

interface CallAttemptsPanelProps {
  pedido: SupermercadoPedido;
  adminId: string;
  onUpdate?: (pedido: SupermercadoPedido) => void;
}

export default function CallAttemptsPanel({
  pedido,
  adminId,
  onUpdate,
}: CallAttemptsPanelProps) {
  const [intentos, setIntentos] = useState<IntentoLlamada[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewAttempt, setShowNewAttempt] = useState(false);
  const [resultado, setResultado] = useState<"exitosa" | "sin_respuesta" | "rechazada">("sin_respuesta");
  const [notas, setNotas] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadIntentos();
  }, [pedido.id]);

  const loadIntentos = async () => {
    try {
      setLoading(true);
      const data = await getIntentosLlamada(pedido.id);
      setIntentos(data);
    } catch (error) {
      console.error("Error loading intentos:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddIntento = async () => {
    if (pedido.numero_llamadas >= 3) {
      toast.error("Ya se han realizado 3 intentos de llamada");
      return;
    }

    if (resultado === "exitosa" && !notas.trim()) {
      toast.error("Especifica detalles de la llamada exitosa");
      return;
    }

    try {
      setSubmitting(true);

      const nuevoIntento: Omit<IntentoLlamada, "id" | "creado_en"> = {
        supermercado_pedido_id: pedido.id,
        numero_intento: pedido.numero_llamadas + 1,
        fecha_intento: new Date().toISOString(),
        resultado,
        notas: notas.trim() || undefined,
        proximo_intento: resultado !== "exitosa" ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : undefined,
        admin_id: adminId,
      };

      const createdIntento = await createIntentoLlamada(nuevoIntento);

      if (createdIntento) {
        setIntentos([...intentos, createdIntento]);
        setShowNewAttempt(false);
        setResultado("sin_respuesta");
        setNotas("");

        if (resultado === "exitosa") {
          toast.success("¡Llamada exitosa registrada!");
        } else {
          toast.info(`Próximo intento programado para mañana`);
        }
      }
    } catch (error) {
      console.error("Error adding intento:", error);
      toast.error("Error al registrar intento");
    } finally {
      setSubmitting(false);
    }
  };

  const getResultadoIcon = (resultado: string) => {
    switch (resultado) {
      case "exitosa":
        return <CheckCircle className="text-green-600" size={20} />;
      case "sin_respuesta":
        return <Clock className="text-yellow-600" size={20} />;
      case "rechazada":
        return <XCircle className="text-red-600" size={20} />;
      default:
        return <AlertCircle className="text-slate-400" size={20} />;
    }
  };

  const getResultadoText = (resultado: string) => {
    switch (resultado) {
      case "exitosa":
        return "Exitosa";
      case "sin_respuesta":
        return "Sin respuesta";
      case "rechazada":
        return "Rechazada";
      default:
        return "Pendiente";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <Phone size={20} className="text-emerald-600" />
          Intentos de Llamada ({pedido.numero_llamadas}/3)
        </h3>
        {pedido.numero_llamadas < 3 && (
          <Button
            onClick={() => setShowNewAttempt(!showNewAttempt)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm py-2 px-3"
          >
            {showNewAttempt ? "Cancelar" : "+ Agregar intento"}
          </Button>
        )}
      </div>

      {/* Nuevo intento form */}
      {showNewAttempt && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Resultado de la llamada
            </label>
            <div className="space-y-2">
              {(["exitosa", "sin_respuesta", "rechazada"] as const).map((res) => (
                <label key={res} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={resultado === res}
                    onChange={() => setResultado(res)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    {getResultadoText(res)}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Notas {resultado === "exitosa" ? "*" : "(opcional)"}
            </label>
            <Textarea
              placeholder={
                resultado === "exitosa"
                  ? "Detalles de la llamada, instrucciones dadas, próximos pasos..."
                  : "Observaciones sobre el intento..."
              }
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              disabled={submitting}
              rows={3}
              maxLength={500}
              className="border-2 border-blue-200 focus:border-blue-500 resize-none"
            />
            <p className="text-xs text-slate-500 mt-1">
              {notas.length}/500
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleAddIntento}
              disabled={submitting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1"
            >
              {submitting ? "Guardando..." : "Guardar intento"}
            </Button>
            <Button
              onClick={() => {
                setShowNewAttempt(false);
                setNotas("");
              }}
              disabled={submitting}
              variant="outline"
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Historial de intentos */}
      {loading ? (
        <div className="text-center py-4 text-slate-600">
          Cargando intentos...
        </div>
      ) : intentos.length === 0 ? (
        <div className="text-center py-6 bg-slate-50 rounded-lg text-slate-600">
          <Phone size={24} className="mx-auto mb-2 opacity-40" />
          <p className="text-sm">Sin intentos de llamada aún</p>
        </div>
      ) : (
        <div className="space-y-2">
          {intentos.map((intento) => (
            <div
              key={intento.id}
              className="bg-white border border-slate-200 rounded-lg p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getResultadoIcon(intento.resultado || "pendiente")}
                  <div>
                    <p className="font-semibold text-slate-900">
                      Intento #{intento.numero_intento}
                    </p>
                    <p className="text-xs text-slate-600">
                      {new Date(intento.fecha_intento).toLocaleString()}
                    </p>
                  </div>
                </div>
                <span className={`text-sm font-semibold px-3 py-1 rounded-full ${
                  intento.resultado === "exitosa"
                    ? "bg-green-100 text-green-700"
                    : intento.resultado === "sin_respuesta"
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-red-100 text-red-700"
                }`}>
                  {getResultadoText(intento.resultado || "pendiente")}
                </span>
              </div>

              {intento.notas && (
                <div className="bg-slate-50 rounded p-2">
                  <p className="text-xs text-slate-600 font-semibold mb-1">
                    Notas:
                  </p>
                  <p className="text-sm text-slate-700">
                    {intento.notas}
                  </p>
                </div>
              )}

              {intento.proximo_intento && (
                <div className="flex items-center gap-2 text-xs text-yellow-700 bg-yellow-50 p-2 rounded">
                  <Clock size={16} />
                  Próximo intento: {new Date(intento.proximo_intento).toLocaleDateString()}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pedido.numero_llamadas >= 3 && intentos.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2">
          <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={18} />
          <div className="text-xs text-red-700">
            <p className="font-semibold">Límite de intentos alcanzado</p>
            <p>Se han realizado 3 intentos de llamada. El pedido debe ser reprogramado manualmente.</p>
          </div>
        </div>
      )}
    </div>
  );
}
