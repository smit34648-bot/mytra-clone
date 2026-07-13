import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { ShoppingBag, Trash2 } from 'lucide-react-native';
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
import { cartApi, type CartResponse } from '@/utils/api';

const emptyCart: CartResponse = {
  items: [],
  savedForLater: [],
  issues: [],
  summary: {
    subtotal: 0,
    delivery: 0,
    total: 0,
    count: 0,
  },
};

const formatPrice = (price: number) => `Rs. ${price.toLocaleString('en-IN')}`;

export default function BagScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState<CartResponse>(emptyCart);
  const [isLoading, setIsLoading] = useState(false);

  const loadCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(emptyCart);
      return;
    }

    try {
      setIsLoading(true);
      setCart(await cartApi.get());
    } catch (error) {
      Alert.alert(
        'Cart Error',
        error instanceof Error ? error.message : 'Failed to load cart'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      void loadCart();
      const syncTimer = setInterval(() => { void loadCart(); }, 5000);
      return () => clearInterval(syncTimer);
    }, [loadCart])
  );

  const updateQuantity = async (itemId: string, quantity: number) => {
    try {
      setCart(await cartApi.update(itemId, quantity));
    } catch (error) {
      Alert.alert(
        'Cart Error',
        error instanceof Error ? error.message : 'Failed to update cart'
      );
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      setCart(await cartApi.remove(itemId));
    } catch (error) {
      Alert.alert(
        'Cart Error',
        error instanceof Error ? error.message : 'Failed to remove item'
      );
    }
  };

  const saveForLater = async (itemId: string) => {
    try { setCart(await cartApi.saveForLater(itemId)); }
    catch (error) { Alert.alert('Cart Error', error instanceof Error ? error.message : 'Failed to save item'); }
  };

  const moveToCart = async (itemId: string) => {
    try { setCart(await cartApi.moveToCart(itemId)); }
    catch (error) { Alert.alert('Cart Error', error instanceof Error ? error.message : 'Failed to move item'); }
  };

  const acceptPriceChanges = async () => {
    try { setCart(await cartApi.acceptPriceChanges()); }
    catch (error) { Alert.alert('Cart Error', error instanceof Error ? error.message : 'Failed to update prices'); }
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.loginContainer}>
        <Text style={styles.headerTitle}>Shopping Bag</Text>

        <View style={styles.emptyContainer}>
          <ShoppingBag size={80} color="#ff3f6c" />

          <Text style={styles.emptyTitle}>Please login to view your bag</Text>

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
      <Text style={styles.headerTitle}>Shopping Bag</Text>

      {isLoading ? <ActivityIndicator color="#ff3f6c" size="large" /> : null}

      {cart.items.length === 0 && !isLoading ? (
        <View style={styles.emptyContainer}>
          <ShoppingBag size={80} color="#ff3f6c" />

          <Text style={styles.emptyTitle}>Your Shopping Bag is Empty</Text>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContainer}
          >
            {cart.issues.some((issue) => issue.type === 'price_changed') ? (
              <TouchableOpacity style={styles.priceUpdateBtn} onPress={acceptPriceChanges}>
                <Text style={styles.priceUpdateText}>ACKNOWLEDGE UPDATED PRICES</Text>
              </TouchableOpacity>
            ) : null}
            {cart.items.map((item) => (
              <View key={item._id} style={styles.card}>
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

                  <Text style={styles.size}>Size: {item.size}</Text>
                  {item.color ? <Text style={styles.size}>Color: {item.color}</Text> : null}
                  {item.priceChanged || item.unavailable ? (
                    <Text style={styles.warning}>
                      {item.unavailable ? 'Unavailable in this quantity' : `Price changed from ${formatPrice(item.unitPrice)}`}
                    </Text>
                  ) : null}

                  <View style={styles.quantityContainer}>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() =>
                        updateQuantity(item._id, Math.max(1, item.quantity - 1))
                      }
                    >
                      <Text style={styles.qtyText}>-</Text>
                    </TouchableOpacity>

                    <Text style={styles.qtyNumber}>{item.quantity}</Text>

                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => updateQuantity(item._id, item.quantity + 1)}
                    >
                      <Text style={styles.qtyText}>+</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.price}>
                    {formatPrice(item.product.price * item.quantity)}
                  </Text>

                  <TouchableOpacity onPress={() => saveForLater(item._id)}>
                    <Text style={styles.saveText}>SAVE FOR LATER</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => removeItem(item._id)}
                >
                  <Trash2 size={22} color="#ff3f6c" />
                </TouchableOpacity>
              </View>
            ))}

            {cart.savedForLater.length ? (
              <>
                <Text style={styles.savedTitle}>Saved for Later</Text>
                {cart.savedForLater.map((item) => (
                  <View key={item._id} style={styles.card}>
                    <Image source={{ uri: item.product.images[0] }} style={styles.image} contentFit="cover" />
                    <View style={styles.info}>
                      <Text style={styles.brand}>{item.product.brand}</Text>
                      <Text style={styles.name} numberOfLines={2}>{item.product.name}</Text>
                      <Text style={styles.size}>Size: {item.size}{item.color ? ` · ${item.color}` : ''}</Text>
                      <Text style={styles.price}>{formatPrice(item.product.price)}</Text>
                      <TouchableOpacity onPress={() => moveToCart(item._id)}>
                        <Text style={styles.saveText}>MOVE TO BAG</Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => void cartApi.removeSaved(item._id).then(setCart)}>
                      <Trash2 size={22} color="#ff3f6c" />
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            ) : null}
          </ScrollView>

          <View style={styles.totalContainer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalText}>{formatPrice(cart.summary.subtotal)}</Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Delivery</Text>
              <Text style={styles.deliveryText}>
                {cart.summary.delivery === 0
                  ? 'FREE'
                  : formatPrice(cart.summary.delivery)}
              </Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalText}>{formatPrice(cart.summary.total)}</Text>
            </View>

            <TouchableOpacity
              onPress={() => router.push('/checkout' as never)}
              style={styles.checkoutBtn}
            >
              <Text style={styles.checkoutText}>PLACE ORDER</Text>
            </TouchableOpacity>
          </View>
        </>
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
  },

  brand: {
    color: '#777',
    fontSize: 13,
  },

  name: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
  },

  size: {
    color: '#666',
    marginTop: 4,
  },

  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },

  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ff3f6c',
    justifyContent: 'center',
    alignItems: 'center',
  },

  qtyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },

  qtyNumber: {
    marginHorizontal: 15,
    fontSize: 16,
    fontWeight: 'bold',
  },

  price: {
    color: '#ff3f6c',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 10,
  },

  warning: { color: '#c62828', fontSize: 12, fontWeight: '600', marginTop: 4 },

  saveText: { color: '#ff3f6c', fontWeight: '700', fontSize: 12, marginTop: 9 },

  savedTitle: { fontSize: 20, fontWeight: 'bold', marginHorizontal: 15, marginBottom: 12, color: '#333' },

  priceUpdateBtn: { backgroundColor: '#fff1f5', marginHorizontal: 15, marginBottom: 14, padding: 12, borderRadius: 10, alignItems: 'center' },

  priceUpdateText: { color: '#d81b60', fontSize: 12, fontWeight: '800' },

  deleteBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 15,
  },

  totalContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderTopWidth: 1,
    borderColor: '#eee',
  },

  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
  },

  totalText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ff3f6c',
  },

  deliveryText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'green',
  },

  checkoutBtn: {
    backgroundColor: '#ff3f6c',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },

  checkoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
