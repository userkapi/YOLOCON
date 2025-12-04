export const SUPABASE_URL = "https://ymggggposifopmoynyxx.supabase.co";
export const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InltZ2dnZ3Bvc2lmb3Btb3lueXh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQwOTUzNDAsImV4cCI6MjA3OTY3MTM0MH0.lSWddrb9A6Z0MIvbXhkwZuU6de0f5sZYZB_USD-eCgs";

// ==================== TIPOS ====================
export interface Product {
  id: string | number;
  nombre: string;
  descripcion?: string;
  precio?: number;
  imagen_url?: string;
  stock: number;
  categoria?: string;
  comision_porcentaje?: number;
  estado?: string;
}

export interface Pedido {
  id: string;
  nombre_cliente: string;
  direccion?: string;
  direccion_detallada?: string;
  telefono: string;
  productos: any;
  total?: number;
  estado: "pendiente" | "procesado" | "entregado" | "cancelado";
  numero_seguimiento: string;
  notas_admin?: string;
  admin_id?: string;
  creado_en: string;
  actualizado_en?: string;
  comision_generada?: number;
  metodo_pago?: string;
  stripe_payment_id?: string;
  pagado?: boolean;
}

export interface PedidoItem {
  id: string;
  pedido_id: string;
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface PedidoLog {
  id: string;
  pedido_id: string;
  estado_anterior?: string;
  estado_nuevo: string;
  admin_id?: string;
  nota?: string;
  creado_en: string;
}

export interface Admin {
  id: string;
  email: string;
  nombre?: string;
  rol: "admin" | "vendedor" | "reportes";
  estado: string;
  creado_en: string;
}

export interface InventarioMovimiento {
  id: string;
  producto_id: number;
  cantidad_cambio: number;
  tipo: "compra" | "venta" | "ajuste" | "retorno";
  referencia?: string;
  admin_id?: string;
  creado_en: string;
}

export interface Notificacion {
  id: string;
  admin_id: string;
  tipo: "pedido_nuevo" | "estado_cambio" | "bajo_stock" | "alerta_sistema";
  titulo: string;
  mensaje?: string;
  leida: boolean;
  creado_en: string;
}

export interface Admin {
  id: string;
  email: string;
  nombre: string;
  rol: string;
  estado: string;
  creado_en: string;
}

export interface SupermercadoPedido {
  id: string;
  nombre_cliente: string;
  telefono: string;
  direccion_detallada?: string;
  colonia?: string;
  supermercado: string;
  supermercado_personalizado?: string;
  modo: "nosotros_eligen" | "cliente_ve";
  lista_compra?: string;
  lista_compra_fotos?: string[];
  fecha_entrega_solicitada?: string;
  hora_inicio: string;
  hora_fin: string;
  estado: "pendiente" | "agendado" | "confirmado" | "en_compra" | "en_entrega" | "entregado" | "cancelado" | "reprogramado";
  subtotal_compra?: number;
  tarifa_compra?: number;
  tarifa_envio: number;
  total?: number;
  pago_deposito_confirmado: boolean;
  pago_deposito_monto?: number;
  pago_final_confirmado: boolean;
  pago_final_monto?: number;
  numero_llamadas: number;
  ultima_llamada?: string;
  notas_cliente?: string;
  notas_staff?: string;
  numero_seguimiento: string;
  creado_en: string;
  actualizado_en?: string;
  entregado_en?: string;
}

export interface SupermercadoHorario {
  id: string;
  supermercado: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  cantidad_maxima_pedidos: number;
  pedidos_actuales: number;
  estado: "disponible" | "lleno" | "cerrado";
  notas?: string;
  creado_en: string;
  actualizado_en?: string;
}

export interface ReporteDiario {
  id: string;
  fecha: string;
  total_pedidos: number;
  pedidos_completados: number;
  pedidos_pendientes: number;
  ingresos: number;
  comisiones_generadas: number;
  productos_vendidos: number;
}

// ==================== REQUEST HELPER ====================
async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T | null> {
  try {
    // Parse the path to extract table name and query parameters
    const [tablePath, queryString] = path.split("?");
    const tableName = tablePath.replace(/^\//, "");

    // Build the server URL
    let url = `/api/db/${tableName}`;
    if (queryString) {
      url += `?${queryString}`;
    }

    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("HTTP error:", response.status, errorText);
      return null;
    }

    const data: T = await response.json();
    return data;
  } catch (error) {
    console.error("Fetch error:", error);
    return null;
  }
}

// ==================== PRODUCTOS ====================
export async function fetchProductos(): Promise<Product[]> {
  const data = await request<Product[]>("/productos?order=id.desc");
  return data || [];
}

export async function getProducto(id: number): Promise<Product | null> {
  const data = await request<Product[]>(`/productos?id=eq.${id}`);
  return data && data.length > 0 ? data[0] : null;
}

// ==================== PEDIDOS ====================
export async function fetchPedidos(): Promise<Pedido[]> {
  const data = await request<Pedido[]>("/pedidos?order=creado_en.desc");
  return data || [];
}

export async function createPedido(pedido: Omit<Pedido, "id" | "creado_en" | "numero_seguimiento">): Promise<Pedido | null> {
  const numero_seguimiento = `PT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  const response = await request<Pedido>("/pedidos", {
    method: "POST",
    body: JSON.stringify({
      ...pedido,
      numero_seguimiento,
    }),
  });
  return response;
}

export async function updatePedido(
  id: string,
  updates: Partial<Pedido>
): Promise<Pedido | null> {
  const response = await request<Pedido>(`/pedidos?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify({ ...updates, actualizado_en: new Date().toISOString() }),
  });
  return response;
}

