// components/ModalTarjetaTransferencia.js - VERSIÓN CORREGIDA
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  Platform // 🆕 AGREGAR ESTA IMPORTACIÓN
} from 'react-native';

export default function ModalTarjetaTransferencia({ 
  visible, 
  onClose, 
  total,
  metodoPago, // 'tarjeta' o 'transferencia'
  onConfirmarPago 
}) {
  const [confirmado, setConfirmado] = useState(false);

  const handleConfirmar = () => {
    if (!confirmado) {
      setConfirmado(true);
      // Simular procesamiento de pago
      setTimeout(() => {
        onConfirmarPago({
          metodo: metodoPago,
          referencia: generarReferencia()
        });
      }, 1500);
    }
  };

  const generarReferencia = () => {
    const ahora = new Date();
    const referencia = `REF-${ahora.getHours()}${ahora.getMinutes()}${ahora.getSeconds()}${Math.floor(Math.random() * 1000)}`;
    return referencia;
  };

  const getMetodoInfo = () => {
    if (metodoPago === 'tarjeta') {
      return {
        icon: '💳',
        nombre: 'Tarjeta',
        color: '#17a2b8',
        instrucciones: 'Deslice o inserte la tarjeta en el terminal de pago.'
      };
    } else {
      return {
        icon: '📲',
        nombre: 'Transferencia',
        color: '#6f42c1',
        instrucciones: 'Complete la transferencia bancaria y confirme el pago.'
      };
    }
  };

  const metodoInfo = getMetodoInfo();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>
            {metodoInfo.icon} Pago con {metodoInfo.nombre}
          </Text>
          
          {/* Total a Pagar */}
          <View style={[styles.totalContainer, { borderLeftColor: metodoInfo.color }]}>
            <Text style={styles.totalLabel}>Total a Pagar:</Text>
            <Text style={styles.totalMonto}>${total.toFixed(2)}</Text>
          </View>

          {/* Instrucciones */}
          <View style={styles.instruccionesContainer}>
            <Text style={styles.instruccionesTitulo}>Instrucciones:</Text>
            <Text style={styles.instruccionesTexto}>
              {metodoInfo.instrucciones}
            </Text>
            
            {metodoPago === 'transferencia' && (
              <View style={styles.datosTransferencia}>
                <Text style={styles.datosTitulo}>Datos para transferencia:</Text>
                <Text style={styles.dato}>Banco: Restó Bank</Text>
                <Text style={styles.dato}>CBU: 0123456789012345678901</Text>
                <Text style={styles.dato}>Alias: RESTAURANTE.PAGO</Text>
                <Text style={styles.dato}>Concepto: Mesa {Math.floor(Math.random() * 20) + 1}</Text>
              </View>
            )}
          </View>

          {/* Estado del Pago */}
          <View style={styles.estadoContainer}>
            {confirmado ? (
              <View style={styles.procesandoContainer}>
                <Text style={styles.procesandoTexto}>🔄 Procesando pago...</Text>
                <Text style={styles.procesandoSubtexto}>Espere por favor</Text>
              </View>
            ) : (
              <Text style={styles.estadoListo}>✅ Listo para procesar</Text>
            )}
          </View>

          {/* Botones de Acción */}
          <View style={styles.botonesContainer}>
            <TouchableOpacity 
              style={[styles.boton, styles.botonCancelar]}
              onPress={onClose}
              disabled={confirmado}
            >
              <Text style={styles.botonTexto}>Cancelar</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                styles.boton, 
                { backgroundColor: metodoInfo.color },
                confirmado && styles.botonDeshabilitado
              ]}
              onPress={handleConfirmar}
              disabled={confirmado}
            >
              <Text style={styles.botonTexto}>
                {confirmado ? 'Procesando...' : `Pagar con ${metodoInfo.nombre}`}
              </Text>
            </TouchableOpacity>
          </View>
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
    padding: 25,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 25,
    color: '#333',
  },
  totalContainer: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
    borderLeftWidth: 4,
  },
  totalLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  totalMonto: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#28a745',
  },
  instruccionesContainer: {
    backgroundColor: '#e7f3ff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  instruccionesTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#004085',
    marginBottom: 8,
  },
  instruccionesTexto: {
    fontSize: 14,
    color: '#004085',
    lineHeight: 20,
  },
  datosTransferencia: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#b8daff',
  },
  datosTitulo: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#004085',
    marginBottom: 8,
  },
  dato: {
    fontSize: 13,
    color: '#004085',
    marginBottom: 4,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', // 🎯 AQUÍ SE USA PLATFORM
  },
  estadoContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },
  estadoListo: {
    fontSize: 16,
    fontWeight: '600',
    color: '#28a745',
  },
  procesandoContainer: {
    alignItems: 'center',
  },
  procesandoTexto: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffc107',
    marginBottom: 5,
  },
  procesandoSubtexto: {
    fontSize: 14,
    color: '#666',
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
  botonDeshabilitado: {
    backgroundColor: '#ccc',
  },
  botonTexto: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});