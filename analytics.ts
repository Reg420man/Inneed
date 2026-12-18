/**
 * Analytics tracking for the InNeed app
 * Supports multiple analytics providers
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// Analytics event types
type EventName = 
  | 'app_open'
  | 'app_close'
  | 'screen_view'
  | 'user_signup'
  | 'user_login'
  | 'user_logout'
  | 'request_created'
  | 'request_viewed'
  | 'offer_sent'
  | 'offer_failed'
  | 'offer_accepted'
  | 'offer_rejected'
  | 'help_completed'
  | 'boost_purchased'
  | 'boost_initiated'
  | 'free_boost_selected'
  | 'paid_boost_selected'
  | 'premium_subscribed'
  | 'premium_cancelled'
  | 'message_sent'
  | 'message_received'
  | 'notification_opened'
  | 'notification_preferences_changed'
  | 'pull_to_refresh'
  | 'search_performed'
  | 'filter_applied'
  | 'profile_updated'
  | 'update_available'
  | 'update_installed'
  | 'error_occurred'
  | 'offer_help_auth_required'
  | 'messages_auth_required'
  | 'create_auth_required';

interface EventProperties {
  [key: string]: string | number | boolean | null | undefined;
}

interface AnalyticsConfig {
  enabled: boolean;
  debug: boolean;
  batchSize: number;
  flushInterval: number;
}

// Default configuration
const defaultConfig: AnalyticsConfig = {
  enabled: true,
  debug: __DEV__,
  batchSize: 20,
  flushInterval: 30000, // 30 seconds
};

class Analytics {
  private config: AnalyticsConfig;
  private eventQueue: Array<{ name: EventName; properties: EventProperties; timestamp: number }> = [];
  private flushTimer: NodeJS.Timeout | null = null;
  private userId: string | null = null;
  private sessionId: string;

  constructor(config: Partial<AnalyticsConfig> = {}) {
    this.config = { ...defaultConfig, ...config };
    this.sessionId = this.generateSessionId();
    this.init();
  }

  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private async init(): Promise<void> {
    if (!this.config.enabled) return;

    // Load any queued events from storage
    try {
      const stored = await AsyncStorage.getItem('analytics_queue');
      if (stored) {
        this.eventQueue = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load analytics queue:', error);
    }

    // Start flush timer
    this.startFlushTimer();

    // Track app open
    this.track('app_open', {
      session_id: this.sessionId,
    });
  }

  private startFlushTimer(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }
    
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.config.flushInterval);
  }

  setUserId(userId: string | null): void {
    this.userId = userId;
    if (this.config.debug) {
      console.log('[Analytics] User ID set:', userId);
    }
  }

  track(eventName: EventName, properties: EventProperties = {}): void {
    if (!this.config.enabled) return;

    const event = {
      name: eventName,
      properties: {
        ...properties,
        user_id: this.userId,
        session_id: this.sessionId,
        platform: this.getPlatform(),
        app_version: this.getAppVersion(),
      },
      timestamp: Date.now(),
    };

    this.eventQueue.push(event);

    if (this.config.debug) {
      console.log('[Analytics]', eventName, properties);
    }

    // Flush immediately if batch size reached
    if (this.eventQueue.length >= this.config.batchSize) {
      this.flush();
    }
  }

  trackScreenView(screenName: string, properties: EventProperties = {}): void {
    this.track('screen_view', {
      screen_name: screenName,
      ...properties,
    });
  }

  trackError(error: Error, context?: string): void {
    this.track('error_occurred', {
      error_message: error.message,
      error_stack: error.stack,
      context: context || 'unknown',
    });
  }

  private getPlatform(): string {
    // Detect platform
    if (typeof navigator !== 'undefined') {
      if (/iPad|iPhone|iPod/.test(navigator.userAgent)) return 'ios';
      if (/Android/.test(navigator.userAgent)) return 'android';
      return 'web';
    }
    return 'native';
  }

  private getAppVersion(): string {
    // Return app version from config or constants
    try {
      const Constants = require('expo-constants');
      return Constants.default.expoConfig?.version || 'unknown';
    } catch {
      return 'unknown';
    }
  }

  async flush(): Promise<void> {
    if (this.eventQueue.length === 0) return;

    const events = [...this.eventQueue];
    this.eventQueue = [];

    try {
      // Save to storage as backup
      await AsyncStorage.setItem('analytics_queue', JSON.stringify(this.eventQueue));

      // Send to analytics providers
      await Promise.all([
        this.sendToSupabase(events),
        this.sendToCustomEndpoint(events),
      ]);

      if (this.config.debug) {
        console.log('[Analytics] Flushed', events.length, 'events');
      }
    } catch (error) {
      console.error('Failed to flush analytics:', error);
      // Re-queue events on failure
      this.eventQueue.unshift(...events);
    }
  }

  private async sendToSupabase(events: any[]): Promise<void> {
    try {
      const { supabase } = require('./supabase');
      
      const { error } = await supabase
        .from('analytics_events')
        .insert(events.map(e => ({
          event_name: e.name,
          properties: e.properties,
          user_id: e.properties.user_id,
          session_id: e.properties.session_id,
          created_at: new Date(e.timestamp).toISOString(),
        })));

      if (error) throw error;
    } catch (error) {
      console.error('Supabase analytics error:', error);
      throw error;
    }
  }

  private async sendToCustomEndpoint(events: any[]): Promise<void> {
    // Send to custom analytics endpoint if configured
    const endpoint = process.env.ANALYTICS_ENDPOINT;
    if (!endpoint) return;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ events }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (error) {
      console.error('Custom analytics error:', error);
      throw error;
    }
  }

  // Get analytics summary for user
  async getUserStats(userId: string): Promise<{
    totalRequests: number;
    totalOffers: number;
    completedHelps: number;
    memberSince: string;
  } | null> {
    try {
      const { supabase } = require('./supabase');
      
      const { data, error } = await supabase
        .rpc('get_user_analytics', { user_id: userId });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to get user stats:', error);
      return null;
    }
  }

  destroy(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }
    this.flush();
  }
}

// Export singleton instance
export const analytics = new Analytics();

// Convenience exports
export const trackEvent = (name: EventName, properties?: EventProperties) => 
  analytics.track(name, properties);

export const trackScreenView = (screenName: string, properties?: EventProperties) => 
  analytics.trackScreenView(screenName, properties);

export const trackError = (error: Error, context?: string) => 
  analytics.trackError(error, context);

export const setAnalyticsUser = (userId: string | null) => 
  analytics.setUserId(userId);

export const flushAnalytics = () => analytics.flush();
