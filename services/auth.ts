import type { AuthError, Session, User } from "@supabase/supabase-js";
import { supabase } from "@/services/supabase";

export type Profile = {
  id: string;
  username: string;
};

export type SignUpResult = {
  user: User;
  session: Session | null;
  needsEmailConfirmation: boolean;
};

export class AuthRequiredError extends Error {
  override name = "AuthRequiredError";
}

function isEmailNotConfirmedError(error: AuthError | Error): boolean {
  const message = error.message?.toLowerCase() ?? "";
  const code = "code" in error ? String(error.code).toLowerCase() : "";
  return (
    message.includes("email not confirmed") ||
    message.includes("email_not_confirmed") ||
    code === "email_not_confirmed"
  );
}

export function getAuthErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    const authError = error as AuthError;
    if (isEmailNotConfirmedError(authError)) {
      return "Please confirm your email before signing in.";
    }
    if (authError.message) {
      return authError.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Something went wrong. Try again.";
}

export async function getAuthSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }
  return data.session ?? null;
}

function isInvalidSessionError(error: AuthError): boolean {
  const message = error.message?.toLowerCase() ?? "";
  const status = error.status;
  return (
    status === 401 ||
    status === 403 ||
    message.includes("invalid jwt") ||
    message.includes("jwt expired") ||
    message.includes("does not exist") ||
    message.includes("user not found") ||
    message.includes("session not found")
  );
}

async function getProfileForUser(user: User): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id,username")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("getProfileForUser", error.message);
    throw error;
  }

  if (!data?.username?.trim()) {
    return null;
  }

  return {
    id: data.id,
    username: data.username.trim(),
  };
}

/**
 * Validates the stored session against the server (e.g. after auth.users was cleared).
 * Clears local session and returns signed-out state when invalid.
 */
export async function validateAuthSession(): Promise<{
  user: User | null;
  profile: Profile | null;
}> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

  if (sessionError) {
    console.warn("validateAuthSession session error:", sessionError.message);
    try {
      await signOut();
    } catch {
      // ignore sign-out errors while clearing stale state
    }
    return { user: null, profile: null };
  }

  if (!sessionData.session) {
    return { user: null, profile: null };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError) {
    if (isInvalidSessionError(userError)) {
      console.warn(
        "validateAuthSession clearing stale session:",
        userError.message
      );
      try {
        await signOut();
      } catch {
        // ignore
      }
      return { user: null, profile: null };
    }
    console.warn("validateAuthSession getUser failed:", userError.message);
    return { user: null, profile: null };
  }

  const user = userData.user;
  if (!user) {
    try {
      await signOut();
    } catch {
      // ignore
    }
    return { user: null, profile: null };
  }

  try {
    const profile = await getProfileForUser(user);
    return { user, profile };
  } catch (profileError) {
    console.warn("validateAuthSession profile load failed:", profileError);
    return { user, profile: null };
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  return data.user;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  return getProfileForUser(user);
}

export async function ensureProfile(username: string): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthRequiredError();
  }

  const trimmed = username.trim();
  if (!trimmed) {
    throw new Error("Username is required");
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, username: trimmed }, { onConflict: "id" })
    .select("id,username")
    .single();

  if (error) {
    console.error("ensureProfile", error.message);
    throw error;
  }

  return {
    id: data.id,
    username: data.username.trim(),
  };
}

export async function signIn(
  email: string,
  password: string
): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(getAuthErrorMessage(error));
  }

  if (!data.session || !data.user) {
    throw new Error("Please confirm your email before signing in.");
  }

  return data.user;
}

export async function signUp(
  email: string,
  password: string
): Promise<SignUpResult> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(getAuthErrorMessage(error));
  }

  if (!data.user) {
    throw new Error("Sign up failed. Please try again.");
  }

  const needsEmailConfirmation = data.session == null;

  return {
    user: data.user,
    session: data.session,
    needsEmailConfirmation,
  };
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(getAuthErrorMessage(error));
  }
}

export type DeleteAccountResult =
  | { status: "deleted" }
  | { status: "requested" };

/**
 * Deletes the signed-in account via the delete-account edge function when deployed.
 * Falls back to recording a deletion request if the function is unavailable.
 */
export async function deleteAccount(): Promise<DeleteAccountResult> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthRequiredError();
  }

  const { data, error } = await supabase.functions.invoke("delete-account", {
    method: "POST",
  });

  if (!error && data && typeof data === "object" && "deleted" in data && data.deleted) {
    try {
      await signOut();
    } catch {
      // User may already be deleted server-side.
    }
    return { status: "deleted" };
  }

  if (error) {
    console.warn("deleteAccount edge function:", error.message);
  }

  const { error: requestError } = await supabase
    .from("account_deletion_requests")
    .insert({
      user_id: user.id,
      email: user.email ?? null,
      status: "pending",
    });

  if (requestError && requestError.code !== "23505") {
    console.error("deleteAccount request fallback", requestError.message);
    throw new Error(
      "Could not delete your account right now. Please contact support."
    );
  }

  await signOut();
  return { status: "requested" };
}
