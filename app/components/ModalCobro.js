// components/ModalCobro.js - VERSIÓN COMPLETA CORREGIDA
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Modal,
  TextInput
} from 'react-native';
import { obtenerConsumosMesa, generarResumenConsumos } from '../../config/facturacion';

export default function ModalCobro({ 
  visible, 
  onClose, 
  mesa, 
  mozoId,
  onProcesarCobro 
}) {
  const [consumos, setConsumos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [propina, setPropina] = useState('0');
  const [metodoPagoSeleccionado, setMetodoPagoSeleccionado] = useState(null);
  const [resumen, setResumen] = useState(null);

  // Cargar consumos cuando se abre el modal
  useEffect(() => {
    if (visible && mesa) {
      cargarConsumos();
    } else {
      // Resetear estado cuando se cierra el modal
      setConsumos([]);
      setResumen(null);
      setPropina('0');
      setMetodoPagoSeleccionado(null);
    }
  }, [visible, mesa]);

  const cargarConsumos = async () => {
    try {
      setLoading(true);
      const datosConsumos = await obtenerConsumosMesa(mesa.id);
      setConsumos(datosConsumos);
      
      // Generar resumen automáticamente
      if (datosConsumos.length > 0) {
        const resumenCalculado = generarResumenConsumos(datosConsumos);
        setResumen(resumenCalculado);
      }
    } catch (error) {
      console.error('Error cargando consumos:', error);
      Alert.alert('Error', 'No se pudieron cargar los consumos de la mesa');
    } finally {
      setLoading(false);
    }
  };

  // Función para agrupar items por categoría
  const agruparPorCategoria = (items) => {
    const agrupados = {};
    items.forEach(item => {
      const categoria = item.categoria;
      if (!agrupados[categoria]) {
        agrupados[categoria] = [];
      }
      agrupados[categoria].push(item);
    });
    return agrupados;
  };

  // Calcular totales
  const subtotal = resumen?.subtotal || 0;
  const propinaNum = parseFloat(propina) || 0;
  const recargoTarjeta = metodoPagoSeleccionado === 'tarjeta' ? subtotal * 0.15 : 0;
  const total = subtotal + propinaNum + recargoTarjeta;

  const handleProcesarCobro = () => {
    if (!metodoPagoSeleccionado) {
      Alert.alert('Error', 'Por favor selecciona un método de pago');
      return;
    }

    if (consumos.length === 0) {
      Alert.alert('Error', 'No hay consumos para cobrar');
      return;
    }

    // Preparar datos para la factura
    const datosCobro = {
      mesaId: mesa.id,
      mozoId: mozoId,
      total: total,
      propina: propinaNum,
      metodoPago: metodoPagoSeleccionado,
      items: consumos,
      subtotal: subtotal,
      recargoTarjeta: recargoTarjeta
    };

    // Llamar a la función padre para procesar el cobro
    onProcesarCobro(datosCobro);
  };

  const metodosPago = [
    { id: 'efectivo', nombre: '💵 Efectivo', color: '#28a745' },
    { id: 'tarjeta', nombre: '💳 Tarjeta', color: '#17a2b8' },
    { id: 'transferencia', nombre: '📲 Transferencia', color: '#6f42c1' }
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>💳 Cobrar Mesa {mesa?.numero}</Text>

          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Calculando consumos...</Text>
            </View>
          ) : (
            <>
              {/* RESUMEN DE CONSUMOS */}
              <ScrollView style={styles.consumosList}>
                <Text style={styles.seccionTitulo}>📋 Resumen Completo de Consumos:</Text>
                
                {consumos.length === 0 ? (
                  <View style={styles.sinConsumosContainer}>
                    <Text style={styles.sinConsumos}>No hay consumos para cobrar</Text>
                    <Text style={styles.sinConsumosSubtext}>
                      La mesa no tiene pedidos entregados o completados
                    </Text>
                  </View>
                ) : (
                  <>
                    {/* MOSTRAR POR CATEGORÍA */}
                    {Object.entries(agruparPorCategoria(consumos)).map(([categoria, items]) => (
                      <View key={categoria} style={styles.categoriaContainer}>
                        <Text style={styles.categoriaTitulo}>📁 {categoria.toUpperCase()}</Text>
                        {items.map((item, index) => (
                          <View key={`${categoria}-${index}`} style={styles.itemConsumo}>
                            <View style={styles.itemInfo}>
                              <Text style={styles.itemNombre}>{item.nombre}</Text>
                              <Text style={styles.itemDetalles}>
                                {item.cantidad} x ${item.precio_unitario}
                              </Text>
                            </View>
                            <Text style={styles.itemSubtotal}>
                              ${item.subtotal.toFixed(2)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ))}

                    {/* RESUMEN RÁPIDO */}
                    <View style={styles.resumenRapido}>
                      <Text style={styles.resumenRapidoTitulo}>📊 Resumen Rápido:</Text>
                      <View style={styles.resumenFila}>
                        <Text style={styles.resumenLabel}>Total Items:</Text>
                        <Text style={styles.resumenValor}>{resumen?.totalItems || 0}</Text>
                      </View>
                      <View style={styles.resumenFila}>
                        <Text style={styles.resumenLabel}>Productos Diferentes:</Text>
                        <Text style={styles.resumenValor}>{resumen?.totalProductos || 0}</Text>
                      </View>
                    </View>
                  </>
                )}
              </ScrollView>

              {/* RESUMEN DE TOTALES */}
              {consumos.length > 0 && (
                <View style={styles.totalesContainer}>
                  <View style={styles.totalFila}>
                    <Text style={styles.totalLabel}>Subtotal:</Text>
                    <Text style={styles.totalValor}>${subtotal.toFixed(2)}</Text>
                  </View>
                  
                  <View style={styles.totalFila}>
                    <Text style={styles.totalLabel}>Propina:</Text>
                    <View style={styles.propinaContainer}>
                      <TextInput
                        style={styles.propinaInput}
                        value={propina}
                        onChangeText={setPropina}
                        keyboardType="numeric"
                        placeholder="0"
                      />
                      <Text style={styles.propinaLabel}>$</Text>
                    </View>
                  </View>

                  {metodoPagoSeleccionado === 'tarjeta' && (
                    <View style={styles.totalFila}>
                      <Text style={styles.recargoLabel}>Recargo Tarjeta (15%):</Text>
                      <Text style={styles.recargoValor}>+ ${recargoTarjeta.toFixed(2)}</Text>
                    </View>
                  )}

                  <View style={[styles.totalFila, styles.totalFinal]}>
                    <Text style={styles.totalFinalLabel}>TOTAL A PAGAR:</Text>
                    <Text style={styles.totalFinalValor}>${total.toFixed(2)}</Text>
                  </View>
                </View>
              )}

              {/* MÉTODOS DE PAGO */}
              {consumos.length > 0 && (
                <View style={styles.metodosPagoContainer}>
                  <Text style={styles.seccionTitulo}>Método de Pago:</Text>
                  <View style={styles.metodosList}>
                    {metodosPago.map(metodo => (
                      <TouchableOpacity
                        key={metodo.id}
                        style={[
                          styles.metodoButton,
                          { backgroundColor: metodo.color },
                          metodoPagoSeleccionado === metodo.id && styles.metodoSeleccionado
                        ]}
                        onPress={() => setMetodoPagoSeleccionado(metodo.id)}
                      >
                        <Text style={styles.metodoButtonText}>{metodo.nombre}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* BOTONES DE ACCIÓN */}
              <View style={styles.botonesContainer}>
                <TouchableOpacity 
                  style={[styles.boton, styles.botonCancelar]}
                  onPress={onClose}
                >
                  <Text style={styles.botonTexto}>Cancelar</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[
                    styles.boton, 
                    styles.botonConfirmar,
                    (!metodoPagoSeleccionado || consumos.length === 0) && styles.botonDeshabilitado
                  ]}
                  onPress={handleProcesarCobro}
                  disabled={!metodoPagoSeleccionado || consumos.length === 0}
                >
                  <Text style={styles.botonTexto}>
                    {consumos.length === 0 ? 'Sin Consumos' : 'Procesar Cobro'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    width: '95%',
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  consumosList: {
    maxHeight: 300,
    marginBottom: 15,
  },
  seccionTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  sinConsumosContainer: {
    padding: 30,
    alignItems: 'center',
  },
  sinConsumos: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    marginBottom: 8,
  },
  sinConsumosSubtext: {
    textAlign: 'center',
    color: '#999',
    fontSize: 14,
    fontStyle: 'italic',
  },
  categoriaContainer: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#667eea',
  },
  categoriaTitulo: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  itemConsumo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  itemInfo: {
    flex: 1,
  },
  itemNombre: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  itemDetalles: {
    fontSize: 12,
    color: '#666',
  },
  itemSubtotal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#28a745',
  },
  resumenRapido: {
    backgroundColor: '#e7f3ff',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  resumenRapidoTitulo: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#004085',
    marginBottom: 8,
  },
  resumenFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  resumenLabel: {
    fontSize: 13,
    color: '#004085',
  },
  resumenValor: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#004085',
  },
  totalesContainer: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  totalFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  totalFinal: {
    borderTopWidth: 2,
    borderTopColor: '#dee2e6',
    marginTop: 8,
    paddingTop: 12,
  },
  totalLabel: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  totalValor: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  totalFinalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalFinalValor: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#28a745',
  },
  propinaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  propinaInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    padding: 8,
    width: 80,
    textAlign: 'center',
    marginRight: 5,
    fontSize: 16,
  },
  propinaLabel: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  recargoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#dc3545',
  },
  recargoValor: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#dc3545',
  },
  metodosPagoContainer: {
    marginBottom: 20,
  },
  metodosList: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metodoButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  metodoSeleccionado: {
    borderWidth: 3,
    borderColor: '#ffc107',
    transform: [{ scale: 1.05 }],
  },
  metodoButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  botonesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  boton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  botonCancelar: {
    backgroundColor: '#6c757d',
  },
  botonConfirmar: {
    backgroundColor: '#28a745',
  },
  botonDeshabilitado: {
    backgroundColor: '#ccc',
  },
  botonTexto: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});