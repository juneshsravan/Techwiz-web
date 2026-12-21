import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, LoaderCircle, Search, SearchX, Users, X } from 'lucide-react';
import { supabase } from '../supabaseClient';
import Avatar from '../Avatar';
import { SKILL_SUGGESTIONS, ordinal } from '../lib/profile';
import '../members.css';
import '../profile.css';
import '../certificates.css';

const PAGE_SIZE = 24;

function MemberCard({ member }) {
  const name = member.full_name || member.username;
  const meta = [
    member.year_of_study ? `${ordinal(member.year_of_study)} Year` : null,
    member.course,
  ].filter(Boolean);

  return (
    <Link to={`/u/${member.username}`} className="tw-member-card">
      <div className="tw-member-card-top">
        <div className="tw-member-avatar">
          <Avatar src={member.avatar_url} name={name} size={64} />
        </div>
        <div className="tw-member-names">
          <strong>{name}</strong>
          <span>@{member.username}</span>
        </div>
      </div>

      {(member.title_badge || member.domains?.[0]) && (
        <span className="tw-role-pill tw-role-pill-sm">
          {member.title_badge}
          {member.title_badge && member.domains?.[0] && ' • '}
          {member.domains?.[0] && <span className="tw-role-domain">{member.domains[0]}</span>}
        </span>
      )}

      {meta.length > 0 && <p className="tw-member-meta">{meta.join(' · ')}</p>}

      {member.skills?.length > 0 && (
        <div className="tw-member-skills">
          {member.skills.slice(0, 4).map((skill) => (
            <span key={skill} className="tw-tag">
              {skill}
            </span>
          ))}
          {member.skills.length > 4 && <span className="tw-tag tw-tag-more">+{member.skills.length - 4}</span>}
        </div>
      )}

      <span className="tw-member-cta">
        View profile <ArrowRight size={15} />
      </span>
    </Link>
  );
}

