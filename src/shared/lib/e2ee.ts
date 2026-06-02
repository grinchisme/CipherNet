const PRIVATE_KEY_STORAGE_PREFIX = 'ciphernet_e2ee_private_key_';
const PUBLIC_KEY_STORAGE_PREFIX = 'ciphernet_e2ee_public_key_';
const MESSAGE_KEY_STORAGE_PREFIX = 'ciphernet_e2ee_message_keys_';
const MAX_CACHED_MESSAGE_KEYS = 250;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const privateKeyCache = new Map<number, CryptoKey>();
const publicKeyCache = new Map<string, CryptoKey>();

interface StoredMessageKeyEntry {
  fingerprint: string;
  aes_key: string;
}

export interface EncryptedMessagePayload {
  ciphertext: string;
  encrypted_key: string;
  iv: string;
}

function getPrivateKeyStorageKey(userId: number) {
  return `${PRIVATE_KEY_STORAGE_PREFIX}${userId}`;
}

function getPublicKeyStorageKey(userId: number) {
  return `${PUBLIC_KEY_STORAGE_PREFIX}${userId}`;
}

function getMessageKeyStorageKey(userId: number) {
  return `${MESSAGE_KEY_STORAGE_PREFIX}${userId}`;
}

function getMessageFingerprint(payload: EncryptedMessagePayload) {
  return `${payload.ciphertext}:${payload.encrypted_key}:${payload.iv}`;
}

function readStoredMessageKeys(userId: number): StoredMessageKeyEntry[] {
  const storedKeys = localStorage.getItem(getMessageKeyStorageKey(userId));

  if (!storedKeys) {
    return [];
  }

  try {
    const parsed = JSON.parse(storedKeys) as StoredMessageKeyEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    localStorage.removeItem(getMessageKeyStorageKey(userId));
    return [];
  }
}

function writeStoredMessageKeys(userId: number, entries: StoredMessageKeyEntry[]) {
  localStorage.setItem(
    getMessageKeyStorageKey(userId),
    JSON.stringify(entries.slice(0, MAX_CACHED_MESSAGE_KEYS)),
  );
}

function cacheSenderMessageKey(
  userId: number,
  payload: EncryptedMessagePayload,
  rawAesKeyBase64: string,
) {
  const fingerprint = getMessageFingerprint(payload);
  const nextEntries = [
    {
      fingerprint,
      aes_key: rawAesKeyBase64,
    },
    ...readStoredMessageKeys(userId).filter((entry) => entry.fingerprint !== fingerprint),
  ];

  writeStoredMessageKeys(userId, nextEntries);
}

function getCachedSenderMessageKey(
  userId: number,
  payload: EncryptedMessagePayload,
): string | null {
  const fingerprint = getMessageFingerprint(payload);
  const matchedEntry = readStoredMessageKeys(userId).find(
    (entry) => entry.fingerprint === fingerprint,
  );

  return matchedEntry?.aes_key ?? null;
}

async function exportPublicKey(publicKey: CryptoKey) {
  const exportedPublicKey = await crypto.subtle.exportKey('spki', publicKey);
  return arrayBufferToBase64(exportedPublicKey);
}

async function exportPrivateKey(privateKey: CryptoKey) {
  const exportedPrivateKey = await crypto.subtle.exportKey('pkcs8', privateKey);
  return arrayBufferToBase64(exportedPrivateKey);
}

async function importAesKey(rawAesKey: ArrayBuffer) {
  return crypto.subtle.importKey('raw', rawAesKey, { name: 'AES-GCM' }, false, [
    'decrypt',
  ]);
}

async function decryptWithAesKey(
  payload: EncryptedMessagePayload,
  aesKey: CryptoKey,
) {
  const decryptedBuffer = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: new Uint8Array(base64ToArrayBuffer(payload.iv)),
    },
    aesKey,
    base64ToArrayBuffer(payload.ciphertext),
  );

  return textDecoder.decode(decryptedBuffer);
}

export function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';

  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }

  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes.buffer;
}

export async function importPublicKey(publicKey: string) {
  const cachedPublicKey = publicKeyCache.get(publicKey);

  if (cachedPublicKey) {
    return cachedPublicKey;
  }

  const importedPublicKey = await crypto.subtle.importKey(
    'spki',
    base64ToArrayBuffer(publicKey),
    {
      name: 'RSA-OAEP',
      hash: 'SHA-256',
    },
    true,
    ['encrypt'],
  );

  publicKeyCache.set(publicKey, importedPublicKey);
  return importedPublicKey;
}

export async function importPrivateKey(privateKey: string) {
  return crypto.subtle.importKey(
    'pkcs8',
    base64ToArrayBuffer(privateKey),
    {
      name: 'RSA-OAEP',
      hash: 'SHA-256',
    },
    true,
    ['decrypt'],
  );
}

export async function generateUserKeyPair() {
  return crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['encrypt', 'decrypt'],
  );
}

