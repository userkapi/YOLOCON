import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  getReportes,
  fetchPedidos,
  getTopProducts,
  getTopClients,
  type ReporteDiario,
} from "@/lib/supabase";
import { toast } from "sonner";
import { ArrowLeft, Download, TrendingUp, Users, Package } from "lucide-react";

export default function AdminReports() {
  const navigate = useNavigate();
  const [reportes, setReportes] = useState<ReporteDiario[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [topClients, setTopClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState<any>(null);

  useEffect(() => {
    const adminData = sessionStorage.getItem("admin");
    if (!adminData) {
      navigate("/admin/login");
      return;
    }
    setAdmin(JSON.parse(adminData));
    loadReportes();
  }, []);

  const loadReportes = async () => {
    try {
      setLoading(true);
      const [reportesData, topProdsData, topClientsData] = await Promise.all([
        getReportes(),
        getTopProducts(10),
        getTopClients(10),
      ]);
      setReportes(reportesData.slice(0, 30));
      setTopProducts(topProdsData);
      setTopClients(topClientsData);
    } catch (error) {
      console.error("Error loading reports:", error);
      toast.error("Error al cargar reportes");
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = () => {
    const csv = [
      ["Fecha", "Total Pedidos", "Completados", "Pendientes", "Ingresos", "Comisiones"],
      ...reportes.map((r) => [
        r.fecha,
        r.total_pedidos,
        r.pedidos_completados,
        r.pedidos_pendientes,
        r.ingresos,
        r.comisiones_generadas,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reportes-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };


  if (!admin) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate("/admin/dashboard")}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <ArrowLeft size={20} className="text-slate-600" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Reportes</h1>
                <p className="text-sm text-slate-600">Análisis de ventas y desempeño</p>
              </div>
            </div>

            <button
              onClick={downloadReport}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Download size={18} />
              Descargar CSV
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {loading ? (
          <div className="text-center py-12">
            <p className="text-slate-600">Cargando reportes...</p>
          </div>
        ) : reportes.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-600">No hay datos de reportes disponibles</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Resumen Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  label: "Total ingresos",
                  value: `L. ${reportes
                    .reduce((sum, r) => sum + (r.ingresos || 0), 0)
                    .toFixed(2)}`,
                  color: "bg-green-50 text-green-600",
                },
                {
                  label: "Total pedidos",
                  value: reportes.reduce((sum, r) => sum + r.total_pedidos, 0),
                  color: "bg-blue-50 text-blue-600",
                },
                {
                  label: "Total comisiones",
                  value: `L. ${reportes
                    .reduce((sum, r) => sum + (r.comisiones_generadas || 0), 0)
                    .toFixed(2)}`,
                  color: "bg-amber-50 text-amber-600",
                },
              ].map((stat) => (
                <div key={stat.label} className={`${stat.color} rounded-lg p-6`}>
                  <p className="text-sm font-medium opacity-75 mb-2">
                    {stat.label}
                  </p>
                  <p className="text-3xl font-bold">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Top Products */}
            {topProducts.length > 0 && (
              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="border-b border-slate-200 px-6 py-4 flex items-center gap-3">
                  <Package size={20} className="text-emerald-600" />
                  <h3 className="text-lg font-semibold text-slate-900">
                    Productos Más Solicitados
                  </h3>
                </div>
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">
                        Producto
                      </th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                        Cantidad Solicitada
                      </th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                        Ingresos Aprox.
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {topProducts.map((product, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 text-sm text-slate-900 font-medium">
                          {product.nombre}
                        </td>
                        <td className="px-6 py-4 text-right text-sm text-slate-600">
                          {product.cantidad_total}
                        </td>
                        <td className="px-6 py-4 text-right text-sm text-emerald-600 font-semibold">
                          L. {product.total_vendido.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Top Clients */}
            {topClients.length > 0 && (
              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="border-b border-slate-200 px-6 py-4 flex items-center gap-3">
                  <Users size={20} className="text-blue-600" />
                  <h3 className="text-lg font-semibold text-slate-900">
                    Clientes Más Activos
                  </h3>
                </div>
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">
                        Cliente
                      </th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                        Pedidos
                      </th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                        Gasto Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {topClients.map((client, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 text-sm text-slate-900 font-medium">
                          {client.nombre_cliente}
                        </td>
                        <td className="px-6 py-4 text-right text-sm text-slate-600">
                          {client.total_pedidos}
                        </td>
                        <td className="px-6 py-4 text-right text-sm text-blue-600 font-semibold">
                          L. {client.gasto_total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tabla de reportes diarios */}
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <div className="border-b border-slate-200 px-6 py-4">
                <h3 className="text-lg font-semibold text-slate-900">
                  Reportes Diarios
                </h3>
              </div>
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">
                      Fecha
                    </th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                      Pedidos
                    </th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                      Completados
                    </th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                      Pendientes
                    </th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                      Ingresos
                    </th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900">
                      Comisiones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reportes.map((reporte) => (
                    <tr key={reporte.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-slate-900">{reporte.fecha}</td>
                      <td className="px-6 py-4 text-right text-sm text-slate-600">
                        {reporte.total_pedidos}
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-green-600 font-medium">
                        {reporte.pedidos_completados}
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-amber-600 font-medium">
                        {reporte.pedidos_pendientes}
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-emerald-600 font-semibold">
                        L. {reporte.ingresos?.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-blue-600 font-semibold">
                        L. {reporte.comisiones_generadas?.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
