import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, LoaderCircle, Lock, Save, Trash2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useMember } from '../MemberContext';
import TagInput from '../TagInput';
import Avatar from '../Avatar';
import { compressImage, extensionFor, validateImageFile } from '../lib/image';
import {
  SKILL_SUGGESTIONS,
  USERNAME_PATTERN,
  avatarPathFromUrl,
  clean,
  isValidGithubUrl,
  isValidLinkedinUrl,
} from '../lib/profile';
import '../profile.css';

const BIO_LIMIT = 300;

function initialForm(profile, details) {
  return {
    username: profile.username ?? '',
    full_name: profile.full_name ?? '',
    bio: profile.bio ?? '',
    course: profile.course ?? '',
    college: profile.college ?? '',
    year_of_study: profile.year_of_study ?? '',
    semester: profile.semester ?? '',
    location: profile.location ?? '',
    email_visible: profile.email_visible ?? false,
    domains: details?.domains ?? [],
    skills: details?.skills ?? [],
    github_url: details?.github_url ?? '',
    linkedin_url: details?.linkedin_url ?? '',
    phone: details?.phone ?? '',
    phone_visible: details?.phone_visible ?? false,
  };
}

function validate(form) {
  const errors = {};
  if (!USERNAME_PATTERN.test(form.username.trim())) {
    errors.username = '3–20 characters: letters, numbers or underscore only.';
  }
  if (!form.full_name.trim()) errors.full_name = 'Please enter your name.';
  if (form.bio.length > BIO_LIMIT) errors.bio = `Keep it under ${BIO_LIMIT} characters.`;
  if (form.github_url.trim() && !isValidGithubUrl(form.github_url.trim())) {
    errors.github_url = 'Use your profile link, like https://github.com/yourname';
  }
  if (form.linkedin_url.trim() && !isValidLinkedinUrl(form.linkedin_url.trim())) {
    errors.linkedin_url = 'Use your profile link, like https://linkedin.com/in/yourname';
  }
  if (form.phone.trim() && !/^[+\d][\d\s-]{7,15}$/.test(form.phone.trim())) {
    errors.phone = 'Enter a valid phone number.';
  }
  return errors;
}

function Field({ label, error, hint, children, full }) {
  return (
    <label className={`tw-field ${full ? 'is-full' : ''}`}>
      <span className="tw-field-label">{label}</span>
      {children}
      {error ? <span className="tw-field-error">{error}</span> : hint && <span className="tw-field-hint">{hint}</span>}
    </label>
  );
}

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="tw-toggle-row">
      <span>
        <strong>{label}</strong>
        <span className="tw-muted">{description}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="tw-toggle" aria-hidden="true" />
    </label>
  );
}

