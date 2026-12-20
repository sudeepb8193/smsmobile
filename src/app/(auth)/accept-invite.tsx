import { useLocalSearchParams } from 'expo-router';
import { AcceptInviteScreen } from '@/features/user';

export default function AcceptInviteRoute() {
  const { token } = useLocalSearchParams<{ token?: string | string[] }>();
  const resolvedToken = Array.isArray(token) ? token[0] : token;

  return <AcceptInviteScreen token={resolvedToken} />;
}
