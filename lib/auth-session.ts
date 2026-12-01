import { auth } from '@/auth';

export const DEMO_USER_ID = '64b8f0000000000000000001';

export async function getSessionUser() {
  const session = await auth();

  if (session?.user?.id) {
    return {
      userId: session.user.id,
      name: session.user.name || 'Patient',
      email: session.user.email || 'patient@medora.local',
      isAuthenticated: true,
    };
  }

  // Graceful fallback for local development or when ENABLE_AUTH=false
  if (process.env.ENABLE_AUTH !== 'true') {
    return {
      userId: DEMO_USER_ID,
      name: 'Demo Patient',
      email: 'demo@medora.local',
      isAuthenticated: false,
    };
  }

  return null;
}
