import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { Heart, Trash2 } from 'lucide-react-native';
import { useCallback, useState } from 'react';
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
import { wishlistApi, type WishlistItem } from '@/utils/api';

const formatPrice = (price: number) => `Rs. ${price.toLocaleString('en-IN')}`;

export default function Wishlist() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      return;
    }

    try {
      setIsLoading(true);
      const response = await wishlistApi.get();
      setItems(response.items);
    } catch (error) {
      Alert.alert(
        'Wishlist Error',
        error instanceof Error ? error.message : 'Failed to load wishlist'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadWishlist();
    }, [loadWishlist])
  );

  const removeItem = async (productId: string) => {
    try {
      const response = await wishlistApi.remove(productId);
      setItems(response.items);
    } catch (error) {
      Alert.alert(
        'Wishlist Error',
        error instanceof Error ? error.message : 'Failed to remove item'
      );
    }
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.loginContainer}>
        <Text style={styles.headerTitle}>Wishlist</Text>

        <View style={styles.emptyContainer}>
          <Heart size={80} color="#ff3f6c" />

          <Text style={styles.emptyTitle}>Please login to view your wishlist</Text>

          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => router.push('/(auth)/login' as never)}
          >
            <Text style={styles.loginBtnText}>LOGIN</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>My Wishlist</Text>

      {isLoading ? <ActivityIndicator color="#ff3f6c" size="large" /> : null}

      {items.length === 0 && !isLoading ? (
        <View style={styles.emptyContainer}>
          <Heart size={80} color="#ff3f6c" />

          <Text style={styles.emptyTitle}>Your Wishlist is Empty</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContainer}
        >
          {items.map((item) => (
            <TouchableOpacity
              key={item._id}
              style={styles.card}
              activeOpacity={0.9}
              onPress={() => router.push(`/product/${item.product._id}` as never)}
            >
              <Image
                source={{ uri: item.product.images[0] }}
                style={styles.image}
                contentFit="cover"
              />

              <View style={styles.info}>
                <Text style={styles.brand}>{item.product.brand}</Text>

                <Text style={styles.name} numberOfLines={2}>
                  {item.product.name}
                </Text>

                <Text style={styles.discount}>{item.product.discount}</Text>

                <Text style={styles.price}>{formatPrice(item.product.price)}</Text>
              </View>

              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => removeItem(item.product._id)}
              >
                <Trash2 size={22} color="#ff3f6c" />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingTop: 50,
  },

  loginContainer: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50,
  },

  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ff3f6c',
    textAlign: 'center',
    marginBottom: 20,
  },

  scrollContainer: {
    paddingBottom: 20,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },

  emptyTitle: {
    fontSize: 18,
    textAlign: 'center',
    marginTop: 20,
    color: '#444',
    fontWeight: '500',
  },

  loginBtn: {
    backgroundColor: '#ff3f6c',
    paddingHorizontal: 35,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },

  loginBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },

  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 15,
    marginBottom: 15,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
  },

  image: {
    width: 120,
    height: 120,
  },

  info: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },

  brand: {
    fontSize: 13,
    color: '#777',
  },

  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
    marginTop: 4,
  },

  discount: {
    color: 'green',
    fontWeight: 'bold',
    marginTop: 6,
  },

  price: {
    color: '#ff3f6c',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 4,
  },

  deleteBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
});
