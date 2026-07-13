import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ChevronRight, Heart, Search, ShoppingBag } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useAuth } from '@/contex/AuthContext';
import { useActivity } from '@/contex/ActivityContext';
import { cartApi, productApi, wishlistApi, type Category, type Product } from '@/utils/api';

const deals = [
  {
    id: 1,
    title: '50% OFF',
    image: 'https://images.unsplash.com/photo-1607083206968-13611e3d76db?w=900',
  },
  {
    id: 2,
    title: 'Fresh Styles',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=900',
  },
  {
    id: 3,
    title: 'New Arrivals',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900',
  },
];

const formatPrice = (price: number) => `Rs. ${price.toLocaleString('en-IN')}`;

export default function HomeScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { recent, continueShopping } = useActivity();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        setIsLoading(true);
        const [nextCategories, featuredProducts] = await Promise.all([
          productApi.categories(),
          productApi.list({ featured: true }),
        ]);

        setCategories(nextCategories);
        setProducts(featuredProducts);
      } catch (homeError) {
        setError(
          homeError instanceof Error ? homeError.message : 'Failed to load home data'
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadHomeData();
  }, []);

  const handleProductPress = (id: string) => {
    router.push(`/product/${id}` as never);
  };

  const requireLogin = () => {
    if (isAuthenticated) return true;
    router.push('/(auth)/login' as never);
    return false;
  };

  const addToBag = async (product: Product) => {
    if (!requireLogin()) return;
    try {
      await cartApi.add({ productId: product._id, size: product.sizes[0], quantity: 1 });
      Alert.alert('Added to Bag', `${product.name} was added in size ${product.sizes[0]}.`);
    } catch (error) {
      Alert.alert('Add to Bag Failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const addToWishlist = async (product: Product) => {
    if (!requireLogin()) return;
    try {
      await wishlistApi.add(product._id);
      Alert.alert('Wishlist', 'Product added to wishlist.');
    } catch (error) {
      Alert.alert('Wishlist Failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>MYTRA</Text>

        <TouchableOpacity
          style={styles.searchButton}
          onPress={() => router.push('/categories' as never)}
        >
          <Search size={22} color="#333" />
        </TouchableOpacity>
      </View>

      <Image
        source={{
          uri: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1200',
        }}
        style={styles.banner}
        contentFit="cover"
      />

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color="#ff3f6c" size="large" />
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Shop By Category</Text>

        <TouchableOpacity
          style={styles.viewAllBtn}
          onPress={() => router.push('/categories' as never)}
        >
          <Text style={styles.viewAll}>View All</Text>
          <ChevronRight size={16} />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.horizontalList}
      >
        {categories.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.categoryCard}
            onPress={() =>
              router.push({
                pathname: '/categories',
                params: { categoryId: item.name },
              } as never)
            }
          >
            <Image
              source={{ uri: item.image }}
              style={styles.categoryImage}
              contentFit="cover"
            />

            <Text style={styles.categoryText}>{item.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Deals Of The Day</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.horizontalList}
      >
        {deals.map((deal) => (
          <TouchableOpacity key={deal.id} style={styles.dealCard}>
            <Image source={{ uri: deal.image }} style={styles.dealImage} />

            <Text style={styles.dealTitle}>{deal.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Trending Products</Text>
      </View>

      <View style={styles.productGrid}>
        {products.map((product) => (
          <TouchableOpacity
            key={product._id}
            style={styles.productCard}
            onPress={() => handleProductPress(product._id)}
          >
            <Image
              source={{ uri: product.images[0] }}
              style={styles.productImage}
              contentFit="cover"
            />

            <Text style={styles.brand}>{product.brand}</Text>

            <Text style={styles.productName} numberOfLines={2}>
              {product.name}
            </Text>

            <Text style={styles.discount}>{product.discount}</Text>

            <Text style={styles.price}>{formatPrice(product.price)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {recent.length > 0 ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recently Viewed</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalList}>
            {recent.map(({ product }) => (
              <TouchableOpacity
                key={product._id}
                style={styles.activityCard}
                onPress={() => handleProductPress(product._id)}
              >
                <Image source={{ uri: product.images[0] }} style={styles.activityImage} contentFit="cover" />
                <Text style={styles.activityBrand}>{product.brand}</Text>
                <Text style={styles.activityName} numberOfLines={2}>{product.name}</Text>
                <Text style={styles.activityPrice}>{formatPrice(product.price)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      ) : null}

      {continueShopping.length > 0 ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Continue Shopping</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalList}>
            {continueShopping.map(({ product }) => (
              <View key={product._id} style={styles.activityCard}>
                <TouchableOpacity onPress={() => handleProductPress(product._id)}>
                  <Image source={{ uri: product.images[0] }} style={styles.activityImage} contentFit="cover" />
                  <Text style={styles.activityBrand}>{product.brand}</Text>
                  <Text style={styles.activityName} numberOfLines={2}>{product.name}</Text>
                </TouchableOpacity>
                <View style={styles.quickActions}>
                  <TouchableOpacity style={styles.bagAction} onPress={() => void addToBag(product)}>
                    <ShoppingBag size={15} color="#fff" />
                    <Text style={styles.bagActionText}>Bag</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.wishlistAction} onPress={() => void addToWishlist(product)}>
                    <Heart size={17} color="#ff3f6c" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        </>
      ) : null}

      <View style={styles.exploreGrid}>
        {categories.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.exploreCard}
            onPress={() =>
              router.push({
                pathname: '/categories',
                params: { categoryId: item.name },
              } as never)
            }
          >
            <Image
              source={{ uri: item.image }}
              style={styles.exploreImage}
              contentFit="cover"
            />

            <View style={styles.overlay}>
              <Text style={styles.exploreTitle}>{item.name}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 15,
  },

  logo: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ff3f6c',
  },

  searchButton: {
    padding: 10,
    borderRadius: 50,
    backgroundColor: '#f5f5f5',
  },

  banner: {
    width: '100%',
    height: 220,
  },

  loader: {
    marginTop: 20,
  },

  error: {
    color: '#c62828',
    paddingHorizontal: 20,
    marginTop: 15,
    textAlign: 'center',
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 20,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  viewAll: {
    marginRight: 4,
    color: '#930881',
  },

  horizontalList: {
    marginTop: 12,
    paddingLeft: 20,
  },

  categoryImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#f8d7da',
  },

  categoryCard: {
    marginRight: 15,
    alignItems: 'center',
    width: 90,
  },

  categoryText: {
    marginTop: 5,
    fontWeight: '600',
  },

  dealCard: {
    width: 180,
    height: 120,
    marginRight: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },

  dealImage: {
    width: '100%',
    height: '100%',
  },

  dealTitle: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },

  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    marginTop: 10,
  },

  productCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 15,
    overflow: 'hidden',
    elevation: 3,
  },

  productImage: {
    width: '100%',
    height: 180,
  },

  brand: {
    paddingHorizontal: 10,
    paddingTop: 8,
    color: '#666',
    fontSize: 12,
  },

  productName: {
    paddingHorizontal: 10,
    fontWeight: '600',
    marginTop: 3,
    minHeight: 38,
  },

  discount: {
    paddingHorizontal: 10,
    color: 'green',
    fontWeight: 'bold',
    marginTop: 4,
  },

  price: {
    paddingHorizontal: 10,
    paddingBottom: 10,
    color: '#ff3f6c',
    fontWeight: 'bold',
    marginTop: 4,
  },

  activityCard: {
    width: 145,
    marginRight: 12,
    marginBottom: 8,
  },

  activityImage: {
    width: 145,
    height: 175,
    borderRadius: 10,
    backgroundColor: '#f5f5f5',
  },

  activityBrand: {
    marginTop: 7,
    fontSize: 12,
    color: '#666',
  },

  activityName: {
    marginTop: 2,
    minHeight: 34,
    fontWeight: '600',
    fontSize: 13,
  },

  activityPrice: {
    marginTop: 3,
    color: '#ff3f6c',
    fontWeight: '700',
  },

  quickActions: {
    flexDirection: 'row',
    marginTop: 7,
  },

  bagAction: {
    flex: 1,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#ff3f6c',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  bagActionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
  },

  wishlistAction: {
    width: 34,
    height: 32,
    borderWidth: 1,
    borderColor: '#ffb4c5',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },

  exploreGrid: {
    paddingHorizontal: 15,
    marginTop: 10,
    paddingBottom: 25,
  },

  exploreCard: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 15,
    elevation: 4,
    backgroundColor: '#fff',
  },

  exploreImage: {
    width: '100%',
    height: '100%',
  },

  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 15,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },

  exploreTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
});
