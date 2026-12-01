/** Single typed source of truth for Settings permissions. */

export type SettingsRole = 'manager' | 'coordinator' | 'member';

export interface SettingsAccess {
  viewAccount: boolean;
  editAccount: boolean;
  manageSecurity: boolean;
  manageAppearance: boolean;
  viewMessDetails: boolean;
  editMessDetails: boolean;
  manageCycles: boolean;
  viewSharing: boolean;
  editSharing: boolean;
  postNotices: boolean;
  manageReminderTime: boolean;
  manageNotifications: boolean;
  exportOwnData: boolean;
  exportMessData: boolean;
  transferManager: boolean;
  leaveMess: boolean;
  deleteMess: boolean;
  deleteAccount: boolean;
}

export function getSettingsAccess(role?: SettingsRole | null): SettingsAccess {
  const isManager = role === 'manager';
  const isCoordinator = role === 'coordinator';
  const isStaff = isManager || isCoordinator;

  return {
    viewAccount: true,
    editAccount: true,
    manageSecurity: true,
    manageAppearance: true,
    viewMessDetails: isStaff,
    editMessDetails: isManager,
    manageCycles: isManager,
    viewSharing: isStaff,
    editSharing: isManager,
    postNotices: isStaff,
    manageReminderTime: isStaff,
    manageNotifications: true,
    exportOwnData: true,
    exportMessData: isManager,
    transferManager: isManager,
    leaveMess: !isManager && Boolean(role),
    deleteMess: isManager,
    deleteAccount: true,
  };
}
