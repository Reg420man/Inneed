import React, { useState, useEffect, useCallback, useMemo, Suspense, lazy } from 'react';
import { 
  View, 
  StyleSheet, 
  StatusBar, 
  Alert, 
  Modal, 
  ActivityIndicator,
  AppState,
  AppStateStatus,
  RefreshControl,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import * as Updates from 'expo-updates';
import { COLORS, BOOST_PRICES, TRANSACTION_FEE } from './lib/constants';
import { AuthProvider } from './AuthContext';
import { NotificationProvider } from './NotificationContext';
import { getOrCreateMessageThread, fetchAcceptedHelpers, MessageThread } from './lib/database';
import { supabase } from './lib/supabase';
import { validatePrice, sanitizeInput, debounce, rateLimit } from './lib/utils';
import { trackEvent, trackScreenView } from './lib/analytics';
import ErrorBoundary from './components/ErrorBoundary';
import OfflineNotice from './components/OfflineNotice';

// Lazy load screens for better performance
const HomeScreen = lazy(() => import('./screens/HomeScreen'));
const ProfileScreen = lazy(() => import('./screens/ProfileScreen'));
const MessagesScreen = lazy(() => import('./screens/MessagesScreen'));
const ExploreScreen = lazy(() => import('./screens/ExploreScreen'));
const LoginScreen = lazy(() => import('./screens/LoginScreen'));
const SignupScreen = lazy(() => import('./screens/SignupScreen'));
const ForgotPasswordScreen = lazy(() => import('./screens/ForgotPasswordScreen'));
const ChatScreen = lazy(() => import('./screens/ChatScreen'));
const NotificationPreferencesScreen = lazy(() => import('./screens/NotificationPreferencesScreen'));

// Components
import TabBar from './components/TabBar';
import BoostModal from './components/BoostModal';
import OfferHelpModal from './components/OfferHelpModal';
import PremiumModal from './components/PremiumModal';
import CreateRequestModal from './components/CreateRequestModal';
import CompleteHelpModal from './components/CompleteHelpModal';
import RewardedAdModal from './components/RewardedAdModal';
import UpdatePrompt from './components/UpdatePrompt';

type AuthScreen = 'login' | 'signup' | 'forgot-password' | null;
type TabType = 'home' | 'search' | 'messages' | 'profile';

// Rate limiter for offer submissions
const offerRateLimiter = rateLimit(3, 60000); // 3 offers per minute

// Screen loading fallback
const ScreenLoader = () => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color={COLORS.primary} />
  </View>
);

