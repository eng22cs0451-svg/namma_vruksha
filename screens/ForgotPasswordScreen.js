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

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [isEmailValid, setIsEmailValid] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  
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

  // Email validation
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

  const handleEmailChange = (text) => {
    setEmail(text);
    if (text) validateEmail(text);
  };

  const handleResetPassword = async () => {
    // Validate email
    const emailValid = validateEmail(email);
    
    if (!emailValid) {
      Alert.alert(
        'Invalid Email', 
        'Please enter a valid email address.',
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    setLoading(true);
    
    try {
      const { authService } = require('../services/supabase');
      
      const result = await authService.resetPasswordRequest(email);
      
      if (result.error) {
        throw new Error(result.error.message);
      }
      
      // Success - show email sent confirmation
      setEmailSent(true);
      
    } catch (error) {
      let errorMessage = 'Failed to send reset email. Please try again.';
      
      if (error.message.includes('User not found')) {
        errorMessage = 'No account found with this email address.';
      } else if (error.message.includes('rate limit')) {
        errorMessage = 'Too many requests. Please wait a few minutes and try again.';
      }
      
      Alert.alert('Reset Password Failed', errorMessage, [{ text: 'OK', style: 'default' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    navigation.goBack();
  };

  if (emailSent) {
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
            <MaterialIcons name="mark-email-read" size={80} color="#22c55e" />
          </View>
          
          <Text style={styles.successTitle}>Check Your Email!</Text>
          
          <Text style={styles.successMessage}>
            We've sent a password reset link to:
          </Text>
          
          <Text style={styles.emailText}>{email}</Text>
          
          <View style={styles.instructionsContainer}>
            <View style={styles.instructionItem}>
              <MaterialIcons name="check-circle" size={20} color="#22c55e" />
              <Text style={styles.instructionText}>Click the reset link in the email</Text>
            </View>
            <View style={styles.instructionItem}>
              <MaterialIcons name="check-circle" size={20} color="#22c55e" />
              <Text style={styles.instructionText}>Enter your new password</Text>
            </View>
            <View style={styles.instructionItem}>
              <MaterialIcons name="check-circle" size={20} color="#22c55e" />
              <Text style={styles.instructionText}>Sign in with your new password</Text>
            </View>
          </View>
          
          <Text style={styles.noteText}>
            Note: The link will expire in 60 minutes for security reasons.
          </Text>
          
          <Text style={styles.noteText}>
            Didn't receive the email? Check your spam folder or try again.
          </Text>
          
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBackToLogin}
          >
            <MaterialIcons name="arrow-back" size={20} color="white" />
            <Text style={styles.backButtonText}>Back to Sign In</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.resendButton}
            onPress={() => {
              setEmailSent(false);
              setEmail('');
            }}
          >
            <Text style={styles.resendButtonText}>Try Different Email</Text>
          </TouchableOpacity>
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
            {/* Back Button */}
            <TouchableOpacity 
              style={styles.backIconButton}
              onPress={handleBackToLogin}
            >
              <MaterialIcons name="arrow-back" size={24} color="#1f2937" />
            </TouchableOpacity>

            {/* Header */}
            <View style={styles.header}>
              <View style={styles.lockIconContainer}>
                <MaterialIcons name="lock-reset" size={60} color="#22c55e" />
              </View>
              <Text style={styles.headerTitle}>Forgot Password?</Text>
              <Text style={styles.headerSubtitle}>
                No worries! Enter your email address and we'll send you a link to reset your password.
              </Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
              {/* Email Input */}
              <View style={styles.inputWrapper}>
                <View style={[
                  styles.inputContainer, 
                  emailError ? styles.inputError : (isEmailValid && email ? styles.inputSuccess : {})
                ]}>
                  <MaterialIcons 
                    name="email" 
                    size={20} 
                    color={emailError ? '#ef4444' : (isEmailValid && email ? '#22c55e' : '#6b7280')} 
                    style={styles.inputIcon} 
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your email address"
                    placeholderTextColor="#9ca3af"
                    value={email}
                    onChangeText={handleEmailChange}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoFocus={true}
                    accessibilityLabel="Email address input"
                  />
                  {isEmailValid && email && !emailError && (
                    <MaterialIcons name="check-circle" size={20} color="#22c55e" style={styles.validIcon} />
                  )}
                </View>
                {emailError ? (
                  <Text style={styles.errorText}>{emailError}</Text>
                ) : null}
              </View>

              {/* Reset Button */}
              <TouchableOpacity
                style={[
                  styles.resetButton, 
                  loading && styles.resetButtonDisabled,
                  !isEmailValid && styles.resetButtonInvalid
                ]}
                onPress={handleResetPassword}
                disabled={loading || !isEmailValid}
              >
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={styles.resetButtonText}>Sending Reset Link...</Text>
                  </View>
                ) : (
                  <>
                    <MaterialIcons name="send" size={20} color="white" style={{ marginRight: 8 }} />
                    <Text style={styles.resetButtonText}>Send Reset Link</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Back to Login */}
              <TouchableOpacity
                style={styles.loginButton}
                onPress={handleBackToLogin}
              >
                <Text style={styles.loginButtonText}>
                  Remember your password? Sign In
                </Text>
              </TouchableOpacity>
            </View>

            {/* Help Section */}
            <View style={styles.helpSection}>
              <Text style={styles.helpTitle}>Need help?</Text>
              <View style={styles.helpItem}>
                <MaterialIcons name="help-outline" size={18} color="#6b7280" />
                <Text style={styles.helpText}>
                  Make sure you're using the email address you registered with
                </Text>
              </View>
              <View style={styles.helpItem}>
                <MaterialIcons name="help-outline" size={18} color="#6b7280" />
                <Text style={styles.helpText}>
                  Check your spam/junk folder if you don't receive the email
                </Text>
              </View>
              <View style={styles.helpItem}>
                <MaterialIcons name="help-outline" size={18} color="#6b7280" />
                <Text style={styles.helpText}>
                  The reset link will expire after 60 minutes
                </Text>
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
  backIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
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
    marginBottom: 30,
  },
  inputWrapper: {
    marginBottom: 24,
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
  resetButton: {
    backgroundColor: '#22c55e',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 16,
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
  loginButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  loginButtonText: {
    color: '#22c55e',
    fontSize: 14,
    fontWeight: '600',
  },
  helpSection: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  helpTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 16,
  },
  helpItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
  },
  helpText: {
    flex: 1,
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginLeft: 12,
    fontWeight: '500',
  },
  // Success Screen Styles
  successContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
    alignItems: 'center',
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
    marginBottom: 8,
  },
  emailText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#22c55e',
    marginBottom: 32,
    textAlign: 'center',
  },
  instructionsContainer: {
    width: '100%',
    marginBottom: 24,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: '#1f2937',
    marginLeft: 12,
    fontWeight: '500',
  },
  noteText: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 12,
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  backButton: {
    backgroundColor: '#22c55e',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginTop: 24,
    marginBottom: 12,
    width: '100%',
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  resendButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  resendButtonText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
});

