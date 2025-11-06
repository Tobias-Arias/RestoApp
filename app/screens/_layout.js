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

      {/* MOZO Y COCINERO - SIN HEADER */}
      <Stack.Screen name="MozoScreen" options={{ headerShown: false }} />
      <Stack.Screen name="CocineroScreen" options={{ headerShown: false }} />
    </Stack>
  );
}