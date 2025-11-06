// screens/JS_CocineroScreen.js - VERSIÓN CORREGIDA
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { supabase } from '../../config/supabase';

const CocineroScreen = () => {
  const router = useRouter();
  const [pedidosPendientes, setPedidosPendientes] = useState([]);
  const [pedidosEnCocina, setPedidosEnCocina] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Cargar todos los pedidos activos para cocina
  const cargarPedidosCocina = async () => {
    setRefreshing(true);
    
    try {
      console.log('🔄 Cocinero - Cargando pedidos...');
      
      const { data, error } = await supabase
        .from('pedidos')
        .select(`
          *,
          mesas (numero, cliente_nombre),
          pedido_items (
            cantidad,
            precio_unitario,
            productos (nombre, categoria)
          )
        `)
        .in('estado', ['pendiente', 'en_cocina', 'listo'])
        .order('created_at', { ascending: true });

      if (error) {
        console.error('❌ Error cargando pedidos:', error);
        return;
      }

      console.log('✅ Cocinero - Pedidos cargados:', data);

      // Separar por estado
      setPedidosPendientes(data.filter(p => p.estado === 'pendiente'));
      setPedidosEnCocina(data.filter(p => p.estado === 'en_cocina'));
      
    } catch (error) {
      console.error('❌ Error:', error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    cargarPedidosCocina();
    
    // Recargar cada 15 segundos
    const interval = setInterval(() => {
      cargarPedidosCocina();
    }, 15000);
    
    return () => clearInterval(interval);
  }, []);

  // COCINERO TOMA UN PEDIDO PENDIENTE
  const tomarPedido = async (pedidoId) => {
    try {
      console.log('👨‍🍳 Tomando pedido:', pedidoId);
      
      const { error } = await supabase
        .from('pedidos')
        .update({ 
          estado: 'en_cocina',
          updated_at: new Date().toISOString()
        })
        .eq('id', pedidoId);

      if (error) throw error;
      
      console.log('✅ Pedido tomado exitosamente');
      cargarPedidosCocina();
      
    } catch (error) {
      console.error('❌ Error tomando pedido:', error);
      Alert.alert('Error', 'Error al tomar el pedido');
    }
  };

  // COCINERO MARCA PEDIDO COMO LISTO
  const marcarListo = async (pedidoId) => {
    try {
      console.log('✅ Marcando pedido como listo:', pedidoId);
      
      const { error } = await supabase
        .from('pedidos')
        .update({ 
          estado: 'listo',
          updated_at: new Date().toISOString()
        })
        .eq('id', pedidoId);

      if (error) throw error;
      
      console.log('🎉 Pedido marcado como LISTO - Debería aparecer en mozo');
      cargarPedidosCocina();
      
    } catch (error) {
      console.error('❌ Error marcando como listo:', error);
      Alert.alert('Error', 'Error al marcar como listo');
    }
  };

  // Formatear fecha
  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert("Error", "No se pudo cerrar sesión");
    } else {
      router.replace("/screens/LoginScreen");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>👨‍🍳 COCINA</Text>
      
      {/* CONTENEDOR DE LAS DOS COLUMNAS */}
      <View style={styles.columnasContainer}>
        
        {/* COLUMNA IZQUIERDA: PEDIDOS PENDIENTES */}
        <View style={styles.columna}>
          <View style={[styles.headerColumna, styles.headerPendiente]}>
            <Text style={styles.subtitulo}>
              🆕 PENDIENTES ({pedidosPendientes.length})
            </Text>
          </View>
          
          <ScrollView 
            style={styles.listaPedidos}
            showsVerticalScrollIndicator={true}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={cargarPedidosCocina} />
            }
          >
            {pedidosPendientes.length === 0 ? (
              <View style={styles.vacioContainer}>
                <Text style={styles.vacio}>No hay pedidos pendientes</Text>
              </View>
            ) : (
              pedidosPendientes.map(pedido => (
                <View key={pedido.id} style={[styles.card, styles.cardPendiente]}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.mesaText}>Mesa {pedido.mesas?.numero}</Text>
                    <Text style={styles.horaText}>{formatearFecha(pedido.created_at)}</Text>
                  </View>
                  
                  <Text style={styles.productosTitle}>🍽️ Productos:</Text>
                  {pedido.pedido_items?.map((item, index) => (
                    <Text key={index} style={styles.productoText}>
                      • {item.productos?.nombre} x{item.cantidad}
                    </Text>
                  ))}
                  
                  <Text style={styles.pedidoTotal}>Total: ${pedido.total}</Text>
                  
                  <TouchableOpacity 
                    style={styles.botonTomar}
                    onPress={() => tomarPedido(pedido.id)}
                  >
                    <Text style={styles.botonTexto}>👨‍🍳 Tomar Pedido</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </ScrollView>
        </View>

        {/* COLUMNA DERECHA: PEDIDOS EN COCINA */}
        <View style={styles.columna}>
          <View style={[styles.headerColumna, styles.headerEnCocina]}>
            <Text style={styles.subtitulo}>
              🔥 EN COCINA ({pedidosEnCocina.length})
            </Text>
          </View>
          
          <ScrollView 
            style={styles.listaPedidos}
            showsVerticalScrollIndicator={true}
          >
            {pedidosEnCocina.length === 0 ? (
              <View style={styles.vacioContainer}>
                <Text style={styles.vacio}>No hay pedidos en cocina</Text>
              </View>
            ) : (
              pedidosEnCocina.map(pedido => (
                <View key={pedido.id} style={[styles.card, styles.cardEnCocina]}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.mesaText}>Mesa {pedido.mesas?.numero}</Text>
                    <Text style={styles.horaText}>{formatearFecha(pedido.created_at)}</Text>
                  </View>
                  
                  <Text style={styles.productosTitle}>🍽️ Productos:</Text>
                  {pedido.pedido_items?.map((item, index) => (
                    <Text key={index} style={styles.productoText}>
                      • {item.productos?.nombre} x{item.cantidad}
                    </Text>
                  ))}
                  
                  <Text style={styles.pedidoTotal}>Total: ${pedido.total}</Text>
                  
                  <TouchableOpacity 
                    style={styles.botonListo}
                    onPress={() => marcarListo(pedido.id)}
                  >
                    <Text style={styles.botonTexto}>✅ Listo para Entregar</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </ScrollView>
        </View>

      </View>

      {/* BOTÓN DE CERRAR SESIÓN */}
      <TouchableOpacity 
        style={styles.botonCerrarSesion}
        onPress={handleLogout}
      >
        <Text style={styles.botonCerrarSesionTexto}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </View>
  );
};

// ESTILOS
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 10,
  },
  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 10,
    color: '#333',
  },
  columnasContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  columna: {
    flex: 1,
    marginHorizontal: 5,
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
    maxHeight: '85%',
  },
  headerColumna: {
    padding: 12,
    borderBottomWidth: 3,
  },
  headerPendiente: {
    backgroundColor: '#fff3cd',
    borderBottomColor: '#ff6b35',
  },
  headerEnCocina: {
    backgroundColor: '#d1ecf1',
    borderBottomColor: '#4ecdc4',
  },
  subtitulo: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#333',
  },
  listaPedidos: {
    flex: 1,
    padding: 8,
  },
  card: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    marginBottom: 8,
    borderRadius: 8,
    borderLeftWidth: 4,
  },
  cardPendiente: {
    borderLeftColor: '#ff6b35',
  },
  cardEnCocina: {
    borderLeftColor: '#4ecdc4',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  mesaText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  horaText: {
    fontSize: 12,
    color: '#666',
  },
  productosTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#555',
    marginBottom: 4,
  },
  productoText: {
    fontSize: 11,
    color: '#444',
    marginBottom: 2,
    marginLeft: 5,
  },
  pedidoTotal: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 6,
    marginBottom: 8,
  },
  botonTomar: {
    backgroundColor: '#ff6b35',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  botonListo: {
    backgroundColor: '#4ecdc4',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  botonTexto: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  vacioContainer: {
    padding: 20,
    alignItems: 'center',
  },
  vacio: {
    textAlign: 'center',
    color: '#999',
    fontStyle: 'italic',
    fontSize: 12,
  },
  botonCerrarSesion: {
    backgroundColor: '#dc3545',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  botonCerrarSesionTexto: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default CocineroScreen;