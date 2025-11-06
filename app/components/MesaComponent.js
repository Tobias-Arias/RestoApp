import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';

// Función para verificar pedidos pendientes (la exportamos para usarla en MozoScreen)
export const tienePedidosPendientes = async (mesaId) => {
  try {
    const { supabase } = require('../config/supabase');
    const { data: pedidos, error } = await supabase
      .from('pedidos')
      .select('*')
      .eq('mesa_id', mesaId)
      .eq('estado', 'pendiente');

    if (error) throw error;
    return pedidos && pedidos.length > 0;
  } catch (error) {
    console.error('Error verificando pedidos pendientes:', error);
    return false;
  }
};

// Función para verificar pedidos activos
export const tienePedidosActivos = async (mesaId) => {
  try {
    const { supabase } = require('../config/supabase');
    const { data: pedidos, error } = await supabase
      .from('pedidos')
      .select('*')
      .eq('mesa_id', mesaId)
      .in('estado', ['pendiente', 'entregado']);

    if (error) throw error;
    return pedidos && pedidos.length > 0;
  } catch (error) {
    console.error('Error verificando pedidos activos:', error);
    return false;
  }
};

export default function MesaComponent({ mesa = {}, onPress, showWarning = false }) {
  // Determinar color según estado
  const getEstadoColor = () => {
    switch (mesa.estado) {
      case 'abierta':
        return '#22c55e'; // verde
      case 'cerrada':
        return '#ef4444'; // rojo
      default:
        return '#6b7280'; // gris
    }
  };

  const getEstadoText = () => {
    switch (mesa.estado) {
      case 'abierta':
        return 'Abierta';
      case 'cerrada':
        return 'Cerrada';
      default:
        return 'Sin estado';
    }
  };

  return (
    <TouchableOpacity 
      style={[
        styles.container,
        { borderLeftWidth: 4, borderLeftColor: getEstadoColor() }
      ]} 
      onPress={onPress}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Mesa {mesa.numero ?? '#' + (mesa.id ?? '—')}</Text>
        <View style={styles.estadoContainer}>
          <View style={[styles.estadoIndicator, { backgroundColor: getEstadoColor() }]} />
          <Text style={styles.estadoText}>{getEstadoText()}</Text>
        </View>
      </View>
      
      {showWarning && (
        <View style={styles.warningContainer}>
          <Text style={styles.warningText}>⚠️ Tiene pedidos pendientes</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#fff',
    marginVertical: 6,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontWeight: '600',
    fontSize: 16,
    color: '#1f2937',
  },
  estadoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  estadoIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  estadoText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  warningContainer: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#fef3c7',
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  warningText: {
    fontSize: 12,
    color: '#d97706',
    fontWeight: '500',
  },
});