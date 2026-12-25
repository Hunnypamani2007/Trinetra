import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AudioLines,
  ChevronRight,
  FileSearch,
  FileText,
  FolderLock,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  Menu,
  Scale,
  Settings,
  Shield,
  User,
  Video,
  X,
} from 'lucide-react';
import { TrinetraLogo } from '../components/TrinetraLogo';
import { useWorkspace } from '../context/WorkspaceContext';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const OVERVIEW_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
];

const MEDIA_ITEMS: NavItem[] = [
  { to: '/media-intelligence', label: 'Media Intelligence', icon: Shield, end: true },
  { to: '/media-intelligence/image', label: 'Image Analysis', icon: ImageIcon },
  { to: '/media-intelligence/video', label: 'Video Analysis', icon: Video },
  { to: '/media-intelligence/audio', label: 'Audio Analysis', icon: AudioLines },
];

const SAFETY_ITEMS: NavItem[] = [
  { to: '/womens-safety', label: "Women's Safety", icon: Scale, end: true },
  {
    to: '/womens-safety/image-investigation',
    label: 'Personal Image Check',
    icon: FileSearch,
  },
  { to: '/womens-safety/evidence-vault', label: 'Digital Evidence Vault', icon: FolderLock },
  {
    to: '/womens-safety/incident-documentation',
    label: 'Incident Documentation',
    icon: FileText,
  },
];

const RECORDS_ITEMS: NavItem[] = [
  { to: '/history', label: 'Analysis History', icon: History },
  { to: '/reports', label: 'Forensic Reports', icon: FileText },
  { to: '/privacy', label: 'Privacy Center', icon: Lock },
  { to: '/resources', label: 'Emergency Resources', icon: LifeBuoy },
  { to: '/profile', label: 'User Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/media-intelligence': 'Media Authenticity Intelligence',
  '/media-intelligence/image': 'Image Analysis',
  '/media-intelligence/video': 'Video Analysis',
  '/media-intelligence/audio': 'Audio Analysis',
  '/womens-safety': "Women's Digital Safety & Privacy",
  '/womens-safety/image-investigation': 'Personal Image Investigation',
  '/womens-safety/evidence-vault': 'Digital Evidence Vault',
  '/womens-safety/incident-documentation': 'Incident Documentation',
  '/history': 'Analysis History',
  '/reports': 'Forensic Reports',
  '/privacy': 'Privacy Center',
  '/resources': 'Help & Emergency Resources',
  '/profile': 'User Profile',
  '/settings': 'Settings',
};

export function AppShellLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const { profile, isGoogleAuthenticated, signOutStage1 } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();

  const currentTitle = ROUTE_TITLES[location.pathname] || 'Workspace';

  const handleSignOut = async () => {
    try {
      await signOutStage1();
      navigate('/login', { replace: true });
    } catch (err) {
      console.error('Failed to sign out cleanly:', err);
    }
  };

  const renderGroup = (heading: string, items: NavItem[], tone: 'plum' | 'sage' = 'plum') => (
    <div className="space-y-1">
      <p className="px-3 text-xs font-medium text-[#8E7B84] mb-1.5">{heading}</p>
      {items.map((item) => {
        const Icon = item.icon;
        const activeClasses =
          tone === 'sage'
            ? 'bg-[#EFF3E8] text-[#4D5D45] font-semibold border border-[#D6E0CD]'
            : 'bg-[#FCEBF0] text-[#8D546B] font-semibold border border-[#F0D5DF]';

        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors whitespace-nowrap ${
                isActive
                  ? activeClasses
                  : 'text-[#65525C] hover:text-[#2C1B26] hover:bg-[#FAF1EE]'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#EEDEE2]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#EEDEE2] bg-white">
        <TrinetraLogo size="sm" to="/dashboard" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#65525C] hover:bg-[#FAF1EE] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Workspace Navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {renderGroup('Overview', OVERVIEW_ITEMS, 'plum')}
        {renderGroup('Module 1: Media Authenticity', MEDIA_ITEMS, 'plum')}
        {renderGroup("Module 2: Women's Digital Safety", SAFETY_ITEMS, 'sage')}
        {renderGroup('Records & Governance', RECORDS_ITEMS, 'plum')}
      </nav>

      <div className="p-3 border-t border-[#EEDEE2] space-y-2">
        <div className="px-3 py-2 rounded-xl bg-[#FAF1EE] border border-[#EEDEE2] flex items-center gap-2.5">
          {isGoogleAuthenticated && profile.photoURL && !avatarFailed ? (
            <img
              src={profile.photoURL}
              alt=""
              onError={() => setAvatarFailed(true)}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#EEDEE2] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[#FCEBF0] border border-[#F0D5DF] text-[#8D546B] text-xs font-semibold flex items-center justify-center shrink-0">
              {(profile.displayName || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#2C1B26] truncate">{profile.displayName}</p>
            <p className="text-xs text-[#8E7B84] truncate">
              {isGoogleAuthenticated ? profile.email || 'Google Account Synced' : 'Local Preview Workspace'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#65525C] hover:text-[#2C1B26] hover:bg-[#FAF1EE] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FCF6F3] text-[#2C1B26]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#2C1B26]/30 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#EEDEE2] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#EEDEE2] bg-[#FAF1EE] text-[#2C1B26] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              <Link to="/dashboard" className="text-[#65525C] hover:text-[#8D546B] whitespace-nowrap">
                TRINETRA
              </Link>
              <ChevronRight className="w-4 h-4 text-[#C2A9B2] shrink-0" aria-hidden="true" />
              <span className="font-medium text-[#2C1B26] truncate">{currentTitle}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/resources"
              className="hidden sm:inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-[#4D5D45] bg-[#EFF3E8] border border-[#D6E0CD] hover:bg-[#E4ECDA] rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              Help &amp; Helplines
            </Link>
            <Link
              to="/profile"
              className="inline-flex items-center justify-center px-3.5 py-1.5 text-xs font-medium text-[#8D546B] bg-[#FCEBF0] border border-[#F0D5DF] hover:bg-[#F7DCE4] rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              Account
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
