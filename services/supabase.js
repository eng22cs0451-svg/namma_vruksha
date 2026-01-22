import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Supabase configuration
const SUPABASE_URL = 'https://ogixfjxgjnwzjpbjzgph.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9naXhmanhnam53empwYmp6Z3BoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg0NDM4NTYsImV4cCI6MjA3NDAxOTg1Nn0.p6McZpRvZNuGemTmGgr9NMu-LbDGojHle40ByUWDay4';

// Create Supabase client with AsyncStorage for session persistence
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Database table names
export const TABLES = {
  TREES: 'trees',
  REPORTS: 'reports',
  PLANTATION_SUGGESTIONS: 'plantation_suggestions',
  USERS: 'users',
};

// Authentication service
export const authService = {
  // Sign up with email and password
  signUp: async (email, password, userData = {}) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData,
        },
      });
      
      if (error) throw error;
      
      // If user was created successfully, create a user profile
      if (data?.user?.id && !error) {
        try {
          const { error: profileError } = await supabase
            .from('user_profiles')
            .insert([{
              id: data.user.id,
              full_name: userData.full_name || email.split('@')[0],
              phone: userData.phone || null,
              email: email,
              user_type: 'user',
              created_at: new Date().toISOString()
            }]);
          
          if (profileError) {
            console.warn('Profile creation warning:', profileError);
            // Don't throw error here - user auth was successful
          }
        } catch (profileErr) {
          console.warn('Profile creation failed:', profileErr);
          // Don't fail the entire signup process
        }
      }
      
      return { data, error: null };
    } catch (error) {
      console.error('Sign up error:', error);
      return { data: null, error };
    }
  },

  // Sign in with email and password
  signIn: async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Sign in error:', error);
      return { data: null, error };
    }
  },

  // Sign out
  signOut: async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Sign out error:', error);
      return { error };
    }
  },

  // Get current user
  getCurrentUser: () => {
    return supabase.auth.getUser();
  },

  // Get current session
  getSession: () => {
    return supabase.auth.getSession();
  },

  // Listen to auth changes
  onAuthStateChange: (callback) => {
    return supabase.auth.onAuthStateChange(callback);
  },

  // Request password reset email
  resetPasswordRequest: async (email) => {
    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'namma-vriksha://reset-password',
      });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Password reset request error:', error);
      return { data: null, error };
    }
  },

  // Update password with reset token
  updatePassword: async (newPassword, accessToken = null) => {
    try {
      // If accessToken is provided, set the session first
      if (accessToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: accessToken, // In some cases refresh token might be different
        });
        
        if (sessionError) throw sessionError;
      }

      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Password update error:', error);
      return { data: null, error };
    }
  },
};

// Trees service
export const treesService = {
  // Get trees within a bounding box
  getTreesInBounds: async (bounds) => {
    try {
      const { data, error } = await supabase
        .from(TABLES.TREES)
        .select('*')
        .gte('latitude', bounds.south)
        .lte('latitude', bounds.north)
        .gte('longitude', bounds.west)
        .lte('longitude', bounds.east);
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching trees:', error);
      return { data: null, error };
    }
  },

  // Get tree by ID
  getTreeById: async (treeId) => {
    try {
      const { data, error } = await supabase
        .from(TABLES.TREES)
        .select('*')
        .eq('id', treeId)
        .single();
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching tree:', error);
      return { data: null, error };
    }
  },

  // Update tree data
  updateTree: async (treeId, updates) => {
    try {
      const { data, error } = await supabase
        .from(TABLES.TREES)
        .update(updates)
        .eq('id', treeId)
        .select()
        .single();
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error updating tree:', error);
      return { data: null, error };
    }
  },
};

