import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { MOOD_LABELS, Moodtype } from '../constants/moods';
import { useAuth } from '../context/AuthProvider';

interface MoodEntry {
  id: string;
  date: string;
  mood: Moodtype;
  note?: string;
}

export default function useMoodStore() {
  const { user } = useAuth();
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getStorageKey = useCallback(() => {
    return user ? `moods_${user.uid}` : 'moods_guest';
  }, [user]);

  const validateMoodEntry = (entry: any): entry is MoodEntry => {
    return (
      entry &&
      typeof entry?.id === 'string' &&
      typeof entry?.date === 'string' &&
      entry?.mood && 
      Object.keys(MOOD_LABELS).includes(entry.mood)
    );
  };

  const loadMoods = useCallback(async () => {
    try {
      setIsLoading(true);
      const stored = await AsyncStorage.getItem(getStorageKey());
      if (stored) {
        const parsed = JSON.parse(stored);
        const validated = Array.isArray(parsed) ? parsed.filter(validateMoodEntry) : [];
        setMoods(validated);
      }
    } catch (err) {
      setError('Failed to load mood data');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [getStorageKey]);

  useEffect(() => {
    loadMoods();
  }, [loadMoods]);

  const addMood = async (mood: Moodtype, note?: string) => {
    try {
      const newEntry: MoodEntry = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        mood,
        note,
      };
      const updated = [...moods, newEntry];
      setMoods(updated);
      await AsyncStorage.setItem(getStorageKey(), JSON.stringify(updated));
    } catch (err) {
      setError('Failed to save mood');
      console.error(err);
    }
  };

  const getMoodsByDate = () => {
    return [...moods].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  };

  const getMoodCounts = () => {
    return moods.reduce((counts, { mood }) => {
      counts[mood] = (counts[mood] || 0) + 1;
      return counts;
    }, {} as Record<Moodtype, number>);
  };

  return { 
    moods, 
    addMood, 
    getMoodsByDate,
    getMoodCounts,
    isLoading, 
    error,
    resetStorage: async () => {
      try {
        await AsyncStorage.removeItem(getStorageKey());
        setMoods([]);
      } catch (err) {
        setError('Failed to reset data');
      }
    }
  };
}