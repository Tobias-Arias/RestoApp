// components/ModalEfectivo.js - VERSIÓN CORREGIDA Y SIMPLIFICADA
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform
} from 'react-native';

export default function ModalEfectivo({ 
  visible, 
  onClose, 
  total,
  onConfirmarPago 
}) {
  const [montoRecibido, setMontoRecibido] = useState('');
  const [vuelto, setVuelto] = useState(0);

  // Calcular vuelto automáticamente cuando cambia el monto recibido
  useEffect(() => {
    const monto = parseFloat(montoRecibido) || 0;
    const calculoVuelto = monto - total;
    setVuelto(calculoVuelto > 0 ? calculoVuelto : 0);
  }, [montoRecibido, total]);

  const handleConfirmar = () => {
    const monto = parseFloat(montoRecibido) || 0;
    
    if (monto < total) {
      Alert.alert(
        'Monto insuficiente',
        `El monto recibido ($${monto}) es menor al total ($${total}).`,
        [{ text: 'Entendido' }]
      );
      return;
    }

    onConfirmarPago({
      montoRecibido: monto,
      vuelto: vuelto
    });
  };

  const sugerencias = [
    total + 10,
    total + 20,
    total + 50,
    total + 100
  ].filter(monto => monto > total);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>💵 Pago en Efectivo</Text>
          
          {/* Total a Pagar */}
          <View style={styles.totalContainer}>
            <Text style={styles.totalLabel}>Total a Pagar:</Text>
            <Text style={styles.totalMonto}>${total.toFixed(2)}</Text>
          </View>

          {/* Monto Recibido */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Monto Recibido:</Text>
            <View style={styles.montoInputContainer}>
              <Text style={styles.pesoSign}>$</Text>
              <TextInput
                style={styles.montoInput}
                value={montoRecibido}
                onChangeText={setMontoRecibido}
                keyboardType="numeric"
                placeholder="0.00"
                autoFocus={true}
              />
            </View>
          </View>

          {/* Vuelto Calculado */}
          <View style={[
            styles.vueltoContainer, 
            vuelto > 0 ? styles.vueltoPositivo : styles.vueltoCero
          ]}>
            <Text style={styles.vueltoLabel}>Vuelto:</Text>
            <Text style={[
              styles.vueltoMonto,
              vuelto > 0 ? styles.vueltoMontoPositivo : styles.vueltoMontoCero
            ]}>
              ${vuelto.toFixed(2)}
            </Text>
          </View>

          {/* Sugerencias Rápidas */}
          <View style={styles.sugerenciasContainer}>
            <Text style={styles.sugerenciasLabel}>Sugerencias:</Text>
            <View style={styles.sugerenciasList}>
              {sugerencias.map((monto, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.sugerenciaButton}
                  onPress={() => setMontoRecibido(monto.toString())}
                >
                  <Text style={styles.sugerenciaText}>${monto}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Botones de Acción */}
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
                (!montoRecibido || parseFloat(montoRecibido) < total) && styles.botonDeshabilitado
              ]}
              onPress={handleConfirmar}
              disabled={!montoRecibido || parseFloat(montoRecibido) < total}
            >
              <Text style={styles.botonTexto}>
                Confirmar Pago
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  totalLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  totalMonto: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#28a745',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  montoInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#667eea',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  pesoSign: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 8,
  },
  montoInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    padding: 0,
  },
  vueltoContainer: {
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
  },
  vueltoPositivo: {
    backgroundColor: '#d4edda',
    borderColor: '#28a745',
  },
  vueltoCero: {
    backgroundColor: '#f8f9fa',
    borderColor: '#dee2e6',
  },
  vueltoLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  vueltoMonto: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  vueltoMontoPositivo: {
    color: '#155724',
  },
  vueltoMontoCero: {
    color: '#6c757d',
  },
  sugerenciasContainer: {
    marginBottom: 25,
  },
  sugerenciasLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 10,
  },
  sugerenciasList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  sugerenciaButton: {
    backgroundColor: '#e9ecef',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 8,
    minWidth: '48%',
    alignItems: 'center',
  },
  sugerenciaText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#495057',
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