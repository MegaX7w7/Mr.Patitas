import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CategoryStrip } from './components/CategoryStrip';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ProductCatalog } from './components/ProductCatalog';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CATALOG_PRODUCTS } from './data/catalogProducts';
import { getAppEnv } from './lib/env';
import { SearchService } from './search/SearchService';
import { getCurrentUser, signOutUser, subscribeToAuthChanges } from './services/authService';
import {
  fetchUserCart,
  initiateOrderFromCart,
  removeCartItem,
  upsertCartQuantity,
} from './services/cartService';
import { loadCatalogProducts, searchProductsOnServer } from './services/catalogService';
import type {
  AuthUserView,
  CartItemView,
  OrderSummary,
  Product,
  SearchFilters,
  SearchResponse,
  SuggestionItem,
} from './types/product';

const SEARCH_DEBOUNCE_MS = 250;

const INITIAL_FILTERS: SearchFilters = {
  categories: [],
  species: [],
  materials: [],
  minPriceCop: null,
  maxPriceCop: null,
  inStockOnly: false,
  queryTokenPolicy: 'AND_WITH_OR_FALLBACK',
};

export function App() {
  const env = useMemo(() => getAppEnv(), []);
  const searchServiceRef = useRef<SearchService>(
    new SearchService(CATALOG_PRODUCTS, env.searchMemoryThreshold),
  );

  const [products, setProducts] = useState<Product[]>(CATALOG_PRODUCTS);
  const [totalCatalogCount, setTotalCatalogCount] = useState<number>(CATALOG_PRODUCTS.length);
  const [dataSource, setDataSource] = useState<
    'supabase' | 'offline_embedded' | 'fallback_snapshot'
  >(env.isOfflineDemo ? 'offline_embedded' : 'fallback_snapshot');
  const [catalogWarning, setCatalogWarning] = useState<string | null>(null);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(!env.isOfflineDemo);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>(INITIAL_FILTERS);
  const [serverSearchResponse, setServerSearchResponse] = useState<SearchResponse | null>(null);
  const [catalogVersion, setCatalogVersion] = useState(0);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [user, setUser] = useState<AuthUserView | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItemView[]>([]);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const requestSeqRef = useRef(0);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    const loaded = await loadCatalogProducts();
    searchServiceRef.current.loadCatalog(loaded.products);
    setProducts(loaded.products);
    setTotalCatalogCount(loaded.totalCatalogCount);
    setDataSource(loaded.source);
    setCatalogWarning(loaded.warning);
    setCatalogVersion((v) => v + 1);
    setCatalogLoading(false);
  }, []);

  const refreshCart = useCallback(async (activeUser: AuthUserView | null) => {
    if (!activeUser) {
      setCartItems([]);
      setCartError(null);
      return;
    }
    setCartLoading(true);
    const result = await fetchUserCart((id) => searchServiceRef.current.getById(id));
    setCartItems(result.items);
    setCartError(result.error);
    setCartLoading(false);
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    if (env.isOfflineDemo || !env.isSupabaseConfigured) return;

    let mounted = true;
    void getCurrentUser().then((u) => {
      if (mounted) {
        setUser(u);
      }
    });

    const unsubscribe = subscribeToAuthChanges((nextUser) => {
      setUser(nextUser);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [env.isOfflineDemo, env.isSupabaseConfigured]);

  useEffect(() => {
    void refreshCart(user);
  }, [user, catalogVersion, refreshCart]);

  useEffect(() => {
    const currentSeq = ++requestSeqRef.current;

    if (!query.trim()) {
      setDebouncedQuery('');
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = window.setTimeout(() => {
      if (currentSeq !== requestSeqRef.current) return;
      setDebouncedQuery(query);
      setSuggestions(searchServiceRef.current.suggest(query, 5));
      setIsSearching(false);
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [query, catalogVersion]);

  const facets = useMemo(() => {
    void catalogVersion;
    return searchServiceRef.current.getFacets();
  }, [catalogVersion]);

  const localSearchResponse = useMemo(() => {
    void catalogVersion;
    return searchServiceRef.current.search(debouncedQuery, filters, {
      page: 1,
      pageSize: 24,
    });
  }, [debouncedQuery, filters, catalogVersion]);

  useEffect(() => {
    const shouldUseServer =
      !env.isOfflineDemo &&
      env.isSupabaseConfigured &&
      dataSource === 'supabase' &&
      searchServiceRef.current.shouldDelegateToServerSql(totalCatalogCount);

    if (!shouldUseServer) {
      setServerSearchResponse(null);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    void searchProductsOnServer(debouncedQuery, filters, { page: 1, pageSize: 24 }).then(
      ({ response }) => {
        if (cancelled) return;
        setServerSearchResponse(response);
        setIsSearching(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [
    env.isOfflineDemo,
    env.isSupabaseConfigured,
    dataSource,
    totalCatalogCount,
    debouncedQuery,
    filters,
  ]);

  const searchResponse = serverSearchResponse ?? localSearchResponse;

  const recommendations = useMemo(() => {
    void catalogVersion;
    if (!selectedProduct) return [];
    return searchServiceRef.current.recommend(selectedProduct.id, 4, true);
  }, [selectedProduct, catalogVersion]);

  const hasActiveFilters = Boolean(
    (filters.categories && filters.categories.length > 0) ||
      (filters.species && filters.species.length > 0) ||
      (filters.materials && filters.materials.length > 0) ||
      (filters.minPriceCop !== null && filters.minPriceCop !== undefined) ||
      (filters.maxPriceCop !== null && filters.maxPriceCop !== undefined) ||
      filters.inStockOnly ||
      (filters.queryTokenPolicy && filters.queryTokenPolicy !== 'AND_WITH_OR_FALLBACK'),
  );

  function showToast(msg: string) {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3500);
  }

  function handleSelectSuggestion(text: string) {
    requestSeqRef.current += 1;
    setQuery(text);
    setDebouncedQuery(text);
    setSuggestions(searchServiceRef.current.suggest(text, 5));
    setIsSearching(false);
  }

  function handleToggleCategory(category: string) {
    setFilters((prev) => {
      const current = prev.categories ?? [];
      const next = current.includes(category)
        ? current.filter((c) => c !== category)
        : [...current, category];
      return { ...prev, categories: next };
    });
  }

  function handleResetFilters() {
    requestSeqRef.current += 1;
    setQuery('');
    setDebouncedQuery('');
    setSuggestions([]);
    setIsSearching(false);
    setFilters(INITIAL_FILTERS);
  }

  async function handleAddToCart(product: Product, quantity: number): Promise<string | null> {
    if (!user) {
      setAuthModalOpen(true);
      return 'Inicia sesión para agregar artículos al carrito.';
    }
    if (!product.isActive) {
      return 'El producto seleccionado no se encuentra disponible.';
    }

    const existing = cartItems.find((item) => item.productId === product.id);
    const totalRequested = (existing?.quantity ?? 0) + quantity;
    const { error } = await upsertCartQuantity(product.id, totalRequested, product.stock);
    if (error) {
      await refreshCatalog();
      return error;
    }

    await refreshCart(user);
    showToast(`${product.sku} agregado al carrito (${totalRequested} u.).`);
    return null;
  }

  async function handleQuickAddToCart(product: Product) {
    if (env.isOfflineDemo) return;
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const err = await handleAddToCart(product, 1);
    if (err) {
      showToast(err);
    }
  }

  async function handleUpdateCartQuantity(
    productId: string,
    nextQty: number,
    stock: number,
  ): Promise<string | null> {
    const { error } = await upsertCartQuantity(productId, nextQty, stock);
    if (error) {
      await refreshCatalog();
      return error;
    }
    await refreshCart(user);
    return null;
  }

  async function handleRemoveCartItem(productId: string): Promise<string | null> {
    const { error } = await removeCartItem(productId);
    if (error) return error;
    await refreshCart(user);
    return null;
  }

  async function handleInitiateOrder(): Promise<{
    order: OrderSummary | null;
    error: string | null;
  }> {
    const res = await initiateOrderFromCart();
    await refreshCatalog();
    await refreshCart(user);
    return res;
  }

  async function handleSignOut() {
    await signOutUser();
    setUser(null);
    setCartItems([]);
    showToast('Sesión cerrada correctamente.');
  }

  const totalCartUnits = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        isOfflineDemo={env.isOfflineDemo}
        user={user}
        cartItemCount={totalCartUnits}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={() => void handleSignOut()}
        onOpenCart={() => setCartOpen(true)}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-50 rounded-xl bg-brand-secondary px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      <main className="flex-1">
        <Hero totalProducts={products.length} isOfflineDemo={env.isOfflineDemo} />

        <CategoryStrip
          products={products}
          selectedCategories={filters.categories ?? []}
          onToggleCategory={handleToggleCategory}
        />

        <ProductCatalog
          loading={catalogLoading}
          warning={catalogWarning}
          query={query}
          suggestions={suggestions}
          isSearching={isSearching}
          facets={facets}
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          searchResponse={searchResponse}
          isOfflineDemo={env.isOfflineDemo}
          isAuthenticated={Boolean(user)}
          onQueryChange={setQuery}
          onSelectSuggestion={handleSelectSuggestion}
          onChangeFilters={setFilters}
          onResetFilters={handleResetFilters}
          onSelectProduct={setSelectedProduct}
          onQuickAddToCart={(p) => void handleQuickAddToCart(p)}
        />
      </main>

      <Footer />

      <ProductDetailModal
        product={selectedProduct}
        recommendations={recommendations}
        isOfflineDemo={env.isOfflineDemo}
        isAuthenticated={Boolean(user)}
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={setSelectedProduct}
        onAddToCart={handleAddToCart}
        onRequireAuth={() => {
          setSelectedProduct(null);
          setAuthModalOpen(true);
        }}
      />

      <AuthModal
        open={authModalOpen}
        isSupabaseConfigured={env.isSupabaseConfigured}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(u) => {
          setUser(u);
          showToast('Sesión iniciada correctamente.');
        }}
      />

      <CartDrawer
        open={cartOpen}
        user={user}
        items={cartItems}
        loading={cartLoading}
        error={cartError}
        onClose={() => setCartOpen(false)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onInitiateOrder={handleInitiateOrder}
      />
    </div>
  );
}

export default App;
