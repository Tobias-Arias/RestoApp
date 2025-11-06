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
  ActivityIndicator,
  Image
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../config/supabase';

// --- Nuevo Componente para el Selector de Categoría (Sub-Modal) ---
const CategoriaSelectorModal = ({ visible, onClose, categorias, selectedCategory, onSelectCategory }) => {
  const categoriasFiltradas = categorias.filter(cat => cat.id !== 'todos');

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={modalStyles.categoryModalContainer}>
        <View style={modalStyles.categoryModalContent}>
          <Text style={modalStyles.categoryModalTitle}>Seleccionar Categoría</Text>
          <ScrollView>
            {categoriasFiltradas.map(categoria => (
              <TouchableOpacity
                key={categoria.id}
                style={[
                  modalStyles.categoryButton,
                  selectedCategory === categoria.id && modalStyles.categoryButtonSelected
                ]}
                onPress={() => {
                  onSelectCategory(categoria.id);
                  onClose();
                }}
              >
                <Text style={[
                  modalStyles.categoryButtonText,
                  selectedCategory === categoria.id && modalStyles.categoryButtonTextSelected
                ]}>
                  {categoria.nombre}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity
            style={modalStyles.categoryCancelButton}
            onPress={onClose}
          >
            <Text style={modalStyles.categoryCancelButtonText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
// -----------------------------------------------------------------


export default function MenuScreen() {
  const router = useRouter();
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [categoriaModalVisible, setCategoriaModalVisible] = useState(false); // Estado para el sub-modal
  const [editingProduct, setEditingProduct] = useState(null);
  const [categoriaFiltro, setCategoriaFiltro] = useState('todos');

  const [nuevoProducto, setNuevoProducto] = useState({
    nombre: '',
    descripcion: '',
    precio: '',
    categoria: 'plato_principal',
    activo: true
  });

  const categorias = [
    { id: 'todos', nombre: '🍽️ Todos' },
    { id: 'plato_principal', nombre: '🍖 Plato Principal' },
    { id: 'entrada', nombre: '🥗 Entrada' },
    { id: 'bebida', nombre: '🥤 Bebida' },
    { id: 'postre', nombre: '🍰 Postre' }
  ];

  useEffect(() => {
    cargarProductos();
  }, []);

  const cargarProductos = async () => {
    try {
      const { data, error } = await supabase
        .from('productos')
        .select('*')
        .eq('activo', true)
        .order('categoria')
        .order('nombre');

      if (error) throw error;
      setProductos(data || []);
    } catch (error) {
      console.log('Error cargando productos:', error);
      Alert.alert('Error', 'No se pudieron cargar los productos');
    } finally {
      setLoading(false);
    }
  };

  const productosFiltrados = categoriaFiltro === 'todos'
    ? productos
    : productos.filter(p => p.categoria === categoriaFiltro);

  const agregarProducto = async () => {
    if (!nuevoProducto.nombre || !nuevoProducto.precio) {
      Alert.alert('Error', 'Completá nombre y precio');
      return;
    }

    try {
      const productoData = {
        ...nuevoProducto,
        precio: parseFloat(nuevoProducto.precio)
      };

      const { data, error } = await supabase
        .from('productos')
        .insert([productoData])
        .select();

      if (error) throw error;

      Alert.alert('Éxito', 'Producto agregado al menú');
      setModalVisible(false);
      resetForm();
      cargarProductos();

    } catch (error) {
      console.log('Error agregando producto:', error);
      Alert.alert('Error', 'No se pudo agregar el producto');
    }
  };

  const editarProducto = async () => {
    if (!editingProduct.nombre || !editingProduct.precio) {
      Alert.alert('Error', 'Completá nombre y precio');
      return;
    }

    try {
      const productoData = {
        ...editingProduct,
        precio: parseFloat(editingProduct.precio)
      };

      const { error } = await supabase
        .from('productos')
        .update(productoData)
        .eq('id', editingProduct.id);

      if (error) throw error;

      Alert.alert('Éxito', 'Producto actualizado');
      setModalVisible(false);
      resetForm();
      cargarProductos();

    } catch (error) {
      console.log('Error editando producto:', error);
      Alert.alert('Error', 'No se pudo actualizar el producto');
    }
  };

  const eliminarProducto = (producto) => {
    Alert.alert(
      'Eliminar Producto',
      `¿Estás seguro de eliminar "${producto.nombre}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('productos')
                .update({ activo: false })
                .eq('id', producto.id);

              if (error) throw error;

              Alert.alert('Éxito', 'Producto eliminado');
              cargarProductos();
              setModalVisible(false); // Cierra el modal de edición si está abierto

            } catch (error) {
              console.log('Error eliminando producto:', error);
              Alert.alert('Error', 'No se pudo eliminar el producto');
            }
          }
        }
      ]
    );
  };

  const resetForm = () => {
    setNuevoProducto({
      nombre: '',
      descripcion: '',
      precio: '',
      categoria: 'plato_principal',
      activo: true
    });
    setEditingProduct(null);
  };

  const abrirModalEditar = (producto) => {
    setEditingProduct({ ...producto, precio: producto.precio.toString() }); // Asegura que precio sea string para el TextInput
    setModalVisible(true);
  };

  const abrirModalAgregar = () => {
    resetForm();
    setModalVisible(true);
  };

  const getIconoCategoria = (categoria) => {
    const iconos = {
      plato_principal: '🍖',
      entrada: '🥗',
      bebida: '🥤',
      postre: '🍰'
    };
    return iconos[categoria] || '🍽️';
  };

  const getColorCategoria = (categoria) => {
    const colores = {
      plato_principal: '#e74c3c',
      entrada: '#2ecc71',
      bebida: '#3498db',
      postre: '#9b59b6'
    };
    return colores[categoria] || '#95a5a6';
  };

  // Función para obtener el nombre de la categoría
  const getNombreCategoria = (id) => {
    const categoria = categorias.find(cat => cat.id === id);
    return categoria ? categoria.nombre : 'Sin Categoría';
  };

  // Función para manejar la selección de categoría en el sub-modal
  const handleSelectCategory = (categoryId) => {
    if (editingProduct) {
      setEditingProduct(prev => ({ ...prev, categoria: categoryId }));
    } else {
      setNuevoProducto(prev => ({ ...prev, categoria: categoryId }));
    }
  };

  // Renderizar producto en cuadrícula
  const renderProducto = ({ item: producto }) => (
    <TouchableOpacity
      style={styles.productoCard}
      onPress={() => abrirModalEditar(producto)}
      onLongPress={() => eliminarProducto(producto)}
    >
      <View style={[
        styles.categoriaIcon,
        { backgroundColor: getColorCategoria(producto.categoria) }
      ]}>
        <Text style={styles.categoriaIconText}>
          {getIconoCategoria(producto.categoria)}
        </Text>
      </View>

      <View style={styles.productoContent}>
        <Text style={styles.productoNombre} numberOfLines={2}>
          {producto.nombre}
        </Text>

        <Text style={styles.productoDescripcion} numberOfLines={2}>
          {producto.descripcion}
        </Text>

        <Text style={styles.productoPrecio}>
          ${producto.precio}
        </Text>
      </View>

      <View style={styles.productoActions}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => abrirModalEditar(producto)}
        >
          <Text style={styles.editButtonText}>✏️</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Cargando menú...</Text>
      </View>
    );
  }

  const productoActual = editingProduct || nuevoProducto;
  const setProductoActual = editingProduct ? setEditingProduct : setNuevoProducto;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>🍽️ Gestión del Menú</Text>
        <Text style={styles.subtitle}>Administrar productos y precios</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Filtros de Categoría */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtrosContainer}
        >
          {categorias.map(categoria => (
            <TouchableOpacity
              key={categoria.id}
              style={[
                styles.filtroButton,
                categoriaFiltro === categoria.id && styles.filtroButtonActive
              ]}
              onPress={() => setCategoriaFiltro(categoria.id)}
            >
              <Text style={[
                styles.filtroButtonText,
                categoriaFiltro === categoria.id && styles.filtroButtonTextActive
              ]}>
                {categoria.nombre}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Botón Agregar Producto */}
        <TouchableOpacity
          style={styles.agregarButton}
          onPress={abrirModalAgregar}
        >
          <Text style={styles.agregarButtonText}>+ Agregar Nuevo Producto</Text>
        </TouchableOpacity>

        {/* Cuadrícula de Productos */}
        {productosFiltrados.length > 0 ? (
          <FlatList
            data={productosFiltrados}
            renderItem={renderProducto}
            keyExtractor={item => item.id}
            numColumns={2}
            scrollEnabled={false}
            contentContainerStyle={styles.gridContainer}
          />
        ) : (
          <View style={styles.sinProductos}>
            <Text style={styles.sinProductosText}>No hay productos en esta categoría</Text>
            <Text style={styles.sinProductosSubtext}>
              Tocá el botón de arriba para agregar uno
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Modal Agregar/Editar Producto (Más Compacto) */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingProduct ? '✏️ Editar Producto' : '➕ Agregar Producto'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Nombre del producto"
              value={productoActual.nombre}
              onChangeText={(text) => setProductoActual(prev => ({ ...prev, nombre: text }))}
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Descripción"
              value={productoActual.descripcion}
              onChangeText={(text) => setProductoActual(prev => ({ ...prev, descripcion: text }))}
              multiline
              numberOfLines={3}
            />

            <TextInput
              style={styles.input}
              placeholder="Precio"
              value={productoActual.precio.toString()}
              onChangeText={(text) => setProductoActual(prev => ({ ...prev, precio: text }))}
              keyboardType="decimal-pad"
            />
            
            {/* Botón para Abrir el Selector de Categoría (Reemplaza el listado) */}
            <Text style={styles.label}>Categoría Seleccionada:</Text>
            <TouchableOpacity
                style={styles.categoriaSelectorButton}
                onPress={() => setCategoriaModalVisible(true)}
            >
                <Text style={styles.categoriaSelectorButtonText}>
                    {getIconoCategoria(productoActual.categoria)} {getNombreCategoria(productoActual.categoria)}
                </Text>
                <Text style={styles.categoriaSelectorArrow}>▼</Text>
            </TouchableOpacity>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={editingProduct ? editarProducto : agregarProducto}
              >
                <Text style={styles.modalButtonText}>
                  {editingProduct ? 'Actualizar' : 'Agregar'}
                </Text>
              </TouchableOpacity>
            </View>

            {editingProduct && (
              <TouchableOpacity
                style={[styles.modalButton, styles.deleteButton]}
                onPress={() => eliminarProducto(editingProduct)}
              >
                <Text style={styles.modalButtonText}>🗑️ Eliminar Producto</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
      
      {/* Sub-Modal de Selección de Categoría */}
      <CategoriaSelectorModal
        visible={categoriaModalVisible}
        onClose={() => setCategoriaModalVisible(false)}
        categorias={categorias}
        selectedCategory={productoActual.categoria}
        onSelectCategory={handleSelectCategory}
      />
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
  filtrosContainer: {
    marginBottom: 20,
    paddingVertical: 5,
  },
  filtroButton: {
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  filtroButtonActive: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  filtroButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#495057',
  },
  filtroButtonTextActive: {
    color: 'white',
  },
  agregarButton: {
    backgroundColor: '#28a745',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  agregarButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  gridContainer: {
    paddingBottom: 20,
  },
  productoCard: {
    flex: 1,
    backgroundColor: 'white',
    margin: 6,
    borderRadius: 16,
    padding: 15,
    minHeight: 180,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#f1f3f4',
  },
  categoriaIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 10,
  },
  categoriaIconText: {
    fontSize: 20,
  },
  productoContent: {
    flex: 1,
  },
  productoNombre: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
    textAlign: 'center',
  },
  productoDescripcion: {
    fontSize: 12,
    color: '#666',
    marginBottom: 10,
    textAlign: 'center',
    lineHeight: 16,
  },
  productoPrecio: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#28a745',
    textAlign: 'center',
    marginTop: 'auto',
  },
  productoActions: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  editButton: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 6,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  editButtonText: {
    fontSize: 12,
  },
  sinProductos: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  sinProductosText: {
    fontSize: 18,
    color: '#6c757d',
    marginBottom: 10,
    textAlign: 'center',
  },
  sinProductosSubtext: {
    fontSize: 14,
    color: '#adb5bd',
    textAlign: 'center',
  },
  // --- Estilos para el Modal Principal ---
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25, // Aumentado un poco el padding
    width: '90%',
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 22, // Ligeramente más grande
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  // Nuevo estilo para el botón selector de categoría
  categoriaSelectorButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f0f0f5', // Color de fondo suave
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  categoriaSelectorButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#495057',
  },
  categoriaSelectorArrow: {
    fontSize: 14,
    color: '#495057',
  },
  // Antiguos estilos de categoría (se mantienen, pero no se usan directamente aquí)
  categoriaButtons: {
    marginBottom: 20,
    // Eliminado el resto de estilos de botones de categoría para el modal principal
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10, // Separación
    marginBottom: 10,
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#6c757d',
  },
  confirmButton: {
    backgroundColor: '#28a745',
  },
  deleteButton: {
    backgroundColor: '#dc3545',
    marginTop: 10,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

// --- Estilos Específicos para el Sub-Modal de Categoría ---
const modalStyles = StyleSheet.create({
  categoryModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)', // Fondo más oscuro para destacar
  },
  categoryModalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxHeight: '60%', // Limitar altura para que se pueda hacer scroll
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 8,
  },
  categoryModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: '#333',
  },
  categoryButton: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  categoryButtonSelected: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  categoryButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#495057',
    textAlign: 'center',
  },
  categoryButtonTextSelected: {
    color: 'white',
    fontWeight: 'bold',
  },
  categoryCancelButton: {
    marginTop: 15,
    padding: 12,
    backgroundColor: '#adb5bd',
    borderRadius: 8,
    alignItems: 'center',
  },
  categoryCancelButtonText: {
    fontSize: 16,
    color: 'white',
    fontWeight: 'bold',
  }
});