export async function updatePedidoPayment(
  id: string,
  paymentId: string
): Promise<Pedido | null> {
  return updatePedido(id, {
    stripe_payment_id: paymentId,
    pagado: true,
    metodo_pago: "stripe",
  });
}

// ==================== PEDIDOS ITEMS ====================
export async function createPedidoItem(item: Omit<PedidoItem, "id">): Promise<PedidoItem | null> {
  const response = await request<PedidoItem>("/pedidos_items", {
    method: "POST",
    body: JSON.stringify(item),
  });
  return response;
}

export async function getPedidoItems(pedidoId: string): Promise<PedidoItem[]> {
  const data = await request<PedidoItem[]>(`/pedidos_items?pedido_id=eq.${pedidoId}`);
  return data || [];
}

// ==================== PEDIDOS LOGS ====================
export async function createPedidoLog(log: Omit<PedidoLog, "id" | "creado_en">): Promise<PedidoLog | null> {
  const response = await request<PedidoLog>("/pedidos_logs", {
    method: "POST",
    body: JSON.stringify(log),
  });
  return response;
}

export async function getPedidoLogs(pedidoId: string): Promise<PedidoLog[]> {
  const data = await request<PedidoLog[]>(`/pedidos_logs?pedido_id=eq.${pedidoId}&order=creado_en.desc`);
  return data || [];
}

// ==================== INVENTARIO ====================
export async function createInventarioMovimiento(
  movimiento: Omit<InventarioMovimiento, "id" | "creado_en">
): Promise<InventarioMovimiento | null> {
  const response = await request<InventarioMovimiento>("/inventario_movimientos", {
    method: "POST",
    body: JSON.stringify(movimiento),
  });
  return response;
}

export async function deductStock(
  productoId: number,
  cantidad: number,
  referencia?: string
): Promise<boolean> {
  try {
    // Registrar movimiento
    await createInventarioMovimiento({
      producto_id: productoId,
      cantidad_cambio: -cantidad,
      tipo: "venta",
      referencia: referencia || "Pedido web",
    });

    // Actualizar stock en producto
    await request(`/productos?id=eq.${productoId}`, {
      method: "PATCH",
      body: JSON.stringify({
        stock: "stock - " + cantidad,
      }),
    });

    return true;
  } catch (error) {
    console.error("Error deducting stock:", error);
    return false;
  }
}

// ==================== ADMINS ====================
export async function fetchAdmins(): Promise<Admin[]> {
  const data = await request<Admin[]>("/admins?estado=eq.activo");
  return data || [];
}

export async function getAdmin(email: string): Promise<Admin | null> {
  const data = await request<Admin[]>(`/admins?email=eq.${encodeURIComponent(email)}&estado=eq.activo`);
  return data && data.length > 0 ? data[0] : null;
}

