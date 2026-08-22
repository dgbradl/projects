import { type Firestore, collection, doc } from 'firebase/firestore';

// One place for the document layout, so the security rules in `firestore.rules`
// and the code that reads them can be checked against each other.
//
//   users/{uid}                                     → { coupleId }
//   couples/{coupleId}                              → { memberIds, createdAt }
//   couples/{coupleId}/exchanges/{id}               → exchange, WITHOUT answer text
//   couples/{coupleId}/exchanges/{id}/answers/{uid} → { text, answeredAt }
//   couples/{coupleId}/presence/{exchangeId}        → { [uid]: heartbeatMs }
//   couples/{coupleId}/consents/{exchangeId}        → { [uid]: agreedAtMs }
//   inviteCodes/{CODE}                              → { coupleId, expiresAt }

export const userDoc = (db: Firestore, uid: string) => doc(db, 'users', uid);
export const coupleDoc = (db: Firestore, coupleId: string) => doc(db, 'couples', coupleId);
export const inviteDoc = (db: Firestore, code: string) => doc(db, 'inviteCodes', code);

export const exchangesCol = (db: Firestore, coupleId: string) =>
  collection(db, 'couples', coupleId, 'exchanges');
export const exchangeDoc = (db: Firestore, coupleId: string, exchangeId: string) =>
  doc(db, 'couples', coupleId, 'exchanges', exchangeId);

/**
 * Answer text lives one document per author, NOT as a map on the exchange, so a
 * security rule can withhold the partner's text until the reveal. Read these by
 * document id only: a Firestore query is rejected outright when any matched
 * document might be unreadable, so querying the collection would fail for both.
 */
export const answerDoc = (db: Firestore, coupleId: string, exchangeId: string, uid: string) =>
  doc(db, 'couples', coupleId, 'exchanges', exchangeId, 'answers', uid);

export const presenceDoc = (db: Firestore, coupleId: string, exchangeId: string) =>
  doc(db, 'couples', coupleId, 'presence', exchangeId);

/**
 * Who has agreed to open a grenade. Unlike presence — a heartbeat that means "I
 * am holding the button right now" — consent is durable: you agreed, and it
 * stays agreed if you put the phone down. The rules require both members here
 * before the reveal is allowed, so this is a gate, not a courtesy.
 */
export const consentDoc = (db: Firestore, coupleId: string, exchangeId: string) =>
  doc(db, 'couples', coupleId, 'consents', exchangeId);
