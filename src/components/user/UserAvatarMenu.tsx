import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useProfileCompleteness } from '@/hooks/useProfileCompleteness';

interface Props {
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const UserAvatarMenu: React.FC<Props> = ({ size = 'md', showLabel = false }) => {
  const { profile, user } = useAuth();
  const { pathname } = useLocation();
  const active = pathname === '/app/perfil' || pathname.startsWith('/app/perfil/');
  const { missingCount, missingFields } = useProfileCompleteness();
  const sizeClass = showLabel ? 'h-6 w-6' : size === 'lg' ? 'h-12 w-12' : size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const initial = (profile?.full_name || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <Link
      to="/app/perfil"
      aria-label={
        missingCount > 0
          ? `Meu perfil — ${missingCount} dados faltando: ${missingFields.join(', ')}`
          : 'Meu perfil'
      }
      aria-current={active ? 'page' : undefined}
      className={cn(showLabel
        ? 'relative flex flex-col items-center gap-1 px-3 py-2 transition-colors'
        : 'relative rounded-full ring-2 ring-transparent hover:ring-accent transition-all',
        showLabel && (active ? 'text-accent' : 'text-muted-foreground hover:text-foreground'))}
    >
      <span className="relative block">
      <Avatar className={sizeClass}>
        <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.full_name || 'Perfil'} />
        <AvatarFallback className="bg-accent/20 text-accent font-semibold">{initial}</AvatarFallback>
      </Avatar>
      {missingCount > 0 && (
        <span
          className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center ring-2 ring-background animate-pulse"
          aria-hidden="true"
        >
          {missingCount}
        </span>
      )}
      </span>
      {showLabel && <span className={cn("text-[10px] font-medium", active && "font-semibold")}>Perfil</span>}
    </Link>
  );
};