export async function ensureUserKeyPair(userId: number) {
  const storedPrivateKey = localStorage.getItem(getPrivateKeyStorageKey(userId));
  const storedPublicKey = localStorage.getItem(getPublicKeyStorageKey(userId));

  if (storedPrivateKey && storedPublicKey) {
    const [privateKey, publicCryptoKey] = await Promise.all([
      importPrivateKey(storedPrivateKey),
      importPublicKey(storedPublicKey),
    ]);

    privateKeyCache.set(userId, privateKey);

    return {
      publicKey: storedPublicKey,
      publicCryptoKey,
      privateKey,
      isNew: false,
    };
  }

  const keyPair = await generateUserKeyPair();
  const [publicKey, privateKey] = await Promise.all([
    exportPublicKey(keyPair.publicKey),
    exportPrivateKey(keyPair.privateKey),
  ]);

  localStorage.setItem(getPublicKeyStorageKey(userId), publicKey);
  localStorage.setItem(getPrivateKeyStorageKey(userId), privateKey);

  privateKeyCache.set(userId, keyPair.privateKey);
  publicKeyCache.set(publicKey, keyPair.publicKey);

  return {
    publicKey,
    publicCryptoKey: keyPair.publicKey,
    privateKey: keyPair.privateKey,
    isNew: true,
  };
}

export async function initializeUserE2EE<T extends { id: number; public_key?: string | null }>(
  user: T,
  syncPublicKey: (publicKey: string) => Promise<void>,
): Promise<T & { public_key: string }> {
  const keyPair = await ensureUserKeyPair(user.id);

  if (user.public_key !== keyPair.publicKey) {
    await syncPublicKey(keyPair.publicKey);
  }

  return {
    ...user,
    public_key: keyPair.publicKey,
  };
}

export async function getPrivateKey(userId: number) {
  const cachedPrivateKey = privateKeyCache.get(userId);

  if (cachedPrivateKey) {
    return cachedPrivateKey;
  }

  const storedPrivateKey = localStorage.getItem(getPrivateKeyStorageKey(userId));

  if (!storedPrivateKey) {
    return null;
  }

  const importedPrivateKey = await importPrivateKey(storedPrivateKey);
  privateKeyCache.set(userId, importedPrivateKey);
  return importedPrivateKey;
}

export async function encryptMessage(
  plaintext: string,
  recipientPublicKey: string | CryptoKey,
  options?: { senderUserId?: number },
): Promise<EncryptedMessagePayload> {
  const importedRecipientPublicKey =
    typeof recipientPublicKey === 'string'
      ? await importPublicKey(recipientPublicKey)
      : recipientPublicKey;
  const aesKey = await crypto.subtle.generateKey(
    {
      name: 'AES-GCM',
      length: 256,
    },
    true,
    ['encrypt', 'decrypt'],
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertextBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    aesKey,
    textEncoder.encode(plaintext),
  );
  const rawAesKey = await crypto.subtle.exportKey('raw', aesKey);
  const encryptedAesKey = await crypto.subtle.encrypt(
    {
      name: 'RSA-OAEP',
    },
    importedRecipientPublicKey,
    rawAesKey,
  );
  const payload = {
    ciphertext: arrayBufferToBase64(ciphertextBuffer),
    encrypted_key: arrayBufferToBase64(encryptedAesKey),
    iv: arrayBufferToBase64(iv.buffer),
  };

  if (options?.senderUserId !== undefined) {
    cacheSenderMessageKey(
      options.senderUserId,
      payload,
      arrayBufferToBase64(rawAesKey),
    );
  }

  return payload;
}

export async function decryptMessage(
  payload: EncryptedMessagePayload,
  privateKey: CryptoKey,
  options?: { viewerUserId?: number; useSenderKeyCache?: boolean },
) {
  try {
    const rawAesKey = await crypto.subtle.decrypt(
      {
        name: 'RSA-OAEP',
      },
      privateKey,
      base64ToArrayBuffer(payload.encrypted_key),
    );
    const aesKey = await importAesKey(rawAesKey);

    return decryptWithAesKey(payload, aesKey);
  } catch (error) {
    if (!options?.useSenderKeyCache || options.viewerUserId === undefined) {
      throw error;
    }

    const cachedSenderKey = getCachedSenderMessageKey(options.viewerUserId, payload);

    if (!cachedSenderKey) {
      throw error;
    }

    const aesKey = await importAesKey(base64ToArrayBuffer(cachedSenderKey));
    return decryptWithAesKey(payload, aesKey);
  }
}

export async function decryptStoredTextMessage(
  payload: Partial<EncryptedMessagePayload> & {
    text?: string | null;
    sender_id?: number | string | null;
  },
  viewerUserId: number,
) {
  if (!payload.ciphertext || !payload.encrypted_key || !payload.iv) {
    return payload.text ?? undefined;
  }

  const privateKey = await getPrivateKey(viewerUserId);

  if (!privateKey) {
    return payload.text ?? 'Encrypted message unavailable';
  }

  try {
    return await decryptMessage(
      {
        ciphertext: payload.ciphertext,
        encrypted_key: payload.encrypted_key,
        iv: payload.iv,
      },
      privateKey,
      {
        viewerUserId,
        useSenderKeyCache: Number(payload.sender_id) === viewerUserId,
      },
    );
  } catch {
    return payload.text ?? 'Encrypted message unavailable';
  }
}
