import { useState, useEffect, useMemo } from "react";
import { fetchProductos, type Product } from "@/lib/supabase";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Search, TrendingUp, Clock, Zap, AlertCircle } from "lucide-react";

interface EnhancedProductSearchProps {
  onSelect: (product: Product, urgencia: "normal" | "express" | "urgente") => void;
  onCancel?: () => void;
}

export default function EnhancedProductSearch({
  onSelect,
  onCancel,
}: EnhancedProductSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000]);
  const [urgencia, setUrgencia] = useState<"normal" | "express" | "urgente">(
    "normal"
  );
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await fetchProductos();
      setProducts(data);
    } catch (error) {
      console.error("Error loading products:", error);
      toast.error("Error al cargar productos");
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const searchLower = searchQuery.toLowerCase();
        return (
          p.nombre.toLowerCase().includes(searchLower) ||
          (p.descripcion?.toLowerCase().includes(searchLower) || false)
        );
      })
      .filter((p) => {
        const price = p.precio || 0;
        return price >= priceRange[0] && price <= priceRange[1];
      })
      .filter((p) => p.stock > 0)
      .sort((a, b) => {
        // Priorizar por relevancia de búsqueda
        const aMatch = a.nombre.toLowerCase().includes(searchQuery.toLowerCase());
        const bMatch = b.nombre.toLowerCase().includes(searchQuery.toLowerCase());
        if (aMatch && !bMatch) return -1;
        if (!aMatch && bMatch) return 1;
        return 0;
      })
      .slice(0, 10); // Limitar a 10 resultados
  }, [searchQuery, products, priceRange]);

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setSearchQuery(product.nombre);
    setShowSuggestions(false);
  };

  const handleSubmit = () => {
    if (!selectedProduct) {
      toast.error("Selecciona un producto");
      return;
    }

    onSelect(selectedProduct, urgencia);
    
    // Reset
    setSearchQuery("");
    setSelectedProduct(null);
    setUrgencia("normal");
  };

  const urgenciaInfo = {
    normal: {
      label: "Normal (3-5 días)",
      icon: Clock,
      color: "bg-blue-50 border-blue-200 text-blue-700",
      description: "Entrega en 3-5 días hábiles",
    },
    express: {
      label: "Express (1-2 días)",
      icon: TrendingUp,
      color: "bg-orange-50 border-orange-200 text-orange-700",
      description: "Entrega en 1-2 días hábiles (+20%)",
    },
    urgente: {
      label: "Urgente (Hoy/Mañana)",
      icon: Zap,
      color: "bg-red-50 border-red-200 text-red-700",
      description: "Entrega hoy o mañana (+50%)",
    },
  };

  const selectedUrgenciaInfo = urgenciaInfo[urgencia];
  const SelectedIcon = selectedUrgenciaInfo.icon;

  return (
    <div className="space-y-4">
      {/* Search Input */}
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          size={20}
        />
        <Input
          type="text"
          placeholder="Busca por nombre o descripción..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowSuggestions(true);
            setSelectedProduct(null);
          }}
          onFocus={() => setShowSuggestions(true)}
          className="pl-10 border-2 border-emerald-200 focus:border-emerald-500"
        />
      </div>

      {/* Product Suggestions */}
      {showSuggestions && (
        <div className="border border-emerald-200 rounded-lg bg-white max-h-64 overflow-y-auto shadow-lg">
          {loading ? (
            <div className="p-4 text-center text-slate-600">
              Cargando productos...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-4 text-center text-slate-600">
              {searchQuery ? "No se encontraron productos" : "Escribe para buscar"}
            </div>
          ) : (
            <div className="space-y-1">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => handleSelectProduct(product)}
                  className={`w-full text-left px-4 py-3 hover:bg-emerald-50 transition-colors border-b border-slate-100 last:border-0 ${
                    selectedProduct?.id === product.id ? "bg-emerald-50" : ""
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900 text-sm">
                        {product.nombre}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        {product.descripcion}
                      </p>
                    </div>
                    <div className="ml-2 text-right">
                      {product.precio && (
                        <p className="font-bold text-emerald-600">
                          L. {product.precio.toFixed(2)}
                        </p>
                      )}
                      <p className="text-xs text-slate-500">
                        Stock: {product.stock}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Selected Product Display */}
      {selectedProduct && !showSuggestions && (
        <div className="bg-emerald-50 border-2 border-emerald-200 rounded-lg p-4">
          <h4 className="font-semibold text-emerald-900 mb-2">
            ✓ Producto seleccionado
          </h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-emerald-700">Nombre:</span>
              <span className="font-medium">{selectedProduct.nombre}</span>
            </div>
            {selectedProduct.precio && (
              <div className="flex justify-between">
                <span className="text-emerald-700">Precio:</span>
                <span className="font-bold text-emerald-600">
                  L. {selectedProduct.precio.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-emerald-700">Stock:</span>
              <span className="font-medium">{selectedProduct.stock} unidades</span>
            </div>
          </div>
        </div>
      )}

      {/* Price Range Filter */}
      {showSuggestions && (
        <div className="bg-slate-50 rounded-lg p-3 space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            Rango de precio: L. {priceRange[0]} - L. {priceRange[1]}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              min="0"
              placeholder="Mín"
              value={priceRange[0]}
              onChange={(e) =>
                setPriceRange([parseInt(e.target.value) || 0, priceRange[1]])
              }
              className="text-xs"
            />
            <Input
              type="number"
              min="0"
              placeholder="Máx"
              value={priceRange[1]}
              onChange={(e) =>
                setPriceRange([priceRange[0], parseInt(e.target.value) || 50000])
              }
              className="text-xs"
            />
          </div>
        </div>
      )}

      {/* Urgency Selection */}
      {selectedProduct && (
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Tipo de entrega
          </label>
          <div className="grid grid-cols-1 gap-2">
            {(["normal", "express", "urgente"] as const).map((urg) => {
              const info = urgenciaInfo[urg];
              const Icon = info.icon;
              return (
                <button
                  key={urg}
                  onClick={() => setUrgencia(urg)}
                  className={`p-3 rounded-lg border-2 transition-all text-left ${
                    urgencia === urg
                      ? info.color + " border-current"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon size={18} />
                    <div>
                      <p className="font-semibold text-sm">{info.label}</p>
                      <p className="text-xs opacity-75">{info.description}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {selectedProduct && (
        <div className="flex gap-2">
          <Button
            onClick={handleSubmit}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
          >
            Continuar con este producto
          </Button>
          {onCancel && (
            <Button
              onClick={onCancel}
              variant="outline"
              className="px-6"
            >
              Cancelar
            </Button>
          )}
        </div>
      )}

      {/* Info Box */}
      {!selectedProduct && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex gap-2">
          <AlertCircle
            className="text-blue-600 flex-shrink-0 mt-0.5"
            size={16}
          />
          <div className="text-xs text-blue-700">
            <p className="font-semibold mb-1">💡 Búsqueda inteligente</p>
            <ul className="space-y-0.5 list-disc list-inside">
              <li>Filtra por nombre o descripción</li>
              <li>Elige el rango de precio que buscas</li>
              <li>Selecciona urgencia de entrega</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
