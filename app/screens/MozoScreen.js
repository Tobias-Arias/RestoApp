// screens/JS_MozoScreen.js - VERSIÓN COMPLETA CON SISTEMA DE COBRO INTEGRADO
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { crearFactura } from '../../config/facturacion';
import { supabase } from '../../config/supabase';
import ModalCobro from '../components/ModalCobro';
import ModalEfectivo from '../components/ModalEfectivo';
import ModalTarjetaTransferencia from '../components/ModalTarjetaTransferencia';

function MozoScreen() {
  const router = useRouter();
  const { viewAsGerente } = useLocalSearchParams();
  const [mesas, setMesas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [mesaSeleccionada, setMesaSeleccionada] = useState(null);
  const [pedidoModal, setPedidoModal] = useState(false);
  const [pedidoActual, setPedidoActual] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tipoModal, setTipoModal] = useState('nuevo');
  const [mozoActual, setMozoActual] = useState(null);
  
  // MODALES PERSONALIZADOS
  const [opcionesModal, setOpcionesModal] = useState(false);
  const [mesaOpciones, setMesaOpciones] = useState(null);
  const [cerrarSesionModal, setCerrarSesionModal] = useState(false);
  
  // ESTADO PARA CATEGORÍAS EXPANDIDAS
  const [categoriaExpanded, setCategoriaExpanded] = useState({
    'Entradas': true,
    'Plato Principal': true,
    'Postres': true,
    'Bebidas': true,
    'Otros': true
  });

  // ESTADOS PARA PEDIDOS LISTOS
  const [pedidosListos, setPedidosListos] = useState([]);
  const [pedidosListosModal, setPedidosListosModal] = useState(false);

  // 🆕 ESTADOS PARA SISTEMA DE COBRO
  const [cobroModal, setCobroModal] = useState(false);
  const [mesaParaCobrar, setMesaParaCobrar] = useState(null);
  const [efectivoModal, setEfectivoModal] = useState(false);
  const [tarjetaTransferenciaModal, setTarjetaTransferenciaModal] = useState(false);
  const [datosCobro, setDatosCobro] = useState(null);

  // BLOQUEAR BOTÓN FÍSICO DE VOLVER
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        Alert.alert(
          'Salir de la aplicación',
          '¿Está seguro que desea salir?',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Salir', onPress: () => BackHandler.exitApp() }
          ]
        );
        return true;
      }
    );

    return () => backHandler.remove();
  }, []);

  // CARGAR DATOS DEL MOZO ACTUAL Y SUS MESAS
  useEffect(() => {
    cargarDatosMozo();
  }, []);

  useEffect(() => {
    if (mesas.length > 0 && mozoActual?.rol !== 'gerente') {
      cargarPedidosListos();
      
      const interval = setInterval(() => {
        cargarPedidosListos();
      }, 10000);
      
      return () => clearInterval(interval);
    }
  }, [mesas]);

  const cargarDatosMozo = async () => {
    console.log('📊 Estado de mesas:', mesas.map(m => ({numero: m.numero, estado: m.estado})));
  try {
    setLoading(true);
    
    // 1. Obtener el usuario logueado
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;

    let query;
    if (viewAsGerente) {
      // Si es el gerente viendo la pantalla, establecer rol directamente
      setMozoActual({
        id: user.id,
        rol: 'gerente',
        nombre: 'Vista Gerente'
      });

      // Cargar todas las mesas sin filtro
      query = supabase.from('mesas').select('*').order('numero');
    } else {
      // Flujo normal para mozos
      // Usar el email del usuario autenticado para buscar el registro en `empleados`.
      // Esto es más robusto en caso de que el id del auth user no coincida con el id de la tabla empleados.
      console.log('🔎 Buscando empleado por email:', user?.email);
      const { data: empleado, error: empleadoError } = await supabase
        .from('empleados')
        .select('*')
        .eq('email', (user?.email || '').toLowerCase())
        .single();

      if (empleadoError) {
        console.error('❌ Error buscando empleado:', empleadoError);
        throw empleadoError;
      }

      if (!empleado) {
        console.warn('⚠️ No se encontró empleado para el usuario:', user?.email);
        Alert.alert('Error', 'No se encontró un registro de empleado asociado a este usuario');
        setMozoActual(null);
        setMesas([]);
        return;
      }

      setMozoActual(empleado);

      // Si no es gerente, filtrar solo las mesas asignadas
      query = supabase.from('mesas')
        .select('*')
        .order('numero')
        .eq('mozo_id', empleado.id);
    }

    // Ejecutar la consulta de mesas
    const { data: mesas, error: mesasError } = await query;
    if (mesasError) throw mesasError;
    setMesas(mesas || []);

    // 4. Obtener el menú
    const { data: menu, error: menuError } = await supabase
      .from('productos')
      .select('*')
      .eq('activo', true)
      .order('nombre');

    if (menuError) throw menuError;
    setProductos(menu || []);

  } catch (error) {
    console.error('❌ Error cargando datos:', error);
    Alert.alert('Error', 'No se pudieron cargar los datos del mozo');
  } finally {
    setLoading(false);
  }
};

  // CARGAR PEDIDOS LISTOS - FILTRADO SOLO POR MESAS DEL MOZO ACTUAL
  const cargarPedidosListos = async () => {
    try {
      const mesasDelMozo = mesas.map(m => m.id);

      if (mesasDelMozo.length === 0) {
        setPedidosListos([]);
        return;
      }

      const { data, error } = await supabase
        .from('pedidos')
        .select(`
          *,
          mesas (numero, cliente_nombre),
          pedido_items (
            cantidad,
            precio_unitario,
            productos (nombre, precio)
          )
        `)
        .eq('estado', 'listo')
        .in('mesa_id', mesasDelMozo)
        .order('created_at', { ascending: true });

      if (error) return;

      setPedidosListos(data || []);
      
    } catch (error) {
      console.error('❌ Error crítico:', error);
    }
  };

  // MOZO ENTREGA PEDIDO AL CLIENTE
  const entregarPedido = async (pedidoId) => {
    try {
      const { error } = await supabase
        .from('pedidos')
        .update({ 
          estado: 'entregado',
          updated_at: new Date().toISOString()
        })
        .eq('id', pedidoId);

      if (error) throw error;
      
      cargarPedidosListos();
      Alert.alert('✅ Entregado', 'Pedido marcado como entregado al cliente');
      
    } catch (error) {
      console.error('❌ Error entregando pedido:', error);
      Alert.alert('Error', 'No se pudo marcar como entregado');
    }
  };

  // FUNCIÓN PRINCIPAL - MESAS OCUPADAS Y LIBRES
  const handleMesaPress = (mesa) => {
    if (mozoActual?.rol === 'gerente') {
      Alert.alert(
        'Modo Observación',
        `Mesa ${mesa.numero} - ${mesa.estado}\nModo gerente: solo visualización`,
        [{ text: 'Entendido' }]
      );
      return;
    }

    if (mesa.estado === 'libre') {
      abrirMesa(mesa);
    } else {
      setMesaOpciones(mesa);
      setOpcionesModal(true);
    }
  };

  // Abrir mesa libre
  const abrirMesa = async (mesa) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('mesas')
        .update({ 
          estado: 'ocupada', 
          cliente_nombre: `Cliente Mesa ${mesa.numero}` 
        })
        .eq('id', mesa.id);

      if (error) throw error;

      setMesas(prev => prev.map(m => 
        m.id === mesa.id ? { ...m, estado: 'ocupada' } : m
      ));

      setMesaSeleccionada(mesa);
      setPedidoActual([]);
      setTipoModal('nuevo');
      setPedidoModal(true);

    } catch (error) {
      Alert.alert('Error', 'No se pudo abrir la mesa');
    } finally {
      setLoading(false);
    }
  };

  // Agregar platos a mesa ocupada
  const abrirModalAgregarPlatos = async (mesa) => {
    setLoading(true);
    try {
      const { data: pedidoActivo, error } = await supabase
        .from('pedidos')
        .select('*')
        .eq('mesa_id', mesa.id)
        .eq('estado', 'pendiente')
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (pedidoActivo) {
        const { data: itemsExistentes, error: itemsError } = await supabase
          .from('pedido_items')
          .select('*, productos(nombre, precio)')
          .eq('pedido_id', pedidoActivo.id);

        if (itemsError) throw itemsError;

        const pedidoExistente = itemsExistentes?.map(item => ({
          producto_id: item.producto_id,
          nombre: item.productos.nombre,
          precio: item.precio_unitario,
          cantidad: item.cantidad
        })) || [];

        setMesaSeleccionada(mesa);
        setPedidoActual(pedidoExistente);
      } else {
        setMesaSeleccionada(mesa);
        setPedidoActual([]);
      }

      setTipoModal('agregar');
      setPedidoModal(true);

    } catch (error) {
      Alert.alert('Error', 'No se pudo cargar el pedido');
    } finally {
      setLoading(false);
    }
  };

  // 🆕 NUEVA FUNCIÓN - ABRIR MODAL DE COBRO
  const abrirModalCobro = async (mesa) => {
    setLoading(true);
    try {
      // Verificar que todos los pedidos estén entregados
      const { data: pedidosNoEntregados, error } = await supabase
        .from('pedidos')
        .select('id, estado')
        .eq('mesa_id', mesa.id)
        .in('estado', ['pendiente', 'listo']);

      if (error) throw error;

      if (pedidosNoEntregados && pedidosNoEntregados.length > 0) {
        const pendientesCount = pedidosNoEntregados.filter(p => p.estado === 'pendiente').length;
        const listosCount = pedidosNoEntregados.filter(p => p.estado === 'listo').length;
        
        let mensaje = `No se puede cobrar la Mesa ${mesa.numero}:\n`;
        if (pendientesCount > 0) mensaje += `• ${pendientesCount} pedido(s) pendiente(s) de preparación\n`;
        if (listosCount > 0) mensaje += `• ${listosCount} pedido(s) listo(s) para entregar\n`;
        mensaje += `\nComplete la entrega antes de proceder al cobro.`;
        
        Alert.alert('No se puede cobrar', mensaje, [{ text: 'Entendido' }]);
        setLoading(false);
        return;
      }

      // Si pasa la validación, abrir modal de cobro
      setMesaParaCobrar(mesa);
      setCobroModal(true);

    } catch (error) {
      console.log('Error verificando pedidos:', error);
      Alert.alert('Error', 'No se pudo verificar el estado de la mesa');
    } finally {
      setLoading(false);
    }
  };

  // 🆕 FUNCIÓN PRINCIPAL DE COBRO
  const procesarCobro = async (datos) => {
    try {
      setLoading(true);
      console.log('💰 Procesando cobro completo:', datos);
      
      // Crear la factura en la base de datos
      const facturaCreada = await crearFactura(datos);

      console.log('✅ Factura creada exitosamente:', facturaCreada);
      
      // Cerrar todos los modales
      setCobroModal(false);
      setEfectivoModal(false);
      setTarjetaTransferenciaModal(false);
      
      // Recargar las mesas
      await cargarDatosMozo();
      
      // 4. Preparar datos para el comprobante
    const datosComprobante = {
      id: facturaCreada.id,
      mesa_numero: mesaParaCobrar.numero,
      mozo_nombre: mozoActual.nombre,
      total: datos.total,
      subtotal: datos.subtotal,
      propina: datos.propina,
      metodo_pago: datos.metodoPago,
      fecha_creacion: new Date().toISOString(),
      items: datos.items,
      recargoTarjeta: datos.recargoTarjeta
    };
    
    // 5. Navegar al comprobante
    router.push({
      pathname: '/components/ComprobanteScreen',
      params: { 
        factura: JSON.stringify(datosComprobante)
      }
    });
      
    console.log('🎉 Cobro procesado exitosamente - Mesa liberada');

    } catch (error) {
    console.error('❌ Error procesando cobro:', error);
    Alert.alert('Error', 'No se pudo procesar el cobro: ' + error.message);
  } finally {
    setLoading(false);
    setDatosCobro(null);
    setMesaParaCobrar(null);
  }
};

  // 🆕 MANEJAR PROCESAMIENTO DESDE MODALCOBRO
  const handleProcesarCobro = (datosCobro) => {
    setDatosCobro(datosCobro);
    setCobroModal(false);
    
    // Abrir modal específico según método de pago
    if (datosCobro.metodoPago === 'efectivo') {
      setEfectivoModal(true);
    } else {
      setTarjetaTransferenciaModal(true);
    }
  };

  // 🆕 CONFIRMAR PAGO EN EFECTIVO
  const handleConfirmarEfectivo = (datosEfectivo) => {
    console.log('💵 Confirmando pago en efectivo:', datosEfectivo);

    const datosCompletos = {
      ...datosCobro,
      montoRecibido: datosEfectivo.montoRecibido,
      vuelto: datosEfectivo.vuelto
    };
    
    setEfectivoModal(false);
    procesarCobro(datosCompletos);
  };

  // 🆕 CONFIRMAR PAGO CON TARJETA/TRANSFERENCIA
  const handleConfirmarTarjetaTransferencia = (datosPago) => {
    console.log('💳 Confirmando pago con:', datosCobro?.metodoPago, datosPago);

    const datosCompletos = {
      ...datosCobro,
      referencia: datosPago.referencia
    };
    
    setTarjetaTransferenciaModal(false);
    
    setTimeout(() => {
    procesarCobro(datosCompletos);
  }, 300);
  };

  // ORGANIZAR PRODUCTOS POR CATEGORÍA
  const productoPorCategoria = (productos) => {
    return productos.reduce((acc, producto) => {
      const categoria = producto.categoria || 'Otros';
      if (!acc[categoria]) {
        acc[categoria] = [];
      }
      acc[categoria].push(producto);
      return acc;
    }, {
      'Entradas': [],
      'Plato Principal': [],
      'Postres': [],
      'Bebidas': [],
      'Otros': []
    });
  };

  // AGREGAR PRODUCTO AL PEDIDO
  const agregarAlPedido = (producto) => {
    setPedidoActual(prev => {
      const existente = prev.find(item => item.producto_id === producto.id);
      if (existente) {
        return prev.map(item =>
          item.producto_id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      } else {
        return [...prev, {
          producto_id: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          cantidad: 1
        }];
      }
    });
  };

  // QUITAR PRODUCTO DEL PEDIDO
  const quitarDelPedido = (productoId) => {
    setPedidoActual(prev => {
      const nuevoPedido = prev.map(item =>
        item.producto_id === productoId
          ? { ...item, cantidad: item.cantidad - 1 }
          : item
      ).filter(item => item.cantidad > 0);
      
      return nuevoPedido;
    });
  };

  // ENVIAR PEDIDO A COCINA
  const enviarPedido = async () => {
    if (pedidoActual.length === 0) {
      Alert.alert('Error', 'El pedido está vacío');
      return;
    }

    setLoading(true);
    try {
      const total = pedidoActual.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);

      if (tipoModal === 'nuevo') {
        // Crear nuevo pedido
        const { data: pedidoData, error: pedidoError } = await supabase
          .from('pedidos')
          .insert([
            { 
              mesa_id: mesaSeleccionada.id, 
              estado: 'pendiente',
              total: total
            }
          ])
          .select()
          .single();

        if (pedidoError) throw pedidoError;

        // Crear items
        const pedidoItems = pedidoActual.map(item => ({
          pedido_id: pedidoData.id,
          producto_id: item.producto_id,
          cantidad: item.cantidad,
          precio_unitario: item.precio
        }));

        const { error: itemsError } = await supabase
          .from('pedido_items')
          .insert(pedidoItems);

        if (itemsError) throw itemsError;

        Alert.alert('Éxito', 'Pedido enviado a cocina');
      } else {
        // Buscar o crear pedido activo para agregar platos
        const { data: pedidoExistente, error: pedidoError } = await supabase
          .from('pedidos')
          .select('id')
          .eq('mesa_id', mesaSeleccionada.id)
          .eq('estado', 'pendiente')
          .single();

        let pedidoId;

        if (pedidoError && pedidoError.code === 'PGRST116') {
          // Crear nuevo pedido si no existe
          const { data: nuevoPedido, error: nuevoError } = await supabase
            .from('pedidos')
            .insert([
              { 
                mesa_id: mesaSeleccionada.id, 
                estado: 'pendiente',
                total: total
              }
            ])
            .select()
            .single();

          if (nuevoError) throw nuevoError;
          pedidoId = nuevoPedido.id;
        } else if (pedidoError) {
          throw pedidoError;
        } else {
          pedidoId = pedidoExistente.id;
        }

        // Agregar todos los items como nuevos
        const pedidoItems = pedidoActual.map(item => ({
          pedido_id: pedidoId,
          producto_id: item.producto_id,
          cantidad: item.cantidad,
          precio_unitario: item.precio
        }));

        const { error: itemsError } = await supabase
          .from('pedido_items')
          .insert(pedidoItems);

        if (itemsError) throw itemsError;

        // Actualizar total
        await supabase
          .from('pedidos')
          .update({ total: total })
          .eq('id', pedidoId);

        Alert.alert('Éxito', 'Pedido actualizado');
      }

      setPedidoModal(false);
      setPedidoActual([]);

    } catch (error) {
      console.log('Error enviando pedido:', error);
      Alert.alert('Error', 'No se pudo procesar el pedido');
    } finally {
      setLoading(false);
    }
  };

  // CALCULAR TOTAL DEL PEDIDO
  const calcularTotal = () => {
    return pedidoActual.reduce((total, item) => total + (item.precio * item.cantidad), 0);
  };

  // CERRAR SESIÓN FUNCIONAL
  const cerrarSesion = async () => {
    try {
      await supabase.auth.signOut();
      router.replace('/');
    } catch (error) {
      Alert.alert('Error', 'No se pudo cerrar sesión');
    }
  };

  // Render de mesas
  const renderMesa = ({ item: mesa }) => (
    <TouchableOpacity
      style={[
        styles.mesaCard,
        mesa.estado === 'ocupada' ? styles.mesaOcupada : styles.mesaLibre
      ]}
      onPress={() => handleMesaPress(mesa)}
      disabled={loading}
    >
      <Text style={styles.mesaNumero}>Mesa {mesa.numero}</Text>
      <Text style={styles.mesaEstado}>
        {mesa.estado === 'libre' ? '🟢 Libre' : '🔴 Ocupada'}
      </Text>
      {mesa.cliente_nombre && (
        <Text style={styles.mesaCliente}>{mesa.cliente_nombre}</Text>
      )}
      {mozoActual?.rol === 'gerente' && (
        <Text style={styles.modoObservacion}>👁️ Observación</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>
          {mozoActual?.rol === 'gerente' ? '👑 Vista Gerente - Mozos' : 'Pantalla del Mozo'}
        </Text>
        <Text style={styles.subtitle}>
          {mozoActual ? (
            mozoActual.rol === 'gerente' 
              ? `Observando todas las mesas (${mesas.length} total)`
              : `Mesas de ${mozoActual.nombre} (${mesas.length} asignadas)`
          ) : 'Cargando...'}
        </Text>
        <Text style={styles.mesasCount}>
          {mesas.filter(m => m.estado === 'ocupada').length} ocupadas
        </Text>
        
        {/* BOTÓN PEDIDOS LISTOS - SOLO PARA MOZOS (no gerentes) */}
        {mozoActual?.rol !== 'gerente' && (
          <TouchableOpacity 
            style={[
              styles.pedidosListosButton,
              pedidosListos.length > 0 && styles.pedidosListosButtonActivo
            ]}
            onPress={() => setPedidosListosModal(true)}
          >
            <Text style={styles.pedidosListosButtonText}>
              🍽️ Pedidos Listos ({pedidosListos.length})
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Lista de Mesas */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <Text>Cargando mesas...</Text>
        </View>
      ) : (
        <FlatList
          data={mesas}
          renderItem={renderMesa}
          keyExtractor={item => item.id.toString()}
          numColumns={2}
          contentContainerStyle={styles.mesasGrid}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {mozoActual?.rol === 'gerente' 
                  ? 'No hay mesas en el sistema' 
                  : 'No tenés mesas asignadas'
                }
              </Text>
              <Text style={styles.emptySubtext}>
                {mozoActual?.rol === 'gerente' 
                  ? '' 
                  : 'Contactá al gerente'
                }
              </Text>
            </View>
          }
        />
      )}

      {/* BOTÓN CERRAR SESIÓN EN FOOTER */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.cerrarSesionButton}
          onPress={() => setCerrarSesionModal(true)}
        >
          <Text style={styles.cerrarSesionText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>

      {/* 🆕 MODALES DEL SISTEMA DE COBRO */}
      
      {/* Modal Cobro Principal */}
      <ModalCobro
        visible={cobroModal}
        onClose={() => setCobroModal(false)}
        mesa={mesaParaCobrar}
        mozoId={mozoActual?.id}
        onProcesarCobro={handleProcesarCobro}
      />

      {/* Modal Efectivo */}
      <ModalEfectivo
        visible={efectivoModal}
        onClose={() => setEfectivoModal(false)}
        total={datosCobro?.total || 0}
        onConfirmarPago={handleConfirmarEfectivo}
      />

      {/* Modal Tarjeta/Transferencia */}
      <ModalTarjetaTransferencia
        visible={tarjetaTransferenciaModal}
        onClose={() => setTarjetaTransferenciaModal(false)}
        total={datosCobro?.total || 0}
        metodoPago={datosCobro?.metodoPago}
        onConfirmarPago={handleConfirmarTarjetaTransferencia}
      />

      {/* MODAL DE OPCIONES DE MESA - MODIFICADO CON COBRO */}
      <Modal
        visible={opcionesModal && mozoActual?.rol !== 'gerente'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setOpcionesModal(false)}
      >
        <View style={styles.modalOpcionesContainer}>
          <View style={styles.modalOpcionesContent}>
            <Text style={styles.modalOpcionesTitle}>
              Mesa {mesaOpciones?.numero} - Ocupada
            </Text>
            <Text style={styles.modalOpcionesSubtitle}>
              ¿Qué acción deseas realizar?
            </Text>
            
            <TouchableOpacity 
              style={styles.opcionButton}
              onPress={() => {
                setOpcionesModal(false);
                abrirModalAgregarPlatos(mesaOpciones);
              }}
            >
              <Text style={styles.opcionButtonText}>➕ Agregar más platos</Text>
            </TouchableOpacity>
            
            {/* 🆕 NUEVA OPCIÓN - COBRAR MESA */}
            <TouchableOpacity 
              style={[styles.opcionButton, styles.opcionCobrar]}
              onPress={() => {
                setOpcionesModal(false);
                abrirModalCobro(mesaOpciones);
              }}
            >
              <Text style={styles.opcionButtonText}>💳 Cobrar Mesa</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.opcionButton, styles.opcionCancelar]}
              onPress={() => setOpcionesModal(false)}
            >
              <Text style={styles.opcionButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL DE CERRAR SESIÓN */}
      <Modal
        visible={cerrarSesionModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCerrarSesionModal(false)}
      >
        <View style={styles.modalOpcionesContainer}>
          <View style={styles.modalOpcionesContent}>
            <Text style={styles.modalOpcionesTitle}>
              Cerrar Sesión
            </Text>
            <Text style={styles.modalOpcionesSubtitle}>
              ¿Está seguro que desea cerrar sesión?
            </Text>
            
            <TouchableOpacity 
              style={[styles.opcionButton, styles.opcionDestructiva]}
              onPress={() => {
                setCerrarSesionModal(false);
                cerrarSesion();
              }}
            >
              <Text style={styles.opcionButtonTextDestructiva}>Cerrar Sesión</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.opcionButton, styles.opcionCancelar]}
              onPress={() => setCerrarSesionModal(false)}
            >
              <Text style={styles.opcionButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL DE PEDIDOS LISTOS PARA ENTREGAR */}
      <Modal
        visible={pedidosListosModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPedidosListosModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>✅ Pedidos Listos para Entregar</Text>
            
            {pedidosListos.length === 0 ? (
              <View style={styles.emptyPedidosContainer}>
                <Text style={styles.emptyPedidosText}>No hay pedidos listos para entregar</Text>
                <Text style={styles.emptyPedidosSubtext}>Los pedidos aparecerán aquí cuando la cocina los marque como "listos"</Text>
              </View>
            ) : (
              <ScrollView style={styles.pedidosListosList}>
                {pedidosListos.map(pedido => (
                  <View key={pedido.id} style={styles.pedidoListoCard}>
                    <View style={styles.pedidoListoHeader}>
                      <Text style={styles.pedidoListoMesa}>Mesa {pedido.mesas?.numero}</Text>
                      <Text style={styles.pedidoListoHora}>
                        {new Date(pedido.created_at).toLocaleTimeString('es-AR', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </Text>
                    </View>
                    
                    <Text style={styles.pedidoListoProducto}>
                      🍽️ Productos:
                    </Text>
                    
                    {pedido.pedido_items?.map((item, index) => (
                      <Text key={index} style={styles.pedidoItem}>
                        • {item.productos?.nombre} x{item.cantidad}
                      </Text>
                    ))}
                    
                    <Text style={styles.pedidoListoTotal}>
                      Total: ${pedido.total || 0}
                    </Text>
                    
                    <TouchableOpacity 
                      style={styles.entregarButton}
                      onPress={() => entregarPedido(pedido.id)}
                    >
                      <Text style={styles.entregarButtonText}>🏃 Entregar a Mesa</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}
            
            <TouchableOpacity 
              style={[styles.modalButton, styles.cancelButton]}
              onPress={() => setPedidosListosModal(false)}
            >
              <Text style={styles.modalButtonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal de Pedido - NO SE MUESTRA PARA GERENTE */}
      <Modal
        visible={pedidoModal && mozoActual?.rol !== 'gerente'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPedidoModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {tipoModal === 'nuevo' ? 'Nuevo Pedido' : 'Agregar Platos'} - Mesa {mesaSeleccionada?.numero}
            </Text>

            <ScrollView style={styles.productosList}>
              {Object.entries(productoPorCategoria(productos)).map(([categoria, productosCategoria]) => {
                if (productosCategoria.length === 0) return null;
                return (
                  <View key={categoria} style={styles.categoriaContainer}>
                    <TouchableOpacity
                      style={styles.categoriaHeader}
                      onPress={() => {
                        // Toggle category expansion
                        setCategoriaExpanded(prev => ({
                          ...prev,
                          [categoria]: !prev[categoria]
                        }));
                      }}
                    >
                      <Text style={styles.categoriaTitulo}>
                        {categoria === 'Entradas' ? '🥗' :
                         categoria === 'Plato Principal' ? '🍽️' :
                         categoria === 'Postres' ? '🍰' :
                         categoria === 'Bebidas' ? '🥤' : '📋'} {categoria}
                      </Text>
                      <Text style={styles.categoriaFlecha}>
                        {categoriaExpanded[categoria] ? '▼' : '▶'}
                      </Text>
                    </TouchableOpacity>
                    
                    {categoriaExpanded[categoria] && productosCategoria.map(producto => (
                      <View key={producto.id} style={styles.productoItem}>
                        <View style={styles.productoInfo}>
                          <Text style={styles.productoNombre}>{producto.nombre}</Text>
                          <Text style={styles.productoPrecio}>${producto.precio}</Text>
                        </View>
                        <View style={styles.productoActions}>
                          <TouchableOpacity 
                            style={styles.cantidadButton}
                            onPress={() => quitarDelPedido(producto.id)}
                          >
                            <Text style={styles.cantidadText}>-</Text>
                          </TouchableOpacity>
                          
                          <Text style={styles.cantidad}>
                            {pedidoActual.find(item => item.producto_id === producto.id)?.cantidad || 0}
                          </Text>
                          
                          <TouchableOpacity 
                            style={styles.cantidadButton}
                            onPress={() => agregarAlPedido(producto)}
                          >
                            <Text style={styles.cantidadText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                );
              })}
            </ScrollView>

            {pedidoActual.length > 0 && (
              <View style={styles.resumenPedido}>
                <Text style={styles.resumenTitle}>Resumen del Pedido:</Text>
                {pedidoActual.map(item => (
                  <Text key={item.producto_id} style={styles.resumenItem}>
                    {item.cantidad}x {item.nombre} - ${item.precio * item.cantidad}
                  </Text>
                ))}
                <Text style={styles.resumenTotal}>Total: ${calcularTotal()}</Text>
              </View>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setPedidoModal(false)}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.confirmButton]}
                onPress={enviarPedido}
                disabled={loading || pedidoActual.length === 0}
              >
                <Text style={styles.modalButtonText}>
                  {loading ? 'Enviando...' : tipoModal === 'nuevo' ? 'Enviar a Cocina' : 'Actualizar Pedido'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ESTILOS (mantenemos los mismos del código anterior)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#667eea',
    marginTop: 5,
    fontWeight: '600',
    textAlign: 'center',
  },
  mesasCount: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 10,
    textAlign: 'center',
  },
  mesasGrid: {
    paddingBottom: 20,
  },
  mesaCard: {
    flex: 1,
    margin: 8,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mesaLibre: {
    backgroundColor: '#4CAF50',
  },
  mesaOcupada: {
    backgroundColor: '#f44336',
  },
  mesaNumero: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  mesaEstado: {
    fontSize: 14,
    color: 'white',
    fontWeight: '600',
  },
  mesaCliente: {
    fontSize: 12,
    color: 'white',
    marginTop: 5,
    fontStyle: 'italic',
  },
  modoObservacion: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 5,
    fontWeight: '600',
  },
  footer: {
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    backgroundColor: 'white',
  },
  cerrarSesionButton: {
    backgroundColor: '#dc3545',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  cerrarSesionText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // ESTILOS PARA PEDIDOS LISTOS
  pedidosListosButton: {
    backgroundColor: '#28a745',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  pedidosListosButtonActivo: {
    backgroundColor: '#ffc107',
  },
  pedidosListosButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyPedidosContainer: {
    padding: 30,
    alignItems: 'center',
  },
  emptyPedidosText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptyPedidosSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  pedidosListosList: {
    maxHeight: 400,
    marginBottom: 20,
  },
  pedidoListoCard: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#28a745',
  },
  pedidoListoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  pedidoListoMesa: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  pedidoListoHora: {
    fontSize: 14,
    color: '#666',
  },
  pedidoListoProducto: {
    fontSize: 15,
    fontWeight: '600',
    color: '#444',
    marginBottom: 5,
  },
  pedidoItem: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
    marginLeft: 10,
  },
  pedidoListoTotal: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
  },
  entregarButton: {
    backgroundColor: '#17a2b8',
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 10,
  },
  entregarButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // ESTILOS PARA CATEGORÍAS
  categoriaContainer: {
    marginBottom: 15,
    backgroundColor: 'white',
    borderRadius: 10,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  categoriaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  categoriaTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  categoriaFlecha: {
    fontSize: 16,
    color: '#666',
  },
  // ESTILOS PARA MODALES DE OPCIONES
  modalOpcionesContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalOpcionesContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    width: '85%',
    alignItems: 'center',
  },
  modalOpcionesTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#333',
  },
  modalOpcionesSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 25,
  },
  opcionButton: {
    width: '100%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: '#667eea',
  },
  // 🆕 NUEVO ESTILO PARA BOTÓN DE COBRO
  opcionCobrar: {
    backgroundColor: '#28a745', // Verde para cobro
  },
  opcionDestructiva: {
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#dc3545',
  },
  opcionCancelar: {
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#6c757d',
  },
  opcionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  opcionButtonTextDestructiva: {
    color: '#dc3545',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Estilos existentes del modal de pedido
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
  productosList: {
    maxHeight: 300,
    marginBottom: 20,
  },
  productoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  productoInfo: {
    flex: 1,
  },
  productoNombre: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  productoPrecio: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  productoActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cantidadButton: {
    backgroundColor: '#667eea',
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cantidadText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cantidad: {
    marginHorizontal: 15,
    fontSize: 16,
    fontWeight: 'bold',
    minWidth: 20,
    textAlign: 'center',
  },
  resumenPedido: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  resumenTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  resumenItem: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  resumenTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 10,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default MozoScreen;