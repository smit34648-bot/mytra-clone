import { Tabs } from 'expo-router';
import React from 'react';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Heart, Search, ShoppingBag, User,Globe  } from 'lucide-react-native';


export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor:'#ff3f6c',
        tabBarInactiveTintColor:'#3e3e3e',
        headerShown: false,
        tabBarButton: HapticTab,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color,size }) => <Globe  size={size} color={color} />,
        }}    
      />
        <Tabs.Screen
        name="categories"
        options={{
          title: 'Categories',
          tabBarIcon: ({ color,size }) => <Search size={size} color={color} />,
        }}
      />

       <Tabs.Screen
        name="wishlist"
        options={{
          title: 'Wishlist',
          tabBarIcon: ({ color,size }) => <Heart size={size} color={color} />,
        }}
      />
       <Tabs.Screen
        name="bag"
        options={{
          title: 'bag',
          tabBarIcon: ({ color,size }) => <ShoppingBag size={size} color={color} />,
        }}
      />
       <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color,size }) => <User size={size} color={color} />,
        }}
      />
     
    </Tabs>
  );
}
