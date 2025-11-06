import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { supabase } from '../../config/supabase'; // ✅ Import normal y correcto

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [focused, setFocused] = useState(null); // 'email' | 'password' | null
  const [btnHover, setBtnHover] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const FONT_FAMILY = Platform.select({
    ios: 'Inter',
    android: 'Roboto',
    default: 'System'
  });

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Por favor completá todos los campos');
      return;
    }

    setLoading(true);

    try {
      console.log('🔐 Intentando login con:', email);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: password,
      });

      if (error) {
        Alert.alert('Error de login', error.message);
        console.log('❌ Error de login:', error.message);
        return;
      }

      console.log('✅ Login exitoso! User:', data.user);

      // 🔥 Obtener el rol del usuario
      const { data: userData, error: userError } = await supabase
        .from('empleados')
        .select('rol')
        .eq('email', email.trim().toLowerCase())
        .single();

      if (userError) {
        console.log('Error obteniendo rol:', userError);
        Alert.alert('Error', 'No se pudo obtener el rol del usuario');
        return;
      }

      const userRol = userData?.rol;
      console.log('🎯 Rol del usuario:', userRol);

      // 🔥 Redirección directa según rol
      if (userRol === 'gerente') {
        router.replace('/screens/GerenteScreen');
      } else if (userRol === 'mozo') {
        router.replace('/screens/MozoScreen');
      } else if (userRol === 'cocinero') {
        router.replace('/screens/CocineroScreen');
      } else {
        Alert.alert('Error', 'Rol de usuario no reconocido');
      }
    } catch (error) {
      Alert.alert('Error', 'Ocurrió un error inesperado');
      console.log('❌ Error catch:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>El Restó de la 5</Text>
          <Text style={styles.subtitle}>Sistema de Gestión</Text>
        </View>

        {/* Formulario */}
        <View style={styles.form}>
          <TextInput
            style={[
              styles.input,
              focused === 'email' && styles.inputFocused,
              { fontFamily: FONT_FAMILY }
            ]}
            placeholder="Email"
            placeholderTextColor="#9ca3af"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            onFocus={() => setFocused('email')}
            onBlur={() => setFocused(null)}
          />

          <TextInput
            style={[
              styles.input,
              focused === 'password' && styles.inputFocused,
              { fontFamily: FONT_FAMILY }
            ]}
            placeholder="Contraseña"
            placeholderTextColor="#9ca3af"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            onFocus={() => setFocused('password')}
            onBlur={() => setFocused(null)}
          />

          <Pressable
            onPress={handleLogin}
            disabled={loading}
            onHoverIn={() => setBtnHover(true)}
            onHoverOut={() => setBtnHover(false)}
            style={({ pressed }) => [
              styles.button,
              (pressed || btnHover) && styles.buttonHover,
              loading && styles.buttonDisabled
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[styles.buttonText, { fontFamily: FONT_FAMILY }]}>Ingresar</Text>
            )}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 36,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  form: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#1f1f1f',
    padding: 22,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.03)',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
    fontSize: 16,
    backgroundColor: 'transparent',
    color: '#e6eef8',
  },
  inputFocused: {
    borderColor: '#00B8D9',
    shadowColor: '#00B8D9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
    backgroundColor: 'rgba(0,0,0,0.2)'
  },
  button: {
    backgroundColor: '#00B8D9',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
    shadowColor: '#00B8D9',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 6,
  },
  buttonHover: {
    transform: [{ scale: 1.01 }],
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});
