// config/facturacion.js - VERSIÓN COMPLETA CORREGIDA
import { supabase } from './supabase';

/**
 * Obtener TODOS los consumos de una mesa desde que se abrió
 * @param {string} mesaId - ID de la mesa
 * @returns {Promise<Array>} Array con todos los pedidos de la mesa
 */
export const obtenerConsumosMesa = async (mesaId) => {
  try {
    console.log('📊 Obteniendo los consumos ACTUALES para mesa:', mesaId);
    
    // 🆕 SOLO PEDIDOS QUE NO ESTÉN COMPLETADOS (del cliente actual)
    const { data, error } = await supabase
      .from('pedidos')
      .select(`
        *,
        pedido_items (
          id,
          cantidad,
          precio_unitario,
          productos (id, nombre, categoria, precio)
        )
      `)
      .eq('mesa_id', mesaId)
      .in('estado', ['entregado', 'listo', 'pendiente']) // solo pedidos activos
      .order('created_at', { ascending: true });

    if (error) {
      console.error('❌ Error obteniendo consumos:', error);
      throw error;
    }

    console.log('✅ Pedidos activo obtenidos:', data?.length || 0);
    
    // PROCESAR LOS DATOS PARA UNIFICAR TODOS LOS ITEMS
    const consumosUnificados = [];
    
    if (data && data.length > 0) {
      data.forEach(pedido => {
        if (pedido.pedido_items && pedido.pedido_items.length > 0) {
          pedido.pedido_items.forEach(item => {
            // Buscar si ya existe este producto en los consumos
            const existente = consumosUnificados.find(
              consumo => consumo.producto_id === item.productos?.id
            );
            
            if (existente) {
              // Sumar a la cantidad existente
              existente.cantidad += item.cantidad;
              existente.subtotal = existente.cantidad * existente.precio_unitario;
            } else {
              // Agregar nuevo item
              consumosUnificados.push({
                pedido_id: pedido.id,
                producto_id: item.productos?.id,
                nombre: item.productos?.nombre,
                categoria: item.productos?.categoria || 'General',
                cantidad: item.cantidad,
                precio_unitario: item.precio_unitario,
                subtotal: item.cantidad * item.precio_unitario,
                fecha_pedido: pedido.created_at
              });
            }
          });
        }
      });
    }

    console.log('✅ Consumos unificados:', consumosUnificados.length);
    return consumosUnificados;

  } catch (error) {
    console.error('❌ Error crítico obteniendo consumos:', error);
    throw error;
  }
};

/**
 * Generar resumen completo de consumos para el ticket
 * @param {Array} consumos - Array de consumos unificados
 * @returns {Object} Resumen con totales y detalles
 */
export const generarResumenConsumos = (consumos) => {
  const subtotal = consumos.reduce((total, item) => total + item.subtotal, 0);
  
  // Agrupar por categoría para el ticket
  const porCategoria = {};
  consumos.forEach(item => {
    const categoria = item.categoria;
    if (!porCategoria[categoria]) {
      porCategoria[categoria] = [];
    }
    porCategoria[categoria].push(item);
  });

  return {
    subtotal,
    totalItems: consumos.reduce((sum, item) => sum + item.cantidad, 0),
    totalProductos: consumos.length,
    porCategoria,
    items: consumos
  };
};

/**
 * Crear una nueva factura y procesar el cobro
 * @param {Object} datosCobro - Datos del cobro
 * @returns {Promise<Object>} Factura creada
 */
