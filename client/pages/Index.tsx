import { useState, useEffect, useMemo } from "react";
import { fetchProductos, createPedido, type Product } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import SupermarketService from "@/components/SupermarketService";
import { toast } from "sonner";
import {
  Search,
  Send,
  MessageCircle,
  Package,
  CheckCircle2,
  AlertCircle,
  LogIn,
  Filter,
  X,
  ShoppingCart,
} from "lucide-react";

export default function Index() {
  const [activeTab, setActiveTab] = useState<"inventario" | "supermercado">(
    "inventario"
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [productName, setProductName] = useState("");
  const [productDetails, setProductDetails] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000]);
  const [showFilters, setShowFilters] = useState(false);
  const [formErrors, setFormErrors] = useState<{
    productName?: string;
    clientName?: string;
    clientPhone?: string;
  }>({});

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const data = await fetchProductos();
      setProducts(data);
    } catch (error) {
      console.error("Error fetching products:", error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const errors: {
      productName?: string;
      clientName?: string;
      clientPhone?: string;
    } = {};

    const trimmedName = productName.trim();
    if (!trimmedName) {
      errors.productName = "El producto es requerido";
    } else if (trimmedName.length < 2) {
      errors.productName = "Mínimo 2 caracteres";
    } else if (trimmedName.length > 100) {
      errors.productName = "Máximo 100 caracteres";
    }

    const trimmedClientName = clientName.trim();
    if (!trimmedClientName) {
      errors.clientName = "Nombre requerido";
    } else if (trimmedClientName.length < 2) {
      errors.clientName = "Mínimo 2 caracteres";
    }

    const trimmedPhone = clientPhone.trim();
    if (!trimmedPhone) {
      errors.clientPhone = "Teléfono requerido";
    } else if (trimmedPhone.length < 8) {
      errors.clientPhone = "Teléfono inválido";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Por favor completa el formulario correctamente");
      return;
    }

    try {
      setSubmitting(true);

      const newPedido = await createPedido({
        nombre_cliente: clientName,
        telefono: clientPhone,
        direccion_detallada: clientAddress,
        productos: {
          nombre: productName,
          detalles: productDetails,
        },
        estado: "pendiente",
        total: orderTotal > 0 ? orderTotal : undefined,
      });

      if (!newPedido) {
        toast.error("Error al guardar la solicitud");
        return;
      }

      setTrackingNumber(newPedido.numero_seguimiento);
      setShowSuccess(true);

      const message = `🔍 *Solicitud de Producto*\n\n👤 *Cliente:* ${clientName}\n📞 *Teléfono:* ${clientPhone}${
        clientAddress ? `\n📍 *Dirección:* ${clientAddress}` : ""
      }\n📦 *Producto:* ${productName}${
        productDetails ? `\n📝 *Detalles:* ${productDetails}` : ""
      }\n🎫 *Seguimiento:* ${newPedido.numero_seguimiento}\n\n¿Tienes disponible?`;

      const whatsappUrl = `https://wa.me/50489634995?text=${encodeURIComponent(
        message
      )}`;
      window.open(whatsappUrl, "_blank");

      setTimeout(() => {
        resetForm();
      }, 2000);

      toast.success(
        "¡Solicitud guardada! Número: " + newPedido.numero_seguimiento
      );
    } catch (error) {
      console.error("Error:", error);
      toast.error("Error al procesar la solicitud");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setProductName("");
    setProductDetails("");
    setClientName("");
    setClientPhone("");
    setClientAddress("");
    setOrderTotal(0);
    setFormErrors({});
    setShowSuccess(false);
  };


  const categories = useMemo(
    () => [...new Set(products.map((p) => p.categoria).filter(Boolean))].sort(),
    [products]
  );

  const priceStats = useMemo(() => {
    const prices = products.map((p) => p.precio || 0).filter((p) => p > 0);
    return {
      min: prices.length > 0 ? Math.min(...prices) : 0,
      max: prices.length > 0 ? Math.max(...prices) : 10000,
    };
  }, [products]);

  const filteredProducts = useMemo(
    () =>
      products.filter((p) => {
        const searchLower = searchQuery.toLowerCase();
        const matchesSearch =
          p.nombre.toLowerCase().includes(searchLower) ||
          (p.descripcion &&
            p.descripcion.toLowerCase().includes(searchLower));

        if (!matchesSearch) return false;

        if (selectedCategory && p.categoria !== selectedCategory) {
          return false;
        }

        const price = p.precio || 0;
        if (price < priceRange[0] || price > priceRange[1]) {
          return false;
        }

        if (p.stock < 1) {
          return false;
        }

        return true;
      }),
    [products, searchQuery, selectedCategory, priceRange]
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-emerald-50 to-emerald-100/30">

      {showSuccess && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-8 max-w-md w-full mx-4 shadow-2xl">
            <div className="text-center">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 size={32} className="text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">
                ¡Pedido Registrado!
              </h3>
              <p className="text-slate-600 mb-4">
                Tu solicitud ha sido guardada correctamente
              </p>
              <div className="bg-emerald-50 border-2 border-emerald-200 rounded-lg p-4 mb-4">
                <p className="text-xs text-emerald-600 mb-1 font-medium">
                  NÚMERO DE SEGUIMIENTO
                </p>
                <p className="text-2xl font-bold text-emerald-700 font-mono">
                  {trackingNumber}
                </p>
              </div>
              <p className="text-sm text-slate-600">
                Te contactaremos pronto por WhatsApp al número {clientPhone}
              </p>
            </div>
          </div>
        </div>
      )}

      <header className="border-b border-emerald-100 bg-white/80 backdrop-blur-sm sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-600 rounded-lg p-2">
                <Package size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-emerald-700">
                  yo te lo consigo
                </h1>
                <p className="text-xs text-slate-600 mt-0.5">
                  Solicita • Consulta • Recibe
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <a
                href="https://wa.me/50489634995"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium"
              >
                <MessageCircle size={18} />
                +504 89634995
              </a>
              <a
                href="/admin/login"
                className="flex items-center gap-2 bg-slate-600 text-white px-4 py-2 rounded-lg hover:bg-slate-700 transition-colors text-sm font-medium"
              >
                <LogIn size={18} />
                Admin
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-12 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-3">
            Encuentra lo que necesitas
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Disponemos de inventario con una gran variedad de productos.
            Si no encuentras lo que buscas, ¡solicítalo por WhatsApp y te lo
            conseguimos! También ofrecemos servicio de compras en supermercados
            con videollamada.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Tabbed Forms */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-emerald-100 sticky top-24 shadow-lg overflow-hidden">
              {/* Tab Navigation */}
              <div className="flex border-b border-emerald-100">
                <button
                  onClick={() => setActiveTab("inventario")}
                  className={`flex-1 px-3 py-4 font-semibold text-sm md:text-base transition-colors flex items-center justify-center gap-2 ${
                    activeTab === "inventario"
                      ? "bg-emerald-50 text-emerald-700 border-b-2 border-emerald-600"
                      : "text-slate-600 hover:text-emerald-600"
                  }`}
                >
                  <MessageCircle size={18} />
                  <span className="hidden sm:inline">Producto</span>
                </button>
                <button
                  onClick={() => setActiveTab("supermercado")}
                  className={`flex-1 px-3 py-4 font-semibold text-sm md:text-base transition-colors flex items-center justify-center gap-2 ${
                    activeTab === "supermercado"
                      ? "bg-emerald-50 text-emerald-700 border-b-2 border-emerald-600"
                      : "text-slate-600 hover:text-emerald-600"
                  }`}
                >
                  <ShoppingCart size={18} />
                  <span className="hidden sm:inline">Supermercado</span>
                </button>
              </div>

              {/* Tab Content */}
              <div className="p-6">
                {activeTab === "inventario" ? (
                  <>
                    <div className="flex items-center gap-2 mb-5">
                      <MessageCircle size={24} className="text-emerald-600" />
                      <h2 className="text-xl font-bold text-slate-900">
                        ¿Qué necesitas?
                      </h2>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                      {/* Client Name */}
                      <div>
                        <label
                          htmlFor="clientName"
                          className="block text-sm font-semibold text-slate-700 mb-2"
                        >
                          Tu nombre *
                        </label>
                        <Input
                          id="clientName"
                          type="text"
                          placeholder="Ej: Juan García"
                          value={clientName}
                          onChange={(e) => {
                            setClientName(e.target.value);
                            if (formErrors.clientName) {
                              setFormErrors({ ...formErrors, clientName: undefined });
                            }
                          }}
                          disabled={submitting}
                          className={`border-2 transition-colors ${
                            formErrors.clientName
                              ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                              : "border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500"
                          }`}
                        />
                        {formErrors.clientName && (
                          <div className="flex items-center gap-2 mt-2 text-red-600 text-sm">
                            <AlertCircle size={16} />
                            {formErrors.clientName}
                          </div>
                        )}
                      </div>

                      {/* Client Phone */}
                      <div>
                        <label
                          htmlFor="clientPhone"
                          className="block text-sm font-semibold text-slate-700 mb-2"
                        >
                          Tu teléfono *
                        </label>
                        <Input
                          id="clientPhone"
                          type="tel"
                          placeholder="Ej: 89634995"
                          value={clientPhone}
                          onChange={(e) => {
                            setClientPhone(e.target.value);
                            if (formErrors.clientPhone) {
                              setFormErrors({ ...formErrors, clientPhone: undefined });
                            }
                          }}
                          disabled={submitting}
                          className={`border-2 transition-colors ${
                            formErrors.clientPhone
                              ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                              : "border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500"
                          }`}
                        />
                        {formErrors.clientPhone && (
                          <div className="flex items-center gap-2 mt-2 text-red-600 text-sm">
                            <AlertCircle size={16} />
                            {formErrors.clientPhone}
                          </div>
                        )}
                      </div>

                      {/* Client Address */}
                      <div>
                        <label
                          htmlFor="clientAddress"
                          className="block text-sm font-semibold text-slate-700 mb-2"
                        >
                          Tu dirección (opcional)
                        </label>
                        <Input
                          id="clientAddress"
                          type="text"
                          placeholder="Calle, número, barrio..."
                          value={clientAddress}
                          onChange={(e) => setClientAddress(e.target.value)}
                          disabled={submitting}
                          className="border-2 border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500 transition-colors"
                        />
                      </div>

                      {/* Product */}
                      <div>
                        <label
                          htmlFor="product"
                          className="block text-sm font-semibold text-slate-700 mb-2"
                        >
                          Producto o servicio *
                        </label>
                        <Input
                          id="product"
                          type="text"
                          placeholder="Ej: Laptop, Monitor, Teclado..."
                          value={productName}
                          onChange={(e) => {
                            setProductName(e.target.value);
                            if (formErrors.productName) {
                              setFormErrors({ ...formErrors, productName: undefined });
                            }
                          }}
                          disabled={submitting}
                          className={`border-2 transition-colors ${
                            formErrors.productName
                              ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                              : "border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500"
                          }`}
                        />
                        {formErrors.productName && (
                          <div className="flex items-center gap-2 mt-2 text-red-600 text-sm">
                            <AlertCircle size={16} />
                            {formErrors.productName}
                          </div>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="details"
                          className="block text-sm font-semibold text-slate-700 mb-2"
                        >
                          Detalles (opcional)
                        </label>
                        <Textarea
                          id="details"
                          placeholder="Marca, modelo, características específicas..."
                          value={productDetails}
                          onChange={(e) => setProductDetails(e.target.value)}
                          disabled={submitting}
                          rows={4}
                          maxLength={200}
                          className="border-2 border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500 resize-none transition-colors"
                        />
                        <p className="text-xs text-slate-500 mt-1">
                          {productDetails.length}/200
                        </p>
                      </div>

                      <Button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-6 flex items-center justify-center gap-2 rounded-lg transition-all hover:shadow-lg disabled:opacity-70"
                      >
                        {submitting ? (
                          <>
                            <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                            Enviando...
                          </>
                        ) : (
                          <>
                            <Send size={20} />
                            Enviar por WhatsApp
                          </>
                        )}
                      </Button>

                      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-center">
                        <p className="text-sm font-medium text-emerald-900 flex items-center justify-center gap-2">
                          <CheckCircle2 size={18} />
                          Respuesta en menos de 1 hora
                        </p>
                      </div>
                    </form>
                  </>
                ) : (
                  <SupermarketService
                    clientName={clientName}
                    clientPhone={clientPhone}
                    clientAddress={clientAddress}
                    onCancel={() => setActiveTab("inventario")}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Inventory (only show on inventario tab) */}
          {activeTab === "inventario" && (
            <div className="lg:col-span-2">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="bg-emerald-100 rounded-lg p-2">
                      <Package size={24} className="text-emerald-600" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">
                        Inventario disponible
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {filteredProducts.length > 0
                          ? `${filteredProducts.length} producto${
                              filteredProducts.length > 1 ? "s" : ""
                            } disponible${
                              filteredProducts.length > 1 ? "s" : ""
                            }`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={fetchProducts}
                    disabled={loading}
                    className="text-emerald-600 hover:text-emerald-700 text-sm font-medium disabled:opacity-50 transition-colors"
                  >
                    {loading ? "Actualizando..." : "Actualizar"}
                  </button>
                </div>

                {/* Search and Filters */}
                <div className="mb-6">
                  <div className="relative mb-3">
                    <Search
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      size={20}
                    />
                    <Input
                      type="text"
                      placeholder="Buscar por nombre o descripción..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 border-2 border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500 transition-colors"
                    />
                  </div>

                  {/* Advanced Filters Toggle */}
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 text-sm font-medium transition-colors"
                  >
                    <Filter size={16} />
                    {showFilters ? "Ocultar filtros" : "Filtros avanzados"}
                  </button>

                  {/* Filter Panel */}
                  {showFilters && (
                    <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-4">
                      {/* Category Filter */}
                      {categories.length > 0 && (
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Categoría
                          </label>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => setSelectedCategory(null)}
                              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                                selectedCategory === null
                                  ? "bg-emerald-600 text-white"
                                  : "bg-white border border-slate-200 text-slate-700 hover:border-emerald-300"
                              }`}
                            >
                              Todas
                            </button>
                            {categories.map((cat) => (
                              <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                                  selectedCategory === cat
                                    ? "bg-emerald-600 text-white"
                                    : "bg-white border border-slate-200 text-slate-700 hover:border-emerald-300"
                                }`}
                              >
                                {cat}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Price Range Filter */}
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                          Rango de precio: L. {priceRange[0]} - L. {priceRange[1]}
                        </label>
                        <div className="space-y-2">
                          <div>
                            <label className="text-xs text-slate-600">Mínimo</label>
                            <Input
                              type="number"
                              min={priceStats.min}
                              max={priceRange[1]}
                              value={priceRange[0]}
                              onChange={(e) =>
                                setPriceRange([
                                  parseInt(e.target.value) || 0,
                                  priceRange[1],
                                ])
                              }
                              className="border-slate-200"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-slate-600">Máximo</label>
                            <Input
                              type="number"
                              min={priceRange[0]}
                              max={priceStats.max * 1.5}
                              value={priceRange[1]}
                              onChange={(e) =>
                                setPriceRange([
                                  priceRange[0],
                                  parseInt(e.target.value) || 50000,
                                ])
                              }
                              className="border-slate-200"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Clear Filters */}
                      {(selectedCategory || priceRange[0] > 0 || priceRange[1] < 50000) && (
                        <button
                          onClick={() => {
                            setSelectedCategory(null);
                            setPriceRange([0, 50000]);
                            setSearchQuery("");
                          }}
                          className="w-full text-sm text-slate-600 hover:text-slate-900 font-medium transition-colors flex items-center justify-center gap-2"
                        >
                          <X size={16} />
                          Limpiar filtros
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Loading State */}
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2].map((i) => (
                      <div
                        key={i}
                        className="bg-white rounded-xl border border-emerald-100 p-6 animate-pulse shadow-sm"
                      >
                        <div className="h-8 bg-slate-200 rounded w-1/3 mb-4"></div>
                        <div className="h-4 bg-slate-100 rounded w-2/3"></div>
                      </div>
                    ))}
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="bg-white rounded-xl border-2 border-dashed border-emerald-200 p-12 text-center shadow-sm">
                    <Package
                      size={48}
                      className="mx-auto text-emerald-200 mb-4"
                    />
                    <p className="text-slate-600 text-lg font-medium">
                      {searchQuery
                        ? "No encontramos productos con esa búsqueda"
                        : "Inventario vacío"}
                    </p>
                    {!searchQuery && (
                      <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                        <p className="text-sm text-blue-900 font-medium mb-3">
                          💡 La tabla se llama <code className="bg-blue-100 px-2 py-1 rounded">productos</code>
                        </p>
                        <p className="text-sm text-blue-800">
                          Asegúrate de que haya productos con <code className="bg-blue-100 px-2 py-1 rounded">stock &gt; 0</code> en tu base de datos.
                        </p>
                        <button
                          onClick={fetchProducts}
                          className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                        >
                          🔄 Actualizar inventario
                        </button>
                      </div>
                    )}
                    <p className="text-slate-500 text-sm mt-6">
                      ¿No encuentras lo que buscas? Solicítalo por WhatsApp y te lo conseguimos, o prueba nuestro servicio de compras en supermercados
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {filteredProducts.map((product) => (
                      <div
                        key={product.id}
                        className="bg-white rounded-xl border border-emerald-100 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-1 duration-200"
                      >
                        {product.imagen_url && (
                          <div className="relative w-full h-48 bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden">
                            <img
                              src={product.imagen_url}
                              alt={product.nombre}
                              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        )}

                        <div className="p-5">
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="font-bold text-slate-900 text-lg line-clamp-2 flex-1">
                              {product.nombre}
                            </h3>
                            {product.categoria && (
                              <span className="ml-2 text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-1 rounded whitespace-nowrap">
                                {product.categoria}
                              </span>
                            )}
                          </div>

                          {product.descripcion && (
                            <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                              {product.descripcion}
                            </p>
                          )}

                          <div className="flex items-center justify-between mt-5 pt-5 border-t border-emerald-50">
                            <div>
                              {product.precio && (
                                <p className="text-emerald-600 font-bold text-2xl">
                                  L. {product.precio.toFixed(2)}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <div
                                  className={`w-2 h-2 rounded-full ${
                                    product.stock > 5
                                      ? "bg-emerald-500"
                                      : "bg-yellow-500"
                                  }`}
                                ></div>
                                <p className="text-xs text-slate-500 font-medium">
                                  {product.stock} en stock
                                </p>
                              </div>
                            </div>
                            <a
                              href={`https://wa.me/50489634995?text=${encodeURIComponent(
                                `🔍 Interesado en:\n${product.nombre}${
                                  product.precio ? `\nPrecio: L. ${product.precio.toFixed(2)}` : ""
                                }`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-lg font-semibold text-sm transition-all hover:shadow-lg active:scale-95"
                            >
                              Solicitar
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Right Column - Supermercado Info (only show on supermercado tab) */}
          {activeTab === "supermercado" && (
            <div className="lg:col-span-2">
              <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-8 text-center">
                <ShoppingCart size={48} className="mx-auto text-emerald-600 mb-4" />
                <h3 className="text-2xl font-bold text-slate-900 mb-3">
                  Servicio de Supermercado
                </h3>
                <p className="text-slate-600 mb-6 max-w-md mx-auto">
                  Completa el formulario con tus detalles y lo que necesitas comprar.
                  Te llamaremos en el horario acordado para confirmar los detalles de tu compra.
                </p>
                
                <div className="space-y-4 text-left max-w-md mx-auto">
                  <div className="bg-white rounded-lg p-4 border border-emerald-200">
                    <h4 className="font-semibold text-slate-900 mb-2">📍 Disponibilidad</h4>
                    <p className="text-sm text-slate-600">
                      Tegucigalpa • 6 AM - 9 PM (primer llegado, primer servido)
                    </p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4 border border-emerald-200">
                    <h4 className="font-semibold text-slate-900 mb-2">💳 Pago</h4>
                    <p className="text-sm text-slate-600">
                      50% de depósito antes • 50% antes de entregar (transferencias)
                    </p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4 border border-emerald-200">
                    <h4 className="font-semibold text-slate-900 mb-2">💰 Costos</h4>
                    <p className="text-sm text-slate-600">
                      Tarifa de compra: 10-20% • Envío: L. 75
                    </p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4 border border-emerald-200">
                    <h4 className="font-semibold text-slate-900 mb-2">📞 Videollamada</h4>
                    <p className="text-sm text-slate-600">
                      Te llamaremos por WhatsApp en el horario que solicites
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-emerald-100 bg-white/50 backdrop-blur-sm mt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-6">
            <div>
              <h4 className="font-bold text-slate-900 mb-3">Sobre nosotros</h4>
              <p className="text-sm text-slate-600">
                Plataforma de consulta de inventario y solicitud de productos
                por WhatsApp.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 mb-3">Contacto</h4>
              <a
                href="https://wa.me/50489634995"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-2"
              >
                <MessageCircle size={16} />
                +504 96349995
              </a>
            </div>
            <div>
              <h4 className="font-bold text-slate-900 mb-3">Disponibilidad</h4>
              <p className="text-sm text-slate-600">
                Disponible 24/7 por WhatsApp
              </p>
            </div>
          </div>
          <div className="border-t border-slate-200 pt-6 text-center text-slate-500 text-sm">
            <p>
              © 2024 yo te lo consigo HN • Todos los derechos reservados
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
