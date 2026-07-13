import { useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useAuth } from '@/contex/AuthContext';

export default function Signup() {
  const router = useRouter();
  const { signin } = useAuth();

  const [formdata, setFormData] = useState({
    fullname: '',
    email: '',
    password: '',
  });
  const [showpassword, setShowpassword] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState({
    fullname: '',
    email: '',
    password: '',
  });

  const validateform = () => {
    let isvalide = true;

    const newerrors = {
      fullname: '',
      email: '',
      password: '',
    };

    if (!formdata.fullname.trim()) {
      newerrors.fullname = 'Full name is required';
      isvalide = false;
    }

    if (!formdata.email.trim()) {
      newerrors.email = 'Email is required';
      isvalide = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formdata.email)) {
      newerrors.email = 'Please enter valid email';
      isvalide = false;
    }

    if (!formdata.password.trim()) {
      newerrors.password = 'Password is required';
      isvalide = false;
    } else if (formdata.password.length < 6) {
      newerrors.password = 'Password must be at least 6 characters';
      isvalide = false;
    }

    setError(newerrors);

    return isvalide;
  };

  const handleSignup = async () => {
    setSubmitError('');

    if (!validateform()) {
      return;
    }

    try {
      setIsSubmitting(true);
      await signin(formdata.fullname.trim(), formdata.email.trim(), formdata.password);
      router.replace('/(tabs)' as never);
    } catch (signupError) {
      setSubmitError(
        signupError instanceof Error ? signupError.message : 'Signup failed'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Account</Text>

      <TextInput
        placeholder="Full Name"
        style={styles.input}
        value={formdata.fullname}
        onChangeText={(text) =>
          setFormData({
            ...formdata,
            fullname: text,
          })
        }
      />

      {error.fullname ? <Text style={styles.error}>{error.fullname}</Text> : null}

      <TextInput
        placeholder="Email"
        style={styles.input}
        keyboardType="email-address"
        autoCapitalize="none"
        value={formdata.email}
        onChangeText={(text) =>
          setFormData({
            ...formdata,
            email: text,
          })
        }
      />

      {error.email ? <Text style={styles.error}>{error.email}</Text> : null}

      <View style={styles.passwordContainer}>
        <TextInput
          placeholder="Password"
          style={styles.passwordInput}
          secureTextEntry={!showpassword}
          value={formdata.password}
          onChangeText={(text) =>
            setFormData({
              ...formdata,
              password: text,
            })
          }
        />

        <TouchableOpacity onPress={() => setShowpassword(!showpassword)}>
          {showpassword ? (
            <EyeOff size={22} color="#666" />
          ) : (
            <Eye size={22} color="#666" />
          )}
        </TouchableOpacity>
      </View>

      {error.password ? <Text style={styles.error}>{error.password}</Text> : null}
      {submitError ? <Text style={styles.error}>{submitError}</Text> : null}

      <TouchableOpacity
        style={[styles.signupBtn, isSubmitting && styles.disabledBtn]}
        onPress={handleSignup}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.signupText}>SIGN UP</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/(auth)/login' as never)}>
        <Text style={styles.loginText}>Already have an account? Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#fff',
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#ff3f6c',
    textAlign: 'center',
    marginBottom: 30,
  },

  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 15,
    marginTop: 10,
  },

  error: {
    color: '#c62828',
    marginTop: 5,
  },

  signupBtn: {
    backgroundColor: '#ff3f6c',
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
    minHeight: 52,
    justifyContent: 'center',
  },

  disabledBtn: {
    opacity: 0.7,
  },

  signupText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 16,
  },

  loginText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#ff3f6c',
  },

  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 15,
    marginTop: 10,
  },

  passwordInput: {
    flex: 1,
    paddingVertical: 15,
  },
});