// Reports service
export const reportsService = {
  // Submit a new report
  submitReport: async (reportData) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.REPORTS)
        .insert([{
          ...reportData,
          user_id: user.id,
          created_at: new Date().toISOString(),
          status: 'pending',
        }])
        .select()
        .single();
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error submitting report:', error);
      return { data: null, error };
    }
  },

  // Get user's reports
  getUserReports: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.REPORTS)
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching user reports:', error);
      return { data: null, error };
    }
  },

  // Get report by ID
  getReportById: async (reportId) => {
    try {
      const { data, error } = await supabase
        .from(TABLES.REPORTS)
        .select('*')
        .eq('id', reportId)
        .single();
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching report:', error);
      return { data: null, error };
    }
  },

  // Get all reports in a geographic area (for map display)
  getReportsInBounds: async (bounds) => {
    try {
      const { data: reports, error } = await supabase
        .from(TABLES.REPORTS)
        .select('*')
        .gte('latitude', bounds.south)
        .lte('latitude', bounds.north)
        .gte('longitude', bounds.west)
        .lte('longitude', bounds.east)
        .order('created_at', { ascending: false });
      
      if (error) throw error;

      // Fetch user profiles separately for the reports
      if (reports && reports.length > 0) {
        const userIds = [...new Set(reports.map(r => r.user_id).filter(Boolean))];
        
        if (userIds.length > 0) {
          const { data: profiles } = await supabase
            .from('user_profiles')
            .select('id, full_name, phone')
            .in('id', userIds);

          // Manually join the data
          const reportsWithProfiles = reports.map(report => ({
            ...report,
            user_profiles: profiles?.find(p => p.id === report.user_id) || null
          }));

          return { data: reportsWithProfiles, error: null };
        }
      }

      return { data: reports || [], error: null };
    } catch (error) {
      console.error('Error fetching reports in bounds:', error);
      return { data: null, error };
    }
  },

  // Get all public reports (for community viewing)
  getAllPublicReports: async (filters = {}) => {
    try {
      let query = supabase
        .from(TABLES.REPORTS)
        .select('*')
        .order('created_at', { ascending: false });

      // Apply filters
      if (filters.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }
      if (filters.priority && filters.priority !== 'all') {
        query = query.eq('priority', filters.priority);
      }
      if (filters.type && filters.type !== 'all') {
        query = query.eq('type', filters.type);
      }

      const { data: reports, error } = await query;
      
      if (error) throw error;

      // Fetch user profiles separately for the reports
      if (reports && reports.length > 0) {
        const userIds = [...new Set(reports.map(r => r.user_id).filter(Boolean))];
        
        if (userIds.length > 0) {
          const { data: profiles } = await supabase
            .from('user_profiles')
            .select('id, full_name, phone')
            .in('id', userIds);

          // Manually join the data
          const reportsWithProfiles = reports.map(report => ({
            ...report,
            user_profiles: profiles?.find(p => p.id === report.user_id) || null
          }));

          return { data: reportsWithProfiles, error: null };
        }
      }

      return { data: reports || [], error: null };
    } catch (error) {
      console.error('Error fetching public reports:', error);
      return { data: null, error };
    }
  },

  // Update a report
  updateReport: async (reportId, updateData) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.REPORTS)
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', reportId)
        .eq('user_id', user.id) // Ensure user can only update their own reports
        .select()
        .single();
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error updating report:', error);
      return { data: null, error };
    }
  },

  // Delete a report
  deleteReport: async (reportId) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from(TABLES.REPORTS)
        .delete()
        .eq('id', reportId)
        .eq('user_id', user.id); // Ensure user can only delete their own reports
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error deleting report:', error);
      return { error };
    }
  },
};

// Plantation suggestions service
export const plantationService = {
  // Submit a plantation suggestion
  submitSuggestion: async (suggestionData) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.PLANTATION_SUGGESTIONS)
        .insert([{
          ...suggestionData,
          user_id: user.id,
          created_at: new Date().toISOString(),
          status: 'under_review',
        }])
        .select()
        .single();
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error submitting plantation suggestion:', error);
      return { data: null, error };
    }
  },

  // Get user's plantation suggestions
  getUserSuggestions: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.PLANTATION_SUGGESTIONS)
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching user suggestions:', error);
      return { data: null, error };
    }
  },

  // Get a specific plantation suggestion by ID
  getSuggestionById: async (suggestionId) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.PLANTATION_SUGGESTIONS)
        .select('*')
        .eq('id', suggestionId)
        .eq('user_id', user.id) // Ensure user can only access their own suggestions
        .single();
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error fetching plantation suggestion:', error);
      return { data: null, error };
    }
  },

  // Update a plantation suggestion
  updateSuggestion: async (suggestionId, updateData) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.PLANTATION_SUGGESTIONS)
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', suggestionId)
        .eq('user_id', user.id) // Ensure user can only update their own suggestions
        .select()
        .single();
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Error updating plantation suggestion:', error);
      return { data: null, error };
    }
  },

  // Delete a plantation suggestion
  deleteSuggestion: async (suggestionId) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from(TABLES.PLANTATION_SUGGESTIONS)
        .delete()
        .eq('id', suggestionId)
        .eq('user_id', user.id); // Ensure user can only delete their own suggestions
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error deleting plantation suggestion:', error);
      return { error };
    }
  },
};

// File upload service
export const fileService = {
  // Upload image to Supabase storage
  uploadImage: async (uri, bucket = 'reports', folder = '') => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Create unique filename
      const fileExt = uri.split('.').pop();
      const fileName = `${user.id}/${folder}/${Date.now()}.${fileExt}`;

      // Read file as ArrayBuffer (React Native compatible)
      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, arrayBuffer, {
          contentType: `image/${fileExt}`,
        });

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(fileName);

      return { data: { ...data, publicUrl }, error: null };
    } catch (error) {
      console.error('Error uploading image:', error);
      return { data: null, error };
    }
  },

  // Delete image from Supabase storage
  deleteImage: async (path, bucket = 'reports') => {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .remove([path]);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      console.error('Error deleting image:', error);
      return { error };
    }
  },
};

// Real-time subscriptions
export const subscriptionService = {
  // Subscribe to tree updates
  subscribeToTrees: (callback) => {
    return supabase
      .channel('trees-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: TABLES.TREES }, 
        callback
      )
      .subscribe();
  },

  // Subscribe to user's reports
  subscribeToUserReports: (userId, callback) => {
    if (!userId) {
      // Subscribe to all reports if no userId provided
      return supabase
        .channel('all-reports')
        .on('postgres_changes', 
          { 
            event: '*', 
            schema: 'public', 
            table: TABLES.REPORTS
          }, 
          callback
        )
        .subscribe();
    }
    
    return supabase
      .channel('user-reports')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: TABLES.REPORTS,
          filter: `user_id=eq.${userId}`
        }, 
        callback
      )
      .subscribe();
  },

  // Unsubscribe from channel
  unsubscribe: (channel) => {
    return supabase.removeChannel(channel);
  },
};
