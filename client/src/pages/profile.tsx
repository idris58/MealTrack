/**
 * Legacy /app/profile alias.
 * Account, security, mess details and danger-zone controls now live in Settings.
 */

import { useEffect } from 'react';
import { useLocation } from 'wouter';

export default function ProfilePage() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    setLocation('/app/settings#account');
  }, [setLocation]);

  return null;
}
