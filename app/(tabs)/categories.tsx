import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { productApi, type Category, type Product } from '@/utils/api';

const formatPrice = (price: number) => `Rs. ${price.toLocaleString('en-IN')}`;

export default function CategoriesScreen() {
  const { categoryId } = useLocalSearchParams<{ categoryId?: string }>();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const [nextCategories, nextProducts] = await Promise.all([
          productApi.categories(),
          productApi.list(),
        ]);

        setCategories(nextCategories);
        setProducts(nextProducts);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load categories');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    if (categoryId) {
      setSelectedCategory(categoryId);
    }
  }, [categoryId]);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.brand.toLowerCase().includes(normalizedSearch) ||
        product.category.toLowerCase().includes(normalizedSearch) ||
        product.subcategory.toLowerCase().includes(normalizedSearch);

      const matchesCategory =
        !selectedCategory ||
        product.category.toLowerCase() === selectedCategory.toLowerCase();

      const matchesSubcategory =
        !selectedSubcategory ||
        product.subcategory.toLowerCase() === selectedSubcategory.toLowerCase();

      return matchesSearch && matchesCategory && matchesSubcategory;
    });
  }, [products, searchQuery, selectedCategory, selectedSubcategory]);

  const visibleCategories = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    if (!normalizedSearch) {
      return categories;
    }

    return categories.filter((category) => {
      return (
        category.name.toLowerCase().includes(normalizedSearch) ||
        category.subcategories.some((subcategory) =>
          subcategory.toLowerCase().includes(normalizedSearch)
        )
      );
    });
  }, [categories, searchQuery]);

  const selectedCategoryData = selectedCategory
    ? categories.find(
        (category) => category.name.toLowerCase() === selectedCategory.toLowerCase()
      )
    : null;

  const clearSearch = () => {
    setSearchQuery('');
    setSelectedSubcategory(null);
  };

  const renderProducts = () => {
    if (filteredProducts.length === 0) {
      return <Text style={styles.emptyText}>No products found</Text>;
    }

    return filteredProducts.map((product) => (
      <TouchableOpacity
        key={product._id}
        style={styles.productCard}
        onPress={() => router.push(`/product/${product._id}` as never)}
      >
        <View style={styles.productImageContainer}>
          <Image
            source={{ uri: product.images[0] }}
            style={styles.productImage}
            contentFit="cover"
          />
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{product.discount}</Text>
          </View>
        </View>

        <View style={styles.productInfo}>
          <Text style={styles.productBrand} numberOfLines={1}>
            {product.brand}
          </Text>

          <Text style={styles.productName} numberOfLines={2}>
            {product.name}
          </Text>

          <View style={styles.priceRow}>
            <Text style={styles.productPrice}>{formatPrice(product.price)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    ));
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Categories</Text>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Search size={20} color="#999" />
          <TextInput
            placeholder="Search categories, brands..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            placeholderTextColor="#999"
          />
          {searchQuery !== '' && (
            <TouchableOpacity onPress={clearSearch}>
              <X size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color="#ff3f6c" size="large" />
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {!selectedCategory && !searchQuery ? (
          <View style={styles.categoriesGrid}>
            {visibleCategories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={styles.categoryItemContainer}
                onPress={() => {
                  setSelectedCategory(category.name);
                  setSelectedSubcategory(null);
                }}
              >
                <View style={styles.categoryCard}>
                  <Image
                    source={{ uri: category.image }}
                    style={styles.categoryImage}
                    contentFit="cover"
                  />
                  <View style={styles.categoryOverlay}>
                    <Text style={styles.categoryName}>{category.name}</Text>
                  </View>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.subcategoriesScroll}
                >
                  {category.subcategories.map((subcategory) => (
                    <TouchableOpacity
                      key={subcategory}
                      style={styles.subcategoryTag}
                      onPress={() => {
                        setSelectedCategory(category.name);
                        setSelectedSubcategory(subcategory);
                      }}
                    >
                      <Text style={styles.subcategoryText}>{subcategory}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.selectedCategoryContainer}>
            <View style={styles.categoryHeader}>
              <TouchableOpacity
                onPress={() => {
                  setSelectedCategory(null);
                  setSelectedSubcategory(null);
                }}
                style={styles.backButton}
              >
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>
              <Text style={styles.selectedCategoryTitle}>
                {selectedCategoryData?.name ?? 'Products'}
              </Text>
              <View style={{ width: 40 }} />
            </View>

            {selectedCategoryData ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.subcategoryScroll}
              >
                <TouchableOpacity
                  style={[
                    styles.subcategoryFilter,
                    !selectedSubcategory && styles.activeSubcategoryFilter,
                  ]}
                  onPress={() => setSelectedSubcategory(null)}
                >
                  <Text style={styles.subcategoryFilterText}>All</Text>
                </TouchableOpacity>
                {selectedCategoryData.subcategories.map((subcategory) => (
                  <TouchableOpacity
                    key={subcategory}
                    style={[
                      styles.subcategoryFilter,
                      selectedSubcategory === subcategory &&
                        styles.activeSubcategoryFilter,
                    ]}
                    onPress={() => setSelectedSubcategory(subcategory)}
                  >
                    <Text style={styles.subcategoryFilterText}>{subcategory}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : null}

            <View style={styles.productsContainer}>{renderProducts()}</View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e8e8e8',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  searchContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e8e8e8',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    marginHorizontal: 8,
    fontSize: 14,
    color: '#1a1a1a',
  },
  loader: {
    marginTop: 20,
  },
  error: {
    color: '#c62828',
    textAlign: 'center',
    marginTop: 15,
  },
  scrollView: {
    flex: 1,
  },
  categoriesGrid: {
    padding: 12,
  },
  categoryItemContainer: {
    marginBottom: 16,
  },
  categoryCard: {
    position: 'relative',
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 8,
    backgroundColor: '#fff',
    elevation: 3,
  },
  categoryImage: {
    width: '100%',
    height: '100%',
  },
  categoryOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  categoryName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  subcategoriesScroll: {
    marginHorizontal: -12,
  },
  subcategoryTag: {
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  subcategoryText: {
    fontSize: 12,
    color: '#555',
    fontWeight: '500',
  },
  selectedCategoryContainer: {
    paddingBottom: 20,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e8e8e8',
  },
  backButton: {
    width: 40,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ff3f6c',
  },
  selectedCategoryTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  subcategoryScroll: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e8e8e8',
  },
  subcategoryFilter: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginHorizontal: 4,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeSubcategoryFilter: {
    borderBottomColor: '#ff3f6c',
  },
  subcategoryFilterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  productsContainer: {
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  productCard: {
    flexDirection: 'column',
    backgroundColor: '#fff',
    borderRadius: 8,
    overflow: 'hidden',
    marginVertical: 6,
    elevation: 2,
  },
  productImageContainer: {
    position: 'relative',
    height: 200,
    backgroundColor: '#f5f5f5',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#28a745',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  discountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  productInfo: {
    padding: 12,
  },
  productBrand: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
    fontWeight: '500',
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ff3f6c',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    marginTop: 30,
  },
});
