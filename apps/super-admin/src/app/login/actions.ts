'use server';

import { staffLoginSchema } from '@sealand/validation';
import { redirect } from 'next/navigation';

import { clearSuperAdminSession, createSuperAdminSession } from '@/lib/super-admin-auth';

export async function loginAction(formData: FormData) {
  const parseResult = staffLoginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parseResult.success) {
    redirect('/login?error=invalid-form');
  }

  const result = await createSuperAdminSession(parseResult.data);

  if (!result.ok) {
    const params = new URLSearchParams({
      error: result.reason,
      email: parseResult.data.email,
    });

    redirect(`/login?${params.toString()}`);
  }

  redirect('/dashboard');
}

export async function logoutAction() {
  await clearSuperAdminSession();
  redirect('/login');
}
