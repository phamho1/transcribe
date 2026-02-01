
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

export const getStoredUsers = async (): Promise<User[]> => {
  try {
    const { data, error } = await supabase.from('users').select('*');
    if (!error && data) return data as User[];
  } catch (err) {
    console.warn("Supabase unreachable, falling back to local storage.");
  }
  return getLocalData<User>(USERS_STORAGE_KEY);
};

export const saveUsers = async (users: User[]) => {
  try {
    await supabase.from('users').upsert(users, { onConflict: 'id' });
  } catch (e) {}
  setLocalData(USERS_STORAGE_KEY, users);
};

export const registerUser = async (user: User): Promise<boolean> => {
  try {
    await supabase.from('users').insert([user]);
  } catch (err) {}

  const users = getLocalData<User>(USERS_STORAGE_KEY);
  if (!users.find(u => u.email === user.email)) {
    users.push(user);
    setLocalData(USERS_STORAGE_KEY, users);
  }
  return true; 
};

export const updateUser = async (updatedUser: User) => {
  try {
    await supabase.from('users').update(updatedUser).eq('id', updatedUser.id);
  } catch (err) {}

  const users = getLocalData<User>(USERS_STORAGE_KEY);
  const index = users.findIndex(u => u.id === updatedUser.id);
  if (index !== -1) {
    users[index] = updatedUser;
    setLocalData(USERS_STORAGE_KEY, users);
  }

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

  // 3. Merge
  const recordMap = new Map<string, TranscriptionRecord>();
  cloudRecords.forEach(r => recordMap.set(r.id, r));
  userLocalRecords.forEach(r => {
    if (!recordMap.has(r.id)) recordMap.set(r.id, r);
  });

  // 4. Filter out Tombstones
  const finalRecords = Array.from(recordMap.values())
    .filter(r => !deletedIds.includes(r.id))
    .sort((a, b) => b.timestamp - a.timestamp);

  return finalRecords;
};

export const saveTranscription = async (record: TranscriptionRecord) => {
  try {
    await supabase.from('transcriptions').insert([record]);
  } catch (err) {}

  const all = getLocalData<TranscriptionRecord>(TRANSCRIPTIONS_STORAGE_KEY);
  all.push(record);
  setLocalData(TRANSCRIPTIONS_STORAGE_KEY, all);
};

export const deleteTranscription = async (id: string): Promise<boolean> => {
  // Always mark as deleted locally first to ensure immediate effect
  markAsDeleted(id);

  // Remove from local storage array
  const all = getLocalData<TranscriptionRecord>(TRANSCRIPTIONS_STORAGE_KEY);
  const filtered = all.filter(t => t.id !== id);
  setLocalData(TRANSCRIPTIONS_STORAGE_KEY, filtered);

  // Try Cloud delete (don't wait for it to finish UI-wise)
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