export default function EditMyProfile() {
  const { user, profile, details, refreshProfile } = useMember();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [form, setForm] = useState(() => initialForm(profile, details));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [domainOptions, setDomainOptions] = useState([]);

  useEffect(() => {
    supabase
      .from('domains')
      .select('name')
      .eq('is_active', true)
      .order('name')
      .then(({ data, error }) => {
        if (error) console.warn('Domains unavailable:', error.message);
        setDomainOptions((data ?? []).map((d) => d.name));
      });
  }, []);

  const set = (key) => (eventOrValue) => {
    const value = eventOrValue?.target ? eventOrValue.target.value : eventOrValue;
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const toggleDomain = (name) => {
    setForm((prev) => ({
      ...prev,
      domains: prev.domains.includes(name)
        ? prev.domains.filter((d) => d !== name)
        : [...prev.domains, name].slice(0, 3),
    }));
  };

  // ---------- Avatar: compress -> upload -> save URL -> delete old file ----------
  const removeOldAvatar = async (oldUrl) => {
    const oldPath = avatarPathFromUrl(oldUrl);
    if (oldPath && oldPath.startsWith(`${user.id}/`)) {
      await supabase.storage.from('avatars').remove([oldPath]);
    }
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const problem = validateImageFile(file);
    if (problem) {
      setAvatarError(problem);
      return;
    }

    setAvatarBusy(true);
    setAvatarError('');
    try {
      const blob = await compressImage(file, { maxSize: 400, quality: 0.85, square: true });
      const path = `${user.id}/avatar-${Date.now()}.${extensionFor(blob)}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: urlData.publicUrl, updated_at: new Date().toISOString() })
        .eq('id', user.id);
      if (updateError) throw updateError;

      await removeOldAvatar(avatarUrl);
      setAvatarUrl(urlData.publicUrl);
      refreshProfile();
    } catch (err) {
      console.error('Avatar upload failed:', err);
      setAvatarError('Upload failed. Please try again with a JPG, PNG or WebP under 5 MB.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleAvatarRemove = async () => {
    if (!avatarUrl) return;
    setAvatarBusy(true);
    setAvatarError('');
    const { error } = await supabase
      .from('profiles')
      .update({ avatar_url: null, updated_at: new Date().toISOString() })
      .eq('id', user.id);
    if (error) {
      setAvatarError('Could not remove the photo. Please try again.');
    } else {
      await removeOldAvatar(avatarUrl);
      setAvatarUrl(null);
      refreshProfile();
    }
    setAvatarBusy(false);
  };

  // ---------- Save ----------
  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError('Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    const now = new Date().toISOString();

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        username: form.username.trim(),
        full_name: clean(form.full_name),
        bio: clean(form.bio),
        course: clean(form.course),
        college: clean(form.college),
        year_of_study: form.year_of_study ? Number(form.year_of_study) : null,
        semester: form.semester ? Number(form.semester) : null,
        location: clean(form.location),
        email_visible: form.email_visible,
        updated_at: now,
      })
      .eq('id', user.id);

    if (profileError) {
      setSaving(false);
      if (profileError.code === '23505') {
        setErrors((prev) => ({ ...prev, username: 'That username is already taken.' }));
        setFormError('Please choose a different username.');
      } else {
        console.error('Profile save failed:', profileError);
        setFormError('Could not save your profile. Please try again.');
      }
      return;
    }

    const { error: detailsError } = await supabase.from('member_details').upsert(
      {
        id: user.id,
        domains: form.domains,
        skills: form.skills,
        github_url: clean(form.github_url),
        linkedin_url: clean(form.linkedin_url),
        phone: clean(form.phone),
        phone_visible: form.phone_visible,
        updated_at: now,
      },
      { onConflict: 'id' },
    );

    setSaving(false);

    if (detailsError) {
      console.error('Details save failed:', detailsError);
      setFormError('Your basic info was saved, but skills and links could not be saved. Please try again.');
      return;
    }

    await refreshProfile();
    navigate('/dashboard/profile', { state: { saved: true } });
  };

  return (
    <div className="tw-page tw-edit-page">
      <Link to="/dashboard/profile" className="tw-back-link">
        <ArrowLeft size={16} /> Back to profile
      </Link>
      <h1 className="tw-title">Edit Profile</h1>
      <p className="tw-subtitle">This is how other TechWiz members will see you.</p>

      <form onSubmit={handleSubmit} noValidate>
        {/* Photo */}
        <section className="tw-card tw-form-section">
          <h3>Profile photo</h3>
          <div className="tw-avatar-edit">
            <div className="tw-avatar-edit-preview">
              <Avatar src={avatarUrl} name={form.full_name || form.username} size={110} />
              {avatarBusy && (
                <div className="tw-avatar-busy">
                  <LoaderCircle size={26} className="tw-spin" />
                </div>
              )}
            </div>
            <div className="tw-avatar-edit-actions">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                hidden
              />
              <button
                type="button"
                className="tw-btn tw-btn-primary tw-btn-sm"
                onClick={() => fileRef.current?.click()}
                disabled={avatarBusy}
              >
                <Camera size={16} /> {avatarUrl ? 'Change photo' : 'Upload photo'}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  className="tw-btn tw-btn-ghost tw-btn-sm"
                  onClick={handleAvatarRemove}
                  disabled={avatarBusy}
                >
                  <Trash2 size={16} /> Remove
                </button>
              )}
              <span className="tw-field-hint">
                JPG, PNG or WebP, up to 5 MB. It's cropped square and compressed automatically.
              </span>
              {avatarError && <span className="tw-field-error">{avatarError}</span>}
            </div>
          </div>
        </section>

        {/* Basic info */}
        <section className="tw-card tw-form-section">
          <h3>Basic info</h3>
          <div className="tw-form-grid">
            <Field label="Username" error={errors.username} hint="Shown as your display name, e.g. USER414">
              <input className="tw-input" value={form.username} onChange={set('username')} maxLength={20} />
            </Field>
            <Field label="Full name" error={errors.full_name}>
              <input className="tw-input" value={form.full_name} onChange={set('full_name')} maxLength={80} />
            </Field>
            <Field
              label="Bio"
              error={errors.bio}
              hint={`${form.bio.length}/${BIO_LIMIT} characters`}
              full
            >
              <textarea
                className="tw-input tw-textarea"
                value={form.bio}
                onChange={set('bio')}
                maxLength={BIO_LIMIT}
                rows={4}
                placeholder="What are you passionate about? What do you build?"
              />
            </Field>
            {profile.title_badge && (
              <Field label="Club title" hint="Assigned by club admins" full>
                <div className="tw-input tw-input-readonly">
                  <Lock size={14} /> {profile.title_badge}
                </div>
              </Field>
            )}
          </div>
        </section>

        {/* Academic */}
        <section className="tw-card tw-form-section">
          <h3>Academic details</h3>
          <div className="tw-form-grid">
            <Field label="Course">
              <input className="tw-input" value={form.course} onChange={set('course')} placeholder="B.Tech CSE" maxLength={60} />
            </Field>
            <Field label="College">
              <input className="tw-input" value={form.college} onChange={set('college')} placeholder="SRM Ramapuram" maxLength={80} />
            </Field>
            <Field label="Year of study">
              <select className="tw-input" value={form.year_of_study} onChange={set('year_of_study')}>
                <option value="">Select year</option>
                {[1, 2, 3, 4, 5].map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Semester">
              <select className="tw-input" value={form.semester} onChange={set('semester')}>
                <option value="">Select semester</option>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Location" full>
              <input className="tw-input" value={form.location} onChange={set('location')} placeholder="Chennai, Tamil Nadu" maxLength={80} />
            </Field>
          </div>
        </section>

        {/* Domains + skills */}
        <section className="tw-card tw-form-section">
          <h3>Domains & skills</h3>
          <Field label="Domains" hint="Pick up to 3. The first one shows on your profile badge." full>
            {domainOptions.length === 0 ? (
              <span className="tw-muted">No domains have been created by admins yet.</span>
            ) : (
              <div className="tw-chip-picker">
                {domainOptions.map((name) => {
                  const selected = form.domains.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      className={`tw-chip-option ${selected ? 'is-selected' : ''}`}
                      onClick={() => toggleDomain(name)}
                      aria-pressed={selected}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            )}
          </Field>
          <Field label="Skills" hint={`${form.skills.length}/15 · press Enter or comma after each skill`} full>
            <TagInput
              value={form.skills}
              onChange={set('skills')}
              suggestions={SKILL_SUGGESTIONS}
              placeholder="e.g. Python, React, Machine Learning"
            />
          </Field>
        </section>

        {/* Links */}
        <section className="tw-card tw-form-section">
          <h3>Links & contact</h3>
          <div className="tw-form-grid">
            <Field label="GitHub profile URL" error={errors.github_url}>
              <input className="tw-input" value={form.github_url} onChange={set('github_url')} placeholder="https://github.com/yourname" />
            </Field>
            <Field label="LinkedIn profile URL" error={errors.linkedin_url}>
              <input className="tw-input" value={form.linkedin_url} onChange={set('linkedin_url')} placeholder="https://linkedin.com/in/yourname" />
            </Field>
            <Field label="Phone (optional)" error={errors.phone}>
              <input className="tw-input" value={form.phone} onChange={set('phone')} placeholder="+91 98765 43210" maxLength={18} />
            </Field>
            <Field label="Email">
              <div className="tw-input tw-input-readonly">
                <Lock size={14} /> {profile.email}
              </div>
            </Field>
          </div>
        </section>

        {/* Privacy */}
        <section className="tw-card tw-form-section">
          <h3>Privacy</h3>
          <Toggle
            checked={form.email_visible}
            onChange={set('email_visible')}
            label="Show my email to members"
            description="Approved members can see and copy your email on your profile."
          />
          <Toggle
            checked={form.phone_visible}
            onChange={set('phone_visible')}
            label="Show my phone to members"
            description="Only if you added a phone number above."
          />
        </section>

        {formError && <div className="tw-alert tw-alert-error">{formError}</div>}

        <div className="tw-form-actions">
          <Link to="/dashboard/profile" className="tw-btn tw-btn-ghost">
            Cancel
          </Link>
          <button type="submit" className="tw-btn tw-btn-primary" disabled={saving}>
            {saving ? <LoaderCircle size={18} className="tw-spin-dark" /> : <Save size={18} />}
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
