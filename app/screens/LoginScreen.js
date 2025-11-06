import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [supabase, setSupabase] = useState(null);
  const router = useRouter();

  // Cargar Supabase solo en cliente
  useEffect(() => {
    const initSupabase = async () => {
      try {
        const supabaseModule = await import('../../config/supabase');
        setSupabase(supabaseModule.supabase);
      } catch (error) {
        console.log('Error cargando Supabase:', error);
      }
    };
    initSupabase();
  }, []);

  const handleLogin = async () => {
    if (!supabase) {
      Alert.alert('Error', 'Sistema no cargado aún');
      return;
    }
    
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

      // 🔥 **CORRECCIÓN: Obtener el rol del usuario y redirigir directamente**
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

      // 🔥 **REDIRECCIÓN DIRECTA SEGÚN ROL - SIN DASHBOARD**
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
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholderTextColor="#999"
          />
          
          <TextInput
            style={styles.input}
            placeholder="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholderTextColor="#999"
          />

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading || !supabase}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>
                {!supabase ? 'Cargando...' : 'Ingresar'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#667eea',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 50,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  form: {
    backgroundColor: 'white',
    padding: 25,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: '#e1e5e9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
  },
  button: {
    backgroundColor: '#667eea',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});