/** English source strings for Settings. Keys are stable so BN can be added later. */

export const settingsCopy = {
  header: {
    title: 'Settings',
    description: 'Your account, mess configuration, preferences and data — in one place.',
    done: 'Back to dashboard',
  },
  groups: {
    personal: 'Personal',
    mess: 'Mess',
    preferences: 'Preferences',
    danger: 'Danger zone',
  },
  sections: {
    account: { label: 'Account', title: 'Your account', description: 'Your identity and how you appear to the mess.' },
    security: { label: 'Security', title: 'Security', description: 'Password and active sessions for your account.' },
    appearance: { label: 'Appearance', title: 'Appearance', description: 'Theme and language for this browser.' },
    messDetails: { label: 'Mess details', title: 'Mess details', description: 'Name, time zone and how shared costs are split.' },
    cycles: { label: 'Cycle operations', title: 'Cycle operations', description: 'Run, rename and close the active meal cycle.' },
    sharing: { label: 'Sharing', title: 'Public sharing', description: 'Read-only access for people outside your mess.' },
    notices: { label: 'Notice board', title: 'Notice board', description: 'One place to publish and manage mess announcements.' },
    notifications: { label: 'Notifications', title: 'Notifications', description: 'Push delivery and meal reminders.' },
    data: { label: 'Data & backup', title: 'Data & backup', description: 'Export your data before making destructive changes.' },
    danger: { label: 'Danger zone', title: 'Danger zone', description: 'Irreversible actions. Please proceed with caution.' },
  },
  common: {
    saving: 'Saving…',
    saved: 'Saved',
    cancel: 'Cancel',
    save: 'Save changes',
    edit: 'Edit',
    offline: 'You’re offline. Reconnect before saving changes.',
    managerOnly: 'Manager only',
    required: 'Required',
  },
  danger: {
    transfer: 'Transfer manager role',
    leave: 'Leave mess',
    deleteMess: 'Delete mess',
    deleteAccount: 'Delete account',
    typedConfirm: 'Type DELETE to confirm',
  },
} as const;
