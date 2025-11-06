import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Modal,
  TextInput,
  FlatList,
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../config/supabase';

export default function PersonalScreen() {
  const router = useRouter();
  const [empleados, setEmpleados] = useState([]);
  const [mesas, setMesas] = useState([]);
  const [pedidosCocina, setPedidosCocina] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalAsignarVisible, setModalAsignarVisible] = useState(false);
  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState(null);
  const [nuevoEmpleado, setNuevoEmpleado] = useState({
    nombre: '',
    email: '',
    rol: 'mozo'
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      
      // Cargar empleados
      const { data: empleadosData, error: empleadosError } = await supabase
        .from('empleados')
        .select('*')
        .eq('activo', true)
        .order('rol');

      // Cargar mesas con información del mozo
      const { data: mesasData, error: mesasError } = await supabase
        .from('mesas')
        .select(`
          *,
          empleados: mozo_id (id, nombre, email)
        `)
        .order('numero');

      // Cargar pedidos en cocina para los cocineros
      const { data: pedidosData, error: pedidosError } = await supabase
        .from('pedidos')
        .select(`
          *,
          mesas (numero),
          pedido_items (
            cantidad,
            productos (nombre)
          )
        `)
        .in('estado', ['pendiente', 'cocina'])
        .order('created_at', { ascending: true });

      if (empleadosError || mesasError || pedidosError) {
        console.log('Errores:', { empleadosError, mesasError, pedidosError });
        Alert.alert('Error', 'Error cargando datos');
        return;
      }

      setEmpleados(empleadosData || []);
      setMesas(mesasData || []);
      setPedidosCocina(pedidosData || []);

    } catch (error) {
      console.log('Error general:', error);
      Alert.alert('Error', 'Error cargando datos');
    } finally {
      setLoading(false);
    }
  };

  // Obtener mesas asignadas a un mozo
  const obtenerMesasDeMozo = (mozoId) => {
    return mesas.filter(mesa => mesa.mozo_id === mozoId);
  };

  // Asignar mesas a un mozo
  const asignarMesasAMozo = async (mozoId, mesasAAsignar) => {
    try {
      // Primero, liberar todas las mesas del mozo actual
      const { error: clearError } = await supabase
        .from('mesas')
        .update({ mozo_id: null })
        .eq('mozo_id', mozoId);

      if (clearError) throw clearError;

      // Luego, asignar las nuevas mesas
      if (mesasAAsignar.length > 0) {
        const { error: assignError } = await supabase
          .from('mesas')
          .update({ mozo_id: mozoId })
          .in('numero', mesasAAsignar);

        if (assignError) throw assignError;
      }

      Alert.alert('Éxito', 'Mesas asignadas correctamente');
      cargarDatos(); // Recargar datos
      setModalAsignarVisible(false);

    } catch (error) {
      console.log('Error asignando mesas:', error);
      Alert.alert('Error', 'No se pudieron asignar las mesas');
    }
  };

  // Eliminar empleado (desactivar)
  const eliminarEmpleado = (empleado) => {
    Alert.alert(
      'Eliminar Empleado',
      `¿Estás seguro de eliminar a ${empleado.nombre}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Eliminar', 
          style: 'destructive',
          onPress: async () => {
            try {
              // Marcar como inactivo en lugar de eliminar
              const { error } = await supabase
                .from('empleados')
                .update({ activo: false })
                .eq('id', empleado.id);

              if (error) throw error;

              // Liberar mesas asignadas si es mozo
              if (empleado.rol === 'mozo') {
                await supabase
                  .from('mesas')
                  .update({ mozo_id: null })
                  .eq('mozo_id', empleado.id);
              }

              Alert.alert('Éxito', 'Empleado eliminado correctamente');
              cargarDatos();

            } catch (error) {
              console.log('Error eliminando empleado:', error);
              Alert.alert('Error', 'No se pudo eliminar el empleado');
            }
          }
        }
      ]
    );
  };

  // Agregar nuevo empleado
  const agregarEmpleado = async () => {
    if (!nuevoEmpleado.nombre || !nuevoEmpleado.email) {
      Alert.alert('Error', 'Completá nombre y email');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('empleados')
        .insert([
          {
            nombre: nuevoEmpleado.nombre,
            email: nuevoEmpleado.email,
            rol: nuevoEmpleado.rol,
            activo: true
          }
        ])
        .select();

      if (error) throw error;

      Alert.alert('Éxito', 'Empleado agregado correctamente');
      setModalVisible(false);
      setNuevoEmpleado({ nombre: '', email: '', rol: 'mozo' });
      cargarDatos();

    } catch (error) {
      console.log('Error agregando empleado:', error);
      Alert.alert('Error', 'No se pudo agregar el empleado');
    }
  };

  // Renderizar mozo con sus mesas
  const renderMozo = ({ item: mozo }) => {
    const mesasMozo = obtenerMesasDeMozo(mozo.id);
    const numerosMesas = mesasMozo.map(m => m.numero).sort((a, b) => a - b);
    
    return (
      <View style={styles.empleadoCard}>
        <View style={styles.empleadoHeader}>
          <Text style={styles.empleadoNombre}>{mozo.nombre}</Text>
          <Text style={styles.empleadoRol}>Mozo</Text>
        </View>
        
        <Text style={styles.empleadoEmail}>{mozo.email}</Text>
        
        <View style={styles.mesasSection}>
          <Text style={styles.mesasTitle}>Mesas asignadas:</Text>
          {numerosMesas.length > 0 ? (
            <Text style={styles.mesasList}>
              Mesas {numerosMesas.join(', ')}
            </Text>
          ) : (
            <Text style={styles.sinMesas}>Sin mesas asignadas</Text>
          )}
        </View>

        <View style={styles.actions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => {
              setEmpleadoSeleccionado(mozo);
              setModalAsignarVisible(true);
            }}
          >
            <Text style={styles.actionButtonText}>📋 Asignar Mesas</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.eliminarButton]}
            onPress={() => eliminarEmpleado(mozo)}
          >
            <Text style={styles.actionButtonText}>🗑️ Eliminar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Renderizar cocinero con pedidos activos
  const renderCocinero = ({ item: cocinero }) => {
    const pedidosActivos = pedidosCocina.slice(0, 3); // Mostrar últimos 3 pedidos
    
    return (
      <View style={styles.empleadoCard}>
        <View style={styles.empleadoHeader}>
          <Text style={styles.empleadoNombre}>{cocinero.nombre}</Text>
          <Text style={styles.empleadoRol}>Cocinero</Text>
        </View>
        
        <Text style={styles.empleadoEmail}>{cocinero.email}</Text>
        
        <View style={styles.pedidosSection}>
          <Text style={styles.pedidosTitle}>Pedidos recientes:</Text>
          {pedidosActivos.length > 0 ? (
            pedidosActivos.map((pedido, index) => (
              <Text key={pedido.id} style={styles.pedidoItem}>
                • Mesa {pedido.mesas?.numero}: {pedido.pedido_items?.[0]?.productos?.nombre} 
                {pedido.pedido_items && pedido.pedido_items.length > 1 && ` +${pedido.pedido_items.length - 1} más`}
              </Text>
            ))
          ) : (
            <Text style={styles.sinPedidos}>No hay pedidos activos</Text>
          )}
        </View>

        <View style={styles.actions}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.eliminarButton]}
            onPress={() => eliminarEmpleado(cocinero)}
          >
            <Text style={styles.actionButtonText}>🗑️ Eliminar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const mozos = empleados.filter(e => e.rol === 'mozo');
  const cocineros = empleados.filter(e => e.rol === 'cocinero');

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Cargando personal...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>👥 Gestión de Personal</Text>
        <Text style={styles.subtitle}>Administrar empleados y asignaciones</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Botón Agregar Empleado */}
        <TouchableOpacity 
          style={styles.agregarButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.agregarButtonText}>+ Agregar Nuevo Empleado</Text>
        </TouchableOpacity>

        {/* Sección Mozos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👨‍🍳 Mozos</Text>
          {mozos.length > 0 ? (
            <FlatList
              data={mozos}
              renderItem={renderMozo}
              keyExtractor={item => item.id}
              scrollEnabled={false}
            />
          ) : (
            <Text style={styles.sinEmpleados}>No hay mozos registrados</Text>
          )}
        </View>

        {/* Sección Cocineros */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👨‍🍳 Cocineros</Text>
          {cocineros.length > 0 ? (
            <FlatList
              data={cocineros}
              renderItem={renderCocinero}
              keyExtractor={item => item.id}
              scrollEnabled={false}
            />
          ) : (
            <Text style={styles.sinEmpleados}>No hay cocineros registrados</Text>
          )}
        </View>
      </ScrollView>

      {/* Modal Agregar Empleado */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Agregar Nuevo Empleado</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Nombre completo"
              value={nuevoEmpleado.nombre}
              onChangeText={(text) => setNuevoEmpleado(prev => ({ ...prev, nombre: text }))}
            />
            
            <TextInput
              style={styles.input}
              placeholder="Email"
              value={nuevoEmpleado.email}
              onChangeText={(text) => setNuevoEmpleado(prev => ({ ...prev, email: text }))}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            
            <Text style={styles.label}>Rol:</Text>
            <View style={styles.rolButtons}>
              <TouchableOpacity 
                style={[
                  styles.rolButton, 
                  nuevoEmpleado.rol === 'mozo' && styles.rolButtonSelected
                ]}
                onPress={() => setNuevoEmpleado(prev => ({ ...prev, rol: 'mozo' }))}
              >
                <Text style={[
                  styles.rolButtonText,
                  nuevoEmpleado.rol === 'mozo' && styles.rolButtonTextSelected
                ]}>Mozo</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.rolButton, 
                  nuevoEmpleado.rol === 'cocinero' && styles.rolButtonSelected
                ]}
                onPress={() => setNuevoEmpleado(prev => ({ ...prev, rol: 'cocinero' }))}
              >
                <Text style={[
                  styles.rolButtonText,
                  nuevoEmpleado.rol === 'cocinero' && styles.rolButtonTextSelected
                ]}>Cocinero</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.confirmButton]}
                onPress={agregarEmpleado}
              >
                <Text style={styles.modalButtonText}>Agregar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Asignar Mesas */}
      <Modal
        visible={modalAsignarVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Asignar Mesas a {empleadoSeleccionado?.nombre}
            </Text>
            
            <Text style={styles.modalSubtitle}>
              Seleccioná las mesas (máximo 4 por mozo):
            </Text>

            <View style={styles.mesasGrid}>
              {mesas.map(mesa => (
                <TouchableOpacity
                  key={mesa.id}
                  style={[
                    styles.mesaOption,
                    mesa.mozo_id === empleadoSeleccionado?.id && styles.mesaSelected
                  ]}
                  onPress={() => {
                    // Lógica para asignar/desasignar mesas
                    const mesasMozo = obtenerMesasDeMozo(empleadoSeleccionado.id);
                    const numerosMesas = mesasMozo.map(m => m.numero);
                    
                    if (numerosMesas.includes(mesa.numero)) {
                      // Desasignar
                      asignarMesasAMozo(empleadoSeleccionado.id, 
                        numerosMesas.filter(num => num !== mesa.numero));
                    } else {
                      // Asignar (máximo 4)
                      if (numerosMesas.length < 4) {
                        asignarMesasAMozo(empleadoSeleccionado.id, 
                          [...numerosMesas, mesa.numero]);
                      } else {
                        Alert.alert('Límite', 'Máximo 4 mesas por mozo');
                      }
                    }
                  }}
                >
                  <Text style={[
                    styles.mesaOptionText,
                    mesa.mozo_id === empleadoSeleccionado?.id && styles.mesaOptionTextSelected
                  ]}>
                    Mesa {mesa.numero}
                  </Text>
                  {mesa.mozo_id === empleadoSeleccionado?.id && (
                    <Text style={styles.mesaAsignada}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity 
              style={[styles.modalButton, styles.confirmButton]}
              onPress={() => setModalAsignarVisible(false)}
            >
              <Text style={styles.modalButtonText}>Listo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#343a40',
    paddingVertical: 25,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  agregarButton: {
    backgroundColor: '#28a745',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  agregarButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  empleadoCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  empleadoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  empleadoNombre: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  empleadoRol: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '600',
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  empleadoEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  mesasSection: {
    marginBottom: 12,
  },
  mesasTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  mesasList: {
    fontSize: 14,
    color: '#28a745',
    fontWeight: '500',
  },
  sinMesas: {
    fontSize: 14,
    color: '#6c757d',
    fontStyle: 'italic',
  },
  pedidosSection: {
    marginBottom: 12,
  },
  pedidosTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  pedidoItem: {
    fontSize: 13,
    color: '#495057',
    marginBottom: 3,
  },
  sinPedidos: {
    fontSize: 14,
    color: '#6c757d',
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  eliminarButton: {
    backgroundColor: '#dc3545',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  sinEmpleados: {
    textAlign: 'center',
    color: '#6c757d',
    fontStyle: 'italic',
    marginVertical: 20,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  rolButtons: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  rolButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    marginHorizontal: 5,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  rolButtonSelected: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  rolButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  rolButtonTextSelected: {
    color: 'white',
  },
  mesasGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  mesaOption: {
    width: '30%',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  mesaSelected: {
    backgroundColor: '#28a745',
    borderColor: '#28a745',
  },
  mesaOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  mesaOptionTextSelected: {
    color: 'white',
  },
  mesaAsignada: {
    color: 'white',
    fontWeight: 'bold',
    marginTop: 2,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#6c757d',
  },
  confirmButton: {
    backgroundColor: '#28a745',
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});