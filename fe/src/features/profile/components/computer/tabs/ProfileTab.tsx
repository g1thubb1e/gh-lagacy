import { useState } from 'react';
import { useMyProfile } from '../../../hooks/useProfile';
import { useMyTechStacks } from '../../techstack/hooks/useTechStackQueries';
import type { MyProfile } from '../../../types/profile';
import type { Stack } from '../../techstack/types/techStackTypes';

interface ProfileTabProps {
  onEditTechStack: () => void;
}

function isPresent(v: string | null | undefined): v is string {
  return v !== null && v !== undefined && String(v).trim().length > 0;
}

function joinedYear(iso: string): number | null {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d.getFullYear();
}

function hexToRgba(hex: string, a: number): string {
  const m = hex.replace('#', '');
  const n = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  return `rgba(${parseInt(n.slice(0, 2), 16)},${parseInt(n.slice(2, 4), 16)},${parseInt(n.slice(4, 6), 16)},${a})`;
}

function AvatarCircle({ src, alt }: { src: string; alt: string }) {
  const [errored, setErrored] = useState(false);
  const showImg = isPresent(src) && !errored;
  return (
    <div
      className="w-24 h-24 rounded-full overflow-hidden grid place-items-center"
      style={{
        border: '1px solid rgba(0,212,255,0.8)',
        boxShadow: '0 0 0 3px rgba(0,212,255,0.06), 0 0 24px rgba(0,212,255,0.30)',
        background:
          'repeating-linear-gradient(45deg, rgba(0,212,255,0.07) 0 4px, transparent 4px 8px), #03121a',
      }}
    >
      {showImg ? (
        <img
          src={src}
          alt={alt}
          onError={() => setErrored(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <svg width="60" height="60" viewBox="0 0 16 16" shapeRendering="crispEdges">
          <g fill="#00d4ff">
            <rect x="5" y="2" width="6" height="1" />
            <rect x="4" y="3" width="8" height="1" />
            <rect x="3" y="4" width="10" height="3" />
            <rect x="3" y="7" width="2" height="1" />
            <rect x="11" y="7" width="2" height="1" />
            <rect x="4" y="9" width="8" height="4" />
            <rect x="3" y="10" width="1" height="3" />
            <rect x="12" y="10" width="1" height="3" />
          </g>
          <g fill="#03121a">
            <rect x="6" y="5" width="1" height="1" />
            <rect x="9" y="5" width="1" height="1" />
          </g>
        </svg>
      )}
    </div>
  );
}

function MetaRow({
  icon,
  children,
  href,
}: {
  icon: string;
  children: React.ReactNode;
  href?: string;
}) {
  const Tag = href ? 'a' : 'div';
  return (
    <Tag
      {...(href ? { href, target: '_blank', rel: 'noreferrer noopener' } : {})}
      className={[
        'flex items-center gap-2 font-mono-code text-[11px] text-space-muted leading-snug',
        href ? 'hover:text-cyan-neon transition-colors' : '',
      ].join(' ')}
    >
      <span className="text-cyan-neon/70 w-3 text-center shrink-0">{icon}</span>
      <span
        className={[
          'truncate',
          href ? 'underline decoration-dotted underline-offset-2' : '',
        ].join(' ')}
      >
        {children}
      </span>
    </Tag>
  );
}

function IdentityCard({ profile }: { profile: MyProfile }) {
  const year = joinedYear(profile.createdAt);
  const meta = [
    isPresent(profile.location) && { icon: '●', text: profile.location!, href: undefined },
    isPresent(profile.company) && { icon: '◆', text: profile.company!, href: undefined },
    isPresent(profile.blog) && { icon: '↗', text: profile.blog!, href: profile.blog! },
    isPresent(profile.email) && {
      icon: '@',
      text: profile.email!,
      href: `mailto:${profile.email}`,
    },
  ].filter(Boolean) as { icon: string; text: string; href: string | undefined }[];

  return (
    <div
      className="relative flex flex-col items-center gap-4 p-6"
      style={{ border: '1px dashed rgba(0,212,255,0.45)', background: 'rgba(0,212,255,0.015)' }}
    >
      <span className="absolute -left-1 -top-1 w-1.5 h-1.5 bg-cyan-neon" />
      <span className="absolute -right-1 -top-1 w-1.5 h-1.5 bg-cyan-neon" />
      <span className="absolute -left-1 -bottom-1 w-1.5 h-1.5 bg-cyan-neon" />
      <span className="absolute -right-1 -bottom-1 w-1.5 h-1.5 bg-cyan-neon" />

      <AvatarCircle src={profile.githubAvatarUrl} alt={profile.username} />

      <div className="w-full text-center">
        <div className="font-mono-code text-[20px] text-cyan-neon crt-glow-text-soft leading-tight break-all">
          {profile.username}
        </div>
        {isPresent(profile.name) && (
          <div className="font-mono-code text-[12px] text-space-text mt-1">{profile.name}</div>
        )}
        {year !== null && (
          <div className="font-mono-code text-[11px] text-space-muted mt-1">since {year}</div>
        )}
      </div>

      {meta.length > 0 && (
        <>
          <div
            className="w-full h-px"
            style={{
              background:
                'linear-gradient(to right, transparent, rgba(0,212,255,0.35), transparent)',
            }}
          />
          <div className="w-full flex flex-col gap-1.5">
            {meta.map((m, i) => (
              <MetaRow key={i} icon={m.icon} href={m.href}>
                {m.text}
              </MetaRow>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function StatTile({
  label,
  value,
  suffix,
}: {
  label: string;
  value: number;
  suffix?: string;
}) {
  return (
    <div
      className="relative p-4 flex-1"
      style={{ background: 'rgba(0,212,255,0.025)', border: '1px solid rgba(0,212,255,0.18)' }}
    >
      <span className="absolute left-0 top-0 w-2.5 h-2.5 border-t border-l border-cyan-neon" />
      <span className="absolute right-0 top-0 w-2.5 h-2.5 border-t border-r border-cyan-neon" />
      <span className="absolute left-0 bottom-0 w-2.5 h-2.5 border-b border-l border-cyan-neon" />
      <span className="absolute right-0 bottom-0 w-2.5 h-2.5 border-b border-r border-cyan-neon" />

      <div className="font-pixel-lg text-[11px] text-cyan-neon/80">&gt; {label}</div>
      <div className="flex items-baseline gap-2 mt-2">
        <div className="font-mono-code text-[32px] text-cyan-neon/90 leading-none crt-glow-text-soft">
          {value.toLocaleString()}
        </div>
        {suffix && <div className="font-mono-code text-[11px] text-space-muted">{suffix}</div>}
      </div>
    </div>
  );
}

function BioSection({ bio, username: _username }: { bio: string | null | undefined; username: string }) {
  const hasBio = isPresent(bio);
  return (
    <div className="relative pl-4">
      <div
        className="absolute left-0 top-1 bottom-1 w-[2px]"
        style={{ background: '#00d4ff', boxShadow: '0 0 8px #00d4ff' }}
      />
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="font-pixel-lg text-[11px] text-cyan-neon/80 whitespace-nowrap">// BIO</div>
        <a
          href="https://github.com/settings/profile"
          target="_blank"
          rel="noreferrer noopener"
          className="font-pixel text-[10px] text-cyan-neon hover:bg-cyan-neon hover:text-space-bg transition-colors shrink-0"
          style={{ border: '1px solid rgba(0,212,255,0.8)', padding: '2px 8px' }}
        >
          [ EDIT IN GITHUB ] ↗
        </a>
      </div>
      {hasBio ? (
        <div className="font-mono-code text-[12px] text-space-text leading-relaxed">{bio}</div>
      ) : (
        <div className="font-mono-code text-[12px] leading-relaxed flex flex-col gap-0.5 select-none">
          <div className="text-cyan-neon">&gt; $ cat ~/profile/bio.md</div>
          <div className="text-white/40 pl-4">cat: bio.md: file is empty</div>
          <div className="pl-4">
            <a
              href="https://github.com/settings/profile"
              target="_blank"
              rel="noreferrer noopener"
              className="text-[#00d4ff]/60 hover:text-[#00d4ff] transition-colors cursor-pointer"
            >
              hint: edit your bio on github →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function TechChip({ name, color, iconUrl }: Stack) {
  const glyph = name.slice(0, 2).toUpperCase();
  return (
    <div
      className="flex items-center gap-2 px-2.5 py-1.5 rounded-md font-mono-code text-[11px]"
      style={{
        color,
        background: hexToRgba(color, 0.08),
        border: `1px solid ${hexToRgba(color, 0.45)}`,
        transition: 'transform 120ms ease, box-shadow 120ms ease',
        cursor: 'default',
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.transform = 'translateY(-1px)';
        el.style.boxShadow = `0 0 0 1px ${color}, 0 0 14px rgba(255,255,255,0.05)`;
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.transform = '';
        el.style.boxShadow = '';
      }}
    >
      <span
        className="w-4 h-4 grid place-items-center rounded-sm overflow-hidden"
        style={{
          background: hexToRgba(color, 0.25),
          border: `1px solid ${hexToRgba(color, 0.55)}`,
        }}
      >
        {iconUrl ? (
          <img src={iconUrl} alt={name} className="w-3.5 h-3.5 object-contain" />
        ) : (
          <span className="font-pixel text-[8px]" style={{ color }}>
            {glyph}
          </span>
        )}
      </span>
      <span>{name}</span>
    </div>
  );
}

function TechStackSection({ onEdit }: { onEdit: () => void }) {
  const { data: stacks, isPending } = useMyTechStacks();

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="font-pixel-lg text-[12px] text-cyan-neon crt-glow-text-soft whitespace-nowrap">
            // TECH STACK
          </span>
          {stacks && (
            <span className="font-mono-code text-[10px] text-space-muted">{stacks.length}</span>
          )}
        </div>
        <button
          onClick={onEdit}
          className="font-pixel text-[10px] text-cyan-neon hover:bg-cyan-neon hover:text-space-bg transition-colors shrink-0"
          style={{ border: '1px solid rgba(0,212,255,0.8)', padding: '2px 8px' }}
        >
          [ EDIT ]
        </button>
      </div>
      {isPending ? (
        <div className="font-mono-code text-[11px] text-space-muted/60 crt-blink">
          LOADING STACKS...
        </div>
      ) : stacks && stacks.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {stacks.map((t) => (
            <TechChip key={t.techStackUuid} {...t} />
          ))}
        </div>
      ) : (
        <div className="font-mono-code text-[11px] text-space-muted/60">
          {'>'} 기술 스택을 추가해보세요
        </div>
      )}
    </div>
  );
}

function ProfileLoading() {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="font-pixel-lg text-[13px] text-cyan-neon/60 crt-blink">LOADING...</div>
    </div>
  );
}

export default function ProfileTab({ onEditTechStack }: ProfileTabProps) {
  const { data: profile } = useMyProfile();

  if (!profile) return <ProfileLoading />;

  return (
    <div
      className="h-full px-8 pt-8 pb-6 overflow-hidden"
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(240px, 300px) 1fr',
        gap: '1.5rem',
      }}
    >
      <div className="min-h-0">
        <IdentityCard profile={profile} />
      </div>

      <div className="min-h-0 flex flex-col gap-5 overflow-hidden">
        <div className="flex gap-4">
          <StatTile
            label="REPOS"
            value={profile.publicReposCount}
          />
          <StatTile
            label="CONTRIBUTIONS"
            value={profile.thisYearContributions}
            suffix="/ yr"
          />
        </div>

        <BioSection bio={profile.bio} username={profile.username} />

        <TechStackSection onEdit={onEditTechStack} />
      </div>
    </div>
  );
}
