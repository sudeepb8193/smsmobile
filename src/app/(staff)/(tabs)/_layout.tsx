import { Tabs } from 'expo-router';
import { CalendarDays, Home, ListChecks, Menu, Users } from 'lucide-react-native';
import { usePermission } from '@/hooks';
import { useSmsTheme } from '@/theme';

export default function StaffTabsLayout() {
  const theme = useSmsTheme();
  const { canAny } = usePermission();

  const canSeeCalendar = canAny(['appointments.view', 'appointments.view_own', 'staff_schedule.view']);
  const canSeeQueue = canAny(['appointments.view', 'pos.view']);
  const canSeeCustomers = canAny(['customers.view']);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          href: canSeeCalendar ? undefined : null,
          tabBarIcon: ({ color, size }) => <CalendarDays size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="queue"
        options={{
          title: 'Queue',
          href: canSeeQueue ? undefined : null,
          tabBarIcon: ({ color, size }) => <ListChecks size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          title: 'Customers',
          href: canSeeCustomers ? undefined : null,
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'More',
          tabBarIcon: ({ color, size }) => <Menu size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
