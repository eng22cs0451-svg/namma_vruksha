import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, Linking } from 'react-native';
import * as Constants from 'expo-constants';

// Screens
import SplashScreen from './screens/SplashScreen';
import LoginScreen from './screens/LoginScreen';
import ForgotPasswordScreen from './screens/ForgotPasswordScreen';
import ResetPasswordScreen from './screens/ResetPasswordScreen';
import HomeMapScreen from './screens/HomeMapScreen';
import TreeDetailScreen from './screens/TreeDetailScreen';
import ReportIssueScreen from './screens/ReportIssueScreen';
import SuggestPlantationScreen from './screens/SuggestPlantationScreen';
import MyReportsScreen from './screens/MyReportsScreen';
import ReportDetailScreen from './screens/ReportDetailScreen';
import ProfileScreen from './screens/ProfileScreen';
import TestIcons from './TestIcons'; // Icon test screen

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Home Stack Navigator
function HomeStackNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="HomeMap" 
        component={HomeMapScreen} 
        options={{ headerShown: false }} 
      />
      <Stack.Screen 
        name="TreeDetail" 
        component={TreeDetailScreen}
        options={{ title: 'Tree Details' }}
      />
      <Stack.Screen 
        name="SuggestPlantation" 
        component={SuggestPlantationScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

// Reports Stack Navigator
function ReportsStackNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="ReportIssue" 
        component={ReportIssueScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

// My Reports Stack Navigator
function MyReportsStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerBackTitleVisible: false,
      }}
    >
      <Stack.Screen 
        name="MyReportsList" 
        component={MyReportsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="ReportDetail" 
        component={ReportDetailScreen}
        options={({ route, navigation }) => {
          const { reportType } = route.params || {};
          const title = reportType === 'issue' ? 'Issue Report' : 'Plantation Report';
          return {
            title: title,
            headerShown: true,
            headerStyle: {
              backgroundColor: '#22c55e',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
            headerBackTitleVisible: false,
            headerBackTitle: '',
          };
        }}
      />
    </Stack.Navigator>
  );
}

// Main Tab Navigator
function MainTabNavigator() {
  let insets;
  try {
    insets = useSafeAreaInsets();
  } catch (error) {
    // Fallback for when SafeAreaProvider is not available
    insets = { bottom: Platform.OS === 'ios' ? 34 : 0, top: 0, left: 0, right: 0 };
  }
  
  const bottomPadding = Math.max(insets.bottom, 8);
  const tabBarHeight = 60 + bottomPadding;
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = 'map';
          } else if (route.name === 'Reports') {
            iconName = 'report-problem';
          } else if (route.name === 'MyReports') {
            iconName = 'history';
          } else if (route.name === 'Profile') {
            iconName = 'account-circle';
          }

          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#22c55e',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          backgroundColor: 'white',
          borderTopWidth: 1,
          borderTopColor: '#e5e7eb',
          paddingBottom: bottomPadding,
          paddingTop: 8,
          height: tabBarHeight,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
          marginTop: 4,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeStackNavigator}
        options={{ tabBarLabel: 'Map' }}
      />
      <Tab.Screen 
        name="Reports" 
        component={ReportsStackNavigator}
        options={{ tabBarLabel: 'Report' }}
      />
      <Tab.Screen 
        name="MyReports" 
        component={MyReportsStackNavigator}
        options={{ tabBarLabel: 'My Reports' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

// Main App Component
export default function App() {
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const [user, setUser] = React.useState(null);

  // 🧪 TEST MODE: Uncomment the line below to see icon test screen
  // return <TestIcons />;

  // Deep linking configuration
  const linking = {
    prefixes: [
      'namma-vriksha://',
      'https://namma-vriksha.netlify.app',
      'exp://127.0.0.1:19000', // For development
    ],
    config: {
      screens: {
        Main: {
          screens: {
            Home: 'home',
            Reports: 'reports',
            MyReports: 'my-reports',
            Profile: 'profile',
          },
        },
        Login: 'login',
        ForgotPassword: 'forgot-password',
        ResetPassword: {
          path: 'reset-password',
          parse: {
            accessToken: (token) => token,
          },
        },
      },
    },
  };

  React.useEffect(() => {
    const { authService } = require('./services/supabase');
    
    // Check initial auth state
    const checkAuthState = async () => {
      try {
        const { data: { session } } = await authService.getSession();
        setIsAuthenticated(!!session);
        setUser(session?.user || null);
      } catch (error) {
        console.error('Error checking auth state:', error);
      } finally {
        // Add splash screen delay
        setTimeout(() => {
          setIsLoading(false);
        }, 2000);
      }
    };

    checkAuthState();

    // Listen for auth changes
    const { data: { subscription } } = authService.onAuthStateChange((event, session) => {
      setIsAuthenticated(!!session);
      setUser(session?.user || null);
      
      if (event === 'SIGNED_OUT') {
        setIsAuthenticated(false);
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (isLoading) {
    return <SplashScreen />;
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer linking={linking}>
        <StatusBar style="auto" />
        {isAuthenticated ? (
          <MainTabNavigator />
        ) : (
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
          </Stack.Navigator>
        )}
      </NavigationContainer>
    </SafeAreaProvider>
  );
}