export async function createAdmin(admin: Omit<Admin, "id" | "creado_en">): Promise<Admin | null> {
  const response = await request<Admin>("/admins", {
    method: "POST",
    body: JSON.stringify(admin),
  });
  return response;
}

// ==================== NOTIFICACIONES ====================
export async function getNotificaciones(adminId: string): Promise<Notificacion[]> {
  const data = await request<Notificacion[]>(
    `/notificaciones?admin_id=eq.${adminId}&order=creado_en.desc`
  );
  return data || [];
}

export async function createNotificacion(
  notificacion: Omit<Notificacion, "id" | "creado_en" | "leida">
): Promise<Notificacion | null> {
  const response = await request<Notificacion>("/notificaciones", {
    method: "POST",
    body: JSON.stringify({ ...notificacion, leida: false }),
  });
  return response;
}

export async function markNotificacionAsRead(id: string): Promise<boolean> {
  const result = await request(`/notificaciones?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify({ leida: true }),
  });
  return result !== null;
}

// ==================== REPORTES ====================
export async function getReportes(
  desde?: string,
  hasta?: string
): Promise<ReporteDiario[]> {
  let query = "/reportes_diarios?order=fecha.desc";
  if (desde && hasta) {
    query += `&fecha=gte.${desde}&fecha=lte.${hasta}`;
  }
  const data = await request<ReporteDiario[]>(query);
  return data || [];
}

export async function getResumenVentas(): Promise<{
  hoy: number;
  semana: number;
  mes: number;
  total: number;
} | null> {
  const hoy = new Date().toISOString().split("T")[0];
  const hace7dias = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];
  const hace30dias = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

  const reportes = await request<ReporteDiario[]>("/reportes_diarios?order=fecha.desc&limit=30");
  if (!reportes) return null;

  const hoyReport = reportes.find((r) => r.fecha === hoy);
  const semanamReport = reportes
    .filter((r) => r.fecha >= hace7dias)
    .reduce((sum, r) => sum + (r.ingresos || 0), 0);
  const mesReport = reportes
    .filter((r) => r.fecha >= hace30dias)
    .reduce((sum, r) => sum + (r.ingresos || 0), 0);
  const totalReport = reportes.reduce((sum, r) => sum + (r.ingresos || 0), 0);

  return {
    hoy: hoyReport?.ingresos || 0,
    semana: semanamReport,
    mes: mesReport,
    total: totalReport,
  };
}

// ==================== TOP PRODUCTS & CLIENTS ====================
export async function getTopProducts(limit: number = 10): Promise<
  Array<{
    producto_id: number;
    nombre: string;
    total_vendido: number;
    cantidad_total: number;
  }>
> {
  try {
    const pedidos = await fetchPedidos();
    const productos = await fetchProductos();

    // Count product mentions in pedidos (simple counting from productos field)
    const productCount: Record<string, { nombre: string; count: number }> = {};

    pedidos.forEach((pedido) => {
      if (pedido.productos && typeof pedido.productos === 'object') {
        const nombre = pedido.productos.nombre || 'Desconocido';
        if (!productCount[nombre]) {
          productCount[nombre] = { nombre, count: 0 };
        }
        productCount[nombre].count++;
      }
    });

    return Object.values(productCount)
      .map((item) => ({
        producto_id: 0,
        nombre: item.nombre,
        total_vendido: item.count * 50, // Approximate value
        cantidad_total: item.count,
      }))
      .sort((a, b) => b.cantidad_total - a.cantidad_total)
      .slice(0, limit);
  } catch (error) {
    console.error("Error fetching top products:", error);
    return [];
  }
}

export async function getTopClients(limit: number = 10): Promise<
  Array<{
    nombre_cliente: string;
    total_pedidos: number;
    gasto_total: number;
  }>
> {
  try {
    const pedidos = await fetchPedidos();

    // Group pedidos by client name
    const clientMap: Record<string, { nombre: string; count: number; total: number }> = {};

    pedidos.forEach((pedido) => {
      const nombre = pedido.nombre_cliente;
      if (!clientMap[nombre]) {
        clientMap[nombre] = { nombre, count: 0, total: 0 };
      }
      clientMap[nombre].count++;
      clientMap[nombre].total += pedido.total || 0;
    });

    return Object.values(clientMap)
      .map((item) => ({
        nombre_cliente: item.nombre,
        total_pedidos: item.count,
        gasto_total: item.total,
      }))
      .sort((a, b) => b.total_pedidos - a.total_pedidos)
      .slice(0, limit);
  } catch (error) {
    console.error("Error fetching top clients:", error);
    return [];
  }
}

// ==================== CONFIGURACION ====================
export async function getConfiguracion(clave: string): Promise<string | null> {
  const data = await request<{ clave: string; valor: string }[]>(
    `/configuracion?clave=eq.${clave}`
  );
  return data && data.length > 0 ? data[0].valor : null;
}

export async function setConfiguracion(
  clave: string,
  valor: string
): Promise<boolean> {
  const result = await request(`/configuracion?clave=eq.${clave}`, {
    method: "PATCH",
    body: JSON.stringify({ valor }),
  });
  return result !== null;
}

// ==================== SUPERMERCADO PEDIDOS ====================
export async function createSupermercadoPedido(
  pedido: Omit<SupermercadoPedido, "id" | "creado_en" | "numero_seguimiento">
): Promise<SupermercadoPedido | null> {
  const numero_seguimiento = `SM-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  const response = await request<SupermercadoPedido>("/supermercado_pedidos", {
    method: "POST",
    body: JSON.stringify({
      ...pedido,
      numero_seguimiento,
    }),
  });
  return response;
}

export async function fetchSupermercadoPedidos(): Promise<SupermercadoPedido[]> {
  const data = await request<SupermercadoPedido[]>("/supermercado_pedidos?order=creado_en.desc");
  return data || [];
}

export async function getSupermercadoPedido(id: string): Promise<SupermercadoPedido | null> {
  const data = await request<SupermercadoPedido[]>(`/supermercado_pedidos?id=eq.${id}`);
  return data && data.length > 0 ? data[0] : null;
}

export async function updateSupermercadoPedido(
  id: string,
  updates: Partial<SupermercadoPedido>
): Promise<SupermercadoPedido | null> {
  const response = await request<SupermercadoPedido>(`/supermercado_pedidos?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify({ ...updates, actualizado_en: new Date().toISOString() }),
  });
  return response;
}

// ==================== SUPERMERCADO HORARIOS ====================
export async function fetchSupermercadoHorarios(
  supermercado?: string,
  fecha?: string
): Promise<SupermercadoHorario[]> {
  let query = "/supermercado_horarios?estado=eq.disponible&order=fecha.asc,hora_inicio.asc";
  if (supermercado) {
    query += `&supermercado=eq.${encodeURIComponent(supermercado)}`;
  }
  if (fecha) {
    query += `&fecha=eq.${fecha}`;
  }
  const data = await request<SupermercadoHorario[]>(query);
  return data || [];
}

export async function getSupermercadoHorariosDisponibles(
  supermercado: string,
  fecha: string
): Promise<SupermercadoHorario[]> {
  const data = await request<SupermercadoHorario[]>(
    `/supermercado_horarios?supermercado=eq.${encodeURIComponent(supermercado)}&fecha=eq.${fecha}&estado=eq.disponible&order=hora_inicio.asc`
  );
  return data || [];
}

export async function updateSupermercadoHorario(
  id: string,
  updates: Partial<SupermercadoHorario>
): Promise<SupermercadoHorario | null> {
  const response = await request<SupermercadoHorario>(`/supermercado_horarios?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify({ ...updates, actualizado_en: new Date().toISOString() }),
  });
  return response;
}