function AppContent() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { 
    unreadCount, 
    sendLocalNotification, 
    requestPermissions, 
    refreshNotifications,
    registerPushToken,
    unregisterPushToken
  } = useNotifications();
  
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [showBoostModal, setShowBoostModal] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showRewardedAdModal, setShowRewardedAdModal] = useState(false);
  const [showNotificationPreferences, setShowNotificationPreferences] = useState(false);
  const [showUpdatePrompt, setShowUpdatePrompt] = useState(false);
  const [rewardType, setRewardType] = useState<'watchVideoForBoost' | 'watchVideoForPost' | 'watchVideoForPremiumPreview'>('watchVideoForBoost');
  const [authScreen, setAuthScreen] = useState<AuthScreen>(null);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [selectedHelper, setSelectedHelper] = useState<any>(null);
  const [activeConversation, setActiveConversation] = useState<MessageThread | null>(null);
  const [lastCreatedRequestId, setLastCreatedRequestId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingActions, setPendingActions] = useState<any[]>([]);

  // Check for app updates
  useEffect(() => {
    const checkForUpdates = async () => {
      try {
        if (!__DEV__) {
          const update = await Updates.checkForUpdateAsync();
          if (update.isAvailable) {
            setShowUpdatePrompt(true);
            trackEvent('update_available');
          }
        }
      } catch (error) {
        console.log('Update check failed:', error);
      }
    };
    checkForUpdates();
  }, []);

  // Track screen views
  useEffect(() => {
    trackScreenView(activeTab);
  }, [activeTab]);

  // Request notification permissions and register push token
  useEffect(() => {
    if (user) {
      requestPermissions().then((granted) => {
        if (granted) {
          registerPushToken(user.id);
        }
      });
    }
    return () => {
      if (user) {
        unregisterPushToken();
      }
    };
  }, [user]);

  // Subscribe to real-time messages for notifications
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`messages_notifications_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `recipient_id=eq.${user.id}`,
        },
        debounce(async (payload: any) => {
          const newMessage = payload.new;
          
          try {
            // Get sender info with error handling
            const { data: sender, error: senderError } = await supabase
              .from('profiles')
              .select('full_name, id')
              .eq('id', newMessage.sender_id)
              .single();

            if (senderError) throw senderError;

            // Validate sender exists
            if (!sender) {
              console.warn('Message from unknown sender:', newMessage.sender_id);
              return;
            }

            sendLocalNotification(
              'message',
              `New message from ${sender.full_name || 'Someone'}`,
              sanitizeInput(newMessage.content?.substring(0, 100) || ''),
              { 
                requestId: newMessage.request_id,
                senderId: sender.id 
              }
            );
            refreshNotifications();
            trackEvent('message_received');
          } catch (error) {
            console.error('Failed to process message notification:', error);
          }
        }, 500)
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('Message notifications subscribed');
        }
      });

    return () => {
      channel.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [user?.id]); // Only re-subscribe when user ID changes

  // Handle app state changes (background/foreground)
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // Refresh data when app comes to foreground
        refreshNotifications();
        refreshUser?.();
        
        // Process pending offline actions
        processPendingActions();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, []);

  // Network status monitoring
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const wasOffline = !isOnline;
      setIsOnline(state.isConnected ?? true);
      
      if (wasOffline && state.isConnected) {
        // Came back online - process pending actions
        processPendingActions();
      }
    });

    return () => unsubscribe();
  }, [isOnline, pendingActions]);

  // Process pending offline actions
  const processPendingActions = async () => {
    if (pendingActions.length === 0) return;
    
    const actions = [...pendingActions];
    setPendingActions([]);
    
    for (const action of actions) {
      try {
        await executeAction(action);
      } catch (error) {
        console.error('Failed to process pending action:', error);
        // Re-queue failed actions
        setPendingActions(prev => [...prev, action]);
      }
    }
  };

  const executeAction = async (action: any) => {
    // Execute different action types
    switch (action.type) {
      case 'send_message':
        // Re-send message
        break;
      case 'create_request':
        // Re-create request
        break;
      // Add more action types as needed
    }
  };

  // Pull to refresh handler
  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refreshNotifications(),
        refreshUser?.(),
      ]);
      trackEvent('pull_to_refresh');
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // Memoized handlers for performance
  const handleOfferHelp = useCallback(async (request: any) => {
    if (!user) {
      setAuthScreen('login');
      trackEvent('offer_help_auth_required');
      return;
    }

    // Check rate limit
    if (!offerRateLimiter.check(user.id)) {
      Alert.alert(
        'Slow Down',
        'You\'re sending offers too quickly. Please wait a moment.'
      );
      return;
    }

    setSelectedRequest(request);
    setShowOfferModal(true);
    trackEvent('offer_help_initiated', { requestId: request.id });
  }, [user]);

  const handleViewRequest = useCallback((request: any) => {
    if (!request?.user?.id) {
      console.error('Invalid request object:', request);
      return;
    }

    const isOwnRequest = user && request.user.id === user.id;
    
    if (isOwnRequest) {
      Alert.alert(
        sanitizeInput(request.title),
        `${sanitizeInput(request.description)}\n\nBudget: $${request.budget || 'Flexible'}\nLocation: ${sanitizeInput(request.location)}`,
        [
          { text: 'Close', style: 'cancel' },
          { 
            text: 'Complete Help', 
            onPress: async () => {
              // Fetch accepted helpers from the live `offers` table joined to `profiles`
              const { data: helpers, error } = await fetchAcceptedHelpers(request.id);

              if (error || !helpers || helpers.length === 0) {
                Alert.alert('No Helpers', 'No helpers have accepted your request yet.');
                return;
              }

              setSelectedRequest(request);
              setSelectedHelper(helpers[0]);
              setShowCompleteModal(true);
            }
          },
          { 
            text: 'Boost This', 
            onPress: () => {
              setSelectedRequest(request);
              setShowBoostModal(true);
              trackEvent('boost_initiated', { requestId: request.id });
            }
          },
        ]
      );
    } else {
      const fee = calculateFee(request.budget);
      Alert.alert(
        sanitizeInput(request.title),
        `${sanitizeInput(request.description)}\n\nBudget: $${request.budget || 'Flexible'}\nLocation: ${sanitizeInput(request.location)}\n\nService fee: $${fee.toFixed(2)} (${TRANSACTION_FEE.percentage}%)`,
        [
          { text: 'Close', style: 'cancel' },
          { 
            text: 'Offer Help', 
            onPress: () => handleOfferHelp(request) 
          },
        ]
      );
    }
  }, [user, handleOfferHelp]);

  // Calculate transaction fee
  const calculateFee = (budget: number | null): number => {
    if (!budget || budget <= 0) return 0;
    return (budget * TRANSACTION_FEE.percentage) / 100;
  };

  const handleOfferSubmit = useCallback(async (message: string, price: string) => {
    if (!user || !selectedRequest) return;

    // Validate price
    const priceValidation = validatePrice(price);
    if (!priceValidation.valid) {
      Alert.alert('Invalid Price', priceValidation.error);
      return;
    }

    // Sanitize message
    const sanitizedMessage = sanitizeInput(message);
    if (sanitizedMessage.length < 10) {
      Alert.alert('Message Too Short', 'Please provide more details about your offer.');
      return;
    }

    try {
      const { data: conversation, error } = await getOrCreateMessageThread(
        selectedRequest.id,
        selectedRequest.user.id,
        user.id
      );

      if (error) throw error;
      if (!conversation) throw new Error('Failed to prepare message thread');

      // Record offer in the live `offers` table
      const { error: offerError } = await supabase
        .from('offers')
        .insert({
          request_id: selectedRequest.id,
          helper_id: user.id,
          price: parseFloat(price),
          message: sanitizedMessage,
          status: 'pending',
        });

      if (offerError) throw offerError;

      // Send the offer notification message in the live `messages` table
      const { error: messageError } = await supabase
        .from('messages')
        .insert({
          request_id: selectedRequest.id,
          sender_id: user.id,
          recipient_id: selectedRequest.user.id,
          content: `Offer: $${price}\n\n${sanitizedMessage}`,
          type: 'offer',
        });

      if (messageError) throw messageError;

      // Send push notification to request owner
      try {
        await supabase.functions.invoke('send-push-notification', {
          body: {
            user_id: selectedRequest.user.id,
            title: 'New offer received!',
            body: `Someone offered to help with "${selectedRequest.title}" for $${price}`,
            type: 'offer',
            data: { requestId: selectedRequest.id },
          },
        });
      } catch (notifError) {
        console.log('Failed to send push notification:', notifError);
      }

      trackEvent('offer_sent', { 
        requestId: selectedRequest.id, 
        price: parseFloat(price) 
      });

      Alert.alert(
        'Offer Sent!', 
        `Your offer has been sent to ${selectedRequest.user.name}.`,
        [
          { text: 'OK', onPress: () => setShowOfferModal(false) },
          { 
            text: 'Open Chat', 
            onPress: () => {
              setShowOfferModal(false);
              setActiveConversation({
                ...conversation,
                help_requests: { 
                  title: selectedRequest.title, 
                  category: selectedRequest.category 
                },
                requester: { 
                  id: selectedRequest.user.id, 
                  full_name: selectedRequest.user.name, 
                  avatar_url: selectedRequest.user.avatar, 
                  is_premium: selectedRequest.user.isPremium 
                },
                helper: { 
                  id: user.id, 
                  full_name: 'You', 
                  avatar_url: '', 
                  is_premium: false 
                },
              } as MessageThread);
            }
          },
        ]
      );
    } catch (error: any) {
      console.error('Offer submission error:', error);
      Alert.alert('Error', error.message || 'Failed to send offer. Please try again.');
      trackEvent('offer_failed', { error: error.message });
    }
  }, [user, selectedRequest]);

  const handleCreateSuccess = useCallback(async (requestId: string) => {
    setLastCreatedRequestId(requestId);

    sendLocalNotification(
      'system',
      'Request Posted!',
      'Your request is now visible to helpers in your area.',
      { requestId }
    );

    trackEvent('request_created', { requestId });

    Alert.alert(
      'Request Created!',
      'Would you like to boost your request for more visibility?',
      [
        { text: 'Maybe Later', style: 'cancel' },
        { 
          text: 'Watch Ad for Free Boost', 
          onPress: () => {
            setRewardType('watchVideoForBoost');
            setShowRewardedAdModal(true);
            trackEvent('free_boost_selected');
          }
        },
        { 
          text: 'Pay to Boost', 
          onPress: () => {
            setSelectedRequest({ id: requestId, title: 'Your Request' });
            setShowBoostModal(true);
            trackEvent('paid_boost_selected');
          }
        },
      ]
    );
  }, [sendLocalNotification]);

  const handleCompleteSuccess = useCallback(async () => {
    if (selectedHelper) {
      try {
        await supabase.functions.invoke('send-push-notification', {
          body: {
            user_id: selectedHelper.id,
            title: 'Help completed!',
            body: `"${selectedRequest?.title}" has been marked as completed. Payment is on the way!`,
            type: 'status_change',
            data: { requestId: selectedRequest?.id },
          },
        });
      } catch (notifError) {
        console.log('Failed to send notification:', notifError);
      }
    }

    trackEvent('help_completed', { requestId: selectedRequest?.id });

    Alert.alert(
      'Success!', 
      'Help completed and payment processed. Thank you for using InNeed!'
    );
    setShowCompleteModal(false);
    setSelectedRequest(null);
    setSelectedHelper(null);
  }, [selectedHelper, selectedRequest]);

  const handleTabPress = useCallback((tab: TabType) => {
    if (tab === 'messages' && !user) {
      setAuthScreen('login');
      trackEvent('messages_auth_required');
      return;
    }
    setActiveTab(tab);
  }, [user]);

  const handleCreatePress = useCallback(() => {
    if (!user) {
      setAuthScreen('login');
      trackEvent('create_auth_required');
      return;
    }
    setShowCreateModal(true);
  }, [user]);

  const renderScreen = useMemo(() => {
    const commonProps = {
      refreshControl: (
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          colors={[COLORS.primary]}
          tintColor={COLORS.primary}
        />
      )
    };

    if (showNotificationPreferences) {
      return (
        <Suspense fallback={<ScreenLoader />}>
          <NotificationPreferencesScreen 
            onBack={() => setShowNotificationPreferences(false)} 
          />
        </Suspense>
      );
    }

    if (activeConversation) {
      return (
        <Suspense fallback={<ScreenLoader />}>
          <ChatScreen 
            conversation={activeConversation} 
            onBack={() => setActiveConversation(null)} 
          />
        </Suspense>
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <Suspense fallback={<ScreenLoader />}>
            <HomeScreen 
              onOfferHelp={handleOfferHelp} 
              onViewRequest={handleViewRequest} 
              onNotificationPress={() => setShowNotificationPreferences(true)}
              onProfilePress={() => setActiveTab('profile')}
              onPremiumPress={() => {
                if (!user) { setAuthScreen('login'); return; }
                setShowPremiumModal(true);
              }}
              {...commonProps}
            />
          </Suspense>
        );
      case 'search':
        return (
          <Suspense fallback={<ScreenLoader />}>
            <ExploreScreen 
              onBack={() => setActiveTab('home')} 
              onOfferHelp={handleOfferHelp} 
              onViewRequest={handleViewRequest}
              {...commonProps}
            />
          </Suspense>
        );
      case 'messages':
        return (
          <Suspense fallback={<ScreenLoader />}>
            <MessagesScreen 
              onBack={() => setActiveTab('home')} 
              onOpenChat={setActiveConversation}
              {...commonProps}
            />
          </Suspense>
        );
      case 'profile':
        return (
          <Suspense fallback={<ScreenLoader />}>
            <ProfileScreen 
              onPremiumPress={() => setShowPremiumModal(true)} 
              onBack={() => setActiveTab('home')} 
              onLoginPress={() => setAuthScreen('login')}
              onNotificationPreferencesPress={() => setShowNotificationPreferences(true)}
              {...commonProps}
            />
          </Suspense>
        );
      default:
        return null;
    }
  }, [activeTab, activeConversation, showNotificationPreferences, isRefreshing, user, handleOfferHelp, handleViewRequest, onRefresh]);

  const renderAuthScreen = () => {
    switch (authScreen) {
      case 'login': 
        return (
          <Suspense fallback={<ScreenLoader />}>
            <LoginScreen 
              onNavigateToSignup={() => setAuthScreen('signup')} 
              onNavigateToForgotPassword={() => setAuthScreen('forgot-password')} 
              onClose={() => setAuthScreen(null)} 
            />
          </Suspense>
        );
      case 'signup': 
        return (
          <Suspense fallback={<ScreenLoader />}>
            <SignupScreen 
              onNavigateToLogin={() => setAuthScreen('login')} 
              onClose={() => setAuthScreen(null)} 
            />
          </Suspense>
        );
      case 'forgot-password': 
        return (
          <Suspense fallback={<ScreenLoader />}>
            <ForgotPasswordScreen 
              onNavigateToLogin={() => setAuthScreen('login')} 
              onClose={() => setAuthScreen(null)} 
            />
          </Suspense>
        );
      default: 
        return null;
    }
  };

  if (authLoading) {
    return <ScreenLoader />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.card} />
      
      {!isOnline && <OfflineNotice />}
      
      {renderScreen}
      
      {!activeConversation && !showNotificationPreferences && (
        <TabBar 
          activeTab={activeTab} 
          onTabPress={handleTabPress} 
          onCreatePress={handleCreatePress}
          notificationCount={unreadCount}
        />
      )}

      {/* Auth Modal */}
      <Modal 
        visible={authScreen !== null} 
        animationType="slide" 
        presentationStyle="pageSheet" 
        onRequestClose={() => setAuthScreen(null)}
      >
        <SafeAreaView style={styles.authModalContainer} edges={['top', 'bottom']}>
          {renderAuthScreen()}
        </SafeAreaView>
      </Modal>

      {/* Feature Modals - Only render when visible */}
      {showBoostModal && (
        <BoostModal 
          visible={showBoostModal} 
          onClose={() => setShowBoostModal(false)} 
          requestTitle={selectedRequest?.title} 
          requestId={selectedRequest?.id || lastCreatedRequestId} 
          onBoostSuccess={() => setLastCreatedRequestId(null)} 
        />
      )}
      
      {showOfferModal && (
        <OfferHelpModal 
          visible={showOfferModal} 
          onClose={() => setShowOfferModal(false)} 
          onSubmit={handleOfferSubmit} 
          request={selectedRequest} 
        />
      )}
      
      {showPremiumModal && (
        <PremiumModal 
          visible={showPremiumModal} 
          onClose={() => setShowPremiumModal(false)} 
        />
      )}
      
      {showCreateModal && (
        <CreateRequestModal 
          visible={showCreateModal} 
          onClose={() => setShowCreateModal(false)} 
          onSuccess={handleCreateSuccess} 
        />
      )}
      
      {showCompleteModal && (
        <CompleteHelpModal 
          visible={showCompleteModal} 
          onClose={() => setShowCompleteModal(false)} 
          request={selectedRequest} 
          helper={selectedHelper}
          onSuccess={handleCompleteSuccess}
        />
      )}
      
      {showRewardedAdModal && (
        <RewardedAdModal
          visible={showRewardedAdModal}
          onClose={() => setShowRewardedAdModal(false)}
          rewardType={rewardType}
          onRewardEarned={(reward) => {
            Alert.alert('Reward Applied!', `You earned ${reward.amount} ${reward.type.replace(/_/g, ' ')}!`);
          }}
        />
      )}

      {/* Update Prompt */}
      <UpdatePrompt 
        visible={showUpdatePrompt} 
        onClose={() => setShowUpdatePrompt(false)} 
      />
    </SafeAreaView>
  );
}

// Main App with Error Boundary
export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: COLORS.background 
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: COLORS.background 
  },
  authModalContainer: { 
    flex: 1, 
    backgroundColor: COLORS.background 
  },
});
