import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart, ShoppingBag } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import { useAuth } from '@/contex/AuthContext';
import { useActivity } from '@/contex/ActivityContext';
import { cartApi, productApi, wishlistApi, type Product } from '@/utils/api';

const formatPrice = (price: number) => `Rs. ${price.toLocaleString('en-IN')}`;

export default function Products() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { isAuthenticated } = useAuth();
  const { recordView } = useActivity();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const scrollviewref = useRef<ScrollView>(null);

  useEffect(() => {
    const loadProduct = async () => {
      if (!id) {
        setError('Product not found');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const nextProduct = await productApi.get(id);
        setProduct(nextProduct);
        void recordView(nextProduct);
      } catch (productError) {
        setError(
          productError instanceof Error ? productError.message : 'Product not found'
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadProduct();
  }, [id, recordView]);

  const handleaddtobag = async () => {
    if (!product) {
      return;
    }

    if (!isAuthenticated) {
      router.push('/(auth)/login' as never);
      return;
    }

    if (!selectedSize) {
      Alert.alert('Select Size', 'Please select a size before adding to bag.');
      return;
    }

    if (product.colors?.length && !selectedColor) {
      Alert.alert('Select Color', 'Please select a color before adding to bag.');
      return;
    }

    try {
      setIsSubmitting(true);
      await cartApi.add({ productId: product._id, size: selectedSize, color: selectedColor, quantity: 1 });
      Alert.alert('Added to Bag', `${product.name} was added to your bag.`);
      router.push('/bag' as never);
    } catch (cartError) {
      Alert.alert(
        'Add to Bag Failed',
        cartError instanceof Error ? cartError.message : 'Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWishlist = async () => {
    if (!product) {
      return;
    }

    if (!isAuthenticated) {
      router.push('/(auth)/login' as never);
      return;
    }

    try {
      await wishlistApi.add(product._id);
      Alert.alert('Wishlist', 'Product added to wishlist.');
    } catch (wishlistError) {
      Alert.alert(
        'Wishlist Failed',
        wishlistError instanceof Error ? wishlistError.message : 'Please try again.'
      );
    }
  };

  const handlescroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffset = event.nativeEvent.contentOffset;
    const imageIndex = Math.round(contentOffset.x / width);
    setCurrentImageIndex(imageIndex);
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#ff3f6c" />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>{error || 'Product not found'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View>
          <ScrollView
            ref={scrollviewref}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handlescroll}
            scrollEventThrottle={16}
          >
            {product.images.map((image) => (
              <Image
                key={image}
                source={{ uri: image }}
                style={{
                  width,
                  height: 400,
                }}
                contentFit="cover"
              />
            ))}
          </ScrollView>

          <View style={styles.indicatorContainer}>
            {product.images.map((image, index) => (
              <View
                key={image}
                style={[
                  styles.indicator,
                  currentImageIndex === index && styles.activeIndicator,
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.productContainer}>
          <View style={styles.brandRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.brand}>{product.brand}</Text>

              <Text style={styles.productName}>{product.name}</Text>
            </View>

            <TouchableOpacity style={styles.wishlistButton} onPress={handleWishlist}>
              <Heart size={24} color="#ff3f6c" />
            </TouchableOpacity>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatPrice(product.price)}</Text>

            <Text style={styles.discount}>{product.discount}</Text>
          </View>

          <Text style={styles.description}>{product.description}</Text>

          <Text style={styles.sizeTitle}>Select Size</Text>

          <View style={styles.sizeContainer}>
            {product.sizes.map((size) => (
              <TouchableOpacity
                key={size}
                style={[
                  styles.sizeButton,
                  selectedSize === size && styles.selectedSizeButton,
                ]}
                onPress={() => setSelectedSize(size)}
              >
                <Text
                  style={[
                    styles.sizeText,
                    selectedSize === size && styles.selectedSizeText,
                  ]}
                >
                  {size}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {product.colors?.length ? (
            <>
              <Text style={styles.sizeTitle}>Select Color</Text>
              <View style={styles.sizeContainer}>
                {product.colors.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[styles.colorButton, selectedColor === color && styles.selectedSizeButton]}
                    onPress={() => setSelectedColor(color)}
                  >
                    <Text style={selectedColor === color && styles.selectedSizeText}>{color}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.addToBagButton, isSubmitting && styles.disabledButton]}
          onPress={handleaddtobag}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <ShoppingBag size={24} color="#fff" />

              <Text style={styles.addToBagText}>ADD TO BAG</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },

  errorText: {
    color: '#c62828',
    textAlign: 'center',
    fontSize: 16,
  },

  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 10,
  },

  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ddd',
    marginHorizontal: 4,
  },

  activeIndicator: {
    backgroundColor: '#ff3f6c',
  },

  productContainer: {
    padding: 15,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  brand: {
    fontSize: 24,
    fontWeight: 'bold',
  },

  wishlistButton: {
    padding: 10,
  },

  productName: {
    fontSize: 18,
    color: '#666',
    marginTop: 4,
  },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },

  price: {
    fontSize: 24,
    fontWeight: 'bold',
  },

  discount: {
    marginLeft: 10,
    color: 'green',
    fontWeight: 'bold',
  },

  description: {
    marginTop: 15,
    color: '#555',
    lineHeight: 22,
  },

  sizeTitle: {
    marginTop: 20,
    marginBottom: 10,
    fontSize: 18,
    fontWeight: 'bold',
  },

  sizeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  sizeButton: {
    minWidth: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    paddingHorizontal: 12,
  },

  colorButton: {
    minWidth: 70,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    paddingHorizontal: 12,
  },

  selectedSizeButton: {
    backgroundColor: '#ff3f6c',
    borderColor: '#ff3f6c',
  },

  sizeText: {
    fontWeight: 'bold',
  },

  selectedSizeText: {
    color: '#fff',
  },

  bottomBar: {
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },

  addToBagButton: {
    backgroundColor: '#ff3f6c',
    height: 55,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  disabledButton: {
    opacity: 0.7,
  },

  addToBagText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
});
