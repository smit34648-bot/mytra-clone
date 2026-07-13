import { useRouter } from 'expo-router';
import { CreditCard, MapPin } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useAuth } from '@/contex/AuthContext';
import { cartApi, orderApi, type CartResponse } from '@/utils/api';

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

export default function Checkout() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [cart, setCart] = useState<CartResponse>(emptyCart);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [name, setName] = useState(user?.name ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [apartment, setApartment] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [zipcode, setZipcode] = useState('');
  const [country, setCountry] = useState('India');

  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  useEffect(() => {
    const loadCart = async () => {
      if (!isAuthenticated) {
        router.replace('/(auth)/login' as never);
        return;
      }

      try {
        const validatedCart = await cartApi.validate();
        setCart(validatedCart);
        if (validatedCart.issues.length) {
          Alert.alert('Bag updated', validatedCart.issues.map((issue) => issue.message).join('\n'));
        }
      } catch (error) {
        Alert.alert(
          'Checkout Error',
          error instanceof Error ? error.message : 'Failed to load cart'
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadCart();
  }, [isAuthenticated, router]);

  const handleplaceorder = async () => {
    if (!name || !address || !city || !stateName || !zipcode || !country) {
      Alert.alert('Missing Address', 'Please complete your shipping address.');
      return;
    }

    if (!cardNumber || !expiry || !cvv) {
      Alert.alert('Missing Payment', 'Please complete your payment details.');
      return;
    }

    try {
      setIsSubmitting(true);
      const validatedCart = await cartApi.validate();
      setCart(validatedCart);
      if (!validatedCart.valid) {
        Alert.alert('Review your bag', validatedCart.issues.map((issue) => issue.message).join('\n'));
        return;
      }
      await orderApi.create({
        shippingAddress: {
          name,
          address,
          apartment,
          city,
          state: stateName,
          zipcode,
          country,
        },
        paymentMethod: {
          type: 'Card',
          label: `Card ending in ${cardNumber.replace(/\s/g, '').slice(-4)}`,
          last4: cardNumber.replace(/\s/g, '').slice(-4),
        },
      });

      Alert.alert('Order Placed', 'Your order has been placed successfully!');
      router.replace('/orders' as never);
    } catch (error) {
      Alert.alert(
        'Order Failed',
        error instanceof Error ? error.message : 'Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color="#ff3f6c" size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Checkout</Text>

      {cart.items.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.emptyText}>Your bag is empty.</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <MapPin size={20} color="#ff3f6c" />
          <Text style={styles.sectionTitle}>Shipping Address</Text>
        </View>

        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Full Name"
        />

        <TextInput
          style={styles.input}
          value={address}
          onChangeText={setAddress}
          placeholder="Street Address"
        />

        <TextInput
          style={styles.input}
          value={apartment}
          onChangeText={setApartment}
          placeholder="Apartment"
        />

        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.halfInput]}
            value={city}
            onChangeText={setCity}
            placeholder="City"
          />

          <TextInput
            style={[styles.input, styles.halfInput]}
            value={stateName}
            onChangeText={setStateName}
            placeholder="State"
          />
        </View>

        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.halfInput]}
            value={zipcode}
            onChangeText={setZipcode}
            placeholder="Pin Code"
            keyboardType="number-pad"
          />

          <TextInput
            style={[styles.input, styles.halfInput]}
            value={country}
            onChangeText={setCountry}
            placeholder="Country"
          />
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <CreditCard size={20} color="#ff3f6c" />
          <Text style={styles.sectionTitle}>Payment Method</Text>
        </View>

        <TextInput
          style={styles.input}
          value={cardNumber}
          onChangeText={setCardNumber}
          placeholder="Card Number"
          keyboardType="number-pad"
        />

        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.halfInput]}
            value={expiry}
            onChangeText={setExpiry}
            placeholder="MM/YY"
          />

          <TextInput
            style={[styles.input, styles.halfInput]}
            value={cvv}
            onChangeText={setCvv}
            placeholder="CVV"
            secureTextEntry
            keyboardType="number-pad"
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Order Summary</Text>

        <View style={styles.summaryRow}>
          <Text>Subtotal</Text>
          <Text>{formatPrice(cart.summary.subtotal)}</Text>
        </View>

        <View style={styles.summaryRow}>
          <Text>Delivery</Text>
          <Text style={{ color: 'green' }}>
            {cart.summary.delivery === 0 ? 'FREE' : formatPrice(cart.summary.delivery)}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.totalText}>Total</Text>
          <Text style={styles.totalText}>{formatPrice(cart.summary.total)}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.placeOrderBtn,
          (cart.items.length === 0 || isSubmitting) && styles.disabledBtn,
        ]}
        onPress={handleplaceorder}
        disabled={cart.items.length === 0 || isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.placeOrderText}>PLACE ORDER</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 15,
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 20,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 15,
    marginBottom: 20,
    elevation: 2,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 10,
  },

  input: {
    backgroundColor: '#f3f3f3',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 12,
    fontSize: 15,
  },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  halfInput: {
    width: '48%',
  },

  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 8,
  },

  totalText: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  emptyText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
  },

  placeOrderBtn: {
    backgroundColor: '#ff3f6c',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 40,
    minHeight: 54,
    justifyContent: 'center',
  },

  disabledBtn: {
    opacity: 0.6,
  },

  placeOrderText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
