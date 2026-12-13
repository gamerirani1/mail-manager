// Helper utilities for WebAuthn Biometrics / Fingerprint Login

export const isInIframe = (): boolean => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

export const isBiometricsSupported = async (): Promise<boolean> => {
  if (!window.PublicKeyCredential) {
    return false;
  }
  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    return available;
  } catch {
    return false;
  }
};

export const registerBiometricCredential = async (
  username: string = 'کاربر پنل جیمیل'
): Promise<{ success: boolean; credentialId?: string; error?: string }> => {
  if (!window.PublicKeyCredential) {
    return { success: false, error: 'مرورگر شما از ورود بیومتریک / اثر انگشت پشتیبانی نمی‌کند.' };
  }

  try {
    const userIdBytes = new Uint8Array(16);
    window.crypto.getRandomValues(userIdBytes);

    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
      challenge,
      rp: {
        name: 'Mail Manager',
      },
      user: {
        id: userIdBytes,
        name: username,
        displayName: username,
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' }, // ES256
        { alg: -257, type: 'public-key' }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform', // Built-in fingerprint / FaceID / TouchID / Windows Hello
        userVerification: 'required',
      },
      timeout: 60000,
    };

    const credential = (await navigator.credentials.create({
      publicKey: publicKeyCredentialCreationOptions,
    })) as PublicKeyCredential;

    if (!credential) {
      return { success: false, error: 'تأیید هویت بیومتریک انجام نشد.' };
    }

    // Convert rawId buffer to base64url string
    const rawIdArr = new Uint8Array(credential.rawId);
    let binaryStr = '';
    for (let i = 0; i < rawIdArr.byteLength; i++) {
      binaryStr += String.fromCharCode(rawIdArr[i]);
    }
    const credentialId = btoa(binaryStr);

    return { success: true, credentialId };
  } catch (err: any) {
    console.error('Biometric registration error:', err);
    const errMsg = err?.message || '';
    if (errMsg.includes('publickey-credentials') || errMsg.includes('Permissions Policy') || isInIframe()) {
      return {
        success: false,
        error: 'ثبت اثر انگشت درون کادر پیش‌نمایش (iFrame) امکان‌پذیر نیست. لطفاً برنامه را در «تب جدید مرورگر» باز کرده و اثر انگشت را ثبت نمایید.',
      };
    }
    if (err.name === 'NotAllowedError') {
      return { success: false, error: 'عملیات توسط کاربر لغو شد یا حسگر اثر انگشت تایید نشد.' };
    }
    return { success: false, error: errMsg || 'خطا در ثبت اثر انگشت.' };
  }
};

export const verifyBiometricCredential = async (
  storedCredentialId: string
): Promise<{ success: boolean; error?: string }> => {
  if (!window.PublicKeyCredential || !storedCredentialId) {
    return { success: false, error: 'ورود با اثر انگشت تنظیم نشده است.' };
  }

  try {
    // Convert base64url back to Uint8Array
    const binaryStr = atob(storedCredentialId);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
      challenge,
      allowCredentials: [
        {
          id: bytes,
          type: 'public-key',
          transports: ['internal'],
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    };

    const assertion = (await navigator.credentials.get({
      publicKey: publicKeyCredentialRequestOptions,
    })) as PublicKeyCredential;

    if (assertion) {
      return { success: true };
    } else {
      return { success: false, error: 'احراز هویت بیومتریک تأیید نشد.' };
    }
  } catch (err: any) {
    console.error('Biometric verification error:', err);
    const errMsg = err?.message || '';
    if (errMsg.includes('publickey-credentials') || errMsg.includes('Permissions Policy') || isInIframe()) {
      return {
        success: false,
        error: 'استفاده از اثر انگشت درون پیش‌نمایش (iFrame) مجاز نیست. لطفاً برنامه را در «تب جدید» باز کنید.',
      };
    }
    if (err.name === 'NotAllowedError') {
      return { success: false, error: 'احراز هویت بیومتریک لغو شد یا اثر انگشت ناشناخته بود.' };
    }
    return { success: false, error: errMsg || 'خطا در احراز هویت بیومتریک.' };
  }
};
