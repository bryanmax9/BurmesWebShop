import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Text,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ProductList from "./ProductList";
import { useAuth } from "../../contexts/AuthContext";

const MATERIAL_FILTERS = [
  { value: null,    label: "Todo" },
  { value: "oro",   label: "Oro" },
  { value: "plata", label: "Plata" },
];

const SORT_OPTIONS = [
  { value: null,         label: "Relevancia" },
  { value: "price_asc",  label: "Menor precio" },
  { value: "price_desc", label: "Mayor precio" },
];

const ProductContainer = ({ onScroll, selectedCategory, onProductPress, filterNovios, genderFilter, discoverFilter }) => {
  const { getProducts } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scrollY, setScrollY] = useState(0);
  const [materialFilter, setMaterialFilter] = useState(null);
  const [sortBy, setSortBy] = useState(null);

  // State to track window dimensions - updates dynamically
  const [windowDimensions, setWindowDimensions] = useState(
    Dimensions.get("window"),
  );

  useEffect(() => {
    setMaterialFilter(null);
    setSortBy(null);
    loadProducts();
  }, [selectedCategory, getProducts, filterNovios, discoverFilter?.key]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      if (discoverFilter?.filterFn) {
        const all = await (getProducts?.(null, null) ?? Promise.resolve([]));
        setProducts((all || []).filter(discoverFilter.filterFn));
      } else {
        const categoryId   = selectedCategory?._id?.$oid || selectedCategory?._id || null;
        const categoryName = selectedCategory?.name || null;
        let allProducts = await (getProducts?.(categoryId, categoryName) ?? Promise.resolve([]));
        if (filterNovios)  allProducts = allProducts.filter((p) => p.isNovios === true);
        if (genderFilter)  allProducts = allProducts.filter((p) => Array.isArray(p.gender) ? p.gender.includes(genderFilter) : p.gender === genderFilter);
        setProducts(allProducts);
      }
    } catch (err) {
      console.error("Failed to load products:", err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // Set up resize listener for dynamic updates
  useEffect(() => {
    // Function to handle dimension changes
    const subscription = Dimensions.addEventListener("change", ({ window }) => {
      setWindowDimensions(window);
    });

    // Cleanup: remove listener when component unmounts
    return () => subscription?.remove();
  }, []);

  // Responsive padding based on current window width
  const getPadding = () => {
    const width = windowDimensions.width;
    if (width < 600) return 10;
    if (width < 1024) return 20;
    return 40;
  };

  const displayedProducts = React.useMemo(() => {
    let list = [...products];
    if (materialFilter) list = list.filter((p) => p.material === materialFilter);
    if (sortBy === "price_asc")  list.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (sortBy === "price_desc") list.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
    return list;
  }, [products, materialFilter, sortBy]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#C9A961" />
        <Text style={styles.loadingText}>Cargando productos...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onScroll={(event) => {
            const currentScrollY = event.nativeEvent.contentOffset.y;
            setScrollY(currentScrollY);
            if (onScroll) onScroll(currentScrollY);
          }}
          scrollEventThrottle={16}
        >
          {/* Category Header */}
          {(selectedCategory || discoverFilter) && (
            <View
              style={[
                styles.categoryHeader,
                { paddingHorizontal: getPadding() },
              ]}
            >
              <View style={styles.categoryHeaderContent}>
                <View style={styles.categoryHeaderLeft}>
                  <View
                    style={[
                      styles.categoryIconContainer,
                      {
                        backgroundColor:
                          ((selectedCategory?.color) || "#C9A961") + "20",
                      },
                    ]}
                  >
                    <Ionicons
                      name={selectedCategory?.icon || "diamond-outline"}
                      size={24}
                      color={selectedCategory?.color || "#C9A961"}
                    />
                  </View>
                  <Text style={styles.categoryHeaderTitle}>
                    {discoverFilter?.label
                      ? discoverFilter.label
                      : filterNovios
                      ? "Compromiso"
                      : selectedCategory?.name
                      ? (
                          {
                            pendants:  "Dijes",
                            chains:    "Cadenas",
                            rings:     "Anillos",
                            bracelets: "Pulseras",
                            aretes:    "Aretes",
                            relojes:   "Relojes",
                            gemas:     "Gemas",
                          }[selectedCategory.name.toLowerCase()] ||
                          selectedCategory.name.charAt(0).toUpperCase() +
                            selectedCategory.name.slice(1)
                        )
                      : ""}
                  </Text>
                </View>
                <Text style={styles.productCount}>
                  {displayedProducts.length}{" "}
                  {displayedProducts.length === 1 ? "producto" : "productos"}
                </Text>
              </View>
            </View>
          )}

          {/* Filter bar */}
          {(selectedCategory || discoverFilter || filterNovios) && (
            <View style={[styles.filterBar, { paddingHorizontal: getPadding() }]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterBarInner}>
                {/* Material chips */}
                {MATERIAL_FILTERS.map((opt) => (
                  <TouchableOpacity
                    key={String(opt.value)}
                    style={[styles.filterChip, materialFilter === opt.value && styles.filterChipActive]}
                    onPress={() => setMaterialFilter(opt.value)}
                    activeOpacity={0.8}
                  >
                    {opt.value === "oro" && <Text style={[styles.filterChipDot, { color: "#C9A961" }]}>●</Text>}
                    {opt.value === "plata" && <Text style={[styles.filterChipDot, { color: "#9E9E9E" }]}>●</Text>}
                    <Text style={[styles.filterChipText, materialFilter === opt.value && styles.filterChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}

                <View style={styles.filterDivider} />

                {/* Sort chips */}
                {SORT_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={String(opt.value)}
                    style={[styles.filterChip, sortBy === opt.value && styles.filterChipActive]}
                    onPress={() => setSortBy(opt.value)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.filterChipText, sortBy === opt.value && styles.filterChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Products List */}
          {displayedProducts.length > 0 ? (
            <View
              style={[
                styles.listContent,
                { paddingLeft: getPadding(), paddingRight: getPadding() },
              ]}
            >
              {displayedProducts.map((item, index) => (
                <ProductList
                  key={item._id?.$oid || item.id || `product-${index}`}
                  item={item}
                  onProductPress={onProductPress}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="cube-outline" size={64} color="#ccc" />
              <Text style={styles.emptyText}>
                {materialFilter
                  ? `Sin productos en ${materialFilter === "oro" ? "ORO" : "PLATA"}`
                  : discoverFilter ? `Sin productos en "${discoverFilter.label}"` : "No se encontraron productos"}
              </Text>
              <Text style={styles.emptySubtext}>
                {materialFilter
                  ? "Prueba con otro material o quita el filtro."
                  : discoverFilter
                  ? "Pronto encontrarás joyas en esta colección."
                  : "Prueba seleccionando otra categoría"}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    width: "100%",
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollContent: {
    flexGrow: 1,
  },
  categoryHeader: {
    paddingTop: 120,
    paddingBottom: 30,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  categoryHeaderContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  categoryIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  categoryHeaderTitle: {
    fontSize: 28,
    fontWeight: "600",
    color: "#1a1a1a",
    letterSpacing: 1,
    fontFamily: "'Playfair Display', Georgia, serif",
  },
  productCount: {
    fontSize: 14,
    fontWeight: "400",
    color: "#757575",
    letterSpacing: 0.5,
  },
  listContent: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    paddingTop: 40,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    paddingTop: 100,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#757575",
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 150,
    paddingBottom: 100,
    minHeight: 400,
  },
  emptyText: {
    fontSize: 24,
    fontWeight: "600",
    color: "#757575",
    marginTop: 20,
    fontFamily: "'Playfair Display', Georgia, serif",
  },
  emptySubtext: {
    fontSize: 16,
    fontWeight: "400",
    color: "#999",
    marginTop: 8,
  },
  filterBar: {
    backgroundColor: "#ffffff",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  filterBarInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    backgroundColor: "#ffffff",
  },
  filterChipActive: {
    borderColor: "#1a1a1a",
    backgroundColor: "#1a1a1a",
  },
  filterChipText: {
    fontSize: 13,
    color: "#555",
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  filterChipDot: {
    fontSize: 10,
    marginRight: 5,
  },
  filterDivider: {
    width: 1,
    height: 20,
    backgroundColor: "#e0e0e0",
    marginHorizontal: 4,
  },
});

export default ProductContainer;
