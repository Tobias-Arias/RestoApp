import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import {
  obtenerEstadisticasCompletas,
  obtenerEstadisticasVentas,
  obtenerHistorialFacturas,
} from "../../config/facturacion";
import { supabase } from "../../config/supabase";

export default function GerenteScreen() {
  const router = useRouter();
  const [estadisticas, setEstadisticas] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [reportesDetallados, setReportesDetallados] = useState(null);
  const [historialFacturas, setHistorialFacturas] = useState([]);
  const [modalHistorial, setModalHistorial] = useState(false);

  useEffect(() => {
    cargarDashboard();
  }, []);

  const cargarDashboard = async () => {
    try {
      setLoading(true);
      const stats = await obtenerEstadisticasCompletas();
      setEstadisticas(stats);
    } catch (error) {
      console.log("Error cargando dashboard:", error);
      Alert.alert("Error", "No se pudieron cargar las estadísticas");
    } finally {
      setLoading(false);
    }
  };

  const cargarReportesDetallados = async () => {
    try {
      setLoading(true);
      const reportes = await obtenerEstadisticasVentas();
      setReportesDetallados(reportes);
      setActiveTab("reportes");
    } catch (error) {
      console.log("Error cargando reportes:", error);
      Alert.alert("Error", "No se pudieron cargar los reportes detallados");
    } finally {
      setLoading(false);
    }
  };

  const cargarHistorialFacturas = async () => {
    try {
      setLoading(true);
      const historial = await obtenerHistorialFacturas(20);
      setHistorialFacturas(historial);
      setModalHistorial(true);
    } catch (error) {
      console.log("Error cargando historial:", error);
      Alert.alert("Error", "No se pudo cargar el historial");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert("Error", "No se pudo cerrar sesión");
    } else {
      // Replace the current route so the back button does not return to the dashboard
      router.replace("/screens/LoginScreen");
    }
  };

  const menuOpciones = [
    {
      title: "👨‍🍳 Ver Pantalla Mozo",
      description: "Gestionar mesas y pedidos",
      route: "/screens/MozoScreen",
      params: { viewAsGerente: true },
      color: "#667eea",
    },
    {
      title: "👨‍🍳 Ver Pantalla Cocinero",
      description: "Monitorear cocina",
      route: "/screens/CocineroScreen",
      color: "#28a745",
    },
    {
      title: "🧾 Historial de Facturas",
      description: "Últimas facturas emitidas",
      action: cargarHistorialFacturas,
      color: "#6f42c1",
    },
    {
      title: "👥 Gestión de Personal",
      description: "Administrar empleados",
      route: "/screens/PersonalScreen",
      color: "#fd7e14",
    },
    {
      title: "🍽️ Gestión de Menú",
      description: "Productos y precios",
      route: "/screens/MenuScreen",
      color: "#20c997",
    },
  ];

  const renderMenuItem = ({ item, index }) => {

    return (
      <TouchableOpacity
        style={[
          styles.menuButton,
          { backgroundColor: item.color },
        ]}
        onPress={item.action || (() => router.push({
          pathname: item.route,
          params: item.params
        }))}
      >
        <View style={styles.menuButtonContent}>
          <Text style={styles.menuButtonTitle}>{item.title}</Text>
          <Text style={styles.menuButtonDescription}>{item.description}</Text>
        </View>
        <Text style={styles.menuArrow}>→</Text>
      </TouchableOpacity>
    );
  };

  const renderProductosMasVendidos = () => {
    if (!reportesDetallados?.productosMasVendidos) return null;

    const productos = Object.entries(reportesDetallados.productosMasVendidos)
      .sort((a, b) => b[1].cantidad - a[1].cantidad)
      .slice(0, 5);

    return (
      <View style={styles.seccion}>
        <Text style={styles.seccionTitulo}>🏆 Productos Más Vendidos</Text>
        {productos.map(([nombre, datos], index) => (
          <View key={nombre} style={styles.productoItem}>
            <Text style={styles.productoPosicion}>{index + 1}.</Text>
            <View style={styles.productoInfo}>
              <Text style={styles.productoNombre}>{nombre}</Text>
              <Text style={styles.productoDetalles}>
                {datos.cantidad} unidades - ${datos.total}
              </Text>
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderMetodosPago = () => {
    if (!reportesDetallados?.metodosPago) return null;
    const totalFacturas = reportesDetallados.totalFacturas;
    const metodos = Object.entries(reportesDetallados.metodosPago);

    return (
      <View style={styles.seccion}>
        <Text style={styles.seccionTitulo}>💳 Métodos de Pago</Text>
        {metodos.map(([metodo, cantidad]) => {
          const porcentaje =
            totalFacturas > 0
              ? ((cantidad / totalFacturas) * 100).toFixed(1)
              : 0;
          return (
            <View key={metodo} style={styles.metodoItem}>
              <Text style={styles.metodoNombre}>
                {metodo === "efectivo"
                  ? "💵 Efectivo"
                  : metodo === "tarjeta"
                  ? "💳 Tarjeta"
                  : "📲 Transferencia"}
              </Text>
              <View style={styles.metodoBarraContainer}>
                <View
                  style={[styles.metodoBarra, { width: `${porcentaje}%` }]}
                />
              </View>
              <Text style={styles.metodoPorcentaje}>
                {cantidad} ({porcentaje}%)
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  const renderVentasPorHora = () => {
    if (!reportesDetallados?.ventasPorHora) return null;

    const horas = Object.entries(reportesDetallados.ventasPorHora).sort(
      ([horaA], [horaB]) => horaA - horaB
    );
    const maxVentas = Math.max(...horas.map(([, cantidad]) => cantidad));

    return (
      <View style={styles.seccion}>
        <Text style={styles.seccionTitulo}>🕒 Ventas por Hora</Text>
        {horas.map(([hora, cantidad]) => {
          const porcentaje = maxVentas > 0 ? (cantidad / maxVentas) * 100 : 0;
          return (
            <View key={hora} style={styles.horaItem}>
              <Text style={styles.horaTexto}>{hora}:00 hs</Text>
              <View style={styles.horaBarraContainer}>
                <View style={[styles.horaBarra, { width: `${porcentaje}%` }]} />
              </View>
              <Text style={styles.horaCantidad}>{cantidad}</Text>
            </View>
          );
        })}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Cargando dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        stickyHeaderIndices={[1]}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.title}>👨‍💼 Panel del Gerente</Text>
          <Text style={styles.subtitle}>Control Total del Restaurante</Text>
        </View>

        {/* TABS */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "dashboard" && styles.tabActive]}
            onPress={() => setActiveTab("dashboard")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "dashboard" && styles.tabTextActive,
              ]}
            >
              📊 Dashboard
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "reportes" && styles.tabActive]}
            onPress={cargarReportesDetallados}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "reportes" && styles.tabTextActive,
              ]}
            >
              📈 Reportes
            </Text>
          </TouchableOpacity>
        </View>

        {/* CONTENIDO */}
        {activeTab === "dashboard" ? (
          <>
            <View style={styles.statsSection}>
              <Text style={styles.sectionTitle}>
                Estadísticas en Tiempo Real
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.statsScroll}
              >
                <View style={styles.statsContainer}>
                  <View style={styles.statCard}>
                    <Text style={styles.statNumber}>
                      {estadisticas.mesasOcupadas}/{estadisticas.totalMesas}
                    </Text>
                    <Text style={styles.statLabel}>Mesas Ocupadas</Text>
                    <Text style={styles.statPercent}>
                      {estadisticas.porcentajeOcupacion}%
                    </Text>
                  </View>

                  <View style={styles.statCard}>
                    <Text style={styles.statNumber}>
                      {estadisticas.pedidosActivos}
                    </Text>
                    <Text style={styles.statLabel}>Pedidos Activos</Text>
                    <Text style={styles.statSubLabel}>
                      {estadisticas.pedidosPendientes} pendientes
                    </Text>
                  </View>

                  <View style={styles.statCard}>
                    <Text style={styles.statNumber}>
                      ${estadisticas.ventasHoy}
                    </Text>
                    <Text style={styles.statLabel}>Ventas Hoy</Text>
                    <Text style={styles.statSubLabel}>
                      {estadisticas.totalFacturasHoy} facturas
                    </Text>
                  </View>

                  <View style={styles.statCard}>
                    <Text style={styles.statNumber}>
                      {estadisticas.personalActivo}/{estadisticas.totalPersonal}
                    </Text>
                    <Text style={styles.statLabel}>Personal Activo</Text>
                    <Text style={styles.statPercent}>
                      {estadisticas.porcentajePersonalActivo}%
                    </Text>
                  </View>
                </View>
              </ScrollView>
            </View>

            <View style={styles.menuSection}>
              <Text style={styles.sectionTitle}>Navegación del Sistema</Text>
              <FlatList
                data={menuOpciones}
                renderItem={renderMenuItem}
                keyExtractor={(item, index) => index.toString()}
              />
            </View>
          </>
        ) : (
          <>
            {reportesDetallados && (
              <>
                <View style={[styles.statsSection, { paddingHorizontal: 24 }]}>
                  <Text style={styles.sectionTitle}>Resumen de Ventas</Text>
                  <View style={styles.resumenContainer}>
                    <View style={styles.resumenCard}>
                      <Text style={[styles.resumenNumber, { fontSize: 24 }]}>
                        ${reportesDetallados.totalRecaudado}
                      </Text>
                      <Text style={[styles.resumenLabel, { fontSize: 16 }]}>Total Recaudado</Text>
                    </View>
                    <View style={styles.resumenCard}>
                      <Text style={[styles.resumenNumber, { fontSize: 24 }]}>
                        {reportesDetallados.totalFacturas}
                      </Text>
                      <Text style={[styles.resumenLabel, { fontSize: 16 }]}>Total Facturas</Text>
                    </View>
                    <View style={styles.resumenCard}>
                      <Text style={[styles.resumenNumber, { fontSize: 24 }]}>
                        ${reportesDetallados.totalPropina}
                      </Text>
                      <Text style={[styles.resumenLabel, { fontSize: 16 }]}>Total Propina</Text>
                    </View>
                  </View>
                </View>

                <View style={{ paddingHorizontal: 24 }}>
                  {renderMetodosPago()}
                  {renderProductosMasVendidos()}
                  {renderVentasPorHora()}
                </View>
              </>
            )}
          </>
        )}
        {/* LOGOUT BUTTON */}
        <View style={styles.logoutContainer}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* MODAL HISTORIAL */}
      <Modal
        visible={modalHistorial}
        animationType="slide"
        transparent
        onRequestClose={() => setModalHistorial(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>🧾 Historial de Facturas</Text>

            <FlatList
              data={historialFacturas}
              keyExtractor={(item) => item.id}
              style={styles.historialList}
              renderItem={({ item }) => (
                <View style={styles.facturaCard}>
                  <View style={styles.facturaHeader}>
                    <Text style={styles.facturaMesa}>
                      Mesa {item.mesas?.numero}
                    </Text>
                    <Text style={styles.facturaFecha}>
                      {new Date(item.fecha_creacion).toLocaleDateString(
                        "es-AR"
                      )}
                    </Text>
                  </View>
                  <View style={styles.facturaDetalles}>
                    <Text style={styles.facturaMozo}>
                      Mozo: {item.empleados?.nombre}
                    </Text>
                    <Text style={styles.facturaMetodo}>
                      {item.metodo_pago === "efectivo"
                        ? "💵 Efectivo"
                        : item.metodo_pago === "tarjeta"
                        ? "💳 Tarjeta"
                        : "📲 Transferencia"}
                    </Text>
                    <Text style={styles.facturaTotal}>
                      Total: ${item.total}
                    </Text>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <View style={styles.emptyHistorial}>
                  <Text style={styles.emptyHistorialText}>
                    No hay facturas en el historial
                  </Text>
                </View>
              }
            />

            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={() => setModalHistorial(false)}
            >
              <Text style={styles.modalButtonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
  },
  loadingText: { marginTop: 20, fontSize: 16, color: "#666" },
  header: {
    backgroundColor: "#343a40",
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  title: { fontSize: 28, fontWeight: "bold", color: "white", marginBottom: 5 },
  subtitle: { fontSize: 16, color: "rgba(255,255,255,0.8)" },
  tabsContainer: {
    flexDirection: "row",
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  tab: { flex: 1, paddingVertical: 15, alignItems: "center" },
  tabActive: { borderBottomWidth: 3, borderBottomColor: "#667eea" },
  tabText: { fontSize: 16, fontWeight: "600", color: "#666" },
  tabTextActive: { color: "#667eea", fontWeight: "bold" },
  statsSection: { 
    backgroundColor: "white", 
    paddingVertical: 20,
    marginBottom: 10
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
    marginTop: 10,
  },
  statsScroll: { paddingLeft: 15 },
  statsContainer: { flexDirection: "row", paddingRight: 15 },
  statCard: {
    backgroundColor: "#667eea",
    padding: 20,
    borderRadius: 15,
    marginRight: 12,
    minWidth: 140,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: "white",
    fontWeight: "600",
    textAlign: "center",
  },
  statSubLabel: { fontSize: 12, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  statPercent: {
    fontSize: 16,
    color: "white",
    fontWeight: "bold",
    marginTop: 5,
  },
  menuSection: { padding: 20, backgroundColor: "#f8f9fa" },
  menuButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderRadius: 15,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  menuButtonContent: { flex: 1 },
  menuButtonTitle: { fontSize: 18, fontWeight: "bold", color: "white" },
  menuButtonDescription: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    marginTop: 5,
  },
  menuArrow: {
    fontSize: 22,
    color: "white",
    fontWeight: "bold",
    marginLeft: 10,
  },
  logoutContainer: {
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  logoutButton: {
    backgroundColor: "#dc3545",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  logoutText: { 
    color: "white", 
    fontSize: 16, 
    fontWeight: "bold" 
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    width: "90%",
    borderRadius: 15,
    padding: 20,
    maxHeight: "80%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 15,
    textAlign: "center",
  },
  modalButton: {
    backgroundColor: "#667eea",
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 15,
  },
  cancelButton: { backgroundColor: "#6c757d" },
  modalButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 16,
  },
  facturaCard: {
    backgroundColor: "#f1f3f5",
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  facturaHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  facturaMesa: { fontSize: 16, fontWeight: "bold", color: "#333" },
  facturaFecha: { fontSize: 13, color: "#777" },
  facturaDetalles: { flexDirection: "row", justifyContent: "space-between" },
  facturaMozo: { fontSize: 13, color: "#444" },
  facturaMetodo: { fontSize: 13, color: "#444" },
  facturaTotal: { fontSize: 13, fontWeight: "bold", color: "#000" },
  emptyHistorial: { alignItems: "center", marginVertical: 20 },
  emptyHistorialText: { color: "#666" },
  metodoItem: { flexDirection: "row", alignItems: "center", marginVertical: 6 },
  metodoNombre: { flex: 1, fontSize: 16, color: "#333", fontWeight: "500" },
  metodoBarraContainer: {
    flex: 3,
    backgroundColor: "#e9ecef",
    height: 12,
    borderRadius: 6,
    marginHorizontal: 15,
  },
  metodoBarra: { backgroundColor: "#667eea", height: 12, borderRadius: 6 },
  metodoPorcentaje: {
    width: 70,
    textAlign: "right",
    fontSize: 15,
    color: "#555",
    fontWeight: "500"
  },
  productoItem: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 8,
    paddingVertical: 4,
  },
  productoPosicion: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    width: 30,
  },
  productoInfo: { flex: 1 },
  productoNombre: { fontSize: 16, fontWeight: "600", color: "#333" },
  productoDetalles: { fontSize: 14, color: "#555", marginTop: 2 },
  horaItem: { flexDirection: "row", alignItems: "center", marginVertical: 8 },
  horaTexto: { width: 70, fontSize: 15, color: "#333", fontWeight: "500" },
  horaBarraContainer: {
    flex: 1,
    backgroundColor: "#e9ecef",
    height: 12,
    borderRadius: 6,
    marginHorizontal: 15,
  },
  horaBarra: { backgroundColor: "#28a745", height: 10, borderRadius: 5 },
  horaCantidad: { width: 30, textAlign: "right", fontSize: 12, color: "#555" },
});