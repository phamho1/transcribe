
import { User, TranscriptionRecord } from "../types";
import { supabase } from "./supabaseClient";

const LOCAL_SESSION_KEY = 'linguist_scribe_current_user';
const USERS_STORAGE_KEY = 'linguist_scribe_users';
const TRANSCRIPTIONS_STORAGE_KEY = 'linguist_scribe_transcriptions';
const DELETED_IDS_KEY = 'linguist_scribe_deleted_ids';

// Helper for local storage operations
const getLocalData = <T>(key: string): T[] => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error(`Error parsing local storage for ${key}`, e);
    return [];
  }
};

const setLocalData = <T>(key: string, data: T[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error saving to local storage for ${key}`, e);
  }
};

// Helper to manage deleted IDs (Tombstones)
const getDeletedIds = (): string[] => {
  return getLocalData<string>(DELETED_IDS_KEY);
};

const markAsDeleted = (id: string) => {
  const ids = getDeletedIds();
  if (!ids.includes(id)) {
    const newIds = [...ids, id];
    setLocalData(DELETED_IDS_KEY, newIds);
  }
};

/**
 * Retrieves users from both Local Storage and Supabase (if available).
 * Merges the lists to ensure data persistence even if the backend is unreachable or empty.
 */
export const getStoredUsers = async (): Promise<User[]> => {
  // 1. Load Local Data (Baseline)
  const localUsers = getLocalData<User>(USERS_STORAGE_KEY);
  const userMap = new Map<string, User>();
  localUsers.forEach(u => userMap.set(u.id, u));

  // 2. Try to Load Cloud Data (Enhancement)
  try {
    const { data, error } = await supabase.from('users').select('*');
    if (!error && data && Array.isArray(data)) {
      // Merge cloud users. 
      // Note: In a real app, Cloud should usually overwrite Local. 
      // Here, we prioritize ensuring the user EXISTS in the list.
      (data as User[]).forEach(u => {
        // If local has a newer version (e.g. just updated locally), we might want to keep local?
        // For simplicity, we assume Cloud is source of truth if it exists, 
        // but we definitely keep local users that aren't in cloud yet.
        userMap.set(u.id, u);
      });
    }
  } catch (err) {
    console.warn("Supabase unreachable or misconfigured. Running in offline/local mode.");
  }

  return Array.from(userMap.values());
};

export const saveUsers = async (users: User[]) => {
  // 1. Save to Cloud
  try {
    // Upsert allows inserting or updating
    await supabase.from('users').upsert(users, { onConflict: 'id' });
  } catch (e) {
    // Ignore cloud errors
  }
  // 2. Save to Local
  setLocalData(USERS_STORAGE_KEY, users);
};

export const registerUser = async (user: User): Promise<boolean> => {
  // 1. Save to Cloud
  try {
    await supabase.from('users').insert([user]);
  } catch (err) {}

  // 2. Save to Local (Always)
  const users = getLocalData<User>(USERS_STORAGE_KEY);
  // Check if email exists locally to avoid duplicates
  const existingIndex = users.findIndex(u => u.email === user.email);
  if (existingIndex >= 0) {
    users[existingIndex] = user; // Update existing
  } else {
    users.push(user); // Add new
  }
  setLocalData(USERS_STORAGE_KEY, users);
  
  return true; 
};

export const updateUser = async (updatedUser: User) => {
  // 1. Update Cloud
  try {
    await supabase.from('users').update(updatedUser).eq('id', updatedUser.id);
  } catch (err) {}

  // 2. Update Local List
  const users = getLocalData<User>(USERS_STORAGE_KEY);
  const index = users.findIndex(u => u.id === updatedUser.id);
  if (index !== -1) {
    users[index] = updatedUser;
    setLocalData(USERS_STORAGE_KEY, users);
  } else {
    // If not found locally (maybe only in cloud before), add it
    users.push(updatedUser);
    setLocalData(USERS_STORAGE_KEY, users);
  }

  // 3. Update Current Session if matches
  const current = localStorage.getItem(LOCAL_SESSION_KEY);
  if (current) {
    const parsed = JSON.parse(current);
    if (parsed.id === updatedUser.id) {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(updatedUser));
    }
  }
};

export const getStoredTranscriptions = async (userId: string): Promise<TranscriptionRecord[]> => {
  let cloudRecords: TranscriptionRecord[] = [];
  const deletedIds = getDeletedIds();
  
  // 1. Fetch from Cloud
  try {
    const { data, error } = await supabase
      .from('transcriptions')
      .select('*')
      .eq('userId', userId)
      .order('timestamp', { ascending: false });

    if (!error && data) {
       cloudRecords = data as TranscriptionRecord[];
    }
  } catch (err) {}

  // 2. Fetch from Local
  const localRecords = getLocalData<TranscriptionRecord>(TRANSCRIPTIONS_STORAGE_KEY);
  const userLocalRecords = localRecords.filter(t => t.userId === userId);

  // 3. Merge Strategies
  const recordMap = new Map<string, TranscriptionRecord>();
  
  // Add Cloud first
  cloudRecords.forEach(r => recordMap.set(r.id, r));
  
  // Add Local (if not present)
  userLocalRecords.forEach(r => {
    if (!recordMap.has(r.id)) recordMap.set(r.id, r);
  });

  // 4. Filter out Tombstones (Deleted items)
  const finalRecords = Array.from(recordMap.values())
    .filter(r => !deletedIds.includes(r.id))
    .sort((a, b) => b.timestamp - a.timestamp);

  return finalRecords;
};

export const saveTranscription = async (record: TranscriptionRecord) => {
  // 1. Cloud
  try {
    await supabase.from('transcriptions').insert([record]);
  } catch (err) {}

  // 2. Local
  const all = getLocalData<TranscriptionRecord>(TRANSCRIPTIONS_STORAGE_KEY);
  all.push(record);
  setLocalData(TRANSCRIPTIONS_STORAGE_KEY, all);
};

export const deleteTranscription = async (id: string): Promise<boolean> => {
  // Always mark as deleted locally first to ensure immediate effect
  markAsDeleted(id);

  // Remove from local storage array (cleanup)
  const all = getLocalData<TranscriptionRecord>(TRANSCRIPTIONS_STORAGE_KEY);
  const filtered = all.filter(t => t.id !== id);
  setLocalData(TRANSCRIPTIONS_STORAGE_KEY, filtered);

  // Try Cloud delete
  try {
    await supabase.from('transcriptions').delete().eq('id', id);
  } catch (err) {}

  return true;
};

export const clearUserHistory = async (userId: string): Promise<boolean> => {
  const records = await getStoredTranscriptions(userId);
  records.forEach(r => markAsDeleted(r.id));

  const all = getLocalData<TranscriptionRecord>(TRANSCRIPTIONS_STORAGE_KEY);
  const filtered = all.filter(t => t.userId !== userId);
  setLocalData(TRANSCRIPTIONS_STORAGE_KEY, filtered);

  try {
    await supabase.from('transcriptions').delete().eq('userId', userId);
  } catch (e) {}

  return true;
};

export const wipeAllHistory = async (): Promise<boolean> => {
  try {
    // Delete all rows in cloud
    await supabase.from('transcriptions').delete().neq('id', 'void_placeholder');
  } catch (e) {}

  // Full local purge
  localStorage.removeItem(TRANSCRIPTIONS_STORAGE_KEY);
  localStorage.removeItem(DELETED_IDS_KEY);
  
  return true;
};

export const getLocalSession = (): User | null => {
  const saved = localStorage.getItem(LOCAL_SESSION_KEY);
  return saved ? JSON.parse(saved) : null;
};

export const setLocalSession = (user: User | null) => {
  if (user) {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  }
};
