import { useRouter } from 'expo-router';
import {
  ChevronRight,
  Heart,
  LogOut,
  Package,
  ShoppingBag,
  User,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useAuth } from '@/contex/AuthContext';

export default function Profile() {
  const router = useRouter();
  const { isAuthenticated, isLoading, logout, user } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login' as never);
  };

  const menuItems = [
    {
      icon: Package,
      label: 'Orders',
      route: '/orders',
    },
    {
      icon: Heart,
      label: 'Wishlist',
      route: '/wishlist',
    },
    {
      icon: ShoppingBag,
      label: 'Shopping Bag',
      route: '/bag',
    },
  ];

  if (isLoading) {
    return (
      <View style={styles.loginContainer}>
        <ActivityIndicator color="#ff3f6c" size="large" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.loginContainer}>
        <Text style={styles.headerTitle}>Profile</Text>

        <View style={styles.emptyContainer}>
          <User size={80} color="#ff3f6c" />

          <Text style={styles.emptyTitle}>Please login to view your Profile</Text>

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
      <Text style={styles.headerTitle}>Profile</Text>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <User size={40} color="#ff3f6c" />
          </View>

          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name}</Text>

            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
        </View>

        <View style={styles.menuContainer}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.menuItem}
              onPress={() => router.push(item.route as never)}
            >
              <View style={styles.menuLeft}>
                <item.icon size={22} color="#444" />

                <Text style={styles.menuText}>{item.label}</Text>
              </View>

              <ChevronRight size={20} color="#999" />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <LogOut size={22} color="#ff3f6c" />

          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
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
    justifyContent: 'center',
  },

  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ff3f6c',
    textAlign: 'center',
    marginBottom: 20,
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
    fontSize: 16,
  },

  profileCard: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    borderRadius: 15,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 4,
    marginBottom: 20,
  },

  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#ffe5ee',
    justifyContent: 'center',
    alignItems: 'center',
  },

  userInfo: {
    marginLeft: 15,
    flex: 1,
  },

  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222',
  },

  userEmail: {
    fontSize: 14,
    color: '#777',
    marginTop: 4,
  },

  menuContainer: {
    marginHorizontal: 15,
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 3,
  },

  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },

  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  menuText: {
    marginLeft: 15,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },

  logoutBtn: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    marginTop: 20,
    marginBottom: 30,
    borderRadius: 15,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },

  logoutText: {
    color: '#ff3f6c',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
});
