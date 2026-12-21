import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, LoaderCircle, Lock, Search, SearchX } from 'lucide-react';
import { supabase } from './supabaseClient';
import { useMember } from './MemberContext';
import Avatar from './Avatar';

export default function SearchPalette({ onClose }) {
  const { isApproved } = useMember();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(isApproved);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const requestId = useRef(0);

  // Focus input + lock page scroll while open
  useEffect(() => {
    inputRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Esc closes
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Debounced search (250 ms after typing stops)
  useEffect(() => {
    if (!isApproved) return undefined;

    const id = ++requestId.current;
    const text = query.trim();
    setLoading(true);

    const timer = setTimeout(async () => {
      const { data, error: rpcError } = await supabase.rpc('search_members', {
        p_query: text,
        p_limit: 8,
      });

      if (id !== requestId.current) return; // a newer search started

      if (rpcError) {
        console.error('Member search failed:', rpcError.message);
        setError('Search is not available right now. Please try again.');
        setResults([]);
      } else {
        setError('');
        setResults(data ?? []);
        setActiveIndex(0);
      }
      setLoading(false);
    }, text ? 250 : 0);

    return () => clearTimeout(timer);
  }, [query, isApproved]);

  const openMember = (member) => {
    onClose();
    navigate(`/u/${member.username}`);
  };

  const openDirectory = () => {
    onClose();
    const text = query.trim();
    navigate(text ? `/dashboard/members?q=${encodeURIComponent(text)}` : '/dashboard/members');
  };

  const handleKeyDown = (event) => {
    if (results.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => (i - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      openMember(results[activeIndex]);
    }
  };

  const renderBody = () => {
    if (!isApproved) {
      return (
        <div className="tw-palette-state">
          <Lock size={28} />
          <strong>Member search unlocks after approval</strong>
          <span>Your membership is waiting for admin approval.</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="tw-palette-state">
          <SearchX size={28} />
          <span>{error}</span>
        </div>
      );
    }

    if (loading && results.length === 0) {
      return (
        <div className="tw-palette-state">
          <LoaderCircle size={26} className="tw-spin" />
          <span>Searching…</span>
        </div>
      );
    }

    if (results.length === 0) {
      return (
        <div className="tw-palette-state">
          <SearchX size={28} />
          <span>No members found for “{query.trim()}”</span>
        </div>
      );
    }

    return (
      <>
        <p className="tw-palette-label">{query.trim() ? 'Members' : 'Club members'}</p>
        <ul className="tw-palette-list" role="listbox">
          {results.map((member, index) => (
            <li key={member.id} role="option" aria-selected={index === activeIndex}>
              <button
                type="button"
                className={`tw-palette-item ${index === activeIndex ? 'is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => openMember(member)}
              >
                <Avatar
                  src={member.avatar_url}
                  name={member.full_name || member.username}
                  size={38}
                />
                <span className="tw-palette-item-text">
                  <strong>{member.full_name || member.username}</strong>
                  <span>
                    @{member.username}
                    {member.title_badge ? ` · ${member.title_badge}` : ''}
                    {member.year_of_study ? ` · Year ${member.year_of_study}` : ''}
                  </span>
                </span>
                {member.skills?.length > 0 && (
                  <span className="tw-palette-tags">
                    {member.skills.slice(0, 2).map((skill) => (
                      <span key={skill} className="tw-tag">
                        {skill}
                      </span>
                    ))}
                  </span>
                )}
                <ChevronRight size={16} className="tw-palette-chevron" />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="tw-palette-all" onClick={openDirectory}>
          See all members{query.trim() ? ` matching “${query.trim()}”` : ''} <ArrowRight size={15} />
        </button>
      </>
    );
  };

  return (
    <div className="tw-palette-backdrop" onMouseDown={onClose}>
      <div
        className="tw-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Search members"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="tw-palette-input">
          <Search size={20} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search by name, username or skill…"
            disabled={!isApproved}
            maxLength={60}
          />
          <kbd>Esc</kbd>
        </div>

        <div className="tw-palette-body">{renderBody()}</div>

        <div className="tw-palette-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>Enter</kbd> open
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  );
}