export default function MembersDirectory() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const skill = params.get('skill') ?? '';
  const domain = params.get('domain') ?? '';
  const year = params.get('year') ?? '';

  const [text, setText] = useState(query);
  const [skillText, setSkillText] = useState(skill);
  const [members, setMembers] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [domainOptions, setDomainOptions] = useState([]);
  const requestId = useRef(0);

  // Domain list for the filter
  useEffect(() => {
    supabase
      .from('domains')
      .select('name')
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => setDomainOptions((data ?? []).map((d) => d.name)));
  }, []);

  // Typing updates ?q= after a short pause (keeps the URL shareable + back button works)
  useEffect(() => {
    if (text === query) return undefined;
    const timer = setTimeout(() => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (text.trim()) next.set('q', text.trim());
          else next.delete('q');
          return next;
        },
        { replace: true },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [text, query, setParams]);

  const fetchPage = async (offset) => {
    return supabase.rpc('search_members', {
      p_query: query,
      p_skill: skill || null,
      p_domain: domain || null,
      p_year: year ? Number(year) : null,
      p_limit: PAGE_SIZE,
      p_offset: offset,
    });
  };

  // First page whenever the filters change
  useEffect(() => {
    const id = ++requestId.current;
    setMembers(null);
    setError('');

    supabase
      .rpc('search_members', {
        p_query: query,
        p_skill: skill || null,
        p_domain: domain || null,
        p_year: year ? Number(year) : null,
        p_limit: PAGE_SIZE,
        p_offset: 0,
      })
      .then(({ data, error: rpcError }) => {
        if (id !== requestId.current) return;
        if (rpcError) {
          console.error('Member search failed:', rpcError.message);
          setError('Could not load members. Please refresh the page.');
          setMembers([]);
          return;
        }
        setMembers(data ?? []);
        setHasMore((data ?? []).length === PAGE_SIZE);
      });
  }, [query, skill, domain, year]);

  const loadMore = async () => {
    const id = requestId.current;
    setLoadingMore(true);
    const { data, error: rpcError } = await fetchPage(members.length);
    setLoadingMore(false);
    if (id !== requestId.current) return;
    if (rpcError) {
      setError('Could not load more members.');
      return;
    }
    setMembers((prev) => [...prev, ...(data ?? [])]);
    setHasMore((data ?? []).length === PAGE_SIZE);
  };

  const setFilter = (key, value) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  };

  const filtersActive = Boolean(query || skill || domain || year);
  const clearAll = () => {
    setText('');
    setSkillText('');
    setParams({}, { replace: true });
  };

  // Skill filter is an exact match, so apply it on Enter / blur / picking a suggestion
  const commitSkill = (value) => {
    const clean = value.trim();
    if (clean !== skill) setFilter('skill', clean);
  };

  const handleSkillChange = (event) => {
    const value = event.target.value;
    setSkillText(value);
    if (value === '') commitSkill('');
    else if (SKILL_SUGGESTIONS.some((s) => s.toLowerCase() === value.toLowerCase())) commitSkill(value);
  };

  return (
    <div className="tw-page">
      <div className="tw-cert-header">
        <div className="tw-cert-header-title">
          <div className="tw-cert-header-icon">
            <Users size={26} />
          </div>
          <div>
            <h1 className="tw-title tw-title-md">Members</h1>
            <p className="tw-muted">Find TechWiz members by name, skill, domain or year.</p>
          </div>
        </div>
      </div>

      <div className="tw-card tw-member-filters tw-section-gap">
        <div className="tw-member-search">
          <Search size={18} />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search by name, username or skill…"
            maxLength={60}
            aria-label="Search members"
          />
          {text && (
            <button type="button" onClick={() => setText('')} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="tw-member-filter-row">
          <input
            className="tw-input"
            list="tw-skill-filter-list"
            value={skillText}
            onChange={handleSkillChange}
            onBlur={() => commitSkill(skillText)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitSkill(skillText);
            }}
            placeholder="Skill (e.g. React) + Enter"
            aria-label="Filter by skill"
            maxLength={30}
          />
          <datalist id="tw-skill-filter-list">
            {SKILL_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>

          <select
            className="tw-input"
            value={domain}
            onChange={(e) => setFilter('domain', e.target.value)}
            aria-label="Filter by domain"
          >
            <option value="">All domains</option>
            {domainOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            className="tw-input"
            value={year}
            onChange={(e) => setFilter('year', e.target.value)}
            aria-label="Filter by year"
          >
            <option value="">All years</option>
            {[1, 2, 3, 4, 5].map((y) => (
              <option key={y} value={y}>
                {ordinal(y)} Year
              </option>
            ))}
          </select>

          {filtersActive && (
            <button type="button" className="tw-btn tw-btn-ghost tw-btn-sm" onClick={clearAll}>
              <X size={15} /> Clear
            </button>
          )}
        </div>
      </div>

      {error && <div className="tw-alert tw-alert-error tw-section-gap">{error}</div>}

      <section className="tw-section-gap">
        {members === null ? (
          <div className="tw-loading-block">
            <LoaderCircle size={28} className="tw-spin" />
          </div>
        ) : members.length === 0 ? (
          <div className="tw-card tw-empty-card">
            <SearchX size={32} className="tw-empty-icon" />
            <h3>No members found</h3>
            <p className="tw-muted">Try a different name or skill, or clear the filters.</p>
            {filtersActive && (
              <button type="button" className="tw-btn tw-btn-ghost tw-btn-sm" onClick={clearAll}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="tw-member-count">
              {members.length}
              {hasMore ? '+' : ''} member{members.length === 1 ? '' : 's'}
              {filtersActive ? ' found' : ''}
            </p>
            <div className="tw-member-grid">
              {members.map((m) => (
                <MemberCard key={m.id} member={m} />
              ))}
            </div>
            {hasMore && (
              <div className="tw-load-more">
                <button type="button" className="tw-btn tw-btn-ghost" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore && <LoaderCircle size={16} className="tw-spin" />}
                  Load more members
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
