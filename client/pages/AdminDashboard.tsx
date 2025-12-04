import { useState, useEffect } from "react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchPedidos,
  updatePedido,
  getPedidoLogs,
  createPedidoLog,
  getNotificaciones,
  markNotificacionAsRead,
  getResumenVentas,
  type Pedido,
  type PedidoLog,
  type Notificacion,
} from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  LogOut,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Bell,
  TrendingUp,
  DollarSign,
  FileText,
  MapPin,
  BarChart3,
} from "lucide-react";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"todos" | "pendiente" | "procesado" | "entregado" | "cancelado">("todos");
  const [admin, setAdmin] = useState<any>(null);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [resumen, setResumen] = useState<any>(null);
  const [selectedPedido, setSelectedPedido] = useState<Pedido | null>(null);
  const [pedidoLogs, setPedidoLogs] = useState<PedidoLog[]>([]);
  const [showPedidoDetail, setShowPedidoDetail] = useState(false);

  useEffect(() => {
    const adminData = sessionStorage.getItem("admin");
    if (!adminData) {
      navigate("/admin/login");
      return;
    }
    setAdmin(JSON.parse(adminData));
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [pedidosData, resumenData] = await Promise.all([
        fetchPedidos(),
        getResumenVentas(),
      ]);
      setPedidos(pedidosData);
      setResumen(resumenData);
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Error al cargar datos");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (
    pedidoId: string,
    newStatus: Pedido["estado"]
  ) => {
    try {
      const estadoAnterior = pedidos.find((p) => p.id === pedidoId)?.estado;
      
      await updatePedido(pedidoId, { 
        estado: newStatus,
        admin_id: admin.id 
      });

      await createPedidoLog({
        pedido_id: pedidoId,
        estado_anterior: estadoAnterior,
        estado_nuevo: newStatus,
        admin_id: admin.id,
        nota: `Cambio de ${estadoAnterior} a ${newStatus}`,
      });

      setPedidos(
        pedidos.map((p) => (p.id === pedidoId ? { ...p, estado: newStatus } : p))
      );
      
      if (selectedPedido?.id === pedidoId) {
        setSelectedPedido({ ...selectedPedido, estado: newStatus });
      }
      
      toast.success("Estado actualizado");
    } catch (error) {
      console.error("Error updating pedido:", error);
      toast.error("Error al actualizar estado");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("admin");
    navigate("/");
    toast.success("Sesión cerrada");
  };

  const openPedidoDetail = async (pedido: Pedido) => {
    setSelectedPedido(pedido);
    try {
      const logs = await getPedidoLogs(pedido.id);
      setPedidoLogs(logs);
    } catch (error) {
      console.error("Error loading logs:", error);
    }
    setShowPedidoDetail(true);
  };

  const filteredPedidos = pedidos.filter((p) =>
    filter === "todos" ? true : p.estado === filter
  );

  const getStatusIcon = (status: Pedido["estado"]) => {
    switch (status) {
      case "pendiente":
        return <Clock size={18} className="text-yellow-500" />;
      case "procesado":
        return <CheckCircle2 size={18} className="text-blue-500" />;
      case "entregado":
        return <CheckCircle2 size={18} className="text-green-500" />;
      case "cancelado":
        return <XCircle size={18} className="text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: Pedido["estado"]) => {
    switch (status) {
      case "pendiente":
        return "bg-yellow-50 border-yellow-200";
      case "procesado":
        return "bg-blue-50 border-blue-200";
      case "entregado":
        return "bg-green-50 border-green-200";
      case "cancelado":
        return "bg-red-50 border-red-200";
      default:
        return "bg-slate-50 border-slate-200";
    }
  };

  if (!admin) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-600 rounded-lg p-2">
                <Package size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Panel de Control
                </h1>
                <p className="text-sm text-slate-600">
                  Hola, {admin.nombre || admin.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <Bell size={20} />
                {notificaciones.filter((n) => !n.leida).length > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {notificaciones.filter((n) => !n.leida).length}
                  </span>
                )}
              </button>

              <button
                onClick={() => navigate("/admin/reports")}
                className="flex items-center gap-2 bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <BarChart3 size={18} />
                Reportes
              </button>

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <LogOut size={18} />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Resumen Stats */}
        {resumen && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[
              {
                label: "Hoy",
                value: `L. ${resumen.hoy?.toFixed(2) || 0}`,
                icon: DollarSign,
                color: "bg-blue-50 text-blue-600",
              },
              {
                label: "Esta semana",
                value: `L. ${resumen.semana?.toFixed(2) || 0}`,
                icon: TrendingUp,
                color: "bg-green-50 text-green-600",
              },
              {
                label: "Este mes",
                value: `L. ${resumen.mes?.toFixed(2) || 0}`,
                icon: FileText,
                color: "bg-purple-50 text-purple-600",
              },
              {
                label: "Total",
                value: `L. ${resumen.total?.toFixed(2) || 0}`,
                icon: Package,
                color: "bg-emerald-50 text-emerald-600",
              },
            ].map((stat) => (
              <div key={stat.label} className={`${stat.color} rounded-lg p-6`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium opacity-75">{stat.label}</p>
                    <p className="text-2xl font-bold mt-2">{stat.value}</p>
                  </div>
                  <stat.icon size={32} className="opacity-50" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-3 mb-6 overflow-x-auto pb-2">
          {(["todos", "pendiente", "procesado", "entregado", "cancelado"] as const).map(
            (status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  filter === status
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)} (
                {pedidos.filter((p) => (status === "todos" ? true : p.estado === status)).length})
              </button>
            )
          )}
        </div>

        {/* Refresh Button */}
        <div className="mb-6">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw size={18} />
            Actualizar
          </button>
        </div>

        {/* Pedidos List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-lg border border-slate-200 p-6 animate-pulse"
              >
                <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
                <div className="h-4 bg-slate-100 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : filteredPedidos.length === 0 ? (
          <div className="bg-white rounded-lg border-2 border-dashed border-slate-300 p-12 text-center">
            <Package size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-600 text-lg font-medium">
              No hay pedidos {filter !== "todos" ? "en este estado" : ""}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPedidos.map((pedido) => (
              <div
                key={pedido.id}
                onClick={() => openPedidoDetail(pedido)}
                className={`bg-white rounded-lg border-2 border-slate-200 p-6 transition-all hover:shadow-md cursor-pointer ${getStatusColor(
                  pedido.estado
                )}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      {getStatusIcon(pedido.estado)}
                      <h3 className="text-lg font-bold text-slate-900">
                        {pedido.nombre_cliente}
                      </h3>
                      <span className="text-xs bg-slate-200 text-slate-700 px-3 py-1 rounded-full">
                        {pedido.numero_seguimiento}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mb-2">
                      📞 {pedido.telefono}
                    </p>
                    {pedido.direccion_detallada && (
                      <p className="text-sm text-slate-600 flex items-center gap-2">
                        <MapPin size={14} />
                        {pedido.direccion_detallada}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    {pedido.total && (
                      <p className="text-2xl font-bold text-emerald-600">
                        L. {pedido.total.toFixed(2)}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(pedido.creado_en).toLocaleDateString("es-HN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>

                {/* Productos */}
                {pedido.productos && (
                  <div className="mb-4 p-3 bg-slate-50 rounded-lg text-sm">
                    <p className="font-medium text-slate-700 mb-2">Productos:</p>
                    <pre className="text-xs text-slate-600 overflow-x-auto">
                      {JSON.stringify(pedido.productos, null, 2)}
                    </pre>
                  </div>
                )}

                {/* Status Actions */}
                <div className="flex gap-2 flex-wrap">
                  {(["pendiente", "procesado", "entregado", "cancelado"] as const).map(
                    (status) => (
                      <button
                        key={status}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStatusChange(pedido.id, status);
                        }}
                        disabled={pedido.estado === status}
                        className={`px-3 py-2 rounded text-sm font-medium transition-colors ${
                          pedido.estado === status
                            ? "bg-slate-200 text-slate-600 cursor-not-allowed"
                            : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                        }`}
                      >
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Pedido Detail Modal */}
      {showPedidoDetail && selectedPedido && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-96 overflow-y-auto shadow-2xl">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">
                {selectedPedido.nombre_cliente}
              </h2>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-xs text-slate-600 font-medium">Teléfono</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedPedido.telefono}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-600 font-medium">Seguimiento</p>
                  <p className="text-sm font-mono font-semibold text-slate-900">
                    {selectedPedido.numero_seguimiento}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-600 font-medium">Estado</p>
                  <p className="text-sm font-semibold text-slate-900 capitalize">
                    {selectedPedido.estado}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-600 font-medium">Total</p>
                  <p className="text-sm font-semibold text-emerald-600">
                    L. {selectedPedido.total?.toFixed(2) || "-"}
                  </p>
                </div>
              </div>

              {pedidoLogs.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-semibold text-slate-900 mb-3">
                    Historial de cambios
                  </p>
                  <div className="space-y-2">
                    {pedidoLogs.map((log) => (
                      <div key={log.id} className="text-xs text-slate-600 p-2 bg-slate-50 rounded">
                        <p>
                          {log.estado_anterior} → {log.estado_nuevo}
                        </p>
                        <p className="text-slate-500">
                          {new Date(log.creado_en).toLocaleDateString("es-HN")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={() => setShowPedidoDetail(false)}
                className="w-full bg-slate-200 hover:bg-slate-300 text-slate-900 font-medium py-2 rounded-lg transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
