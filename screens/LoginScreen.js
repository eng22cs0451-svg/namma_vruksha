import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
  Dimensions,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  
  // Validation states
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [fullNameError, setFullNameError] = useState('');
  const [isEmailValid, setIsEmailValid] = useState(false);
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const formAnim = useRef(new Animated.Value(0)).current;

  // Animation effects
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    Animated.timing(formAnim, {
      toValue: isSignUp ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isSignUp]);

  // Validation functions
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(email);
    setIsEmailValid(isValid);
    
    if (!email) {
      setEmailError('Email is required');
    } else if (!isValid) {
      setEmailError('Please enter a valid email address');
    } else {
      setEmailError('');
    }
    return isValid;
  };

  const validatePassword = (password) => {
    const minLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    
    const isValid = minLength && hasUppercase && hasLowercase && hasNumbers;
    setIsPasswordValid(isValid);
    
    if (!password) {
      setPasswordError('Password is required');
    } else if (!minLength) {
      setPasswordError('Password must be at least 8 characters');
    } else if (!hasUppercase || !hasLowercase) {
      setPasswordError('Password must contain uppercase and lowercase letters');
    } else if (!hasNumbers) {
      setPasswordError('Password must contain at least one number');
    } else {
      setPasswordError('');
    }
    return isValid;
  };

  const validateConfirmPassword = (confirmPass) => {
    const isValid = confirmPass === password;
    if (!confirmPass) {
      setConfirmPasswordError('Please confirm your password');
    } else if (!isValid) {
      setConfirmPasswordError('Passwords do not match');
    } else {
      setConfirmPasswordError('');
    }
    return isValid;
  };

  const validateFullName = (name) => {
    const isValid = name.trim().length >= 2;
    if (!name.trim()) {
      setFullNameError('Full name is required');
    } else if (!isValid) {
      setFullNameError('Name must be at least 2 characters');
    } else {
      setFullNameError('');
    }
    return isValid;
  };

  const handleEmailChange = (text) => {
    setEmail(text);
    if (text) validateEmail(text);
  };

  const handlePasswordChange = (text) => {
    setPassword(text);
    if (text) validatePassword(text);
    if (confirmPassword) validateConfirmPassword(confirmPassword);
  };

  const handleConfirmPasswordChange = (text) => {
    setConfirmPassword(text);
    if (text) validateConfirmPassword(text);
  };

  const handleFullNameChange = (text) => {
    setFullName(text);
    if (text) validateFullName(text);
  };

  const isFormValid = () => {
    // Check validation without triggering state updates
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const emailValid = emailRegex.test(email);
    
    const minLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const passwordValid = minLength && hasUppercase && hasLowercase && hasNumbers;
    
    const nameValid = isSignUp ? fullName.trim().length >= 2 : true;
    const confirmValid = isSignUp ? confirmPassword === password : true;
    
    return emailValid && passwordValid && nameValid && confirmValid;
  };

  const handleAuth = async () => {
    // Validate form with state updates
    const emailValid = validateEmail(email);
    const passwordValid = validatePassword(password);
    const nameValid = isSignUp ? validateFullName(fullName) : true;
    const confirmValid = isSignUp ? validateConfirmPassword(confirmPassword) : true;
    
    if (!emailValid || !passwordValid || !nameValid || !confirmValid) {
      Alert.alert(
        'Form Incomplete', 
        'Please fix the errors above and try again.',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    setLoading(true);
    
    try {
      const { authService } = require('../services/supabase');
      
      let result;
      if (isSignUp) {
        result = await authService.signUp(email, password, {
          full_name: fullName.trim(),
        });
        
        if (result.data && !result.error) {
          Alert.alert(
            'Account Created! 🎉', 
            'Please check your email to verify your account before signing in.',
            [{ text: 'OK', style: 'default' }]
          );
          setIsSignUp(false); // Switch to sign in mode
        }
      } else {
        result = await authService.signIn(email, password);
        
        if (result.data && !result.error) {
          // Success will be handled by App.js auth state change
          console.log('Sign in successful');
        }
      }

      if (result.error) {
        throw new Error(result.error.message);
      }
      
    } catch (error) {
      let errorMessage = 'Authentication failed. Please try again.';
      
      if (error.message.includes('Invalid login credentials')) {
        errorMessage = 'Invalid email or password. Please check your credentials and try again.';
      } else if (error.message.includes('Email not confirmed')) {
        errorMessage = 'Please check your email and click the verification link before signing in.';
      } else if (error.message.includes('User already registered')) {
        errorMessage = 'An account with this email already exists. Please sign in instead.';
      } else if (error.message.includes('Password should be at least 6 characters')) {
        errorMessage = 'Password must be at least 6 characters long.';
      }
      
      Alert.alert('Authentication Error', errorMessage, [{ text: 'OK', style: 'default' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleModeSwitch = () => {
    setIsSignUp(!isSignUp);
    // Clear form errors when switching modes
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setFullNameError('');
    setConfirmPassword('');
    setFullName('');
  };

  const renderInputField = (
    iconName, 
    placeholder, 
    value, 
    onChangeText, 
    error, 
    isValid, 
    secureTextEntry = false, 
    showPasswordToggle = false,
    keyboardType = 'default'
  ) => (
    <View style={styles.inputWrapper}>
      <View style={[
        styles.inputContainer, 
        error ? styles.inputError : (isValid && value ? styles.inputSuccess : {})
      ]}>
        <MaterialIcons 
          name={iconName} 
          size={20} 
          color={error ? '#ef4444' : (isValid && value ? '#22c55e' : '#6b7280')} 
          style={styles.inputIcon} 
        />
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={secureTextEntry}
          accessibilityLabel={placeholder}
          accessibilityHint={`Enter your ${placeholder.toLowerCase()}`}
        />
        {showPasswordToggle && (
          <TouchableOpacity
            onPress={() => secureTextEntry ? setShowPassword(!showPassword) : setShowConfirmPassword(!showConfirmPassword)}
            style={styles.passwordToggle}
            accessibilityLabel={secureTextEntry ? "Show password" : "Hide password"}
          >
            <MaterialIcons 
              name={secureTextEntry ? "visibility" : "visibility-off"} 
              size={20} 
              color="#6b7280" 
            />
          </TouchableOpacity>
        )}
        {isValid && value && !error && (
          <MaterialIcons name="check-circle" size={20} color="#22c55e" style={styles.validIcon} />
        )}
      </View>
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : null}
    </View>
  );

  const getPasswordStrength = () => {
    if (!password) return { strength: 0, label: '', color: '#e5e7eb' };
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength++;
    
    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#059669'];
    
    return {
      strength: (strength / 5) * 100,
      label: labels[strength - 1] || 'Very Weak',
      color: colors[strength - 1] || '#ef4444'
    };
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View 
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }
            ]}
          >
            {/* Header */}
            <View style={styles.header}>
              <Animated.Text style={[styles.headerIcon, { opacity: fadeAnim }]}>🌳</Animated.Text>
              <Text style={styles.headerTitle}>Tree Monitor</Text>
              <Text style={styles.headerSubtitle}>Bengaluru</Text>
              <Text style={styles.welcomeText}>
                {isSignUp ? 'Join our community of tree guardians' : 'Welcome back, tree guardian!'}
              </Text>
            </View>

            {/* Form */}
            <Animated.View style={[styles.form, { minHeight: formAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [300, 450]
            })}]}>
              {/* Sign Up specific fields */}
              {isSignUp && (
                <Animated.View style={{ opacity: formAnim }}>
                  {renderInputField(
                    'person',
                    'Full Name',
                    fullName,
                    handleFullNameChange,
                    fullNameError,
                    fullName.trim().length >= 2,
                    false,
                    false,
                    'default'
                  )}
                </Animated.View>
              )}

              {/* Email field */}
              {renderInputField(
                'email',
                'Email Address',
                email,
                handleEmailChange,
                emailError,
                isEmailValid,
                false,
                false,
                'email-address'
              )}

              {/* Password field */}
              {renderInputField(
                'lock',
                'Password',
                password,
                handlePasswordChange,
                passwordError,
                isPasswordValid,
                !showPassword,
                true
              )}

              {/* Password strength indicator for sign up */}
              {isSignUp && password && (
                <Animated.View style={[styles.passwordStrength, { opacity: formAnim }]}>
                  <View style={styles.strengthBar}>
                    <View 
                      style={[
                        styles.strengthFill, 
                        { 
                          width: `${getPasswordStrength().strength}%`,
                          backgroundColor: getPasswordStrength().color
                        }
                      ]} 
                    />
                  </View>
                  <Text style={[styles.strengthLabel, { color: getPasswordStrength().color }]}>
                    {getPasswordStrength().label}
                  </Text>
                </Animated.View>
              )}

              {/* Confirm Password field for sign up */}
              {isSignUp && (
                <Animated.View style={{ opacity: formAnim }}>
                  {renderInputField(
                    'lock-outline',
                    'Confirm Password',
                    confirmPassword,
                    handleConfirmPasswordChange,
                    confirmPasswordError,
                    confirmPassword === password && password.length > 0,
                    !showConfirmPassword,
                    true
                  )}
                </Animated.View>
              )}

              {/* Remember Me for Sign In */}
              {!isSignUp && (
                <TouchableOpacity 
                  style={styles.rememberMeContainer}
                  onPress={() => setRememberMe(!rememberMe)}
                  accessibilityLabel="Remember me checkbox"
                >
                  <MaterialIcons 
                    name={rememberMe ? "check-box" : "check-box-outline-blank"} 
                    size={20} 
                    color="#22c55e" 
                  />
                  <Text style={styles.rememberMeText}>Remember me</Text>
                </TouchableOpacity>
              )}

              {/* Auth Button */}
              <TouchableOpacity
                style={[
                  styles.authButton, 
                  loading && styles.authButtonDisabled,
                  !isFormValid() && styles.authButtonInvalid
                ]}
                onPress={handleAuth}
                disabled={loading}
                accessibilityLabel={isSignUp ? "Create account" : "Sign in"}
              >
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={styles.authButtonText}>
                      {isSignUp ? 'Creating Account...' : 'Signing In...'}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.authButtonText}>
                    {isSignUp ? 'Create Account' : 'Sign In'}
                  </Text>
                )}
              </TouchableOpacity>

              {/* Switch Mode Button */}
              <TouchableOpacity
                style={styles.switchButton}
                onPress={handleModeSwitch}
                accessibilityLabel={isSignUp ? "Switch to sign in" : "Switch to sign up"}
              >
                <Text style={styles.switchButtonText}>
                  {isSignUp
                    ? 'Already have an account? Sign In'
                    : "Don't have an account? Sign Up"}
                </Text>
              </TouchableOpacity>

              {/* Forgot Password for Sign In */}
              {!isSignUp && (
                <TouchableOpacity 
                  style={styles.forgotPasswordButton}
                  onPress={() => navigation.navigate('ForgotPassword')}
                >
                  <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                </TouchableOpacity>
              )}
            </Animated.View>

            {/* Features */}
            <View style={styles.features}>
              <Text style={styles.featuresTitle}>What you can do:</Text>
              <View style={styles.featuresList}>
                <View style={styles.featureItem}>
                  <View style={styles.featureIconContainer}>
                    <Text style={styles.featureIcon}>🗺️</Text>
                  </View>
                  <Text style={styles.featureText}>View interactive tree map with real-time health data</Text>
                </View>
                <View style={styles.featureItem}>
                  <View style={styles.featureIconContainer}>
                    <Text style={styles.featureIcon}>📍</Text>
                  </View>
                  <Text style={styles.featureText}>Report tree issues with photos and location</Text>
                </View>
                <View style={styles.featureItem}>
                  <View style={styles.featureIconContainer}>
                    <Text style={styles.featureIcon}>🌱</Text>
                  </View>
                  <Text style={styles.featureText}>Suggest new plantation sites in your area</Text>
                </View>
                <View style={styles.featureItem}>
                  <View style={styles.featureIconContainer}>
                    <Text style={styles.featureIcon}>📊</Text>
                  </View>
                  <Text style={styles.featureText}>Track your contributions and impact</Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    minHeight: height,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 20 : 40,
    paddingBottom: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    paddingTop: 20,
  },
  headerIcon: {
    fontSize: 60,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 18,
    color: '#22c55e',
    fontWeight: '600',
    marginBottom: 8,
  },
  welcomeText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  form: {
    marginBottom: 30,
  },
  inputWrapper: {
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inputError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  inputSuccess: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: '#1f2937',
    fontWeight: '400',
  },
  passwordToggle: {
    padding: 4,
    marginLeft: 8,
  },
  validIcon: {
    marginLeft: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 16,
    fontWeight: '500',
  },
  passwordStrength: {
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  strengthBar: {
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    marginBottom: 4,
  },
  strengthFill: {
    height: '100%',
    borderRadius: 2,
    transition: 'width 0.3s ease',
  },
  strengthLabel: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'right',
  },
  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  rememberMeText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  authButton: {
    backgroundColor: '#22c55e',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  authButtonDisabled: {
    backgroundColor: '#9ca3af',
    shadowOpacity: 0,
    elevation: 0,
  },
  authButtonInvalid: {
    backgroundColor: '#d1d5db',
    shadowOpacity: 0,
    elevation: 0,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  switchButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  switchButtonText: {
    color: '#22c55e',
    fontSize: 14,
    fontWeight: '600',
  },
  forgotPasswordButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  forgotPasswordText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  features: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  featuresList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  featureIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0fdf4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  featureIcon: {
    fontSize: 20,
  },
  featureText: {
    flex: 1,
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    fontWeight: '500',
  },
});
