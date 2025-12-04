-- Tabla para pedidos de supermercado
CREATE TABLE IF NOT EXISTS public.supermercado_pedidos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_cliente TEXT NOT NULL,
  telefono TEXT NOT NULL,
  direccion_detallada TEXT,
  colonia TEXT,
  supermercado TEXT NOT NULL,
  supermercado_personalizado TEXT,
  modo TEXT NOT NULL CHECK (modo IN ('nosotros_eligen', 'cliente_ve')),
  lista_compra TEXT,
  lista_compra_fotos TEXT[],
  fecha_entrega_solicitada TIMESTAMP,
  hora_inicio TIME DEFAULT '06:00:00',
  hora_fin TIME DEFAULT '21:00:00',
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'agendado', 'confirmado', 'en_compra', 'en_entrega', 'entregado', 'cancelado', 'reprogramado')),
  subtotal_compra DECIMAL(10, 2),
  tarifa_compra DECIMAL(10, 2),
  tarifa_envio DECIMAL(10, 2) DEFAULT 75,
  total DECIMAL(10, 2),
  pago_deposito_confirmado BOOLEAN DEFAULT FALSE,
  pago_deposito_monto DECIMAL(10, 2),
  pago_final_confirmado BOOLEAN DEFAULT FALSE,
  pago_final_monto DECIMAL(10, 2),
  numero_llamadas INTEGER DEFAULT 0 CHECK (numero_llamadas >= 0 AND numero_llamadas <= 3),
  ultima_llamada TIMESTAMP,
  notas_cliente TEXT,
  notas_staff TEXT,
  numero_seguimiento TEXT UNIQUE,
  creado_en TIMESTAMP DEFAULT NOW(),
  actualizado_en TIMESTAMP DEFAULT NOW(),
  entregado_en TIMESTAMP
);

-- Tabla para horarios disponibles de supermercado
CREATE TABLE IF NOT EXISTS public.supermercado_horarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supermercado TEXT NOT NULL,
  fecha DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  cantidad_maxima_pedidos INTEGER DEFAULT 5,
  pedidos_actuales INTEGER DEFAULT 0 CHECK (pedidos_actuales >= 0),
  estado TEXT NOT NULL DEFAULT 'disponible' CHECK (estado IN ('disponible', 'lleno', 'cerrado')),
  notas TEXT,
  creado_en TIMESTAMP DEFAULT NOW(),
  actualizado_en TIMESTAMP DEFAULT NOW(),
  UNIQUE(supermercado, fecha, hora_inicio)
);

-- Índices para mejor rendimiento
CREATE INDEX IF NOT EXISTS idx_supermercado_pedidos_telefono ON public.supermercado_pedidos(telefono);
CREATE INDEX IF NOT EXISTS idx_supermercado_pedidos_estado ON public.supermercado_pedidos(estado);
CREATE INDEX IF NOT EXISTS idx_supermercado_pedidos_supermercado ON public.supermercado_pedidos(supermercado);
CREATE INDEX IF NOT EXISTS idx_supermercado_pedidos_numero_seguimiento ON public.supermercado_pedidos(numero_seguimiento);
CREATE INDEX IF NOT EXISTS idx_supermercado_pedidos_fecha_entrega ON public.supermercado_pedidos(fecha_entrega_solicitada);

CREATE INDEX IF NOT EXISTS idx_supermercado_horarios_supermercado ON public.supermercado_horarios(supermercado);
CREATE INDEX IF NOT EXISTS idx_supermercado_horarios_fecha ON public.supermercado_horarios(fecha);
CREATE INDEX IF NOT EXISTS idx_supermercado_horarios_estado ON public.supermercado_horarios(estado);

-- Comentarios para documentación
COMMENT ON TABLE public.supermercado_pedidos IS 'Tabla de pedidos de compra de supermercado con videollamada. El cliente envía lista, se hacen 3 intentos de llamada, pago 50% antes y 50% antes de entregar.';
COMMENT ON TABLE public.supermercado_horarios IS 'Tabla de horarios disponibles para atender pedidos de supermercado. Disponible 6 AM - 9 PM, primer llegado primer servido.';

COMMENT ON COLUMN public.supermercado_pedidos.modo IS 'Modo de compra: nosotros_eligen (personal elige) o cliente_ve (cliente ve productos)';
COMMENT ON COLUMN public.supermercado_pedidos.numero_llamadas IS 'Número de intentos de llamada realizados (máximo 3)';
COMMENT ON COLUMN public.supermercado_pedidos.tarifa_compra IS 'Tarifa de compra entre 10-20% del subtotal';
COMMENT ON COLUMN public.supermercado_pedidos.tarifa_envio IS 'Tarifa de envío fija de 75 LPS';
COMMENT ON COLUMN public.supermercado_pedidos.pago_deposito_confirmado IS 'Si el 50% de depósito ha sido confirmado';
COMMENT ON COLUMN public.supermercado_pedidos.pago_final_confirmado IS 'Si el 50% final ha sido confirmado';
