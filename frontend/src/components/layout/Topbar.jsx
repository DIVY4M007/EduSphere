import React from 'react';
import { Moon, Sun, LogOut, ChevronDown, User as UserIcon, Building2 } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { useTheme } from '@/hooks/useTheme';

export function Topbar() {
  const user = useAuthStore((s) => s.user);
  const tenant = useAuthStore((s) => s.tenant);
  const logout = useAuthStore((s) => s.logout);
  const nav = useNavigate();
  const { theme, toggle } = useTheme();
  const initials = ((user?.first_name?.[0] || '') + (user?.last_name?.[0] || '')).toUpperCase() || 'U';
  return (
    <header data-testid="app-shell-topbar" className="glass sticky top-0 z-40 border-b" style={{ borderColor: 'hsl(var(--glass-border))' }}>
      <div className="h-14 px-4 sm:px-6 flex items-center gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Building2 className="w-4 h-4" />
          <span className="font-medium text-foreground">{tenant?.name || 'EduSphere ERP'}</span>
        </div>
        <div className="hidden md:flex flex-1">
          <Input data-testid="global-search" placeholder="Search (Ctrl+K)" className="h-9 w-[420px] max-w-full" />
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button data-testid="theme-toggle" onClick={toggle} className="h-9 w-9 rounded-lg grid place-items-center hover:bg-accent/60" aria-label="Toggle theme">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button data-testid="user-menu" className="h-9 pl-2 pr-3 rounded-lg flex items-center gap-2 hover:bg-accent/60">
                <Avatar className="h-7 w-7"><AvatarFallback className="text-xs">{initials}</AvatarFallback></Avatar>
                <div className="hidden md:flex flex-col items-start leading-tight">
                  <span className="text-xs font-medium">{user?.first_name} {user?.last_name}</span>
                  <span className="text-[10px] text-muted-foreground">{(user?.roles || []).slice(0,2).join(', ')}</span>
                </div>
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{user?.first_name} {user?.last_name}</span>
                  <span className="text-xs text-muted-foreground">{user?.email}</span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => nav('/app/settings')} data-testid="menu-settings">
                <UserIcon className="w-4 h-4 mr-2" /> Profile & Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem data-testid="menu-logout" onClick={() => { logout(); nav('/login'); }} className="text-destructive focus:text-destructive">
                <LogOut className="w-4 h-4 mr-2" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
