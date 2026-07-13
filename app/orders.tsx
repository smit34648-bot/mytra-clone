import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { CreditCard, MapPin, Package } from 'lucide-react-native';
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
import { orderApi, type Order as OrderType } from '@/utils/api';

const formatPrice = (price: number) => `Rs. ${price.toLocaleString('en-IN')}`;

const formatDate = (date: string) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

export default function Order() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<OrderType[]>([]);
  const [expandedOrder, setExpandedorder] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setOrders([]);
      return;
    }

    try {
      setIsLoading(true);
      setOrders(await orderApi.list());
    } catch (error) {
      Alert.alert(
        'Orders Error',
        error instanceof Error ? error.message : 'Failed to load orders'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders])
  );

  const toogleorderDetailes = (orderId: string) => {
    setExpandedorder(expandedOrder === orderId ? null : orderId);
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.emptyContainer}>
        <Package size={80} color="#ff3f6c" />
        <Text style={styles.emptyTitle}>Please login to view your orders</Text>
        <TouchableOpacity
          style={styles.loginBtn}
          onPress={() => router.push('/(auth)/login' as never)}
        >
          <Text style={styles.loginBtnText}>LOGIN</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>My Orders</Text>

      {isLoading ? <ActivityIndicator color="#ff3f6c" size="large" /> : null}

      {orders.length === 0 && !isLoading ? (
        <View style={styles.emptyContainer}>
          <Package size={80} color="#ff3f6c" />
          <Text style={styles.emptyTitle}>No orders yet</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {orders.map((order) => (
            <View style={styles.orderCard} key={order._id}>
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderId}>Order #{order.orderNumber}</Text>

                  <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
                </View>

                <View style={styles.statusContainer}>
                  <Package size={18} color="green" />

                  <Text style={styles.statusText}>{order.status}</Text>
                </View>
              </View>

              {order.items.map((item, index) => (
                <View key={`${item.name}-${index}`} style={styles.productRow}>
                  <Image
                    source={{ uri: item.image }}
                    style={styles.productImage}
                    contentFit="cover"
                  />

                  <View style={styles.productInfo}>
                    <Text style={styles.brand}>{item.brand}</Text>

                    <Text style={styles.productName}>{item.name}</Text>

                    <Text style={styles.size}>Size: {item.size}</Text>

                    <Text style={styles.price}>
                      {formatPrice(item.price)} x {item.quantity}
                    </Text>
                  </View>
                </View>
              ))}

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Order Total</Text>

                <Text style={styles.totalPrice}>{formatPrice(order.total)}</Text>
              </View>

              <TouchableOpacity onPress={() => toogleorderDetailes(order._id)}>
                <Text style={styles.viewBtn}>
                  {expandedOrder === order._id ? 'Hide Details' : 'View Details'}
                </Text>
              </TouchableOpacity>

              {expandedOrder === order._id && (
                <View style={styles.detailsSection}>
                  <View style={styles.sectionHeader}>
                    <MapPin size={20} color="#ff3f6c" />
                    <Text style={styles.sectionTitle}>Shipping Address</Text>
                  </View>

                  <Text style={styles.detailText}>
                    {[
                      order.shippingAddress.name,
                      order.shippingAddress.address,
                      order.shippingAddress.apartment,
                      order.shippingAddress.city,
                      order.shippingAddress.state,
                      order.shippingAddress.zipcode,
                      order.shippingAddress.country,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </Text>

                  <View style={[styles.sectionHeader, { marginTop: 20 }]}>
                    <CreditCard size={20} color="#ff3f6c" />
                    <Text style={styles.sectionTitle}>Payment Method</Text>
                  </View>

                  <Text style={styles.detailText}>{order.paymentMethod.label}</Text>

                  <View style={[styles.sectionHeader, { marginTop: 20 }]}>
                    <Package size={20} color="#ff3f6c" />
                    <Text style={styles.sectionTitle}>Tracking Information</Text>
                  </View>

                  {order.tracking.map((track, index) => (
                    <View key={`${track.status}-${index}`} style={styles.timelineItem}>
                      <View style={styles.timelineLeft}>
                        <View style={styles.timelineDot} />

                        {index !== order.tracking.length - 1 && (
                          <View style={styles.timelineLine} />
                        )}
                      </View>

                      <View style={styles.timelineContent}>
                        <Text style={styles.timelineStatus}>{track.status}</Text>

                        <Text>{track.location}</Text>

                        <Text style={styles.timelineDate}>
                          {new Date(track.timestamp).toLocaleString('en-IN')}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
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

  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ff3f6c',
    marginLeft: 15,
    marginBottom: 15,
  },

  orderCard: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    marginBottom: 15,
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 3,
  },

  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
  },

  orderDate: {
    color: '#777',
    marginTop: 3,
  },

  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  statusText: {
    marginLeft: 5,
    color: 'green',
    fontWeight: '600',
  },

  productImage: {
    width: 90,
    height: 90,
    borderRadius: 10,
  },

  productInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },

  productName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222',
  },

  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ff3f6c',
    marginRight: 10,
    marginTop: 5,
  },

  timelineStatus: {
    fontWeight: 'bold',
  },

  timelineDate: {
    color: '#777',
    fontSize: 12,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },

  productRow: {
    flexDirection: 'row',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f2f2f2',
  },

  brand: {
    fontSize: 14,
    color: '#777',
  },

  size: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },

  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
    marginTop: 5,
  },

  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 15,
  },

  totalLabel: {
    fontSize: 18,
    color: '#444',
  },

  totalPrice: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111',
  },

  viewBtn: {
    textAlign: 'center',
    color: '#ff3f6c',
    fontWeight: 'bold',
    fontSize: 16,
    paddingBottom: 15,
  },

  detailsSection: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    padding: 15,
    backgroundColor: '#fff',
  },

  detailText: {
    fontSize: 15,
    color: '#555',
    lineHeight: 24,
  },

  timelineItem: {
    flexDirection: 'row',
    marginBottom: 20,
  },

  timelineContent: {
    flex: 1,
  },

  timelineLeft: {
    alignItems: 'center',
    marginRight: 12,
  },

  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#ddd',
    minHeight: 50,
    marginTop: 2,
  },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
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
});
