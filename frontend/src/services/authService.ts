import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabaseClient';
import type { AuthUserView } from '../types/product';

function mapUser(user: User | null): AuthUserView | null {
  if (!user || !user.email) return null;
  const fullName =
    typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';
  return {
    id: user.id,
    email: user.email,
    fullName,
  };
}

export async function getCurrentUser(): Promise<AuthUserView | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return mapUser(data.user);
}

export function subscribeToAuthChanges(
  callback: (user: AuthUserView | null) => void,
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(mapUser(session?.user ?? null));
  });

  return () => {
    data.subscription.unsubscribe();
  };
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
}): Promise<{ user: AuthUserView | null; needsEmailConfirmation: boolean; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      user: null,
      needsEmailConfirmation: false,
      error: 'El registro está disponible únicamente en la versión en línea.',
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.fullName.trim(),
      },
    },
  });

  if (error) {
    return { user: null, needsEmailConfirmation: false, error: error.message };
  }

  return {
    user: mapUser(data.user),
    needsEmailConfirmation: Boolean(data.user && !data.session),
    error: null,
  };
}

export async function signInWithEmail(params: {
  email: string;
  password: string;
}): Promise<{ user: AuthUserView | null; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      user: null,
      error: 'El inicio de sesión está disponible únicamente en la versión en línea.',
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: params.email.trim(),
    password: params.password,
  });

  if (error) {
    return { user: null, error: error.message };
  }

  return { user: mapUser(data.user), error: null };
}

export async function signOutUser(): Promise<{ error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: null };

  const { error } = await supabase.auth.signOut();
  return { error: error ? error.message : null };
}
