import AsyncStorage from '@react-native-async-storage/async-storage';

import type { KeyValueStore } from './storage';

export const asyncStorageKV: KeyValueStore = AsyncStorage;
