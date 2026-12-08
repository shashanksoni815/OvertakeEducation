/**
 * Engineering interface for parent/guardian verifiable consent.
 * NOTE (DPDP Compliance / Engineering Support Only — Not Legal Advice):
 * Basic email-based guardian confirmation does NOT necessarily satisfy the statutory
 * verifiable parental consent standard under India's DPDP Act & Rules. Replace or wrap
 * EmailGuardianVerifier with a stronger verification adapter (e.g. DigiLocker / ID check)
 * after legal review.
 */
import {
  buildGuardianConsentTemplate,
  enqueueEmail,
  generateRawToken,
  hashOneTimeToken,
} from './emailService';

export const CURRENT_GUARDIAN_NOTICE_VERSION = '2026-12-08-v1';

export interface GuardianConsentChallenge {
  consentTokenHash: string;
  withdrawTokenHash: string;
  expiresAt: Date;
  noticeVersion: string;
}

export interface GuardianVerifier {
  methodName: string;
  initiateConsent(input: {
    studentName: string;
    guardianEmail: string;
  }): Promise<GuardianConsentChallenge>;
}

export class EmailGuardianVerifier implements GuardianVerifier {
  methodName = 'email_link_v1';

  async initiateConsent(input: {
    studentName: string;
    guardianEmail: string;
  }): Promise<GuardianConsentChallenge> {
    const rawConsentToken = generateRawToken();
    const rawWithdrawToken = generateRawToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const tpl = buildGuardianConsentTemplate({
      studentName: input.studentName,
      consentToken: rawConsentToken,
      withdrawToken: rawWithdrawToken,
      noticeVersion: CURRENT_GUARDIAN_NOTICE_VERSION,
    });

    await enqueueEmail({
      to: input.guardianEmail.toLowerCase().trim(),
      ...tpl,
    });

    return {
      consentTokenHash: hashOneTimeToken(rawConsentToken),
      withdrawTokenHash: hashOneTimeToken(rawWithdrawToken),
      expiresAt,
      noticeVersion: CURRENT_GUARDIAN_NOTICE_VERSION,
    };
  }
}

let activeGuardianVerifier: GuardianVerifier = new EmailGuardianVerifier();

export function getGuardianVerifier(): GuardianVerifier {
  return activeGuardianVerifier;
}

export function setGuardianVerifier(verifier: GuardianVerifier): void {
  activeGuardianVerifier = verifier;
}

export function isGuardianConsentRequired(): boolean {
  return process.env.GUARDIAN_CONSENT_REQUIRED === 'true';
}