// ==================== ADMIN AUTHENTICATION ====================
export async function verifyAdmin(email: string, password: string): Promise<Admin | null> {
  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      console.error("Auth error:", response.status);
      return null;
    }

    const data = await response.json();
    return data.admin || null;
  } catch (error) {
    console.error("Auth fetch error:", error);
    return null;
  }
}

export async function getAdminByEmail(email: string): Promise<Admin | null> {
  const data = await request<Admin[]>(`/admins?email=eq.${encodeURIComponent(email)}`);
  return data && data.length > 0 ? data[0] : null;
}

// ==================== HORARIOS AUTOMÁTICOS ====================
export interface HorarioAutomatico {
  id: string;
  supermercado: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  capacidad_maxima: number;
  reservas_actuales: number;
  estado: "disponible" | "lleno" | "cerrado";
  creado_en: string;
}

export async function fetchHorariosDisponibles(
  supermercado: string,
  fecha: string
): Promise<HorarioAutomatico[]> {
  const data = await request<HorarioAutomatico[]>(
    `/supermercado_horarios_automaticos?supermercado=eq.${encodeURIComponent(supermercado)}&fecha=eq.${fecha}&estado=eq.disponible&order=hora_inicio.asc`
  );
  return data || [];
}

export async function reservarHorario(
  horarioId: string
): Promise<HorarioAutomatico | null> {
  const response = await request<HorarioAutomatico>(
    `/supermercado_horarios_automaticos?id=eq.${horarioId}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        reservas_actuales: `reservas_actuales + 1`,
      }),
    }
  );
  return response;
}

// ==================== COLONIAS ====================
export interface Colonia {
  id: string;
  nombre: string;
  zona: string;
  costo_envio_adicional: number;
  tiempo_entrega_minutos: number;
  servicio_activo: boolean;
  creado_en: string;
}

export async function fetchColonias(): Promise<Colonia[]> {
  const data = await request<Colonia[]>(
    `/colonias_tegucigalpa?servicio_activo=eq.true&order=nombre.asc`
  );
  return data || [];
}

export async function getColoniaByNombre(nombre: string): Promise<Colonia | null> {
  const data = await request<Colonia[]>(
    `/colonias_tegucigalpa?nombre=ilike.%${encodeURIComponent(nombre)}%&servicio_activo=eq.true`
  );
  return data && data.length > 0 ? data[0] : null;
}

// ==================== INTENTOS DE LLAMADA ====================
export interface IntentoLlamada {
  id: string;
  supermercado_pedido_id: string;
  numero_intento: number;
  fecha_intento: string;
  resultado: "exitosa" | "sin_respuesta" | "rechazada" | "pendiente";
  notas?: string;
  proximo_intento?: string;
  admin_id?: string;
  creado_en: string;
}

export async function createIntentoLlamada(
  intento: Omit<IntentoLlamada, "id" | "creado_en">
): Promise<IntentoLlamada | null> {
  const response = await request<IntentoLlamada>(
    `/supermercado_intentos_llamada`,
    {
      method: "POST",
      body: JSON.stringify(intento),
    }
  );
  return response;
}

export async function getIntentosLlamada(
  supermercadoPedidoId: string
): Promise<IntentoLlamada[]> {
  const data = await request<IntentoLlamada[]>(
    `/supermercado_intentos_llamada?supermercado_pedido_id=eq.${supermercadoPedidoId}&order=numero_intento.asc`
  );
  return data || [];
}

// ==================== NOTIFICACIONES CLIENTE ====================
export interface NotificacionCliente {
  id: string;
  pedido_id?: string;
  supermercado_pedido_id?: string;
  cliente_telefono: string;
  tipo: string;
  titulo: string;
  mensaje?: string;
  enviado_por: "whatsapp" | "email" | "push";
  leida: boolean;
  leida_en?: string;
  creado_en: string;
}

export async function createNotificacionCliente(
  notificacion: Omit<NotificacionCliente, "id" | "creado_en">
): Promise<NotificacionCliente | null> {
  const response = await request<NotificacionCliente>(
    `/notificaciones_cliente`,
    {
      method: "POST",
      body: JSON.stringify(notificacion),
    }
  );
  return response;
}

export async function getNotificacionesCliente(
  telefono: string
): Promise<NotificacionCliente[]> {
  const data = await request<NotificacionCliente[]>(
    `/notificaciones_cliente?cliente_telefono=eq.${telefono}&order=creado_en.desc`
  );
  return data || [];
}

export async function markNotificacionAsRead(
  notificacionId: string
): Promise<boolean> {
  const response = await request(
    `/notificaciones_cliente?id=eq.${notificacionId}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        leida: true,
        leida_en: new Date().toISOString(),
      }),
    }
  );
  return response !== null;
}
