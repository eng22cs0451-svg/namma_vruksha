import React, { useState, useRef, useEffect } from 'react';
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

export default function ResetPasswordScreen({ navigation, route }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  
  // Get access token from route params (from deep link)
  const { accessToken } = route.params || {};
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Animation effects
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Check if we have access token
  useEffect(() => {
    if (!accessToken) {
      Alert.alert(
        'Invalid Link',
        'This password reset link is invalid or has expired. Please request a new one.',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('Login'),
          },
        ]
      );
    }
  }, [accessToken]);

  // Password validation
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

  const handlePasswordChange = (text) => {
    setPassword(text);
    if (text) validatePassword(text);
    if (confirmPassword) validateConfirmPassword(confirmPassword);
  };

  const handleConfirmPasswordChange = (text) => {
    setConfirmPassword(text);
    if (text) validateConfirmPassword(text);
  };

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

  const handleResetPassword = async () => {
    // Validate form
    const passwordValid = validatePassword(password);
    const confirmValid = validateConfirmPassword(confirmPassword);
    
    if (!passwordValid || !confirmValid) {
      Alert.alert(
        'Form Incomplete', 
        'Please fix the errors above and try again.',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    if (!accessToken) {
      Alert.alert(
        'Invalid Link',
        'This password reset link is invalid. Please request a new one.',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    setLoading(true);
    
    try {
      const { authService } = require('../services/supabase');
      
      const result = await authService.updatePassword(password, accessToken);
      
      if (result.error) {
        throw new Error(result.error.message);
      }
      
      // Success - show success message
      setResetSuccess(true);
      
    } catch (error) {
      let errorMessage = 'Failed to reset password. Please try again.';
      
      if (error.message.includes('expired')) {
        errorMessage = 'This reset link has expired. Please request a new one.';
      } else if (error.message.includes('invalid')) {
        errorMessage = 'This reset link is invalid. Please request a new one.';
      } else if (error.message.includes('Password should be at least 6 characters')) {
        errorMessage = 'Password must be at least 6 characters long.';
      }
      
      Alert.alert('Reset Password Failed', errorMessage, [{ text: 'OK', style: 'default' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleGoToLogin = () => {
    navigation.navigate('Login');
  };

  if (resetSuccess) {
    return (
      <SafeAreaView style={styles.container}>
        <Animated.View 
          style={[
            styles.successContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          <View style={styles.successIconContainer}>
            <MaterialIcons name="check-circle" size={80} color="#22c55e" />
          </View>
          
          <Text style={styles.successTitle}>Password Reset Successfully!</Text>
          
          <Text style={styles.successMessage}>
            Your password has been reset successfully. You can now sign in with your new password.
          </Text>
          
          <View style={styles.successCheckContainer}>
            <MaterialIcons name="verified-user" size={40} color="#22c55e" />
            <Text style={styles.successCheckText}>Your account is secure</Text>
          </View>
          
          <TouchableOpacity
            style={styles.loginButton}
            onPress={handleGoToLogin}
          >
            <Text style={styles.loginButtonText}>Sign In Now</Text>
            <MaterialIcons name="arrow-forward" size={20} color="white" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
          
          <Text style={styles.tipText}>
            💡 Tip: Use a strong, unique password and consider using a password manager.
          </Text>
        </Animated.View>
      </SafeAreaView>
    );
  }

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
              <View style={styles.lockIconContainer}>
                <MaterialIcons name="lock-outline" size={60} color="#22c55e" />
              </View>
              <Text style={styles.headerTitle}>Reset Your Password</Text>
              <Text style={styles.headerSubtitle}>
                Create a strong, unique password to secure your account.
              </Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
              {/* Password Input */}
              <View style={styles.inputWrapper}>
                <View style={[
                  styles.inputContainer, 
                  passwordError ? styles.inputError : (isPasswordValid && password ? styles.inputSuccess : {})
                ]}>
                  <MaterialIcons 
                    name="lock" 
                    size={20} 
                    color={passwordError ? '#ef4444' : (isPasswordValid && password ? '#22c55e' : '#6b7280')} 
                    style={styles.inputIcon} 
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="New Password"
                    placeholderTextColor="#9ca3af"
                    value={password}
                    onChangeText={handlePasswordChange}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoFocus={true}
                    accessibilityLabel="New password input"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.passwordToggle}
                  >
                    <MaterialIcons 
                      name={showPassword ? "visibility-off" : "visibility"} 
                      size={20} 
                      color="#6b7280" 
                    />
                  </TouchableOpacity>
                  {isPasswordValid && password && !passwordError && (
                    <MaterialIcons name="check-circle" size={20} color="#22c55e" style={styles.validIcon} />
                  )}
                </View>
                {passwordError ? (
                  <Text style={styles.errorText}>{passwordError}</Text>
                ) : null}
              </View>

              {/* Password Strength Indicator */}
              {password && (
                <View style={styles.passwordStrength}>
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
                </View>
              )}

              {/* Confirm Password Input */}
              <View style={styles.inputWrapper}>
                <View style={[
                  styles.inputContainer, 
                  confirmPasswordError ? styles.inputError : (confirmPassword === password && password.length > 0 ? styles.inputSuccess : {})
                ]}>
                  <MaterialIcons 
                    name="lock-outline" 
                    size={20} 
                    color={confirmPasswordError ? '#ef4444' : (confirmPassword === password && password.length > 0 ? '#22c55e' : '#6b7280')} 
                    style={styles.inputIcon} 
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Confirm New Password"
                    placeholderTextColor="#9ca3af"
                    value={confirmPassword}
                    onChangeText={handleConfirmPasswordChange}
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    accessibilityLabel="Confirm password input"
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.passwordToggle}
                  >
                    <MaterialIcons 
                      name={showConfirmPassword ? "visibility-off" : "visibility"} 
                      size={20} 
                      color="#6b7280" 
                    />
                  </TouchableOpacity>
                  {confirmPassword === password && password.length > 0 && !confirmPasswordError && (
                    <MaterialIcons name="check-circle" size={20} color="#22c55e" style={styles.validIcon} />
                  )}
                </View>
                {confirmPasswordError ? (
                  <Text style={styles.errorText}>{confirmPasswordError}</Text>
                ) : null}
              </View>

              {/* Requirements */}
              <View style={styles.requirementsContainer}>
                <Text style={styles.requirementsTitle}>Password Requirements:</Text>
                <View style={styles.requirementItem}>
                  <MaterialIcons 
                    name={password.length >= 8 ? "check-circle" : "radio-button-unchecked"} 
                    size={16} 
                    color={password.length >= 8 ? "#22c55e" : "#9ca3af"} 
                  />
                  <Text style={[styles.requirementText, password.length >= 8 && styles.requirementMet]}>
                    At least 8 characters
                  </Text>
                </View>
                <View style={styles.requirementItem}>
                  <MaterialIcons 
                    name={/[A-Z]/.test(password) && /[a-z]/.test(password) ? "check-circle" : "radio-button-unchecked"} 
                    size={16} 
                    color={/[A-Z]/.test(password) && /[a-z]/.test(password) ? "#22c55e" : "#9ca3af"} 
                  />
                  <Text style={[styles.requirementText, /[A-Z]/.test(password) && /[a-z]/.test(password) && styles.requirementMet]}>
                    Uppercase and lowercase letters
                  </Text>
                </View>
                <View style={styles.requirementItem}>
                  <MaterialIcons 
                    name={/\d/.test(password) ? "check-circle" : "radio-button-unchecked"} 
                    size={16} 
                    color={/\d/.test(password) ? "#22c55e" : "#9ca3af"} 
                  />
                  <Text style={[styles.requirementText, /\d/.test(password) && styles.requirementMet]}>
                    At least one number
                  </Text>
                </View>
              </View>

              {/* Reset Button */}
              <TouchableOpacity
                style={[
                  styles.resetButton, 
                  loading && styles.resetButtonDisabled,
                  (!isPasswordValid || password !== confirmPassword) && styles.resetButtonInvalid
                ]}
                onPress={handleResetPassword}
                disabled={loading || !isPasswordValid || password !== confirmPassword}
              >
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={styles.resetButtonText}>Resetting Password...</Text>
                  </View>
                ) : (
                  <>
                    <MaterialIcons name="lock-reset" size={20} color="white" style={{ marginRight: 8 }} />
                    <Text style={styles.resetButtonText}>Reset Password</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Cancel Button */}
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleGoToLogin}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>

            {/* Security Notice */}
            <View style={styles.securityNotice}>
              <MaterialIcons name="security" size={20} color="#22c55e" />
              <Text style={styles.securityText}>
                After resetting your password, you'll need to sign in again with your new credentials.
              </Text>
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
  lockIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0fdf4',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  form: {
    marginBottom: 24,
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
    marginBottom: 20,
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
  },
  strengthLabel: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'right',
  },
  requirementsContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  requirementsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  requirementText: {
    fontSize: 13,
    color: '#9ca3af',
    marginLeft: 8,
  },
  requirementMet: {
    color: '#22c55e',
    fontWeight: '500',
  },
  resetButton: {
    backgroundColor: '#22c55e',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 12,
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  resetButtonDisabled: {
    backgroundColor: '#9ca3af',
    shadowOpacity: 0,
    elevation: 0,
  },
  resetButtonInvalid: {
    backgroundColor: '#d1d5db',
    shadowOpacity: 0,
    elevation: 0,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resetButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#86efac',
  },
  securityText: {
    flex: 1,
    fontSize: 13,
    color: '#166534',
    marginLeft: 12,
    lineHeight: 18,
  },
  // Success Screen Styles
  successContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f0fdf4',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
    lineHeight: 24,
  },
  successCheckContainer: {
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    marginBottom: 32,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  successCheckText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#22c55e',
    marginTop: 12,
  },
  loginButton: {
    backgroundColor: '#22c55e',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 48,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    width: '100%',
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  tipText: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 24,
    paddingHorizontal: 20,
    lineHeight: 20,
  },
});

