import { USER_GENDER } from '../users/user.constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class KakaoClient {
  async profile(code: string, verifier: string) {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: process.env.KAKAO_CLIENT_ID || '',
      redirect_uri: process.env.KAKAO_REDIRECT_URI || '',
      code,
      code_verifier: verifier,
    });
    if (process.env.KAKAO_CLIENT_SECRET) body.set('client_secret', process.env.KAKAO_CLIENT_SECRET);
    const exchanged = await fetch('https://kauth.kakao.com/oauth/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!exchanged.ok) throw Error('Kakao code exchange failed');
    const token = (await exchanged.json()) as { access_token: string };
    const profile = await fetch('https://kapi.kakao.com/v2/user/me', {
      headers: { authorization: `Bearer ${token.access_token}` },
    });
    if (!profile.ok) throw Error('Kakao profile failed');
    const user = (await profile.json()) as {
      id: number;
      kakao_account?: { gender?: string; birthday?: string; birthyear?: string };
    };
    if (!user.id) throw Error('Kakao subject missing');
    const account = user.kakao_account;
    const supplied = account?.gender;
    const birthday = account?.birthday; // "MMDD"
    const birthMonth = birthday && /^\d{4}$/.test(birthday) ? Number(birthday.slice(0, 2)) : null;
    const birthDay = birthday && /^\d{4}$/.test(birthday) ? Number(birthday.slice(2, 4)) : null;
    const birthyear = account?.birthyear; // "YYYY"
    const birthYear = birthyear && /^\d{4}$/.test(birthyear) ? Number(birthyear) : null;
    return {
      subject: String(user.id),
      gender: supplied === USER_GENDER.MALE || supplied === USER_GENDER.FEMALE ? supplied : null,
      birthYear,
      birthMonth,
      birthDay,
    };
  }
}
