import { isGoogleAuthConfigured } from '@/auth/googleConfig';

import { GoogleAuthService } from './auth/GoogleAuthService';
import { LocalExchangeRepository } from './local/LocalExchangeRepository';
import { LocalPackRepository } from './local/LocalPackRepository';
import { MockPartnerService } from './local/MockPartnerService';
import { asyncStorageKV } from './local/asyncStorageKV';
import type { KeyValueStore } from './local/storage';
import type { AuthService, ExchangeRepository, PackRepository, PartnerService } from './repositories';

export interface Repositories {
  exchanges: ExchangeRepository;
  packs: PackRepository;
  partner: PartnerService;
  auth: AuthService;
}

// Single wiring point. The Firebase milestone adds createFirebaseRepositories()
// here and nothing else in the app changes.
export function createLocalRepositories(
  kv: KeyValueStore = asyncStorageKV,
  isImpatient: () => boolean = () => false
): Repositories & { partner: MockPartnerService } {
  const exchanges = new LocalExchangeRepository(kv);
  const partner = new MockPartnerService(kv, exchanges, isImpatient);
  const auth = new GoogleAuthService(kv, { isConfigured: isGoogleAuthConfigured });
  return { exchanges, packs: new LocalPackRepository(), partner, auth };
}
