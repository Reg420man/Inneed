import { supabase } from './supabase';

export interface DbProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  bio?: string | null;
  location?: string | null;
  is_premium?: boolean;
  push_token?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DbHelpRequest {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  budget: number | null;
  location: string | null;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  offer_count?: number;
  views_count?: number;
  is_boosted?: boolean;
  created_at: string;
  updated_at?: string;
  user?: Pick<DbProfile, 'id' | 'full_name' | 'avatar_url' | 'is_premium'> | null;
}

export interface DbOffer {
  id: string;
  request_id: string;
  helper_id: string;
  price: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  created_at: string;
  updated_at?: string;
  helper?: Pick<DbProfile, 'id' | 'full_name' | 'avatar_url' | 'is_premium'> | null;
}

export interface DbPayment {
  id: string;
  request_id: string;
  offer_id?: string | null;
  payer_id: string;
  payee_id: string;
  amount: number;
  platform_fee: number;
  currency: string;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  stripe_payment_intent_id?: string | null;
  created_at: string;
}

export interface DbMessage {
  id: string;
  request_id: string | null;
  sender_id: string;
  recipient_id: string;
  content: string;
  type?: 'text' | 'offer' | 'system';
  is_read?: boolean;
  created_at: string;
}

export interface DbAnalyticsEvent {
  id?: string;
  event_name: string;
  properties?: Record<string, unknown>;
  user_id?: string | null;
  session_id?: string | null;
  created_at?: string;
}

/**
 * UI-friendly thread derived from the live `messages`, `help_requests`,
 * and `profiles` tables (no separate `conversations` table exists in Supabase).
 */
export interface MessageThread {
  id: string;
  request_id: string;
  requester_id: string;
  helper_id: string;
  last_message?: string;
  last_message_at?: string;
  help_requests?: {
    title: string;
    category: string;
  };
  requester?: Pick<DbProfile, 'id' | 'full_name' | 'avatar_url' | 'is_premium'>;
  helper?: Pick<DbProfile, 'id' | 'full_name' | 'avatar_url' | 'is_premium'>;
}

function buildThreadId(requestId: string, requesterId: string, helperId: string): string {
  return `${requestId}:${requesterId}:${helperId}`;
}

export async function getOrCreateMessageThread(
  requestId: string,
  requesterId: string,
  helperId: string
): Promise<{ data: MessageThread | null; error: Error | null }> {
  try {
    const { data: request } = await supabase
      .from('help_requests')
      .select('id, title, category')
      .eq('id', requestId)
      .maybeSingle();

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, is_premium')
      .in('id', [requesterId, helperId]);

    const requester = profiles?.find((p) => p.id === requesterId);
    const helper = profiles?.find((p) => p.id === helperId);

    const thread: MessageThread = {
      id: buildThreadId(requestId, requesterId, helperId),
      request_id: requestId,
      requester_id: requesterId,
      helper_id: helperId,
      help_requests: request
        ? { title: request.title, category: request.category }
        : undefined,
      requester: requester ?? {
        id: requesterId,
        full_name: 'Requester',
        avatar_url: null,
        is_premium: false,
      },
      helper: helper ?? {
        id: helperId,
        full_name: 'Helper',
        avatar_url: null,
        is_premium: false,
      },
    };

    return { data: thread, error: null };
  } catch (err) {
    return { data: null, error: err as Error };
  }
}

export async function fetchAcceptedHelpers(requestId: string): Promise<{
  data: Array<Pick<DbProfile, 'id' | 'full_name' | 'avatar_url'>> | null;
  error: Error | null;
}> {
  try {
    const { data, error } = await supabase
      .from('offers')
      .select('helper:profiles!offers_helper_id_fkey(id, full_name, avatar_url)')
      .eq('request_id', requestId)
      .eq('status', 'accepted');

    if (error) return { data: null, error: new Error(error.message) };

    const helpers = (data ?? [])
      .map((row: any) => row.helper)
      .filter(Boolean);

    return { data: helpers, error: null };
  } catch (err) {
    return { data: null, error: err as Error };
  }
}

export async function fetchMessagesForThread(
  requestId: string,
  userA: string,
  userB: string
): Promise<{ data: DbMessage[]; error: Error | null }> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('request_id', requestId)
    .or(
      `and(sender_id.eq.${userA},recipient_id.eq.${userB}),and(sender_id.eq.${userB},recipient_id.eq.${userA})`
    )
    .order('created_at', { ascending: true });

  if (error) return { data: [], error: new Error(error.message) };
  return { data: (data ?? []) as DbMessage[], error: null };
}

export async function incrementRequestViews(requestId: string): Promise<void> {
  try {
    await supabase.rpc('increment_request_views', { request_id: requestId });
  } catch (error) {
    console.warn('increment_request_views failed:', error);
  }
}
