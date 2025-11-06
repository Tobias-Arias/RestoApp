import { Stack } from 'expo-router';

export default function ScreensLayout() {
  return (
    <Stack>
      {/* PANTALLAS DEL GERENTE - CON HEADER */}
      <Stack.Screen 
        name="GerenteScreen" 
        options={{ 
          headerShown: true,
          title: 'Dashboard Gerente',
          headerStyle: { backgroundColor: '#667eea' },
          headerTintColor: '#fff',
        }} 
      />
      <Stack.Screen 
        name="PersonalScreen" 
        options={{ 
          headerShown: true,
          title: 'Gestión de Personal',
          headerStyle: { backgroundColor: '#667eea' },
          headerTintColor: '#fff',
        }} 
      />
      <Stack.Screen 
        name="MenuScreen" 
        options={{ 
          headerShown: true,
          title: 'Gestión de Menú',
          headerStyle: { backgroundColor: '#667eea' },
          headerTintColor: '#fff',
        }} 
      />

      {/* Login - estilo custom para tema oscuro */}
      <Stack.Screen
        name="LoginScreen"
        options={{
          headerShown: true,
          title: 'Iniciar sesión',
          headerStyle: { backgroundColor: '#121212' },
          headerTintColor: '#fff',
          headerTitleAlign: 'center',
        }}
      />

      {/* MOZO Y COCINERO - CON HEADER Y FLECHA DE RETORNO */}
      <Stack.Screen 
        name="MozoScreen" 
        options={{ 
          headerShown: true,
          title: 'Vista Mozo',
          headerStyle: { backgroundColor: '#28a745' },
          headerTintColor: '#fff',
        }} 
      />
      <Stack.Screen 
        name="CocineroScreen" 
        options={{ 
          headerShown: true,
          title: 'Vista Cocina',
          headerStyle: { backgroundColor: '#dc3545' },
          headerTintColor: '#fff',
        }} 
      />
    </Stack>
  );
}