export const crearFactura = async (datosCobro) => {
  try {
    console.log('🧾 Creando factura:', datosCobro);
    
    const { mesaId, mozoId, total, propina = 0, metodoPago, items, subtotal } = datosCobro;

    // 1. Crear la factura principal
    const { data: factura, error: facturaError } = await supabase
      .from('facturas')
      .insert([
        {
          mesa_id: mesaId,
          mozo_id: mozoId,
          total: total,
          propina: propina,
          estado: 'pagada',
          metodo_pago: metodoPago,
          fecha_pago: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (facturaError) {
      console.error('❌ Error creando factura:', facturaError);
      throw facturaError;
    }

    console.log('✅ Factura creada:', factura.id);

    // 2. Crear los items de la factura
    const facturaItems = items.map(item => ({
      factura_id: factura.id,
      producto_id: item.producto_id,
      cantidad: item.cantidad,
      precio_unitario: item.precio_unitario,
      subtotal: item.subtotal
    }));

    const { error: itemsError } = await supabase
      .from('factura_items')
      .insert(facturaItems);

    if (itemsError) {
      console.error('❌ Error creando items de factura:', itemsError);
      throw itemsError;
    }

    console.log('✅ Items de factura creados:', facturaItems.length);

    // 3. Marcar los pedidos como completados
    const { error: pedidosError } = await supabase
      .from('pedidos')
      .update({ estado: 'completado' })
      .eq('mesa_id', mesaId)
      .in('estado', ['entregado', 'listo', 'pendiente']);

    if (pedidosError) {
      console.error('❌ Error actualizando pedidos:', pedidosError);
      throw pedidosError;
    }

    // 4. Liberar la mesa
    const { error: mesaError } = await supabase
      .from('mesas')
      .update({ 
        estado: 'libre', 
        cliente_nombre: null 
      })
      .eq('id', mesaId);

    if (mesaError) {
      console.error('❌ Error liberando mesa:', mesaError);
      throw mesaError;
    }

    console.log('✅ Mesa liberada y pedidos completados');

    return {
      ...factura,
      subtotal: subtotal,
      propina: propina,
      items: items
    };

  } catch (error) {
    console.error('❌ Error crítico en crearFactura:', error);
    throw error;
  }
};

/**
 * Obtener estadísticas de ventas para el gerente
 * @param {string} fechaInicio - Fecha de inicio (YYYY-MM-DD)
 * @param {string} fechaFin - Fecha de fin (YYYY-MM-DD)
 * @returns {Promise<Object>} Estadísticas de ventas
 */
export const obtenerEstadisticasVentas = async (fechaInicio = null, fechaFin = null) => {
  try {
    console.log('📈 Obteniendo estadísticas de ventas');
    
    let query = supabase
      .from('facturas')
      .select(`
        *,
        factura_items (
          cantidad,
          precio_unitario,
          subtotal,
          productos (nombre, categoria)
        ),
        mesas (numero),
        empleados (nombre)
      `)
      .eq('estado', 'pagada');

    // Filtrar por rango de fechas si se proporciona
    if (fechaInicio && fechaFin) {
      query = query
        .gte('fecha_creacion', `${fechaInicio}T00:00:00`)
        .lte('fecha_creacion', `${fechaFin}T23:59:59`);
    }

    const { data: facturas, error } = await query;

    if (error) {
      console.error('❌ Error obteniendo estadísticas:', error);
      throw error;
    }

    // Calcular estadísticas
    const estadisticas = {
      totalRecaudado: 0,
      totalFacturas: facturas?.length || 0,
      totalPropina: 0,
      metodosPago: {},
      productosMasVendidos: {},
      ventasPorHora: {},
      mesasMasRentables: {}
    };

    if (facturas && facturas.length > 0) {
      facturas.forEach(factura => {
        // Totales
        estadisticas.totalRecaudado += parseFloat(factura.total) || 0;
        estadisticas.totalPropina += parseFloat(factura.propina) || 0;

        // Métodos de pago
        const metodo = factura.metodo_pago;
        estadisticas.metodosPago[metodo] = (estadisticas.metodosPago[metodo] || 0) + 1;

        // Ventas por hora
        const hora = new Date(factura.fecha_creacion).getHours();
        estadisticas.ventasPorHora[hora] = (estadisticas.ventasPorHora[hora] || 0) + 1;

        // Mesas más rentables
        const mesaNumero = factura.mesas?.numero;
        if (mesaNumero) {
          estadisticas.mesasMasRentables[mesaNumero] = 
            (estadisticas.mesasMasRentables[mesaNumero] || 0) + parseFloat(factura.total);
        }

        // Productos más vendidos
        if (factura.factura_items) {
          factura.factura_items.forEach(item => {
            const productoNombre = item.productos?.nombre;
            if (productoNombre) {
              if (!estadisticas.productosMasVendidos[productoNombre]) {
                estadisticas.productosMasVendidos[productoNombre] = {
                  cantidad: 0,
                  total: 0
                };
              }
              estadisticas.productosMasVendidos[productoNombre].cantidad += item.cantidad;
              estadisticas.productosMasVendidos[productoNombre].total += item.subtotal;
            }
          });
        }
      });
    }

    console.log('✅ Estadísticas calculadas');
    return estadisticas;

  } catch (error) {
    console.error('❌ Error crítico obteniendo estadísticas:', error);
    throw error;
  }
};

/**
 * Obtener ventas del día actual
 * @returns {Promise<Object>} Estadísticas del día
 */
export const obtenerVentasDelDia = async () => {
  try {
    const hoy = new Date().toISOString().split('T')[0];
    console.log('📅 Obteniendo ventas del día:', hoy);
    
    const { data, error } = await supabase
      .from('facturas')
      .select('*')
      .eq('estado', 'pagada')
      .gte('fecha_creacion', `${hoy}T00:00:00`)
      .lte('fecha_creacion', `${hoy}T23:59:59`);

    if (error) {
      console.error('❌ Error obteniendo ventas del día:', error);
      throw error;
    }

    const totalDia = data?.reduce((sum, factura) => sum + parseFloat(factura.total), 0) || 0;
    const totalFacturasDia = data?.length || 0;

    console.log('✅ Ventas del día obtenidas');
    return {
      totalDia,
      totalFacturasDia,
      facturas: data || []
    };

  } catch (error) {
    console.error('❌ Error crítico obteniendo ventas del día:', error);
    throw error;
  }
};

/**
 * Obtener el historial de facturas recientes
 * @param {number} limite - Límite de facturas a obtener
 * @returns {Promise<Array>} Array de facturas
 */
export const obtenerHistorialFacturas = async (limite = 10) => {
  try {
    console.log('📋 Obteniendo historial de facturas');
    
    const { data, error } = await supabase
      .from('facturas')
      .select(`
        *,
        mesas (numero),
        empleados (nombre)
      `)
      .eq('estado', 'pagada')
      .order('fecha_creacion', { ascending: false })
      .limit(limite);

    if (error) {
      console.error('❌ Error obteniendo historial:', error);
      throw error;
    }

    console.log('✅ Historial obtenido:', data?.length || 0);
    return data || [];

  } catch (error) {
    console.error('❌ Error crítico obteniendo historial:', error);
    throw error;
  }
};

/**
 * Obtener estadísticas completas para el gerente
 * @returns {Promise<Object>} Estadísticas completas
 */
export const obtenerEstadisticasCompletas = async () => {
  try {
    console.log('📊 Obteniendo estadísticas completas para gerente');
    
    // Obtener datos en paralelo para mejor performance
    const [
      { data: mesasData },
      { data: pedidosData },
      ventasDelDia,
      { data: empleadosData }
    ] = await Promise.all([
      supabase.from('mesas').select('estado'),
      supabase.from('pedidos').select('*').neq('estado', 'completado'),
      obtenerVentasDelDia(),
      supabase.from('empleados').select('id, nombre, rol, activo')
    ]);

    const mesasOcupadas = mesasData?.filter(m => m.estado === 'ocupada').length || 0;
    const totalMesas = mesasData?.length || 0;
    const pedidosActivos = pedidosData?.length || 0;

    // Calcular pedidos por estado
    const pedidosPendientes = pedidosData?.filter(p => p.estado === 'pendiente').length || 0;
    const pedidosListos = pedidosData?.filter(p => p.estado === 'listo').length || 0;
    const pedidosEntregados = pedidosData?.filter(p => p.estado === 'entregado').length || 0;

    // Personal activo
    const personalActivo = empleadosData?.filter(e => e.activo).length || 0;
    const totalPersonal = empleadosData?.length || 0;

    const estadisticas = {
      // Mesas
      mesasOcupadas,
      totalMesas,
      porcentajeOcupacion: totalMesas > 0 ? Math.round((mesasOcupadas / totalMesas) * 100) : 0,
      
      // Pedidos
      pedidosActivos,
      pedidosPendientes,
      pedidosListos,
      pedidosEntregados,
      
      // Ventas
      ventasHoy: ventasDelDia.totalDia,
      totalFacturasHoy: ventasDelDia.totalFacturasDia,
      
      // Personal
      personalActivo,
      totalPersonal,
      porcentajePersonalActivo: totalPersonal > 0 ? Math.round((personalActivo / totalPersonal) * 100) : 0
    };

    console.log('✅ Estadísticas completas obtenidas:', estadisticas);
    return estadisticas;

  } catch (error) {
    console.error('❌ Error obteniendo estadísticas completas:', error);
    throw error;
  }
};