// components/ComprobanteScreen.js - VERSIÓN CORREGIDA
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router'; // 🆕 AGREGAR useLocalSearchParams

export default function ComprobanteScreen() {
  const router = useRouter();
  const params = useLocalSearchParams(); // 🆕 USAR HOOK CORRECTO
  
  // 🆕 MANEJO SEGURO DE PARAMS
  let factura;
  try {
    factura = params.factura ? JSON.parse(params.factura) : null;
  } catch (error) {
    console.error('Error parseando factura:', error);
    factura = null;
  }

  if (!factura) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No hay datos de factura</Text>
        <TouchableOpacity style={styles.boton} onPress={() => router.back()}>
          <Text style={styles.botonTexto}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleReimprimir = () => {
    Alert.alert(
      'Reimprimir Comprobante',
      '¿Desea reimprimir el comprobante?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Reimprimir', 
          onPress: () => {
            Alert.alert('✅ Comprobante reimpreso', 'El comprobante se envió a la impresora.');
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.tituloPrincipal}>🍽️ RESTAURANTE</Text>
        <Text style={styles.subtitulo}>Comprobante de Pago</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Información de la Factura */}
        <View style={styles.seccion}>
          <View style={styles.fila}>
            <Text style={styles.etiqueta}>Nº Factura:</Text>
            <Text style={styles.valor}>{factura.id?.slice(-8).toUpperCase() || 'N/A'}</Text>
          </View>
          <View style={styles.fila}>
            <Text style={styles.etiqueta}>Mesa:</Text>
            <Text style={styles.valor}>{factura.mesa_numero || 'N/A'}</Text>
          </View>
          <View style={styles.fila}>
            <Text style={styles.etiqueta}>Fecha:</Text>
            <Text style={styles.valor}>
              {factura.fecha_creacion ? 
                new Date(factura.fecha_creacion).toLocaleString('es-AR') : 
                new Date().toLocaleString('es-AR')
              }
            </Text>
          </View>
          <View style={styles.fila}>
            <Text style={styles.etiqueta}>Mozo:</Text>
            <Text style={styles.valor}>{factura.mozo_nombre || 'N/A'}</Text>
          </View>
        </View>

        {/* Items de la Factura */}
        <View style={styles.seccion}>
          <Text style={styles.tituloSeccion}>Detalle del Consumo</Text>
          {factura.items?.map((item, index) => (
            <View key={index} style={styles.itemFila}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemNombre}>{item.nombre || 'Producto'}</Text>
                <Text style={styles.itemPrecio}>
                  {item.cantidad || 0} x ${item.precio_unitario || 0}
                </Text>
              </View>
              <Text style={styles.itemTotal}>
                ${((item.cantidad || 0) * (item.precio_unitario || 0)).toFixed(2)}
              </Text>
            </View>
          ))}
        </View>

        {/* Totales */}
        <View style={styles.seccion}>
          <View style={styles.totalFila}>
            <Text style={styles.totalEtiqueta}>Subtotal:</Text>
            <Text style={styles.totalValor}>${(factura.subtotal || 0).toFixed(2)}</Text>
          </View>
          {(factura.propina || 0) > 0 && (
            <View style={styles.totalFila}>
              <Text style={styles.totalEtiqueta}>Propina:</Text>
              <Text style={styles.totalValor}>${(factura.propina || 0).toFixed(2)}</Text>
            </View>
          )}
          {(factura.recargoTarjeta || 0) > 0 && (
            <View style={styles.totalFila}>
              <Text style={styles.totalEtiqueta}>Recargo Tarjeta (15%):</Text>
              <Text style={styles.totalValor}>${(factura.recargoTarjeta || 0).toFixed(2)}</Text>
            </View>
          )}
          <View style={[styles.totalFila, styles.totalFinal]}>
            <Text style={styles.totalFinalEtiqueta}>TOTAL:</Text>
            <Text style={styles.totalFinalValor}>${(factura.total || 0).toFixed(2)}</Text>
          </View>
        </View>

        {/* Información de Pago */}
        <View style={styles.seccion}>
          <Text style={styles.tituloSeccion}>Información de Pago</Text>
          <View style={styles.fila}>
            <Text style={styles.etiqueta}>Método:</Text>
            <Text style={styles.valor}>
              {factura.metodo_pago === 'efectivo' ? '💵 Efectivo' : 
               factura.metodo_pago === 'tarjeta' ? '💳 Tarjeta' : 
               factura.metodo_pago === 'transferencia' ? '📲 Transferencia' : 'N/A'}
            </Text>
          </View>
          <View style={styles.fila}>
            <Text style={styles.etiqueta}>Estado:</Text>
            <Text style={[styles.valor, styles.estadoPagado]}>PAGADO</Text>
          </View>
        </View>

        {/* Mensaje de Agradecimiento */}
        <View style={styles.agradecimiento}>
          <Text style={styles.agradecimientoTexto}>
            ¡Gracias por su visita!
          </Text>
          <Text style={styles.agradecimientoSubtexto}>
            Esperamos verlo pronto
          </Text>
        </View>
      </ScrollView>

      {/* Botones de Acción */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.boton, styles.botonSecundario]}
          onPress={handleReimprimir}
        >
          <Text style={styles.botonTexto}>🖨️ Reimprimir</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.boton, styles.botonPrincipal]}
          onPress={() => router.replace('/screens/MozoScreen')}
        >
          <Text style={styles.botonTexto}>✅ Volver al Inicio</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Los estilos se mantienen igual...
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  errorText: {
    textAlign: 'center',
    fontSize: 18,
    color: '#666',
    marginTop: 50,
  },
  header: {
    backgroundColor: '#343a40',
    paddingVertical: 25,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  tituloPrincipal: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  subtitulo: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  seccion: {
    marginBottom: 25,
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#667eea',
  },
  tituloSeccion: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  fila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  etiqueta: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  valor: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
  },
  itemFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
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
    marginBottom: 2,
  },
  itemPrecio: {
    fontSize: 12,
    color: '#666',
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#28a745',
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
  totalEtiqueta: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
  },
  totalValor: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
  },
  totalFinalEtiqueta: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalFinalValor: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#28a745',
  },
  estadoPagado: {
    color: '#28a745',
    fontWeight: 'bold',
  },
  agradecimiento: {
    alignItems: 'center',
    padding: 20,
    marginTop: 10,
  },
  agradecimientoTexto: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  agradecimientoSubtexto: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  footer: {
    padding: 20,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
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
  botonPrincipal: {
    backgroundColor: '#28a745',
  },
  botonSecundario: {
    backgroundColor: '#6c757d',
  },
  botonTexto: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});